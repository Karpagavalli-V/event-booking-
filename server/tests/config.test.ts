import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/database';
import { buildEnvConfig, env, validateStartupEnv } from '../src/config/env';

describe('Environment and Database Configuration', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });
  it('uses sensible defaults when optional env variables are omitted', () => {
    const config = buildEnvConfig({});

    expect(config).toEqual({
      nodeEnv: 'development',
      port: 5000,
      mongodbUri: undefined,
      clientUrl: 'http://localhost:5173',
    });
  });

  it('parses valid custom environment variables', () => {
    const config = buildEnvConfig({
      NODE_ENV: 'production',
      PORT: '8080',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/events',
      CLIENT_URL: 'https://events.example.com',
    });

    expect(config).toEqual({
      nodeEnv: 'production',
      port: 8080,
      mongodbUri: 'mongodb+srv://user:pass@cluster.mongodb.net/events',
      clientUrl: 'https://events.example.com',
    });
  });

  it('throws on invalid NODE_ENV or PORT', () => {
    expect(() => buildEnvConfig({ NODE_ENV: 'staging' })).toThrow('Invalid NODE_ENV');
    expect(() => buildEnvConfig({ PORT: 'not-a-number' })).toThrow('Invalid PORT');
    expect(() => buildEnvConfig({ PORT: '70000' })).toThrow('Invalid PORT');
  });

  it('throws a clear error when connectDatabase is called without MONGODB_URI', async () => {
    const originalMongoUri = env.mongodbUri;
    const connectSpy = jest.spyOn(mongoose, 'connect');
    env.mongodbUri = undefined;

    try {
      await expect(connectDatabase(undefined)).rejects.toThrow(
        'MONGODB_URI is required to connect to MongoDB.',
      );
      expect(connectSpy).not.toHaveBeenCalled();
    } finally {
      env.mongodbUri = originalMongoUri;
    }
  });

  it('delegates connection to mongoose.connect when MONGODB_URI is provided', async () => {
    const connectSpy = jest
      .spyOn(mongoose, 'connect')
      .mockResolvedValueOnce(mongoose);

    const uri = 'mongodb+srv://demo:secret@cluster.mongodb.net/event_booking';
    const result = await connectDatabase(uri);

    expect(connectSpy).toHaveBeenCalledWith(uri);
    expect(result).toBe(mongoose);
  });

  it('validateStartupEnv fails eagerly when JWT_SECRET or MONGODB_URI is missing', () => {
    expect(() => validateStartupEnv({})).toThrow(/MONGODB_URI/i);
    expect(() =>
      validateStartupEnv({
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/events',
      }),
    ).toThrow(/JWT_SECRET/i);
    expect(() =>
      validateStartupEnv({
        MONGODB_URI: 'mongodb+srv://user:pass@cluster.mongodb.net/events',
        JWT_SECRET: 'strong-secret-at-least-32-chars-long',
      }),
    ).not.toThrow();
  });
});
