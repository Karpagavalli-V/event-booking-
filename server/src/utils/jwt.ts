import jwt from 'jsonwebtoken';
import { getJwtConfig } from '../config/env';
import { AppError } from '../middleware/errorHandler';
import type { UserRole } from '../models/User';

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
}

const JWT_ALGORITHM = 'HS256' as const;

function isValidRole(value: unknown): value is UserRole {
  return value === 'user' || value === 'admin';
}

export function signAuthToken(user: AuthenticatedUser): string {
  const { secret, expiresIn } = getJwtConfig();
  return jwt.sign(
    {
      email: user.email,
      role: user.role,
    },
    secret,
    {
      algorithm: JWT_ALGORITHM,
      subject: user.id,
      expiresIn,
    },
  );
}

export function verifyAuthToken(token: string): AuthenticatedUser {
  const { secret } = getJwtConfig();

  try {
    const decoded = jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM] });
    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.sub !== 'string' ||
      decoded.sub.length === 0 ||
      typeof decoded.email !== 'string' ||
      decoded.email.length === 0 ||
      typeof decoded.exp !== 'number' ||
      !isValidRole(decoded.role)
    ) {
      throw new AppError('Invalid or expired token.', 401);
    }

    return {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired token.', 401);
  }
}
