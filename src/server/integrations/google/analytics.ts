import { z } from "zod";

import type { GoogleConfig } from "./config";
import { googlePost, type GoogleRequestOptions } from "./request";

/** The GA4 key events we count, as the client sites name them. */
export const KEY_EVENTS = [
  "generate_lead",
  "phone_click",
  "whatsapp_click",
] as const;
export type KeyEvent = (typeof KEY_EVENTS)[number];

const ROW_LIMIT = 100_000;

const reportSchema = z.object({
  rows: z
    .array(
      z.object({
        dimensionValues: z.array(z.object({ value: z.string() })),
        metricValues: z.array(z.object({ value: z.string() })),
      }),
    )
    .optional()
    .default([]),
});
const batchSchema = z.object({ reports: z.array(reportSchema) });

type Row = { dims: string[]; metrics: number[] };

function rows(report: z.infer<typeof reportSchema>): Row[] {
  return report.rows.map((row) => ({
    dims: row.dimensionValues.map((d) => d.value),
    metrics: row.metricValues.map((m) => Math.round(Number(m.value) || 0)),
  }));
}

/** GA4 dates are "20261216"; ours are "2026-12-16". */
function isoDay(ga4Date: string) {
  return `${ga4Date.slice(0, 4)}-${ga4Date.slice(4, 6)}-${ga4Date.slice(6, 8)}`;
}

export type Ga4Data = {
  days: { day: string; sessions: number; users: number }[];
  sources: { day: string; channel: string; source: string; sessions: number }[];
  pages: { day: string; path: string; views: number }[];
  events: { day: string; event: KeyEvent; count: number }[];
};

function report(
  start: string,
  end: string,
  dimensions: string[],
  metrics: string[],
  extra: Record<string, unknown> = {},
) {
  return {
    dateRanges: [{ startDate: start, endDate: end }],
    dimensions: dimensions.map((name) => ({ name })),
    metrics: metrics.map((name) => ({ name })),
    limit: ROW_LIMIT,
    keepEmptyRows: false,
    ...extra,
  };
}

/** Every day from start to end (inclusive), in one batchRunReports call. */
export async function fetchGa4(
  config: GoogleConfig,
  propertyId: string,
  start: string,
  end: string,
  options?: GoogleRequestOptions,
): Promise<Ga4Data> {
  const body = {
    requests: [
      report(start, end, ["date"], ["sessions", "totalUsers"]),
      report(
        start,
        end,
        ["date", "sessionDefaultChannelGroup", "sessionSource"],
        ["sessions"],
      ),
      report(start, end, ["date", "pagePath"], ["screenPageViews"], {
        orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
      }),
      report(start, end, ["date", "eventName"], ["eventCount"], {
        dimensionFilter: {
          filter: {
            fieldName: "eventName",
            inListFilter: { values: [...KEY_EVENTS] },
          },
        },
      }),
    ],
  };
  const json = await googlePost(
    config,
    "ga4",
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:batchRunReports`,
    body,
    options,
  );
  const [days, sources, pages, events] = batchSchema
    .parse(json)
    .reports.map(rows);
  return {
    days: (days ?? []).map(({ dims, metrics }) => ({
      day: isoDay(dims[0]),
      sessions: metrics[0] ?? 0,
      users: metrics[1] ?? 0,
    })),
    sources: (sources ?? []).map(({ dims, metrics }) => ({
      day: isoDay(dims[0]),
      channel: dims[1] || "Unassigned",
      source: dims[2] || "(not set)",
      sessions: metrics[0] ?? 0,
    })),
    pages: (pages ?? []).map(({ dims, metrics }) => ({
      day: isoDay(dims[0]),
      path: dims[1] || "/",
      views: metrics[0] ?? 0,
    })),
    events: (events ?? []).flatMap(({ dims, metrics }) =>
      KEY_EVENTS.includes(dims[1] as KeyEvent)
        ? [
            {
              day: isoDay(dims[0]),
              event: dims[1] as KeyEvent,
              count: metrics[0] ?? 0,
            },
          ]
        : [],
    ),
  };
}

/** The smallest report GA4 allows: proves the account can read it. */
export async function checkGa4(
  config: GoogleConfig,
  propertyId: string,
  options?: GoogleRequestOptions,
) {
  await googlePost(
    config,
    "ga4",
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`,
    { ...report("7daysAgo", "yesterday", [], ["sessions"]), limit: 1 },
    options,
  );
}
