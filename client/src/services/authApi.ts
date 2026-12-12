import { requestApi } from './apiClient';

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

const DEFAULT_REGISTER_ERROR_MESSAGE = 'Registration failed. Please try again.';
const DEFAULT_LOGIN_ERROR_MESSAGE = 'Login failed. Please try again.';

export async function registerUser(payload: RegisterPayload): Promise<RegisteredUser> {
  const data = await requestApi<{ user?: RegisteredUser }>(
    '/auth/register',
    { method: 'POST', body: payload },
    DEFAULT_REGISTER_ERROR_MESSAGE,
  );

  if (!data?.user) {
    throw new Error(DEFAULT_REGISTER_ERROR_MESSAGE);
  }

  return data.user;
}

export async function loginUser(payload: LoginPayload): Promise<LoginResult> {
  const data = await requestApi<{ token?: string; user?: RegisteredUser }>(
    '/auth/login',
    { method: 'POST', body: payload },
    DEFAULT_LOGIN_ERROR_MESSAGE,
  );

  if (!data?.token || !data.user) {
    throw new Error(DEFAULT_LOGIN_ERROR_MESSAGE);
  }

  return {
    token: data.token,
    user: data.user,
  };
}
