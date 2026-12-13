import { connectDatabase, disconnectDatabase } from '../config/database';
import { seedDemoEvents } from '../services/demoSeedService';

async function runSeedEvents(): Promise<void> {
  try {
    await connectDatabase();
    const result = await seedDemoEvents();

    console.info(
      `[seed:events] Defined ${result.totalDefined} demo events: inserted ${result.insertedCount}, skipped ${result.skippedCount} existing.`,
    );
    if (result.insertedCodes.length > 0) {
      console.info(`[seed:events] Added: ${result.insertedCodes.join(', ')}`);
    }
  } finally {
    await disconnectDatabase();
  }
}

void runSeedEvents().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Demo event seeding failed.';
  console.error(`[seed:events] Error: ${message}`);
  process.exit(1);
});
