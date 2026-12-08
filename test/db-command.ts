/**
 * Runs a Prisma command against the test database only:
 *   tsx test/db-command.ts migrate | seed | reset
 * Loads .env.test (never .env.local) and refuses to run unless it points at
 * ALLOWED_TEST_DB_HOST. "reset" wipes and re-seeds the test branch.
 */
import { spawnSync } from "node:child_process";

import { announceTestDatabase, loadTestEnv, TEST_ENV_FILE } from "./env.mts";

const COMMANDS: Record<string, string[][]> = {
  migrate: [["prisma", "migrate", "deploy"]],
  seed: [["tsx", "prisma/seed.ts"]],
  reset: [
    ["prisma", "migrate", "reset", "--force"],
    ["tsx", "prisma/seed.ts"],
  ],
};

const name = process.argv[2] ?? "";
const steps = COMMANDS[name];
if (!steps) {
  process.stderr.write(
    `Usage: tsx test/db-command.ts ${Object.keys(COMMANDS).join(" | ")}\n`,
  );
  process.exit(1);
}

// Throws before anything runs if .env.test is missing or unsafe.
const testEnv = loadTestEnv();
announceTestDatabase(testEnv);
// ENV_FILE tells prisma.config.ts and prisma/seed.ts which file to read.
const env = { ...process.env, ...testEnv, ENV_FILE: TEST_ENV_FILE };

for (const [command, ...args] of steps) {
  const result = spawnSync("pnpm", ["exec", command, ...args], {
    env,
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
