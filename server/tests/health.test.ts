import request from 'supertest';
import app from '../src/app';

describe('Health and Foundation Routing', () => {
  it('GET /api/health returns 200 and service health metadata', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      status: 'ok',
      service: 'event-ticket-booking-api',
      database: 'disconnected',
    });
    expect(typeof response.body.timestamp).toBe('string');
    expect(Number.isNaN(Date.parse(response.body.timestamp))).toBe(false);
  });

  it('returns 404 JSON error for unregistered routes', async () => {
    const response = await request(app).get('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: 'Route not found: GET /api/does-not-exist',
    });
  });

  it('returns 400 with consistent JSON error and no internal details for malformed JSON request bodies', async () => {
    const loginMalformedRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "ada@example.com"');

    expect(loginMalformedRes.status).toBe(400);
    expect(loginMalformedRes.body).toEqual({
      success: false,
      message: 'Invalid JSON request body.',
    });
    expect(JSON.stringify(loginMalformedRes.body)).not.toMatch(/SyntaxError|Unexpected|JSON at position/i);

    const eventsMalformedRes = await request(app)
      .post('/api/events')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(eventsMalformedRes.status).toBe(400);
    expect(eventsMalformedRes.body).toEqual({
      success: false,
      message: 'Invalid JSON request body.',
    });
  });
});
