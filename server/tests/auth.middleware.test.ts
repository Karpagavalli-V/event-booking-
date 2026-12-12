import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app';
import { authenticate } from '../src/middleware/authMiddleware';
import { errorHandler } from '../src/middleware/errorHandler';

function createProtectedTestApp() {
  const testApp = express();
  testApp.get('/protected', authenticate, (req, res) => {
    res.status(200).json({
      success: true,
      user: req.user,
    });
  });
  testApp.use(errorHandler);
  return testApp;
}

describe('JWT Authentication Middleware', () => {
  const originalJwtSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-jwt-secret-at-least-32-characters-long';
  });

  afterEach(() => {
    if (originalJwtSecret === undefined) {
      delete process.env.JWT_SECRET;
    } else {
      process.env.JWT_SECRET = originalJwtSecret;
    }
  });

  it('attaches authenticated user to req.user for a valid Bearer token', async () => {
    const token = jwt.sign(
      { email: 'ada@example.com', role: 'user' },
      process.env.JWT_SECRET as string,
      { subject: 'user-123', expiresIn: '1h' },
    );

    const testApp = createProtectedTestApp();
    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      success: true,
      user: {
        id: 'user-123',
        email: 'ada@example.com',
        role: 'user',
      },
    });
  });

  it('returns 401 when Authorization header is missing or malformed', async () => {
    const missingRes = await request(app).get('/api/auth/me');
    expect(missingRes.status).toBe(401);
    expect(missingRes.body).toEqual({
      success: false,
      message: 'Authentication required.',
    });

    const wrongSchemeRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Basic abc123');
    expect(wrongSchemeRes.status).toBe(401);

    const emptyTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer   ');
    expect(emptyTokenRes.status).toBe(401);
  });

  it('returns 401 for malformed or wrongly signed JWT tokens', async () => {
    const malformedRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not.a.valid.jwt');
    expect(malformedRes.status).toBe(401);
    expect(malformedRes.body).toEqual({
      success: false,
      message: 'Invalid or expired token.',
    });

    const wrongSecretToken = jwt.sign(
      { email: 'ada@example.com', role: 'user' },
      'completely-different-secret',
      { subject: 'user-123', expiresIn: '1h' },
    );
    const wrongSigRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${wrongSecretToken}`);
    expect(wrongSigRes.status).toBe(401);
    expect(wrongSigRes.body).toEqual({
      success: false,
      message: 'Invalid or expired token.',
    });
  });

  it('returns 401 for expired JWT tokens', async () => {
    const expiredToken = jwt.sign(
      { email: 'ada@example.com', role: 'user' },
      process.env.JWT_SECRET as string,
      { subject: 'user-123', expiresIn: '-10s' },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: 'Invalid or expired token.',
    });
  });

  it('returns 401 when token payload lacks required user claims', async () => {
    const incompleteToken = jwt.sign(
      { scope: 'read-only' },
      process.env.JWT_SECRET as string,
      { expiresIn: '1h' },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${incompleteToken}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: 'Invalid or expired token.',
    });
  });

  it('returns 401 when token lacks an expiration (exp) claim', async () => {
    const nonExpiringToken = jwt.sign(
      { email: 'ada@example.com', role: 'user' },
      process.env.JWT_SECRET as string,
      { subject: 'user-123' },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${nonExpiringToken}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({
      success: false,
      message: 'Invalid or expired token.',
    });
  });
});
