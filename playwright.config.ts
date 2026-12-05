import { randomInt } from "node:crypto";

import { defineConfig, devices } from "@playwright/test";

// A fresh fake client IP per run, so the per-IP rate limits on public
// endpoints (stored in the database) don't block repeated local runs.
const testIp = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry",
    extraHTTPHeaders: { "x-forwarded-for": testIp },
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: true,
  },
});
