import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../middleware/errorHandler';
import {
  loginUser,
  registerUser,
  type LoginUserInput,
  type RegisterUserInput,
} from '../services/authService';

function getRequestBody<T extends object>(req: Request): T {
  return (typeof req.body === 'object' && req.body !== null ? req.body : {}) as T;
}

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = getRequestBody<RegisterUserInput>(req);
    const user = await registerUser({
      name: body.name,
      email: body.email,
      password: body.password,
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: {
        user,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function loginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = getRequestBody<LoginUserInput>(req);
    const result = await loginUser({
      email: body.email,
      password: body.password,
    });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export function currentUserHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (!req.user) {
    next(new AppError('Authentication required.', 401));
    return;
  }

  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
}
