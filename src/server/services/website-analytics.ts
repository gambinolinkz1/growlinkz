import "server-only";

import { db } from "@/server/db";

import { dayDate, dayString, isPaused } from "./website-analytics-logic";
import {
  comparePeriods,
  dailySeries,
  sum,
  topWithOther,
  type Period,
} from "./website-report-logic";

const CHANNELS_SHOWN = 6;
const PAGES_SHOWN = 8;
const QUERIES_SHOWN = 10;

function range(clientId: string, period: Period) {
  return {
    clientId,
    day: { gte: dayDate(period.start), lte: dayDate(period.end) },
  };
}

async function lastDay(clientId: string) {
  const [site, search] = await Promise.all([
    db.siteDaily.aggregate({ where: { clientId }, _max: { day: true } }),
    db.searchDaily.aggregate({ where: { clientId }, _max: { day: true } }),
  ]);
  const days = [site._max.day, search._max.day].filter((day) => day !== null);
  return days.length
    ? dayString(new Date(Math.max(...days.map(Number))))
    : null;
}

async function trafficFor(clientId: string, current: Period, previous: Period) {
  const [days, channels, pages] = await Promise.all([
    db.siteDaily.findMany({
      where: {
        clientId,
        day: { gte: dayDate(previous.start), lte: dayDate(current.end) },
      },
    }),
    Promise.all(
      [current, previous].map((period) =>
        db.siteSourceDaily.groupBy({
          by: ["channel"],
          where: range(clientId, period),
          _sum: { sessions: true },
        }),
      ),
    ),
    db.sitePageDaily.groupBy({
      by: ["path"],
      where: range(clientId, current),
      _sum: { views: true },
      orderBy: { _sum: { views: "desc" } },
      take: PAGES_SHOWN,
    }),
  ]);
  const series = (period: Period) => ({
    visits: dailySeries(days, period, (row) => row.sessions),
    enquiries: dailySeries(
      days,
      period,
      (row) => row.leadEvents + row.phoneClicks + row.whatsappClicks,
    ),
  });
  const [now, before] = [series(current), series(previous)];
  const pick = (
    period: Period,
    key: "leadEvents" | "phoneClicks" | "whatsappClicks",
  ) => sum(dailySeries(days, period, (row) => row[key]));
  const labels = new Set(
    channels.flatMap((rows) => rows.map((row) => row.channel)),
  );
  const channelSessions = (index: number, label: string) =>
    channels[index].find((row) => row.channel === label)?._sum.sessions ?? 0;
  return {
    hasData: days.length > 0,
    visits: { current: now.visits, previous: before.visits },
    enquiries: { current: sum(now.enquiries), previous: sum(before.enquiries) },
    keyEvents: {
      forms: pick(current, "leadEvents"),
      calls: pick(current, "phoneClicks"),
      whatsapp: pick(current, "whatsappClicks"),
    },
    channels: topWithOther(
      [...labels].map((label) => ({
        label,
        current: channelSessions(0, label),
        previous: channelSessions(1, label),
      })),
      CHANNELS_SHOWN,
    ),
    pages: pages.map((row) => ({ path: row.path, views: row._sum.views ?? 0 })),
  };
}

async function searchFor(clientId: string, current: Period, previous: Period) {
  const [days, queries] = await Promise.all([
    db.searchDaily.findMany({
      where: {
        clientId,
        day: { gte: dayDate(previous.start), lte: dayDate(current.end) },
      },
    }),
    db.searchQueryDaily.groupBy({
      by: ["query"],
      where: range(clientId, current),
      _sum: { clicks: true, impressions: true },
      _avg: { position: true },
      orderBy: [
        { _sum: { clicks: "desc" } },
        { _sum: { impressions: "desc" } },
      ],
      take: QUERIES_SHOWN,
    }),
  ]);
  const earlier = queries.length
    ? await db.searchQueryDaily.groupBy({
        by: ["query"],
        where: {
          ...range(clientId, previous),
          query: { in: queries.map((q) => q.query) },
        },
        _avg: { position: true },
      })
    : [];
  const total = (period: Period, key: "clicks" | "impressions") =>
    sum(dailySeries(days, period, (row) => row[key]));
  return {
    hasData: days.length > 0,
    clicks: {
      current: total(current, "clicks"),
      previous: total(previous, "clicks"),
    },
    impressions: {
      current: total(current, "impressions"),
      previous: total(previous, "impressions"),
    },
    queries: queries.map((row) => ({
      query: row.query,
      clicks: row._sum.clicks ?? 0,
      impressions: row._sum.impressions ?? 0,
      position: row._avg.position,
      previousPosition:
        earlier.find((before) => before.query === row.query)?._avg.position ??
        null,
    })),
  };
}

/**
 * The Website page's numbers for one client: this month so far against the
 * same days last month. The caller has checked access to clientId.
 */
export async function getWebsiteAnalytics(clientId: string, now = new Date()) {
  const client = await db.client.findUnique({
    where: { id: clientId },
    select: {
      ga4PropertyId: true,
      searchConsoleSite: true,
      analyticsSyncedAt: true,
      analyticsProblem: true,
    },
  });
  if (!client || (!client.ga4PropertyId && !client.searchConsoleSite)) {
    return { state: "not-connected" as const };
  }
  const paused = isPaused(client, now);
  const through = await lastDay(clientId);
  if (!through)
    return { state: paused ? ("paused" as const) : ("waiting" as const) };
  const { current, previous } = comparePeriods(through);
  const [traffic, search] = await Promise.all([
    client.ga4PropertyId ? trafficFor(clientId, current, previous) : null,
    client.searchConsoleSite ? searchFor(clientId, current, previous) : null,
  ]);
  return {
    state: "ready" as const,
    paused,
    syncedAt: client.analyticsSyncedAt,
    current,
    previous,
    traffic,
    search,
  };
}
export type WebsiteAnalytics = Awaited<ReturnType<typeof getWebsiteAnalytics>>;
export type ReadyAnalytics = Extract<WebsiteAnalytics, { state: "ready" }>;
