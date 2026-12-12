import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorHandler';
import { User, type UserDocument, type UserRole } from '../models/User';
import { isValidEmail, normalizeEmail, USER_VALIDATION } from '../utils/validation';

const BCRYPT_SALT_ROUNDS = 10;

export interface RegisterUserInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}

export interface ValidatedRegistrationData {
  name: string;
  email: string;
  password: string;
}

export interface RegisteredUserDto {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

function validateRegistrationInput(input: RegisterUserInput): ValidatedRegistrationData {
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (
    name.length < USER_VALIDATION.MIN_NAME_LENGTH ||
    name.length > USER_VALIDATION.MAX_NAME_LENGTH
  ) {
    throw new AppError(
      `Name must be between ${USER_VALIDATION.MIN_NAME_LENGTH} and ${USER_VALIDATION.MAX_NAME_LENGTH} characters long.`,
      400,
    );
  }

  const email = typeof input.email === 'string' ? normalizeEmail(input.email) : '';
  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }

  const password = typeof input.password === 'string' ? input.password : '';
  if (password.length < USER_VALIDATION.MIN_PASSWORD_LENGTH) {
    throw new AppError(
      `Password must be at least ${USER_VALIDATION.MIN_PASSWORD_LENGTH} characters long.`,
      400,
    );
  }
  if (password.length > USER_VALIDATION.MAX_PASSWORD_LENGTH) {
    throw new AppError(
      `Password must be at most ${USER_VALIDATION.MAX_PASSWORD_LENGTH} characters long.`,
      400,
    );
  }

  return { name, email, password };
}

function isMongoDuplicateKeyError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  return 'code' in error && (error as { code?: unknown }).code === 11000;
}

function toRegisteredUserDto(user: Pick<UserDocument, 'id' | '_id' | 'name' | 'email' | 'role' | 'createdAt'>): RegisteredUserDto {
  return {
    id: user.id ?? String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function registerUser(input: RegisterUserInput): Promise<RegisteredUserDto> {
  const { name, email, password } = validateRegistrationInput(input);

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('Email is already registered.', 409);
  }

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  try {
    const createdUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role: 'user',
    });

    return toRegisteredUserDto(createdUser);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new AppError('Email is already registered.', 409);
    }
    throw error;
  }
}
