import type { Server } from 'node:http';
import app from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import { env, validateStartupEnv } from './config/env';

let httpServer: Server | null = null;

async function startServer(): Promise<void> {
  try {
    validateStartupEnv(process.env);
    const connection = await connectDatabase();
    console.info(
      `[database] Connected to MongoDB (${connection.connection.name || 'default'})`,
    );

    httpServer = app.listen(env.port, () => {
      console.info(`[server] API listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('[server] Startup failed:', error);
    process.exit(1);
  }
}

async function shutdown(signal: string): Promise<void> {
  console.info(`[server] Received ${signal}. Shutting down gracefully...`);

  if (httpServer) {
    await new Promise<void>((resolve, reject) => {
      httpServer?.close((err) => {
        if (err) {
          reject(err);
          return;
        }
        resolve();
      });
    });
  }

  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => {
  void shutdown('SIGINT');
});

process.on('SIGTERM', () => {
  void shutdown('SIGTERM');
});

void startServer();
