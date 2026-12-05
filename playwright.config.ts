import { randomInt } from "node:crypto";

import { defineConfig, devices } from "@playwright/test";

import { announceTestDatabase, loadTestEnv } from "./test/env.mts";

// .env.test only (never .env.local); throws unless it points at the test DB.
const testEnv = loadTestEnv();
Object.assign(process.env, testEnv);
announceTestDatabase(testEnv);

const PORT = 3100;

// A fresh fake client IP per run, so the per-IP rate limits on public
// endpoints (stored in the database) don't block repeated local runs.
const testIp = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "on-first-retry",
    extraHTTPHeaders: { "x-forwarded-for": testIp },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // A production build of its own, never a running dev server (which uses
  // the dev database). NODE_ENV=test makes Next.js load .env.test and skip
  // .env.local.
  webServer: {
    command: `pnpm exec next build && pnpm exec next start -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 600_000,
    env: { ...testEnv, NODE_ENV: "test" },
  },
});
