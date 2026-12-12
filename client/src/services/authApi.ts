import { clientEnv } from '../config/env';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisteredUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface LoginResult {
  token: string;
  user: RegisteredUser;
}

interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data?: T;
}

const DEFAULT_REGISTER_ERROR_MESSAGE = 'Registration failed. Please try again.';
const DEFAULT_LOGIN_ERROR_MESSAGE = 'Login failed. Please try again.';

async function parseJsonSafely<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function postJson<TPayload, TData>(
  path: string,
  payload: TPayload,
  defaultErrorMessage: string,
): Promise<TData> {
  const response = await fetch(`${clientEnv.apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const body = await parseJsonSafely<ApiEnvelope<TData>>(response);

  if (!response.ok || !body?.success || !body.data) {
    throw new Error(body?.message || defaultErrorMessage);
  }

  return body.data;
}

export async function registerUser(payload: RegisterPayload): Promise<RegisteredUser> {
  const data = await postJson<RegisterPayload, { user?: RegisteredUser }>(
    '/auth/register',
    payload,
    DEFAULT_REGISTER_ERROR_MESSAGE,
  );

  if (!data.user) {
    throw new Error(DEFAULT_REGISTER_ERROR_MESSAGE);
  }

  return data.user;
}

export async function loginUser(payload: LoginPayload): Promise<LoginResult> {
  const data = await postJson<LoginPayload, { token?: string; user?: RegisteredUser }>(
    '/auth/login',
    payload,
    DEFAULT_LOGIN_ERROR_MESSAGE,
  );

  if (!data.token || !data.user) {
    throw new Error(DEFAULT_LOGIN_ERROR_MESSAGE);
  }

  return {
    token: data.token,
    user: data.user,
  };
}
