import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { parse } from "dotenv";

/** The only env file tests, e2e and test DB scripts read. */
export const TEST_ENV_FILE = ".env.test";

// Read (never loaded) only to learn which databases tests must not touch.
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
 * Which database a URL (or bare host) points at: the Neon endpoint ID
 * ("ep-…", same for the pooled and direct host of one branch), or the
 * lower-cased host for other providers. null if it can't be parsed.
 */
export function dbEndpoint(urlOrHost: string | undefined): string | null {
  const value = urlOrHost?.trim();
  if (!value) return null;
  try {
    const host = new URL(
      value.includes("://") ? value : `postgresql://${value}`,
    ).hostname
      .toLowerCase()
      .replace(/^([^.]+)-pooler\./, "$1.");
    if (!host) return null;
    const label = host.split(".")[0];
    return label.startsWith("ep-") ? label : host;
  } catch {
    return null;
  }
}

/**
 * Why `env` must not be used against a database, or null if it is safe:
 * DATABASE_URL (and DIRECT_URL, if set) must point at the endpoint of
 * ALLOWED_TEST_DB_HOST, and that endpoint must not be a protected (dev,
 * preview or production) one. Messages never include the URLs.
 */
export function testDatabaseProblem(
  env: Env,
  protectedEndpoints: string[],
): string | null {
  if (!env.DATABASE_URL) return "DATABASE_URL is not set in .env.test.";
  const allowed = dbEndpoint(env.ALLOWED_TEST_DB_HOST);
  if (!allowed) {
    return "ALLOWED_TEST_DB_HOST is not set in .env.test (the test branch's host).";
  }
  const blocked = new Set(
    protectedEndpoints
      .map((e) => dbEndpoint(e))
      .filter((e): e is string => e !== null),
  );
  if (blocked.has(allowed)) {
    return `ALLOWED_TEST_DB_HOST (${allowed}) is a dev, preview or production database.`;
  }
  for (const key of DB_URL_KEYS) {
    if (key === "DIRECT_URL" && !env.DIRECT_URL) continue;
    const endpoint = dbEndpoint(env[key]);
    if (!endpoint) return `${key} in .env.test is not a valid connection URL.`;
    if (blocked.has(endpoint)) {
      return `${key} points at ${endpoint}, a dev, preview or production database.`;
    }
    if (endpoint !== allowed) {
      return `${key} points at ${endpoint}, not ALLOWED_TEST_DB_HOST (${allowed}).`;
    }
  }
  return null;
}

function readEnvFile(root: string, file: string): Env | null {
  const full = path.join(root, file);
  return existsSync(full) ? parse(readFileSync(full)) : null;
}

/** Endpoints from the other env files plus PROTECTED_DB_HOSTS in .env.test. */
function protectedEndpoints(root: string, testEnv: Env) {
  const fromFiles = OTHER_ENV_FILES.flatMap((file) => {
    const env = readEnvFile(root, file);
    return env ? DB_URL_KEYS.map((key) => dbEndpoint(env[key])) : [];
  });
  const listed = (testEnv.PROTECTED_DB_HOSTS ?? "")
    .split(",")
    .map((h) => dbEndpoint(h));
  return [...fromFiles, ...listed].filter((e): e is string => e !== null);
}

const ANNOUNCED = "GROWLINKZ_TEST_DB_ANNOUNCED";

/**
 * Prints the endpoint tests will use, once per run (child processes and
 * workers inherit the flag, so they stay quiet).
 */
export function announceTestDatabase(env: Env) {
  if (process.env[ANNOUNCED]) return;
  process.env[ANNOUNCED] = "1";
  process.stdout.write(
    `Test database: Neon endpoint ${dbEndpoint(env.DATABASE_URL)} (from ${TEST_ENV_FILE})\n`,
  );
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
  const problem = testDatabaseProblem(env, protectedEndpoints(root, env));
  if (problem) {
    throw new Error(`Refusing to run against this database: ${problem}`);
  }
  return Object.fromEntries(
    Object.entries(env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
}
