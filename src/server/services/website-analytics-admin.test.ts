import { beforeEach, describe, expect, it, vi } from "vitest";

const tables = [
  "siteDaily",
  "siteSourceDaily",
  "sitePageDaily",
  "searchDaily",
  "searchQueryDaily",
] as const;
const { db, inngest, requireAdminClient, checkGa4, checkSearch, googleConfig } =
  vi.hoisted(() => ({
    db: {
      $transaction: vi.fn(),
      client: { findUnique: vi.fn(), update: vi.fn() },
      auditLog: { create: vi.fn() },
      rateLimitEvent: { count: vi.fn(), create: vi.fn() },
      siteDaily: { deleteMany: vi.fn(), aggregate: vi.fn(), findMany: vi.fn() },
      siteSourceDaily: { deleteMany: vi.fn(), groupBy: vi.fn() },
      sitePageDaily: { deleteMany: vi.fn(), groupBy: vi.fn() },
      searchDaily: {
        deleteMany: vi.fn(),
        aggregate: vi.fn(),
        findMany: vi.fn(),
      },
      searchQueryDaily: { deleteMany: vi.fn(), groupBy: vi.fn() },
    },
    inngest: { send: vi.fn() },
    requireAdminClient: vi.fn(),
    checkGa4: vi.fn(),
    checkSearch: vi.fn(),
    googleConfig: vi.fn(),
  }));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/inngest/client", () => ({ inngest }));
vi.mock("@/server/access", () => ({ requireAdminClient }));
vi.mock("@sentry/nextjs", () => ({
  captureException: vi.fn(),
  captureMessage: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/integrations/google/analytics", () => ({ checkGa4 }));
vi.mock("@/server/integrations/google/search-console", () => ({ checkSearch }));
vi.mock("@/server/integrations/google/config", () => ({
  googleConfig,
  serviceAccountEmail: () => "sa@x.iam.gserviceaccount.com",
}));

import {
  refreshAnalytics,
  saveAnalyticsSettings,
  testAnalytics,
} from "@/app/_actions/analytics-admin";
import { ForbiddenError } from "@/server/errors";
import { GoogleAccessError } from "@/server/integrations/google/request";

import { getWebsiteAnalytics } from "./website-analytics";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

let saved: Record<string, unknown>;
beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((work: unknown[]) => Promise.all(work));
  saved = { ga4PropertyId: "111111", searchConsoleSite: null };
  db.client.findUnique.mockImplementation(async () => saved);
  // Only client_a's manager is signed in.
  requireAdminClient.mockImplementation(async (clientId: string) => {
    if (clientId !== "client_a") throw new ForbiddenError();
    return { id: "user_m", agencyRole: "MANAGER" };
  });
  googleConfig.mockReturnValue({ email: "sa@x", privateKey: "k" });
  db.rateLimitEvent.count.mockResolvedValue(0);
});

describe("access", () => {
  it("refuses every analytics action for someone else's client", async () => {
    for (const action of [
      saveAnalyticsSettings,
      testAnalytics,
      refreshAnalytics,
    ]) {
      const state = await action(
        null,
        form({
          clientId: "client_b",
          ga4PropertyId: "222222",
          searchConsoleSite: "",
        }),
      );
      expect(state).toEqual({ ok: false, message: "You can’t do that." });
    }
    expect(db.client.update).not.toHaveBeenCalled();
    expect(checkGa4).not.toHaveBeenCalled();
    expect(inngest.send).not.toHaveBeenCalled();
    expect(db.rateLimitEvent.create).not.toHaveBeenCalled();
  });

  it("scopes every portal query to the client", async () => {
    saved = {
      ga4PropertyId: "1",
      searchConsoleSite: "sc-domain:a.ng",
      analyticsSyncedAt: new Date(),
      analyticsProblem: null,
    };
    db.siteDaily.aggregate.mockResolvedValue({
      _max: { day: new Date("2026-12-16") },
    });
    db.searchDaily.aggregate.mockResolvedValue({ _max: { day: null } });
    for (const fn of [
      db.siteDaily.findMany,
      db.searchDaily.findMany,
      db.siteSourceDaily.groupBy,
      db.sitePageDaily.groupBy,
      db.searchQueryDaily.groupBy,
    ]) {
      fn.mockResolvedValue([]);
    }
    const data = await getWebsiteAnalytics("client_a");
    expect(data.state).toBe("ready");
    const calls = [
      db.siteDaily.aggregate,
      db.searchDaily.aggregate,
      db.siteDaily.findMany,
      db.searchDaily.findMany,
      db.siteSourceDaily.groupBy,
      db.sitePageDaily.groupBy,
      db.searchQueryDaily.groupBy,
    ].flatMap((fn) => fn.mock.calls);
    expect(calls.length).toBeGreaterThan(6);
    for (const [args] of calls) expect(args.where.clientId).toBe("client_a");
  });

  it("shows not-connected without any numbers", async () => {
    saved = { ga4PropertyId: null, searchConsoleSite: null };
    expect(await getWebsiteAnalytics("client_a")).toEqual({
      state: "not-connected",
    });
    expect(db.siteDaily.aggregate).not.toHaveBeenCalled();
  });
});

describe("saving the connection", () => {
  it("clears the old site's days, resets the sync and queues a backfill", async () => {
    const state = await saveAnalyticsSettings(
      null,
      form({
        clientId: "client_a",
        ga4PropertyId: "222222",
        searchConsoleSite: "",
      }),
    );
    expect(state.ok).toBe(true);
    for (const name of tables) {
      expect(db[name].deleteMany).toHaveBeenCalledWith({
        where: { clientId: "client_a" },
      });
    }
    expect(db.client.update).toHaveBeenCalledWith({
      where: { id: "client_a" },
      data: expect.objectContaining({
        ga4PropertyId: "222222",
        analyticsSyncedAt: null,
      }),
    });
    expect(inngest.send).toHaveBeenCalledWith({
      name: "analytics/client.sync",
      data: { clientId: "client_a" },
    });
  });

  it("does nothing when nothing changed", async () => {
    await saveAnalyticsSettings(
      null,
      form({
        clientId: "client_a",
        ga4PropertyId: "111111",
        searchConsoleSite: "",
      }),
    );
    expect(db.siteDaily.deleteMany).not.toHaveBeenCalled();
    expect(inngest.send).not.toHaveBeenCalled();
  });
});

describe("test connection", () => {
  it("says connected when Google answers", async () => {
    const state = await testAnalytics(null, form({ clientId: "client_a" }));
    expect(state).toEqual({
      ok: true,
      message: "Google Analytics: connected.",
    });
  });

  it("says what to fix when Google refuses", async () => {
    checkGa4.mockRejectedValue(new GoogleAccessError("ga4", 403));
    const state = await testAnalytics(null, form({ clientId: "client_a" }));
    expect(state.ok).toBe(false);
    expect(state.message).toMatch(/Viewer/);
  });

  it("says when the service account isn't set", async () => {
    googleConfig.mockReturnValue(null);
    const state = await testAnalytics(null, form({ clientId: "client_a" }));
    expect(state.message).toMatch(/GOOGLE_SA_EMAIL/);
  });
});

describe("refresh now", () => {
  it("queues a sync, at most 4 an hour per client", async () => {
    expect(
      (await refreshAnalytics(null, form({ clientId: "client_a" }))).ok,
    ).toBe(true);
    expect(db.rateLimitEvent.count).toHaveBeenCalledWith({
      where: expect.objectContaining({
        bucket: "analytics.refresh",
        ipHash: "client:client_a",
      }),
    });
    expect(inngest.send).toHaveBeenCalledTimes(1);

    db.rateLimitEvent.count.mockResolvedValue(4);
    const state = await refreshAnalytics(null, form({ clientId: "client_a" }));
    expect(state.ok).toBe(false);
    expect(inngest.send).toHaveBeenCalledTimes(1);
  });
});
