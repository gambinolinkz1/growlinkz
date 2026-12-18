import { dayDate, dayString } from "./website-analytics-logic";

export type Period = {
  /** "2026-12" */
  month: string;
  start: string;
  end: string;
  /** Days in the period: 1..n, "day of month". */
  days: number;
};

function monthDays(month: string) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}

/**
 * This month up to the last day we have, and the same days of last month,
 * so a half-done month isn't compared with a whole one.
 */
export function comparePeriods(through: string): {
  current: Period;
  previous: Period;
} {
  const month = through.slice(0, 7);
  const days = Number(through.slice(8, 10));
  const first = dayDate(`${month}-01`);
  const prevFirst = new Date(
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() - 1, 1),
  );
  const prevMonth = dayString(prevFirst).slice(0, 7);
  const prevDays = Math.min(days, monthDays(prevMonth));
  return {
    current: { month, start: `${month}-01`, end: through, days },
    previous: {
      month: prevMonth,
      start: `${prevMonth}-01`,
      end: `${prevMonth}-${String(prevDays).padStart(2, "0")}`,
      days: prevDays,
    },
  };
}

/** Values per day of the period (1..days); a day Google didn't report is 0. */
export function dailySeries<T extends { day: Date }>(
  rows: T[],
  period: Period,
  value: (row: T) => number,
) {
  const series = Array.from({ length: period.days }, () => 0);
  for (const row of rows) {
    const day = dayString(row.day);
    if (day < period.start || day > period.end) continue;
    series[Number(day.slice(8, 10)) - 1] += value(row);
  }
  return series;
}

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** Percent change, or null when there's nothing to compare with. */
export function change(current: number, previous: number) {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/** "+12% vs same days last month", or a plain note when last month was 0. */
export function changeNote(current: number, previous: number) {
  const pct = change(current, previous);
  if (pct === null) return current ? "None in the same days last month" : "";
  if (pct === 0) return "Same as the same days last month";
  return `${pct > 0 ? "+" : "−"}${Math.abs(pct)}% vs the same days last month`;
}

/** Channels by sessions, the rest folded into "Other" so the list stays short. */
export function topWithOther(
  rows: { label: string; current: number; previous: number }[],
  limit: number,
) {
  const sorted = rows.toSorted(
    (a, b) => b.current - a.current || b.previous - a.previous,
  );
  if (sorted.length <= limit) return sorted;
  const rest = sorted.slice(limit - 1);
  return [
    ...sorted.slice(0, limit - 1),
    {
      label: "Other",
      current: sum(rest.map((row) => row.current)),
      previous: sum(rest.map((row) => row.previous)),
    },
  ];
}
