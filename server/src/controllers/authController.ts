import type { NextFunction, Request, Response } from 'express';
import { registerUser, type RegisterUserInput } from '../services/authService';

export async function registerHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as RegisterUserInput;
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
