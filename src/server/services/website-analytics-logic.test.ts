import { describe, expect, it } from "vitest";

import { analyticsConnectionSchema } from "@/lib/validation/analytics";

import {
  accessProblem,
  ga4Rows,
  isPaused,
  retentionStart,
  searchRows,
  syncRange,
} from "./website-analytics-logic";
import {
  changeNote,
  comparePeriods,
  dailySeries,
  topWithOther,
} from "./website-report-logic";

const NOW = new Date("2026-12-17T10:00:00Z");

describe("sync range and retention", () => {
  it("backfills 13 months first, then redoes the last 5 days", () => {
    expect(retentionStart(NOW)).toBe("2025-11-01");
    expect(syncRange(NOW, null)).toEqual({
      start: "2025-11-01",
      end: "2026-12-16",
    });
    expect(syncRange(NOW, NOW)).toEqual({
      start: "2026-12-12",
      end: "2026-12-16",
    });
  });

  it("uses Lagos dates around midnight", () => {
    // 23:30 UTC on the 16th is 00:30 on the 17th in Lagos.
    expect(syncRange(new Date("2026-12-16T23:30:00Z"), NOW).end).toBe(
      "2026-12-16",
    );
  });
});

describe("ga4Rows", () => {
  it("merges key events into day rows and adds up split sources", () => {
    const rows = ga4Rows("c1", {
      days: [{ day: "2026-12-16", sessions: 10, users: 8 }],
      events: [
        { day: "2026-12-16", event: "generate_lead", count: 2 },
        { day: "2026-12-16", event: "phone_click", count: 1 },
        { day: "2026-12-15", event: "whatsapp_click", count: 4 },
      ],
      sources: [
        {
          day: "2026-12-16",
          channel: "Direct",
          source: "(direct)",
          sessions: 3,
        },
        {
          day: "2026-12-16",
          channel: "Direct",
          source: "(direct)",
          sessions: 2,
        },
      ],
      pages: [],
    });
    expect(rows.days).toEqual([
      expect.objectContaining({
        sessions: 10,
        users: 8,
        leadEvents: 2,
        phoneClicks: 1,
      }),
      expect.objectContaining({ sessions: 0, whatsappClicks: 4 }),
    ]);
    expect(rows.sources).toEqual([expect.objectContaining({ sessions: 5 })]);
    expect(rows.days[0].day).toEqual(new Date("2026-12-16T00:00:00Z"));
  });

  it("keeps the busiest 25 pages a day", () => {
    const pages = Array.from({ length: 30 }, (_, i) => ({
      day: "2026-12-16",
      path: `/p${i}`,
      views: i,
    }));
    const rows = ga4Rows("c1", { days: [], events: [], sources: [], pages });
    expect(rows.pages).toHaveLength(25);
    expect(rows.pages[0].path).toBe("/p29");
  });
});

describe("searchRows", () => {
  it("keeps the top 50 queries a day by clicks, then impressions", () => {
    const queries = Array.from({ length: 60 }, (_, i) => ({
      day: "2026-12-16",
      query: `q${i}`,
      clicks: i % 2,
      impressions: i,
      position: 3,
    }));
    const rows = searchRows("c1", { days: [], queries });
    expect(rows.queries).toHaveLength(50);
    expect(rows.queries[0]).toMatchObject({ query: "q59", clicks: 1 });
  });
});

describe("problems and paused", () => {
  it("tells the team what to fix", () => {
    expect(accessProblem("ga4", 403)).toMatch(/Viewer/);
    expect(accessProblem("ga4", 404)).toMatch(/property ID/);
    expect(accessProblem("search-console", 403)).toMatch(
      /user on the property/,
    );
  });

  it("is paused with a problem or after 3 days without a sync", () => {
    const fresh = new Date("2026-12-16T03:00:00Z");
    expect(
      isPaused({ analyticsProblem: null, analyticsSyncedAt: fresh }, NOW),
    ).toBe(false);
    expect(
      isPaused({ analyticsProblem: "x", analyticsSyncedAt: fresh }, NOW),
    ).toBe(true);
    expect(
      isPaused(
        {
          analyticsProblem: null,
          analyticsSyncedAt: new Date("2026-12-13T03:00:00Z"),
        },
        NOW,
      ),
    ).toBe(true);
    expect(
      isPaused({ analyticsProblem: null, analyticsSyncedAt: null }, NOW),
    ).toBe(false);
  });
});

describe("month comparison", () => {
  it("compares the same days of last month", () => {
    expect(comparePeriods("2026-12-16")).toEqual({
      current: {
        month: "2026-12",
        start: "2026-12-01",
        end: "2026-12-16",
        days: 16,
      },
      previous: {
        month: "2026-11",
        start: "2026-11-01",
        end: "2026-11-16",
        days: 16,
      },
    });
  });

  it("stops at the end of a shorter month, and crosses the year", () => {
    expect(comparePeriods("2027-03-31").previous).toMatchObject({
      end: "2027-02-28",
      days: 28,
    });
    expect(comparePeriods("2027-01-05").previous.month).toBe("2026-12");
  });

  it("puts each row on its day and 0 where Google had nothing", () => {
    const period = comparePeriods("2026-12-04").current;
    const rows = [
      { day: new Date("2026-12-01T00:00:00Z"), n: 5 },
      { day: new Date("2026-12-03T00:00:00Z"), n: 2 },
      { day: new Date("2026-11-30T00:00:00Z"), n: 99 },
    ];
    expect(dailySeries(rows, period, (row) => row.n)).toEqual([5, 0, 2, 0]);
  });

  it("words the change honestly", () => {
    expect(changeNote(120, 100)).toBe("+20% vs the same days last month");
    expect(changeNote(80, 100)).toBe("−20% vs the same days last month");
    expect(changeNote(5, 0)).toBe("None in the same days last month");
    expect(changeNote(0, 0)).toBe("");
  });

  it("folds small channels into Other", () => {
    const rows = ["a", "b", "c", "d"].map((label, i) => ({
      label,
      current: 10 - i,
      previous: 1,
    }));
    expect(topWithOther(rows, 3)).toEqual([
      { label: "a", current: 10, previous: 1 },
      { label: "b", current: 9, previous: 1 },
      { label: "Other", current: 15, previous: 2 },
    ]);
  });
});

describe("connection form", () => {
  const parse = (ga4PropertyId: string, searchConsoleSite: string) =>
    analyticsConnectionSchema.safeParse({
      clientId: "c1",
      ga4PropertyId,
      searchConsoleSite,
    });

  it("accepts and tidies Google's formats", () => {
    expect(
      parse("properties/412345678", "sc-domain:Verity.NG").data,
    ).toMatchObject({
      ga4PropertyId: "412345678",
      searchConsoleSite: "sc-domain:verity.ng",
    });
    expect(parse("", "https://www.verity.ng?x=1").data).toMatchObject({
      ga4PropertyId: null,
      searchConsoleSite: "https://www.verity.ng/",
    });
  });

  it("rejects a measurement ID and junk", () => {
    expect(parse("G-ABC123", "").success).toBe(false);
    expect(parse("", "verity").success).toBe(false);
    expect(parse("", "ftp://verity.ng").success).toBe(false);
  });
});
