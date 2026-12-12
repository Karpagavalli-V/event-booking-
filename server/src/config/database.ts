import mongoose from 'mongoose';
import { env } from './env';

export type DatabaseStatus = 'disconnected' | 'connected' | 'connecting' | 'disconnecting';

const READY_STATE_MAP: Record<number, DatabaseStatus> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

export function getDatabaseStatus(): DatabaseStatus {
  return READY_STATE_MAP[mongoose.connection.readyState] ?? 'disconnected';
}

export async function connectDatabase(uri: string | undefined = env.mongodbUri): Promise<typeof mongoose> {
  const connectionUri = uri?.trim();

  if (!connectionUri) {
    throw new Error('MONGODB_URI is required to connect to MongoDB.');
  }

  const connection = await mongoose.connect(connectionUri);
  return connection;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
