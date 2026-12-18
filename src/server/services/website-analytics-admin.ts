import "server-only";

import { inngest } from "@/inngest/client";
import { lagosDay } from "@/lib/lagos-time";
import type { AnalyticsConnectionInput } from "@/lib/validation/analytics";
import { db } from "@/server/db";
import { NotFoundError, ServiceUnavailableError } from "@/server/errors";
import { checkGa4 } from "@/server/integrations/google/analytics";
import {
  googleConfig,
  serviceAccountEmail,
} from "@/server/integrations/google/config";
import { GoogleAccessError } from "@/server/integrations/google/request";
import { checkSearch } from "@/server/integrations/google/search-console";

import { consumeRateLimit } from "./rate-limit-logic";
import { accessProblem } from "./website-analytics-logic";
import { deleteAnalytics } from "./website-analytics-sync";

export const ANALYTICS_SYNC_EVENT = "analytics/client.sync";

/** What admin's Connections card shows. */
export async function analyticsConnection(clientId: string) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: {
      ga4PropertyId: true,
      searchConsoleSite: true,
      analyticsSyncedAt: true,
      analyticsProblem: true,
      analyticsProblemAt: true,
    },
  });
  if (!client) throw new NotFoundError();
  return {
    ...client,
    serviceAccount: serviceAccountEmail(),
    accountReady: googleConfig() !== null,
  };
}

async function queueSync(clientId: string) {
  await inngest.send({ name: ANALYTICS_SYNC_EVENT, data: { clientId } });
}

/**
 * Saves the GA4 property and Search Console site. A changed property means
 * the stored days belong to another site: they go, and the next sync backfills.
 */
export async function saveAnalyticsConnection(
  actorUserId: string,
  input: AnalyticsConnectionInput,
) {
  const { clientId, ga4PropertyId, searchConsoleSite } = input;
  const before = await db.client.findUnique({
    where: { id: clientId },
    select: { ga4PropertyId: true, searchConsoleSite: true },
  });
  if (!before) throw new NotFoundError();
  const changed =
    before.ga4PropertyId !== ga4PropertyId ||
    before.searchConsoleSite !== searchConsoleSite;
  if (!changed) return;
  await deleteAnalytics(clientId);
  await db.$transaction([
    db.client.update({
      where: { id: clientId },
      data: {
        ga4PropertyId,
        searchConsoleSite,
        analyticsSyncedAt: null,
        analyticsProblem: null,
        analyticsProblemAt: null,
      },
    }),
    db.auditLog.create({
      data: {
        actorUserId,
        clientId,
        action: "client.analytics-connection",
        detail: { ga4PropertyId, searchConsoleSite },
      },
    }),
  ]);
  if (ga4PropertyId || searchConsoleSite) await queueSync(clientId);
}

export type CheckResult = { ok: boolean; message: string };

async function check(
  api: "ga4" | "search-console",
  run: () => Promise<void>,
): Promise<CheckResult> {
  const name = api === "ga4" ? "Google Analytics" : "Search Console";
  try {
    await run();
    return { ok: true, message: `${name}: connected.` };
  } catch (error) {
    if (error instanceof GoogleAccessError) {
      return { ok: false, message: accessProblem(api, error.status) };
    }
    return {
      ok: false,
      message: `${name}: Google didn’t answer. Try again in a minute.`,
    };
  }
}

/** Asks Google for one tiny report from each saved property. */
export async function testAnalyticsConnection(
  clientId: string,
  now = new Date(),
) {
  const config = googleConfig();
  if (!config) {
    throw new ServiceUnavailableError(
      "The Google service account isn’t set up on the server yet (GOOGLE_SA_EMAIL, GOOGLE_SA_KEY).",
    );
  }
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: { ga4PropertyId: true, searchConsoleSite: true },
  });
  if (!client) throw new NotFoundError();
  const { ga4PropertyId, searchConsoleSite } = client;
  const results: CheckResult[] = [];
  if (ga4PropertyId) {
    results.push(await check("ga4", () => checkGa4(config, ga4PropertyId)));
  }
  if (searchConsoleSite) {
    results.push(
      await check("search-console", () =>
        checkSearch(
          config,
          searchConsoleSite,
          lagosDay(now, -8),
          lagosDay(now, -1),
        ),
      ),
    );
  }
  if (!results.length) {
    return {
      ok: false,
      message: "Save a GA4 property or Search Console site first.",
    };
  }
  return {
    ok: results.every((result) => result.ok),
    message: results.map((result) => result.message).join(" "),
  };
}

/** Queues a sync now. A few per hour per client: each one calls Google. */
export async function requestAnalyticsRefresh(
  clientId: string,
  now = new Date(),
) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: { ga4PropertyId: true, searchConsoleSite: true },
  });
  if (!client) throw new NotFoundError();
  if (!client.ga4PropertyId && !client.searchConsoleSite) {
    throw new ServiceUnavailableError(
      "Save a GA4 property or Search Console site first.",
    );
  }
  await consumeRateLimit(db, "analytics.refresh", `client:${clientId}`, now);
  await queueSync(clientId);
}
