import { afterEach, describe, expect, it, vi } from 'vitest';
import { getClientEnv } from './env';

describe('getClientEnv', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('defaults apiBaseUrl to http://localhost:5000/api when unset', () => {
    vi.stubEnv('VITE_API_BASE_URL', '');
    expect(getClientEnv()).toEqual({
      apiBaseUrl: 'http://localhost:5000/api',
    });
  });

  it('returns trimmed VITE_API_BASE_URL when configured', () => {
    vi.stubEnv('VITE_API_BASE_URL', '  https://api.example.com/api  ');
    expect(getClientEnv()).toEqual({
      apiBaseUrl: 'https://api.example.com/api',
    });
  });
});
