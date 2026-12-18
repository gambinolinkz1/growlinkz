import { lagosDay, lagosMonthStart } from "@/lib/lagos-time";
import type { Ga4Data } from "@/server/integrations/google/analytics";
import type { SearchData } from "@/server/integrations/google/search-console";

/** Data from GA4 and Search Console settles over ~3 days: fetch them again. */
const RESYNC_DAYS = 5;
const PAGES_PER_DAY = 25;
const QUERIES_PER_DAY = 50;
/** No successful sync for this long = "data paused" in the portal. */
export const STALE_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

/** "2026-12-16" ↔ the Date Prisma stores in a DATE column. */
export function dayDate(day: string) {
  return new Date(`${day}T00:00:00Z`);
}
export function dayString(date: Date) {
  return date.toISOString().slice(0, 10);
}

/** The oldest day we keep: the 1st of the month 13 months ago, in Lagos. */
export function retentionStart(now: Date) {
  return lagosDay(lagosMonthStart(now, -13));
}

/**
 * Which days a sync fetches, up to yesterday (today isn't over). The first
 * sync backfills the whole 13 months; later ones redo the last few days.
 */
export function syncRange(now: Date, syncedAt: Date | null) {
  const end = lagosDay(now, -1);
  const start = syncedAt ? lagosDay(now, -RESYNC_DAYS) : retentionStart(now);
  return { start, end };
}

function topPerDay<T extends { day: string }>(
  rows: T[],
  limit: number,
  score: (row: T) => number[],
) {
  const byDay = Map.groupBy(rows, (row) => row.day);
  return [...byDay.values()].flatMap((dayRows) =>
    dayRows
      .toSorted((a, b) => {
        const [x, y] = [score(a), score(b)];
        const i = x.findIndex((value, n) => value !== y[n]);
        return i < 0 ? 0 : y[i] - x[i];
      })
      .slice(0, limit),
  );
}

/** GA4's answer as rows for our tables, one client. */
export function ga4Rows(clientId: string, data: Ga4Data) {
  const days = new Map<
    string,
    {
      sessions: number;
      users: number;
      leadEvents: number;
      phoneClicks: number;
      whatsappClicks: number;
    }
  >();
  const dayRow = (day: string) => {
    let row = days.get(day);
    if (!row) {
      row = {
        sessions: 0,
        users: 0,
        leadEvents: 0,
        phoneClicks: 0,
        whatsappClicks: 0,
      };
      days.set(day, row);
    }
    return row;
  };
  for (const { day, sessions, users } of data.days) {
    Object.assign(dayRow(day), { sessions, users });
  }
  for (const { day, event, count } of data.events) {
    const row = dayRow(day);
    if (event === "generate_lead") row.leadEvents += count;
    if (event === "phone_click") row.phoneClicks += count;
    if (event === "whatsapp_click") row.whatsappClicks += count;
  }
  // GA4 can split one source across rows ("(not set)" vs ""): add them up.
  const sources = new Map<string, Ga4Data["sources"][number]>();
  for (const row of data.sources) {
    const key = JSON.stringify([row.day, row.channel, row.source]);
    const seen = sources.get(key);
    sources.set(
      key,
      seen ? { ...seen, sessions: seen.sessions + row.sessions } : row,
    );
  }
  return {
    days: [...days].map(([day, row]) => ({
      clientId,
      day: dayDate(day),
      ...row,
    })),
    sources: [...sources.values()].map((row) => ({
      clientId,
      ...row,
      day: dayDate(row.day),
    })),
    pages: topPerDay(data.pages, PAGES_PER_DAY, (row) => [row.views]).map(
      (row) => ({
        clientId,
        ...row,
        path: row.path.slice(0, 500),
        day: dayDate(row.day),
      }),
    ),
  };
}

/** Search Console's answer as rows for our tables, one client. */
export function searchRows(clientId: string, data: SearchData) {
  return {
    days: data.days.map((row) => ({ clientId, ...row, day: dayDate(row.day) })),
    queries: topPerDay(
      data.queries.filter((row) => row.query),
      QUERIES_PER_DAY,
      (row) => [row.clicks, row.impressions],
    ).map((row) => ({
      clientId,
      ...row,
      query: row.query.slice(0, 300),
      day: dayDate(row.day),
    })),
  };
}

export type AnalyticsApi = "ga4" | "search-console";

/** What the team sees when Google refuses: what to fix, no raw error. */
export function accessProblem(api: AnalyticsApi, status: number | undefined) {
  if (api === "ga4") {
    return status === 404
      ? "Google Analytics: property not found. Check the GA4 property ID."
      : "Google Analytics refused access. Add the service account as a Viewer on the property.";
  }
  return status === 404
    ? "Search Console: property not found. Check the site URL (https://…/ or sc-domain:…)."
    : "Search Console refused access. Add the service account as a user on the property.";
}

/** Whether the portal shows the "data paused" notice. */
export function isPaused(
  client: { analyticsProblem: string | null; analyticsSyncedAt: Date | null },
  now: Date,
) {
  if (client.analyticsProblem) return true;
  return (
    client.analyticsSyncedAt !== null &&
    now.getTime() - client.analyticsSyncedAt.getTime() > STALE_AFTER_MS
  );
}
