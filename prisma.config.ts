import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// test/db-command.ts sets ENV_FILE=.env.test; otherwise this is the dev DB.
config({ path: process.env.ENV_FILE ?? ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Optional so `prisma generate` (postinstall) works without a database.
    url: process.env.DATABASE_URL ?? "",
  },
});
