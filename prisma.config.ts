import { defineConfig } from "prisma/config";
import { loadPrismaEnv } from "./prisma/load-env";

loadPrismaEnv();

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
