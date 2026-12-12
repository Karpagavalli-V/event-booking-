import express from 'express';
import request from 'supertest';
import { errorHandler } from '../src/middleware/errorHandler';
import { createRateLimiter } from '../src/middleware/rateLimit';

describe('Auth Rate Limiter Middleware', () => {
  it('allows requests under limit and rejects excess traffic with 429 and Retry-After', async () => {
    const app = express();
    app.post(
      '/limited',
      createRateLimiter({ windowMs: 60_000, maxRequests: 2 }),
      (_req, res) => {
        res.status(200).json({ success: true });
      },
    );
    app.use(errorHandler);

    expect((await request(app).post('/limited')).status).toBe(200);
    expect((await request(app).post('/limited')).status).toBe(200);

    const blockedRes = await request(app).post('/limited');
    expect(blockedRes.status).toBe(429);
    expect(blockedRes.headers['retry-after']).toBeDefined();
    expect(blockedRes.body).toEqual({
      success: false,
      message: 'Too many requests. Please try again later.',
    });
  });

  it('supports skip predicate cleanly for isolated test traffic', async () => {
    const app = express();
    app.post(
      '/skipped',
      createRateLimiter({ windowMs: 60_000, maxRequests: 1, skip: () => true }),
      (_req, res) => {
        res.status(200).json({ success: true });
      },
    );

    expect((await request(app).post('/skipped')).status).toBe(200);
    expect((await request(app).post('/skipped')).status).toBe(200);
  });
});
