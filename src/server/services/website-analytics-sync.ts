import "server-only";

import * as Sentry from "@sentry/nextjs";

import { db } from "@/server/db";
import { fetchGa4 } from "@/server/integrations/google/analytics";
import { googleConfig } from "@/server/integrations/google/config";
import { GoogleAccessError } from "@/server/integrations/google/request";
import { fetchSearch } from "@/server/integrations/google/search-console";

import {
  accessProblem,
  dayDate,
  ga4Rows,
  retentionStart,
  searchRows,
  syncRange,
} from "./website-analytics-logic";

export type SyncResult =
  | { status: "skipped"; reason: "not-connected" | "not-configured" }
  | { status: "synced" | "problem"; start: string; end: string };

/** Clients with GA4 or Search Console set: the daily job syncs each. */
export async function connectedClientIds() {
  const clients = await db.client.findMany({
    where: {
      status: { not: "OFFBOARDING" },
      OR: [
        { ga4PropertyId: { not: null } },
        { searchConsoleSite: { not: null } },
      ],
    },
    select: { id: true },
  });
  return clients.map((client) => client.id);
}

function inRange(clientId: string, start: string, end: string) {
  return { clientId, day: { gte: dayDate(start), lte: dayDate(end) } };
}

/**
 * Replaces the days start..end with what Google said. Deleting first, in the
 * same transaction, makes a repeat run (Inngest retry, manual refresh) leave
 * the same rows, and drops days Google no longer reports.
 */
async function storeGa4(
  clientId: string,
  start: string,
  end: string,
  rows: ReturnType<typeof ga4Rows>,
) {
  const where = inRange(clientId, start, end);
  await db.$transaction([
    db.siteDaily.deleteMany({ where }),
    db.siteSourceDaily.deleteMany({ where }),
    db.sitePageDaily.deleteMany({ where }),
    db.siteDaily.createMany({ data: rows.days }),
    db.siteSourceDaily.createMany({ data: rows.sources }),
    db.sitePageDaily.createMany({ data: rows.pages }),
  ]);
}

async function storeSearch(
  clientId: string,
  start: string,
  end: string,
  rows: ReturnType<typeof searchRows>,
) {
  const where = inRange(clientId, start, end);
  await db.$transaction([
    db.searchDaily.deleteMany({ where }),
    db.searchQueryDaily.deleteMany({ where }),
    db.searchDaily.createMany({ data: rows.days }),
    db.searchQueryDaily.createMany({ data: rows.queries }),
  ]);
}

/** Deletes one client's analytics, all of it or only days before `before`. */
export async function deleteAnalytics(clientId: string, before?: Date) {
  const where = before ? { clientId, day: { lt: before } } : { clientId };
  await db.$transaction([
    db.siteDaily.deleteMany({ where }),
    db.siteSourceDaily.deleteMany({ where }),
    db.sitePageDaily.deleteMany({ where }),
    db.searchDaily.deleteMany({ where }),
    db.searchQueryDaily.deleteMany({ where }),
  ]);
}

/**
 * Fetches and stores one client's GA4 and Search Console days. Google
 * refusing access is saved as the client's analytics problem (admin alert,
 * "data paused" in the portal) and sent to Sentry once; other errors throw
 * so Inngest retries.
 */
export async function syncClientAnalytics(
  clientId: string,
  now = new Date(),
): Promise<SyncResult> {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: {
      ga4PropertyId: true,
      searchConsoleSite: true,
      analyticsSyncedAt: true,
      analyticsProblem: true,
    },
  });
  if (!client?.ga4PropertyId && !client?.searchConsoleSite) {
    return { status: "skipped", reason: "not-connected" };
  }
  const config = googleConfig();
  if (!config) return { status: "skipped", reason: "not-configured" };

  const { start, end } = syncRange(now, client.analyticsSyncedAt);
  const problems: string[] = [];
  const refused = (error: unknown, api: "ga4" | "search-console") => {
    if (!(error instanceof GoogleAccessError)) throw error;
    problems.push(accessProblem(api, error.status));
  };

  if (client.ga4PropertyId) {
    try {
      const data = await fetchGa4(config, client.ga4PropertyId, start, end);
      await storeGa4(clientId, start, end, ga4Rows(clientId, data));
    } catch (error) {
      refused(error, "ga4");
    }
  }
  if (client.searchConsoleSite) {
    try {
      const data = await fetchSearch(
        config,
        client.searchConsoleSite,
        start,
        end,
      );
      await storeSearch(clientId, start, end, searchRows(clientId, data));
    } catch (error) {
      refused(error, "search-console");
    }
  }
  await deleteAnalytics(clientId, dayDate(retentionStart(now)));

  const problem = problems.join(" ") || null;
  if (problem && problem !== client.analyticsProblem) {
    Sentry.captureMessage("Google refused website analytics access", {
      level: "warning",
      tags: { clientId, action: "analytics.sync" },
      extra: { problem },
    });
  }
  await db.client.update({
    where: { id: clientId },
    data: {
      analyticsProblem: problem,
      analyticsProblemAt: problem
        ? problem === client.analyticsProblem
          ? undefined
          : now
        : null,
      // Only a full success counts: after a refusal the next run backfills.
      ...(problem ? {} : { analyticsSyncedAt: now }),
    },
  });
  return { status: problem ? "problem" : "synced", start, end };
}
