import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "dotenv";

/** The only env file tests, e2e and test DB scripts read. */
export const TEST_ENV_FILE = ".env.test";

// Read (never loaded) only to learn which database hosts tests must not touch.
const OTHER_ENV_FILES = [
  ".env",
  ".env.local",
  ".env.development",
  ".env.development.local",
  ".env.production",
  ".env.production.local",
];

const DB_URL_KEYS = ["DATABASE_URL", "DIRECT_URL"] as const;

type Env = Record<string, string | undefined>;

/**
 * The database host of a connection URL, lower-cased, with Neon's
 * "-pooler" suffix removed so the pooled and direct URLs of one branch
 * compare equal. null if the URL can't be parsed.
 */
export function dbHost(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).hostname
      .toLowerCase()
      .replace(/^([^.]+)-pooler\./, "$1.");
  } catch {
    return null;
  }
}

/**
 * Why `env` must not be used against a database, or null if it is safe:
 * DATABASE_URL (and DIRECT_URL, if set) must point at ALLOWED_TEST_DB_HOST,
 * and that host must not be one of the protected (dev, preview, production)
 * hosts. Messages never include the URLs themselves.
 */
export function testDatabaseProblem(
  env: Env,
  protectedHosts: string[],
): string | null {
  if (!env.DATABASE_URL) return "DATABASE_URL is not set in .env.test.";
  const allowed = dbHost(`postgresql://${env.ALLOWED_TEST_DB_HOST ?? ""}`);
  if (!env.ALLOWED_TEST_DB_HOST || !allowed) {
    return "ALLOWED_TEST_DB_HOST is not set in .env.test (the test branch's host).";
  }
  const blocked = new Set(
    protectedHosts.map((h) => dbHost(`postgresql://${h}`) ?? h),
  );
  if (blocked.has(allowed)) {
    return "ALLOWED_TEST_DB_HOST is a dev, preview or production database.";
  }
  for (const key of DB_URL_KEYS) {
    if (key === "DIRECT_URL" && !env.DIRECT_URL) continue;
    const host = dbHost(env[key]);
    if (!host) return `${key} in .env.test is not a valid connection URL.`;
    if (blocked.has(host))
      return `${key} points at a dev, preview or production database.`;
    if (host !== allowed)
      return `${key} does not point at ALLOWED_TEST_DB_HOST.`;
  }
  return null;
}

function readEnvFile(root: string, file: string): Env | null {
  const full = path.join(root, file);
  return existsSync(full) ? parse(readFileSync(full)) : null;
}

/** Hosts from the other env files plus PROTECTED_DB_HOSTS in .env.test. */
function protectedHosts(root: string, testEnv: Env) {
  const fromFiles = OTHER_ENV_FILES.flatMap((file) => {
    const env = readEnvFile(root, file);
    return env ? DB_URL_KEYS.map((key) => dbHost(env[key])) : [];
  });
  const listed = (testEnv.PROTECTED_DB_HOSTS ?? "")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  return [...fromFiles.filter((h): h is string => h !== null), ...listed];
}

/**
 * Reads .env.test (never .env.local) and refuses to go on unless it points
 * at the test database. Returns the variables; callers decide where to put
 * them (Vitest test.env, Playwright webServer env, child processes).
 */
export function loadTestEnv(root = process.cwd()): Record<string, string> {
  const env = readEnvFile(root, TEST_ENV_FILE);
  if (!env) {
    throw new Error(
      `Missing ${TEST_ENV_FILE}. Copy .env.test.example and fill it in.`,
    );
  }
  const problem = testDatabaseProblem(env, protectedHosts(root, env));
  if (problem) {
    throw new Error(`Refusing to run against this database: ${problem}`);
  }
  return Object.fromEntries(
    Object.entries(env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
}
