import bcrypt from 'bcryptjs';
import { AppError } from '../middleware/errorHandler';
import { User, type UserDocument, type UserRole } from '../models/User';
import { signAuthToken } from '../utils/jwt';
import {
  isMongoDuplicateKeyError,
  isValidEmail,
  normalizeEmail,
  USER_VALIDATION,
} from '../utils/validation';

export const BCRYPT_SALT_ROUNDS = 10;
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password.';

export interface RegisterUserInput {
  name?: unknown;
  email?: unknown;
  password?: unknown;
}

export interface LoginUserInput {
  email?: unknown;
  password?: unknown;
}

export interface ValidatedRegistrationData {
  name: string;
  email: string;
  password: string;
}

export interface ValidatedLoginData {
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

export interface LoginResult {
  token: string;
  user: RegisteredUserDto;
}

export function parseValidatedEmail(rawEmail: unknown): string {
  const email = typeof rawEmail === 'string' ? normalizeEmail(rawEmail) : '';
  if (!isValidEmail(email)) {
    throw new AppError('Please provide a valid email address.', 400);
  }
  return email;
}

export function parseValidatedName(rawName: unknown): string {
  const name = typeof rawName === 'string' ? rawName.trim() : '';
  if (
    name.length < USER_VALIDATION.MIN_NAME_LENGTH ||
    name.length > USER_VALIDATION.MAX_NAME_LENGTH
  ) {
    throw new AppError(
      `Name must be between ${USER_VALIDATION.MIN_NAME_LENGTH} and ${USER_VALIDATION.MAX_NAME_LENGTH} characters long.`,
      400,
    );
  }
  return name;
}

export function parseValidatedNewPassword(rawPassword: unknown): string {
  const password = typeof rawPassword === 'string' ? rawPassword : '';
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
  return password;
}

function validateRegistrationInput(input: RegisterUserInput): ValidatedRegistrationData {
  return {
    name: parseValidatedName(input.name),
    email: parseValidatedEmail(input.email),
    password: parseValidatedNewPassword(input.password),
  };
}

function validateLoginInput(input: LoginUserInput): ValidatedLoginData {
  const email = parseValidatedEmail(input.email);
  const password = typeof input.password === 'string' ? input.password : '';
  if (password.length === 0) {
    throw new AppError('Password is required.', 400);
  }

  return { email, password };
}

export function toUserDto(
  user: Pick<UserDocument, 'id' | '_id' | 'name' | 'email' | 'role'> & {
    createdAt?: Date;
  },
): RegisteredUserDto {
  return {
    id: user.id ?? String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: (user.createdAt ? new Date(user.createdAt) : new Date()).toISOString(),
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

    return toUserDto(createdUser);
  } catch (error) {
    if (isMongoDuplicateKeyError(error)) {
      throw new AppError('Email is already registered.', 409);
    }
    throw error;
  }
}

export async function loginUser(input: LoginUserInput): Promise<LoginResult> {
  const { email, password } = validateLoginInput(input);

  const user = await User.findOne({ email }).select('+password');
  if (!user || !user.password) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  const isPasswordMatch = await bcrypt.compare(password, user.password);
  if (!isPasswordMatch) {
    throw new AppError(INVALID_CREDENTIALS_MESSAGE, 401);
  }

  const userDto = toUserDto(user);
  const token = signAuthToken({
    id: userDto.id,
    email: userDto.email,
    role: userDto.role,
  });

  return {
    token,
    user: userDto,
  };
}
