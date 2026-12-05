import { config } from "dotenv";

import {
  announceTestDatabase,
  loadTestEnv,
  TEST_ENV_FILE,
} from "../test/env.mts";

/**
 * Loads env for prisma.config.ts and prisma/seed.ts. A test run
 * (ENV_FILE=.env.test, as test:db:* sets it, or NODE_ENV=test) reads
 * .env.test only, behind the test-database guard, and never .env.local.
 * Anything else is the dev database in .env.local.
 */
export function loadPrismaEnv() {
  const testRun =
    process.env.ENV_FILE === TEST_ENV_FILE || process.env.NODE_ENV === "test";
  if (testRun) {
    const env = loadTestEnv();
    // .env.test wins over anything already in the shell.
    Object.assign(process.env, env);
    announceTestDatabase(env);
    return;
  }
  config({ path: process.env.ENV_FILE ?? ".env.local", quiet: true });
}
