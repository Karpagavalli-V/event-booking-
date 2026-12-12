import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(message: string, statusCode = 500, isOperational = true) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function isMalformedJsonError(err: Error): boolean {
  if (!(err instanceof SyntaxError)) {
    return false;
  }

  const candidate = err as SyntaxError & {
    status?: unknown;
    statusCode?: unknown;
    type?: unknown;
  };

  return (
    candidate.type === 'entity.parse.failed' ||
    candidate.status === 400 ||
    candidate.statusCode === 400
  );
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (isMalformedJsonError(err)) {
    res.status(400).json({
      success: false,
      message: 'Invalid JSON request body.',
    });
    return;
  }

  const statusCode = err instanceof AppError ? err.statusCode : 500;
  const isUnexpected = !(err instanceof AppError) || !err.isOperational;

  const message =
    isUnexpected && env.nodeEnv === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error';

  res.status(statusCode).json({
    success: false,
    message,
  });
}
