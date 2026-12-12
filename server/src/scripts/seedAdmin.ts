import { connectDatabase, disconnectDatabase } from '../config/database';
import { bootstrapInitialAdmin } from '../services/adminBootstrapService';

async function runSeedAdmin(): Promise<void> {
  try {
    await connectDatabase();
    const result = await bootstrapInitialAdmin(process.env);

    if (result.created) {
      console.info(`[seed:admin] Created initial admin user: ${result.user.email}`);
    } else {
      console.info(`[seed:admin] Skipped: ${result.reason} (${result.user.email})`);
    }
  } finally {
    await disconnectDatabase();
  }
}

void runSeedAdmin().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Admin bootstrap failed.';
  console.error(`[seed:admin] Error: ${message}`);
  process.exit(1);
});
