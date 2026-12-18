import { beforeEach, describe, expect, it, vi } from "vitest";

type Row = { clientId: string; day: Date; [key: string]: unknown };
type DayFilter = { gte?: Date; lte?: Date; lt?: Date };

/** An in-memory table that refuses duplicate keys, like Postgres would. */
function table(keys: string[]) {
  const rows: Row[] = [];
  const key = (row: Row) =>
    JSON.stringify(keys.map((k) => (k === "day" ? row.day.getTime() : row[k])));
  const matches = (row: Row, where: { clientId: string; day?: DayFilter }) =>
    row.clientId === where.clientId &&
    (!where.day?.gte || row.day >= where.day.gte) &&
    (!where.day?.lte || row.day <= where.day.lte) &&
    (!where.day?.lt || row.day < where.day.lt);
  return {
    rows,
    deleteMany: vi.fn(async ({ where }) => {
      const keep = rows.filter((row) => !matches(row, where));
      const count = rows.length - keep.length;
      rows.splice(0, rows.length, ...keep);
      return { count };
    }),
    createMany: vi.fn(async ({ data }: { data: Row[] }) => {
      const taken = new Set(rows.map(key));
      for (const row of data) {
        if (taken.has(key(row))) throw new Error(`duplicate ${key(row)}`);
        taken.add(key(row));
        rows.push(row);
      }
      return { count: data.length };
    }),
  };
}

const { db, fetchGa4, fetchSearch, googleConfig, Sentry } = vi.hoisted(() => ({
  db: {} as Record<string, unknown> & {
    client: {
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
  },
  fetchGa4: vi.fn(),
  fetchSearch: vi.fn(),
  googleConfig: vi.fn(),
  Sentry: { captureMessage: vi.fn() },
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@sentry/nextjs", () => Sentry);
vi.mock("@/server/integrations/google/analytics", () => ({ fetchGa4 }));
vi.mock("@/server/integrations/google/search-console", () => ({ fetchSearch }));
vi.mock("@/server/integrations/google/config", () => ({ googleConfig }));

import { GoogleAccessError } from "@/server/integrations/google/request";

import { syncClientAnalytics } from "./website-analytics-sync";

const NOW = new Date("2026-12-17T10:00:00Z");
let client: Record<string, unknown>;
let tables: Record<string, ReturnType<typeof table>>;

const ga4 = {
  days: [
    { day: "2026-12-15", sessions: 30, users: 20 },
    { day: "2026-12-16", sessions: 40, users: 31 },
  ],
  sources: [
    {
      day: "2026-12-16",
      channel: "Organic Search",
      source: "google",
      sessions: 25,
    },
  ],
  pages: [{ day: "2026-12-16", path: "/", views: 50 }],
  events: [{ day: "2026-12-16", event: "whatsapp_click", count: 3 }],
};
const search = {
  days: [{ day: "2026-12-16", clicks: 4, impressions: 120 }],
  queries: [
    {
      day: "2026-12-16",
      query: "logo lagos",
      clicks: 2,
      impressions: 40,
      position: 5.5,
    },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
  tables = {
    siteDaily: table(["clientId", "day"]),
    siteSourceDaily: table(["clientId", "day", "channel", "source"]),
    sitePageDaily: table(["clientId", "day", "path"]),
    searchDaily: table(["clientId", "day"]),
    searchQueryDaily: table(["clientId", "day", "query"]),
  };
  client = {
    ga4PropertyId: "123",
    searchConsoleSite: "sc-domain:example.com",
    analyticsSyncedAt: new Date("2026-12-16T03:00:00Z"),
    analyticsProblem: null,
  };
  Object.assign(db, tables, {
    $transaction: vi.fn((work: Promise<unknown>[]) => Promise.all(work)),
    client: {
      findUnique: vi.fn(async () => client),
      update: vi.fn(async ({ data }) => Object.assign(client, data)),
    },
  });
  googleConfig.mockReturnValue({ email: "sa@x", privateKey: "k" });
  fetchGa4.mockResolvedValue(ga4);
  fetchSearch.mockResolvedValue(search);
});

describe("syncClientAnalytics", () => {
  it("stores GA4 and Search Console days with key events", async () => {
    const result = await syncClientAnalytics("client_a", NOW);
    expect(result).toEqual({
      status: "synced",
      start: "2026-12-12",
      end: "2026-12-16",
    });
    expect(tables.siteDaily.rows).toContainEqual(
      expect.objectContaining({
        sessions: 40,
        whatsappClicks: 3,
        leadEvents: 0,
      }),
    );
    expect(tables.searchQueryDaily.rows).toHaveLength(1);
    expect(client.analyticsSyncedAt).toEqual(NOW);
  });

  it("is idempotent: running twice leaves the same rows", async () => {
    await syncClientAnalytics("client_a", NOW);
    const first = Object.fromEntries(
      Object.entries(tables).map(([name, t]) => [
        name,
        structuredClone(t.rows),
      ]),
    );
    await syncClientAnalytics("client_a", NOW);
    for (const [name, t] of Object.entries(tables)) {
      expect(t.rows, name).toEqual(first[name]);
    }
  });

  it("only replaces its own client's days in range", async () => {
    const other = {
      clientId: "client_b",
      day: new Date("2026-12-16T00:00:00Z"),
      sessions: 9,
    };
    const older = {
      clientId: "client_a",
      day: new Date("2026-12-01T00:00:00Z"),
      sessions: 7,
    };
    tables.siteDaily.rows.push(other, older);
    await syncClientAnalytics("client_a", NOW);
    expect(tables.siteDaily.rows).toContainEqual(other);
    expect(tables.siteDaily.rows).toContainEqual(older);
  });

  it("backfills 13 months on the first sync and drops older days", async () => {
    client.analyticsSyncedAt = null;
    const ancient = {
      clientId: "client_a",
      day: new Date("2025-10-31T00:00:00Z"),
      sessions: 1,
    };
    const kept = {
      clientId: "client_a",
      day: new Date("2025-11-01T00:00:00Z"),
      sessions: 1,
    };
    tables.siteDaily.rows.push(ancient, kept);
    const result = await syncClientAnalytics("client_a", NOW);
    expect(result).toMatchObject({ start: "2025-11-01", end: "2026-12-16" });
    expect(fetchGa4).toHaveBeenCalledWith(
      expect.anything(),
      "123",
      "2025-11-01",
      "2026-12-16",
    );
    expect(tables.siteDaily.rows).not.toContainEqual(ancient);
    // Inside the backfill range: replaced by what Google said.
    expect(tables.siteDaily.rows).not.toContainEqual(kept);
  });

  it("prunes days older than 13 months on a daily sync", async () => {
    const ancient = {
      clientId: "client_a",
      day: new Date("2025-10-31T00:00:00Z"),
    };
    const kept = {
      clientId: "client_a",
      day: new Date("2025-11-01T00:00:00Z"),
    };
    tables.searchQueryDaily.rows.push(ancient, kept);
    await syncClientAnalytics("client_a", NOW);
    expect(tables.searchQueryDaily.rows).not.toContainEqual(ancient);
    expect(tables.searchQueryDaily.rows).toContainEqual(kept);
  });

  it("saves a permission error as the problem, alerts Sentry once, keeps other data", async () => {
    fetchGa4.mockRejectedValue(new GoogleAccessError("ga4", 403));
    const result = await syncClientAnalytics("client_a", NOW);
    expect(result.status).toBe("problem");
    expect(client.analyticsProblem).toMatch(/Google Analytics refused access/);
    expect(client.analyticsProblemAt).toEqual(NOW);
    // Not a full success, so the next run fetches the backfill range again.
    expect(client.analyticsSyncedAt).toEqual(new Date("2026-12-16T03:00:00Z"));
    expect(tables.searchDaily.rows).toHaveLength(1);
    expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(Sentry.captureMessage.mock.calls)).not.toContain(
      "privateKey",
    );

    await syncClientAnalytics("client_a", NOW);
    expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
  });

  it("clears the problem after a good sync", async () => {
    client.analyticsProblem = "old";
    client.analyticsProblemAt = NOW;
    await syncClientAnalytics("client_a", NOW);
    expect(client.analyticsProblem).toBeNull();
    expect(client.analyticsProblemAt).toBeNull();
  });

  it("throws other errors so Inngest retries, without touching stored days", async () => {
    tables.siteDaily.rows.push({
      clientId: "client_a",
      day: new Date("2026-12-16T00:00:00Z"),
    });
    fetchGa4.mockRejectedValue(new Error("timeout"));
    await expect(syncClientAnalytics("client_a", NOW)).rejects.toThrow(
      "timeout",
    );
    expect(tables.siteDaily.rows).toHaveLength(1);
    expect(db.client.update).not.toHaveBeenCalled();
  });

  it("skips clients without a connection or when the account isn't set", async () => {
    client.ga4PropertyId = null;
    client.searchConsoleSite = null;
    expect(await syncClientAnalytics("client_a", NOW)).toEqual({
      status: "skipped",
      reason: "not-connected",
    });
    client.ga4PropertyId = "123";
    googleConfig.mockReturnValue(null);
    expect(await syncClientAnalytics("client_a", NOW)).toMatchObject({
      reason: "not-configured",
    });
    expect(fetchGa4).not.toHaveBeenCalled();
  });
});
