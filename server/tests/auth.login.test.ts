import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app';
import { User } from '../src/models/User';

describe('POST /api/auth/login', () => {
  const originalJwtSecret = process.env.JWT_SECRET;
  const originalJwtExpiresIn = process.env.JWT_EXPIRES_IN;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters-long';
    process.env.JWT_EXPIRES_IN = '1h';
  });

  afterEach(() => {
    jest.restoreAllMocks();
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
    if (originalJwtExpiresIn === undefined) {
      delete process.env.JWT_EXPIRES_IN;
    } else {
      process.env.JWT_EXPIRES_IN = originalJwtExpiresIn;
    }
  });

  it('logs in a user with valid credentials, returns signed JWT and safe user details, and works on protected route', async () => {
    const userId = new mongoose.Types.ObjectId();
    const createdAt = new Date('2026-12-12T06:00:00.000Z');
    const hashedPassword = await bcrypt.hash('Password123!', 10);

    const selectMock = jest.fn().mockResolvedValueOnce({
      _id: userId,
      id: userId.toString(),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: hashedPassword,
      role: 'user',
      createdAt,
    });
    const findOneSpy = jest
      .spyOn(User, 'findOne')
      .mockReturnValueOnce({ select: selectMock } as never);

    const response = await request(app).post('/api/auth/login').send({
      email: '  Ada@Example.com  ',
      password: 'Password123!',
    });

    expect(response.status).toBe(200);
    expect(findOneSpy).toHaveBeenCalledWith({ email: 'ada@example.com' });
    expect(selectMock).toHaveBeenCalledWith('+password');

    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Login successful');
    expect(typeof response.body.data?.token).toBe('string');
    expect(response.body.data.user).toEqual({
      id: userId.toString(),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user',
      createdAt: createdAt.toISOString(),
    });
    expect(response.body.data.user.password).toBeUndefined();

    const decoded = jwt.verify(
      response.body.data.token,
      process.env.JWT_SECRET as string,
    ) as jwt.JwtPayload;
    expect(decoded.sub).toBe(userId.toString());
    expect(decoded.email).toBe('ada@example.com');
    expect(decoded.role).toBe('user');
    expect(typeof decoded.exp).toBe('number');

    const meResponse = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${response.body.data.token}`);

    expect(meResponse.status).toBe(200);
    expect(meResponse.body).toEqual({
      success: true,
      data: {
        user: {
          id: userId.toString(),
          email: 'ada@example.com',
          role: 'user',
        },
      },
    });
  });

  it('returns 400 when email is invalid or password is missing', async () => {
    const findOneSpy = jest.spyOn(User, 'findOne');

    const invalidEmailRes = await request(app).post('/api/auth/login').send({
      email: 'not-an-email',
      password: 'Password123!',
    });
    expect(invalidEmailRes.status).toBe(400);
    expect(invalidEmailRes.body.success).toBe(false);

    const missingPasswordRes = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: '',
    });
    expect(missingPasswordRes.status).toBe(400);
    expect(missingPasswordRes.body.success).toBe(false);

    const missingBodyRes = await request(app).post('/api/auth/login').send({});
    expect(missingBodyRes.status).toBe(400);
    expect(missingBodyRes.body.success).toBe(false);

    expect(findOneSpy).not.toHaveBeenCalled();
  });

  it('returns 401 with generic message when email does not exist', async () => {
    const selectMock = jest.fn().mockResolvedValueOnce(null);
    jest.spyOn(User, 'findOne').mockReturnValueOnce({ select: selectMock } as never);

    const response = await request(app).post('/api/auth/login').send({
      email: 'unknown@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: 'Invalid email or password.',
    });
  });

  it('returns 401 with the same generic message when password is incorrect', async () => {
    const hashedPassword = await bcrypt.hash('CorrectPassword123!', 10);
    const selectMock = jest.fn().mockResolvedValueOnce({
      _id: new mongoose.Types.ObjectId(),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: hashedPassword,
      role: 'user',
      createdAt: new Date(),
    });
    jest.spyOn(User, 'findOne').mockReturnValueOnce({ select: selectMock } as never);

    const response = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'WrongPassword!',
    });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: 'Invalid email or password.',
    });
  });

  it('fails explicitly when JWT_SECRET is missing from environment configuration', async () => {
    delete process.env.JWT_SECRET;
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const selectMock = jest.fn().mockResolvedValueOnce({
      _id: new mongoose.Types.ObjectId(),
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: hashedPassword,
      role: 'user',
      createdAt: new Date(),
    });
    jest.spyOn(User, 'findOne').mockReturnValueOnce({ select: selectMock } as never);

    const response = await request(app).post('/api/auth/login').send({
      email: 'ada@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('JWT_SECRET');
  });
});
