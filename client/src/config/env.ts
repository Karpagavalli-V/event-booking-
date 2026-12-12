export interface ClientEnvConfig {
  apiBaseUrl: string;
}

export function getClientEnv(): ClientEnvConfig {
  const rawBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;
  const apiBaseUrl = rawBaseUrl?.trim() || 'http://localhost:5000/api';

  return {
    apiBaseUrl,
  };
}

export const clientEnv: ClientEnvConfig = getClientEnv();
