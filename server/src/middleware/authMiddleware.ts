import type { NextFunction, Request, Response } from 'express';
import { verifyAuthToken, type AuthenticatedUser } from '../utils/jwt';
import { AppError } from './errorHandler';

export type { AuthenticatedUser };

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader) {
    return null;
  }

  const parts = authorizationHeader.trim().split(/\s+/);
  if (parts.length !== 2) {
    return null;
  }

  const [scheme, token] = parts;
  if (!scheme || scheme.toLowerCase() !== 'bearer' || !token) {
    return null;
  }

  return token;
}

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    next(new AppError('Authentication required.', 401));
    return;
  }

  try {
    req.user = verifyAuthToken(token);
    next();
  } catch (error) {
    next(error);
  }
}
