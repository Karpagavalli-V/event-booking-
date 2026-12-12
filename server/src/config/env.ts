import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import type { SignOptions } from 'jsonwebtoken';

export type NodeEnvironment = 'development' | 'test' | 'production';

export interface EnvConfig {
  nodeEnv: NodeEnvironment;
  port: number;
  mongodbUri: string | undefined;
  clientUrl: string;
}

export interface JwtConfig {
  secret: string;
  expiresIn: NonNullable<SignOptions['expiresIn']>;
}

const VALID_NODE_ENVS: readonly NodeEnvironment[] = ['development', 'test', 'production'];

function loadDotEnvFiles(): void {
  const candidatePaths = [
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../../../.env'),
  ];

  for (const envPath of candidatePaths) {
    if (fs.existsSync(envPath)) {
      dotenv.config({ path: envPath, override: false });
    }
  }
}

function parseNodeEnv(rawValue: string | undefined): NodeEnvironment {
  const value = (rawValue ?? 'development').trim();
  if ((VALID_NODE_ENVS as readonly string[]).includes(value)) {
    return value as NodeEnvironment;
  }
  throw new Error(`Invalid NODE_ENV "${value}". Expected one of: ${VALID_NODE_ENVS.join(', ')}`);
}

function parsePort(rawValue: string | undefined): number {
  if (rawValue === undefined || rawValue.trim() === '') {
    return 5000;
  }
  const parsed = Number(rawValue);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Invalid PORT "${rawValue}". Expected an integer between 1 and 65535.`);
  }
  return parsed;
}

export function buildEnvConfig(source: NodeJS.ProcessEnv = process.env): EnvConfig {
  const mongodbUri = source.MONGODB_URI?.trim() || undefined;
  const clientUrl = source.CLIENT_URL?.trim() || 'http://localhost:5173';

  return {
    nodeEnv: parseNodeEnv(source.NODE_ENV),
    port: parsePort(source.PORT),
    mongodbUri,
    clientUrl,
  };
}

export function getJwtConfig(source: NodeJS.ProcessEnv = process.env): JwtConfig {
  const secret = source.JWT_SECRET?.trim();
  if (!secret) {
    throw new Error('JWT_SECRET is required in environment variables.');
  }

  const rawExpiresIn = source.JWT_EXPIRES_IN?.trim() || '1d';
  return {
    secret,
    expiresIn: rawExpiresIn as NonNullable<SignOptions['expiresIn']>,
  };
}

export function validateStartupEnv(
  source: NodeJS.ProcessEnv = process.env,
): { env: EnvConfig; jwt: JwtConfig } {
  const config = buildEnvConfig(source);
  if (!config.mongodbUri) {
    throw new Error('MONGODB_URI is required to start the server.');
  }
  const jwt = getJwtConfig(source);
  return { env: config, jwt };
}

loadDotEnvFiles();

export const env: EnvConfig = buildEnvConfig(process.env);
