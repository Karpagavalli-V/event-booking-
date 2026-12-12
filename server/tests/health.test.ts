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
});
