import { clientEnv } from '../config/env';

export interface RegisterPayload {
  name: string;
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

interface RegisterApiResponse {
  success: boolean;
  message?: string;
  data?: {
    user: RegisteredUser;
  };
}

const DEFAULT_ERROR_MESSAGE = 'Registration failed. Please try again.';

async function parseJsonSafely(response: Response): Promise<RegisterApiResponse | null> {
  try {
    return (await response.json()) as RegisterApiResponse;
  } catch {
    return null;
  }
}

export async function registerUser(payload: RegisterPayload): Promise<RegisteredUser> {
  const response = await fetch(`${clientEnv.apiBaseUrl}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const body = await parseJsonSafely(response);

  if (!response.ok || !body?.success || !body.data?.user) {
    throw new Error(body?.message || DEFAULT_ERROR_MESSAGE);
  }

  return body.data.user;
}
