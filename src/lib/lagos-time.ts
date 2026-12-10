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
