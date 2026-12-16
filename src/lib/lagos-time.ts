const LAGOS = "Africa/Lagos";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: LAGOS,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const dateOnly = new Intl.DateTimeFormat("en-GB", {
  timeZone: LAGOS,
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Lagos time: "4 Dec, 10:31", or with style "date", "4 Dec 2026". */
export function formatLagos(
  date: Date,
  style: "dateTime" | "date" = "dateTime",
) {
  return (style === "date" ? dateOnly : dateTime).format(date);
}

/** Nigeria is UTC+1 all year. */
const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** When a month began in Lagos: this one, or `delta` months away. */
export function lagosMonthStart(now: Date, delta = 0) {
  const lagos = new Date(now.getTime() + LAGOS_OFFSET_MS);
  return new Date(
    Date.UTC(lagos.getUTCFullYear(), lagos.getUTCMonth() + delta, 1) -
      LAGOS_OFFSET_MS,
  );
}

/** The date in Lagos, "2026-12-16": today, or `delta` days away. */
export function lagosDay(now: Date, delta = 0) {
  return new Date(now.getTime() + LAGOS_OFFSET_MS + delta * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** The first moment of a Lagos day, and of the one after it. */
export function lagosDayRange(day: string) {
  const start = new Date(`${day}T00:00:00+01:00`);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

/** "2026-11" → "November 2026" */
export function monthLabel(month: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(new Date(`${month}-01T00:00:00Z`));
}

/** "12 min ago", "3 hr ago", "Yesterday", then the date. */
export function formatAgo(date: Date, now: Date) {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (lagosDay(date) === lagosDay(now)) {
    return `${Math.floor(minutes / 60)} hr ago`;
  }
  if (lagosDay(date) === lagosDay(now, -1)) return "Yesterday";
  return formatLagos(date, "date");
}
