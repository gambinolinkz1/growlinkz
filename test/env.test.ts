import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { dbEndpoint, loadTestEnv, testDatabaseProblem } from "./env.mts";

const TEST = "ep-test-1.eu-central-1.aws.neon.tech";
const DEV = "ep-dev-1.eu-central-1.aws.neon.tech";
const url = (host: string) => `postgresql://u:p@${host}/neondb?sslmode=require`;
const pooled = (host: string) => url(host.replace(/^([^.]+)\./, "$1-pooler."));

describe("dbEndpoint", () => {
  it("gives one Neon endpoint ID for a branch's pooled and direct hosts", () => {
    expect(dbEndpoint(pooled(TEST))).toBe("ep-test-1");
    expect(dbEndpoint(url(TEST))).toBe("ep-test-1");
    expect(dbEndpoint(TEST)).toBe("ep-test-1");
    expect(dbEndpoint("ep-test-1-pooler.c-10.eu-central-1.aws.neon.tech")).toBe(
      "ep-test-1",
    );
  });

  it("falls back to the host for other providers", () => {
    expect(dbEndpoint("postgresql://u:p@db.example.com:5432/app")).toBe(
      "db.example.com",
    );
  });

  it("returns null for missing or broken values", () => {
    expect(dbEndpoint(undefined)).toBeNull();
    expect(dbEndpoint("  ")).toBeNull();
    expect(dbEndpoint("postgresql://")).toBeNull();
  });
});

describe("testDatabaseProblem", () => {
  const safe = {
    DATABASE_URL: pooled(TEST),
    DIRECT_URL: url(TEST),
    ALLOWED_TEST_DB_HOST: TEST,
  };

  it("accepts URLs on the allowed test host", () => {
    expect(testDatabaseProblem(safe, [DEV])).toBeNull();
  });

  it("refuses a missing DATABASE_URL or ALLOWED_TEST_DB_HOST", () => {
    expect(
      testDatabaseProblem({ ...safe, DATABASE_URL: undefined }, []),
    ).toMatch(/DATABASE_URL/);
    expect(
      testDatabaseProblem({ ...safe, ALLOWED_TEST_DB_HOST: undefined }, []),
    ).toMatch(/ALLOWED_TEST_DB_HOST/);
  });

  it("refuses the dev database, even if it is the allowed host", () => {
    expect(
      testDatabaseProblem({ ...safe, DATABASE_URL: pooled(DEV) }, [DEV]),
    ).toMatch(/dev, preview or production/);
    expect(
      testDatabaseProblem(
        {
          DATABASE_URL: url(DEV),
          ALLOWED_TEST_DB_HOST: `${DEV.split(".")[0]}-pooler.eu-central-1.aws.neon.tech`,
        },
        [DEV],
      ),
    ).toMatch(/ALLOWED_TEST_DB_HOST \(ep-dev-1\) is a dev/);
  });

  it("refuses a URL on any other host, including DIRECT_URL", () => {
    expect(
      testDatabaseProblem(
        { ...safe, DIRECT_URL: url("other.example.com") },
        [],
      ),
    ).toMatch(
      /DIRECT_URL points at other\.example\.com, not ALLOWED_TEST_DB_HOST/,
    );
  });

  it("refuses the same endpoint under a different host name", () => {
    const sameEndpoint = "ep-dev-1-pooler.c-10.eu-central-1.aws.neon.tech";
    expect(
      testDatabaseProblem(
        { DATABASE_URL: url(sameEndpoint), ALLOWED_TEST_DB_HOST: sameEndpoint },
        [DEV],
      ),
    ).toMatch(/ep-dev-1\) is a dev/);
  });

  it("names the endpoint but never the URL in the message", () => {
    const message =
      testDatabaseProblem({ ...safe, DATABASE_URL: pooled(DEV) }, [DEV]) ?? "";
    expect(message).toContain("ep-dev-1");
    expect(message).not.toContain("u:p@");
    expect(message).not.toContain(DEV);
  });
});

describe("loadTestEnv", () => {
  function project(files: Record<string, string>) {
    const root = mkdtempSync(path.join(tmpdir(), "growlinkz-env-"));
    for (const [name, body] of Object.entries(files))
      writeFileSync(path.join(root, name), body);
    return root;
  }

  it("reads .env.test only", () => {
    const root = project({
      ".env.test": `DATABASE_URL=${pooled(TEST)}\nALLOWED_TEST_DB_HOST=${TEST}\n`,
      ".env.local": `DATABASE_URL=${url(DEV)}\nGEMINI_API_KEY=from-local\n`,
    });
    const env = loadTestEnv(root);
    expect(env.DATABASE_URL).toBe(pooled(TEST));
    expect(env.GEMINI_API_KEY).toBeUndefined();
  });

  it("refuses when .env.test is missing", () => {
    expect(() =>
      loadTestEnv(project({ ".env.local": `DATABASE_URL=${url(DEV)}\n` })),
    ).toThrow(/Missing \.env\.test/);
  });

  it("refuses when .env.test points at the .env.local database", () => {
    const root = project({
      ".env.test": `DATABASE_URL=${url(DEV)}\nALLOWED_TEST_DB_HOST=${DEV}\n`,
      ".env.local": `DATABASE_URL=${pooled(DEV)}\n`,
    });
    expect(() => loadTestEnv(root)).toThrow(/Refusing to run/);
  });

  it("refuses hosts listed in PROTECTED_DB_HOSTS", () => {
    const root = project({
      ".env.test": `DATABASE_URL=${url(TEST)}\nALLOWED_TEST_DB_HOST=${TEST}\nPROTECTED_DB_HOSTS=${TEST}\n`,
    });
    expect(() => loadTestEnv(root)).toThrow(/Refusing to run/);
  });
});
