import mongoose from 'mongoose';
import { AppError } from '../middleware/errorHandler';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const USER_VALIDATION = {
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 100,
  MIN_PASSWORD_LENGTH: 8,
  MAX_PASSWORD_LENGTH: 128,
} as const;

export const EVENT_VALIDATION = {
  MIN_CODE_LENGTH: 2,
  MAX_CODE_LENGTH: 50,
  MIN_NAME_LENGTH: 2,
  MAX_NAME_LENGTH: 150,
  MIN_VENUE_LENGTH: 2,
  MAX_VENUE_LENGTH: 200,
  MAX_CITY_LENGTH: 100,
  MIN_CATEGORY_LENGTH: 2,
  MAX_CATEGORY_LENGTH: 80,
  MAX_DESCRIPTION_LENGTH: 1500,
} as const;

export function isMongoDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  return 'code' in error && (error as { code?: unknown }).code === 11000;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email);
}

export function assertValidObjectId(id: string, message: string, statusCode = 400): void {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(message, statusCode);
  }
}

export function assertPositiveInteger(raw: unknown, message: string): number {
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw <= 0) {
    throw new AppError(message, 400);
  }
  return raw;
}
