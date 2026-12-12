import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { User } from '../src/models/User';
import { bootstrapInitialAdmin } from '../src/services/adminBootstrapService';

describe('Initial Admin Bootstrap Service', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('fails explicitly when required ADMIN_* environment variables are missing or invalid (never uses hardcoded credentials)', async () => {
    const createSpy = jest.spyOn(User, 'create');

    await expect(bootstrapInitialAdmin({})).rejects.toThrow(/ADMIN_NAME|ADMIN_EMAIL|ADMIN_PASSWORD/i);
    await expect(
      bootstrapInitialAdmin({
        ADMIN_NAME: 'Admin User',
        ADMIN_EMAIL: 'not-an-email',
        ADMIN_PASSWORD: 'StrongPassword123',
      }),
    ).rejects.toThrow(/valid email/i);
    await expect(
      bootstrapInitialAdmin({
        ADMIN_NAME: 'Admin User',
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'short',
      }),
    ).rejects.toThrow(/at least 8 characters/i);

    expect(createSpy).not.toHaveBeenCalled();
  });

  it('creates the first admin account with bcrypt-hashed password and role=admin when no admin exists', async () => {
    const findOneSpy = jest.spyOn(User, 'findOne').mockResolvedValueOnce(null).mockResolvedValueOnce(null);

    const createdId = new mongoose.Types.ObjectId();
    const createdAt = new Date('2026-12-12T10:30:00.000Z');
    let savedHash = '';

    const createSpy = jest.spyOn(User, 'create').mockImplementation(async (doc: unknown) => {
      const input = doc as { name: string; email: string; password: string; role: string };
      savedHash = input.password;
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

    const result = await bootstrapInitialAdmin({
      ADMIN_NAME: '  Platform Admin  ',
      ADMIN_EMAIL: '  Admin@Example.com  ',
      ADMIN_PASSWORD: 'VeryStrongAdminPass123!',
    });

    expect(findOneSpy).toHaveBeenNthCalledWith(1, { role: 'admin' });
    expect(findOneSpy).toHaveBeenNthCalledWith(2, { email: 'admin@example.com' });
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Platform Admin',
        email: 'admin@example.com',
        role: 'admin',
      }),
    );
    expect(savedHash).not.toBe('VeryStrongAdminPass123!');
    expect(await bcrypt.compare('VeryStrongAdminPass123!', savedHash)).toBe(true);
    expect(result).toEqual({
      created: true,
      user: {
        id: createdId.toString(),
        name: 'Platform Admin',
        email: 'admin@example.com',
        role: 'admin',
        createdAt: createdAt.toISOString(),
      },
    });
  });

  it('is idempotent when an admin account already exists and refuses to promote an existing ordinary user', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValueOnce({
      _id: new mongoose.Types.ObjectId(),
      email: 'existing-admin@example.com',
      role: 'admin',
    } as never);
    const createSpy = jest.spyOn(User, 'create');

    const skipResult = await bootstrapInitialAdmin({
      ADMIN_NAME: 'Another Admin',
      ADMIN_EMAIL: 'second-admin@example.com',
      ADMIN_PASSWORD: 'VeryStrongAdminPass123!',
    });

    expect(skipResult.created).toBe(false);
    if (!skipResult.created) {
      expect(skipResult.reason).toMatch(/already exists/i);
    }
    expect(createSpy).not.toHaveBeenCalled();

    jest
      .spyOn(User, 'findOne')
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        _id: new mongoose.Types.ObjectId(),
        email: 'user@example.com',
        role: 'user',
      } as never);

    await expect(
      bootstrapInitialAdmin({
        ADMIN_NAME: 'Ordinary User',
        ADMIN_EMAIL: 'user@example.com',
        ADMIN_PASSWORD: 'VeryStrongAdminPass123!',
      }),
    ).rejects.toThrow(/non-admin|already registered/i);
  });
});
