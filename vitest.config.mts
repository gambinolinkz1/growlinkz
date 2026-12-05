import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

import { announceTestDatabase, loadTestEnv } from "./test/env.mts";

// .env.test only (never .env.local); throws unless it points at the test DB.
const testEnv = loadTestEnv();
announceTestDatabase(testEnv);

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.ts"],
    env: testEnv,
  },
});
