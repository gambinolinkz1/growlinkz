/**
 * Prisma step of `pnpm build`. Always generates the client. Applies
 * migrations only on Vercel production builds (VERCEL_ENV=production), so
 * previews and local builds never change a database.
 */
import { spawnSync } from "node:child_process";

function prisma(...args) {
  const result = spawnSync("pnpm", ["exec", "prisma", ...args], {
    stdio: "inherit",
  });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

prisma("generate");
if (process.env.VERCEL_ENV === "production") {
  console.log("VERCEL_ENV=production: applying migrations.");
  prisma("migrate", "deploy");
} else {
  console.log(
    `Skipping prisma migrate deploy (VERCEL_ENV=${process.env.VERCEL_ENV ?? "unset"}).`,
  );
}
