import { afterEach, describe, expect, it, vi } from 'vitest';
import { loginUser, registerUser } from './authApi';

describe('authApi.registerUser', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('posts registration payload to /auth/register and returns created user', async () => {
    const mockUser = {
      id: 'user-1',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user' as const,
      createdAt: '2026-12-12T06:00:00.000Z',
    };

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: 'User registered successfully',
          data: { user: mockUser },
        }),
        { status: 201, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await registerUser({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123!',
    });

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5000/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'Password123!',
      }),
    });
    expect(result).toEqual(mockUser);
  });

  it('throws the server error message when API returns an error status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            message: 'Email is already registered.',
          }),
          { status: 409, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(
      registerUser({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow('Email is already registered.');
  });

  it('throws a fallback error when an unexpected non-JSON error occurs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response('Bad Gateway', { status: 502 }),
      ),
    );

    await expect(
      registerUser({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow('Registration failed. Please try again.');
  });
});

describe('authApi.loginUser', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('posts login credentials to /auth/login and returns token and user', async () => {
    const mockUser = {
      id: 'user-1',
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      role: 'user' as const,
      createdAt: '2026-12-12T06:00:00.000Z',
    };

    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          success: true,
          message: 'Login successful',
          data: {
            token: 'jwt-token-value',
            user: mockUser,
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    vi.stubGlobal('fetch', fetchMock);

    const result = await loginUser({
      email: 'ada@example.com',
      password: 'Password123!',
    });

    expect(fetchMock).toHaveBeenCalledWith('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'ada@example.com',
        password: 'Password123!',
      }),
    });
    expect(result).toEqual({
      token: 'jwt-token-value',
      user: mockUser,
    });
  });

  it('throws the server error message when credentials are rejected', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: false,
            message: 'Invalid email or password.',
          }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );

    await expect(
      loginUser({
        email: 'ada@example.com',
        password: 'WrongPassword!',
      }),
    ).rejects.toThrow('Invalid email or password.');
  });

  it('throws a fallback error when an unexpected non-JSON login error occurs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValueOnce(
        new Response('Service Unavailable', { status: 503 }),
      ),
    );

    await expect(
      loginUser({
        email: 'ada@example.com',
        password: 'Password123!',
      }),
    ).rejects.toThrow('Login failed. Please try again.');
  });
});
