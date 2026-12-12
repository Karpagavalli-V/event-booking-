import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { Event } from '../src/models/Event';
import { User } from '../src/models/User';

describe('POST /api/auth/register', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('registers a new user, hashes the password, enforces role=user, and hides password in response', async () => {
    const findOneSpy = jest.spyOn(User, 'findOne').mockResolvedValueOnce(null);

    const createdId = new mongoose.Types.ObjectId();
    const createdAt = new Date('2026-12-12T06:00:00.000Z');
    let persistedPassword = '';
    let persistedRole = '';

    const createSpy = jest.spyOn(User, 'create').mockImplementation(async (doc: unknown) => {
      const input = doc as { name: string; email: string; password: string; role: string };
      persistedPassword = input.password;
      persistedRole = input.role;

      return {
        _id: createdId,
        id: createdId.toString(),
        name: input.name,
        email: input.email,
        password: input.password,
        role: input.role,
        createdAt,
        updatedAt: createdAt,
      } as never;
    });

    const response = await request(app).post('/api/auth/register').send({
      name: '  Ada Lovelace  ',
      email: '  Ada@Example.com  ',
      password: 'Password123!',
      role: 'admin',
    });

    expect(response.status).toBe(201);
    expect(findOneSpy).toHaveBeenCalledWith({ email: 'ada@example.com' });
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(persistedRole).toBe('user');
    expect(persistedPassword).not.toBe('Password123!');
    expect(await bcrypt.compare('Password123!', persistedPassword)).toBe(true);

    expect(response.body).toEqual({
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: createdId.toString(),
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          role: 'user',
          createdAt: createdAt.toISOString(),
        },
      },
    });
    expect(response.body.data.user.password).toBeUndefined();
  });

  it('returns 400 when required fields are missing or invalid', async () => {
    const createSpy = jest.spyOn(User, 'create');

    const missingResponse = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'invalid-email',
      password: 'short',
    });

    expect(missingResponse.status).toBe(400);
    expect(missingResponse.body.success).toBe(false);
    expect(typeof missingResponse.body.message).toBe('string');
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('returns 400 when password is shorter than 8 characters', async () => {
    const findOneSpy = jest.spyOn(User, 'findOne');
    const createSpy = jest.spyOn(User, 'create');

    const response = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: '1234567',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: 'Password must be at least 8 characters long.',
    });
    expect(findOneSpy).not.toHaveBeenCalled();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('returns 409 when email is already registered', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValueOnce({
      _id: new mongoose.Types.ObjectId(),
      email: 'ada@example.com',
    } as never);
    const createSpy = jest.spyOn(User, 'create');

    const response = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ADA@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      success: false,
      message: 'Email is already registered.',
    });
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('returns 409 when database raises a duplicate key error (11000) during concurrent requests', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValueOnce(null);
    const duplicateKeyError = Object.assign(new Error('E11000 duplicate key error'), {
      code: 11000,
    });
    jest.spyOn(User, 'create').mockRejectedValueOnce(duplicateKeyError);

    const response = await request(app).post('/api/auth/register').send({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      success: false,
      message: 'Email is already registered.',
    });
  });

  it('prevents ordinary users from gaining admin privileges across registration, login, and protected admin routes', async () => {
    const userId = new mongoose.Types.ObjectId();
    const createdAt = new Date('2026-12-12T06:00:00.000Z');
    const hashedPassword = await bcrypt.hash('StrongPass123!', 10);
    process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters-long';

    jest.spyOn(User, 'findOne').mockResolvedValueOnce(null);
    jest.spyOn(User, 'create').mockImplementation(async (doc: unknown) => {
      const input = doc as { name: string; email: string; password: string; role: string };
      return {
        _id: userId,
        id: userId.toString(),
        name: input.name,
        email: input.email,
        password: input.password,
        role: input.role,
        createdAt,
        updatedAt: createdAt,
      } as never;
    });

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Regular Person',
      email: 'regular@example.com',
      password: 'StrongPass123!',
      role: 'admin',
      isAdmin: true,
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.user.role).toBe('user');

    const selectMock = jest.fn().mockResolvedValueOnce({
      _id: userId,
      id: userId.toString(),
      name: 'Regular Person',
      email: 'regular@example.com',
      password: hashedPassword,
      role: 'user',
      createdAt,
    });
    jest.spyOn(User, 'findOne').mockReturnValueOnce({ select: selectMock } as never);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'regular@example.com',
      password: 'StrongPass123!',
      role: 'admin',
    });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.role).toBe('user');

    const createEventSpy = jest.spyOn(Event, 'create');
    const adminAttempt = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${loginRes.body.data.token}`)
      .send({
        eventCode: 'EVT-SPOOF',
        name: 'Spoofed Admin Event',
        venue: 'Hall',
        category: 'Tech',
        dateTime: new Date(Date.now() + 86_400_000).toISOString(),
        price: 100,
        availableSeats: 50,
        role: 'admin',
      });

    expect(adminAttempt.status).toBe(403);
    expect(createEventSpy).not.toHaveBeenCalled();
  });
});
