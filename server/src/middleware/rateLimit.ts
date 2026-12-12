import type { NextFunction, Request, Response } from 'express';
import { AppError } from './errorHandler';

export interface RateLimiterOptions {
  windowMs: number;
  maxRequests: number;
  skip?: (req: Request) => boolean;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

/**
 * Lightweight in-memory fixed-window rate limiter protecting auth routes without external packages.
 */
export function createRateLimiter(options: RateLimiterOptions) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction): void => {
    if (options.skip?.(req)) {
      next();
      return;
    }

    const now = Date.now();
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const current = buckets.get(key);

    if (!current || now >= current.resetAt) {
      if (buckets.size > 10_000) {
        for (const [entryKey, entryBucket] of buckets.entries()) {
          if (now >= entryBucket.resetAt) {
            buckets.delete(entryKey);
          }
        }
      }

      buckets.set(key, {
        count: 1,
        resetAt: now + options.windowMs,
      });
      next();
      return;
    }

    if (current.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      next(new AppError('Too many requests. Please try again later.', 429));
      return;
    }

    current.count += 1;
    next();
  };
}
