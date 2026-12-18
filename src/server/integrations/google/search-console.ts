import { z } from "zod";

import type { GoogleConfig } from "./config";
import { googlePost, type GoogleRequestOptions } from "./request";

const ROW_LIMIT = 25_000;
/** 4 × 25,000 query rows is more than a small business site ever has. */
const MAX_PAGES = 4;

const responseSchema = z.object({
  rows: z
    .array(
      z.object({
        keys: z.array(z.string()),
        clicks: z.number(),
        impressions: z.number(),
        position: z.number(),
      }),
    )
    .optional()
    .default([]),
});

export type SearchData = {
  days: { day: string; clicks: number; impressions: number }[];
  queries: {
    day: string;
    query: string;
    clicks: number;
    impressions: number;
    position: number;
  }[];
};

function queryUrl(site: string) {
  return `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`;
}

async function query(
  config: GoogleConfig,
  site: string,
  body: Record<string, unknown>,
  options?: GoogleRequestOptions,
) {
  const all: z.infer<typeof responseSchema>["rows"] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const json = await googlePost(
      config,
      "search-console",
      queryUrl(site),
      { ...body, rowLimit: ROW_LIMIT, startRow: page * ROW_LIMIT },
      options,
    );
    const { rows } = responseSchema.parse(json);
    all.push(...rows);
    if (rows.length < ROW_LIMIT) break;
  }
  return all;
}

/** Daily totals and queries from start to end (inclusive). */
export async function fetchSearch(
  config: GoogleConfig,
  site: string,
  start: string,
  end: string,
  options?: GoogleRequestOptions,
): Promise<SearchData> {
  const range = { startDate: start, endDate: end, type: "web" };
  const days = await query(
    config,
    site,
    { ...range, dimensions: ["date"] },
    options,
  );
  const queries = await query(
    config,
    site,
    { ...range, dimensions: ["date", "query"] },
    options,
  );
  return {
    days: days.map((row) => ({
      day: row.keys[0],
      clicks: Math.round(row.clicks),
      impressions: Math.round(row.impressions),
    })),
    queries: queries.map((row) => ({
      day: row.keys[0],
      query: row.keys[1] ?? "",
      clicks: Math.round(row.clicks),
      impressions: Math.round(row.impressions),
      position: row.position,
    })),
  };
}

/** One row of the last week: proves the account can read the property. */
export async function checkSearch(
  config: GoogleConfig,
  site: string,
  start: string,
  end: string,
  options?: GoogleRequestOptions,
) {
  await googlePost(
    config,
    "search-console",
    queryUrl(site),
    { startDate: start, endDate: end, dimensions: ["date"], rowLimit: 1 },
    options,
  );
}
