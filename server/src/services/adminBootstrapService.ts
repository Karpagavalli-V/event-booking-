import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorHandler';
import { User } from '../models/User';
import { isMongoDuplicateKeyError } from '../utils/validation';
import {
  BCRYPT_SALT_ROUNDS,
  parseValidatedEmail,
  parseValidatedName,
  parseValidatedNewPassword,
  toUserDto,
  type RegisteredUserDto,
} from './authService';

export type AdminBootstrapResult =
  | {
      created: true;
      user: RegisteredUserDto;
    }
  | {
      created: false;
      reason: string;
      user: RegisteredUserDto;
    };

/**
 * Bootstraps the first administrator account out-of-band using environment variables
 * (`ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`) rather than exposing public HTTP signup for admins.
 * - Never falls back to hardcoded default credentials.
 * - No-ops safely when any admin account already exists.
 * - Refuses to hijack or silently escalate an existing non-admin user account.
 */
export async function bootstrapInitialAdmin(
  source: NodeJS.ProcessEnv = process.env,
): Promise<AdminBootstrapResult> {
  const rawName = source.ADMIN_NAME?.trim();
  const rawEmail = source.ADMIN_EMAIL?.trim();
  const rawPassword = source.ADMIN_PASSWORD;

  if (!rawName || !rawEmail || !rawPassword) {
    throw new AppError(
      'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD environment variables are required to create the initial admin account.',
      400,
    );
  }

  const name = parseValidatedName(rawName);
  const email = parseValidatedEmail(rawEmail);
  const password = parseValidatedNewPassword(rawPassword);

  const existingAdmin = await User.findOne({ role: 'admin' });
  if (existingAdmin) {
    return {
      created: false,
      reason: 'An admin account already exists.',
      user: toUserDto(existingAdmin),
    };
  }

  const existingByEmail = await User.findOne({ email });
  if (existingByEmail) {
    throw new AppError(
      'Email is already registered to a non-admin account.',
      409,
    );
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  try {
    const createdAdmin = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'admin',
    });

    return {
      created: true,
      user: toUserDto(createdAdmin),
    };
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new AppError(
        'Email is already registered.',
        409,
      );
    }
    throw error;
  }
}
