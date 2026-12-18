import { EmptyState } from "@/components/portal/EmptyState";
import { card } from "@/components/portal/styles";
import { formatLagos } from "@/lib/lagos-time";
import type {
  ReadyAnalytics,
  WebsiteAnalytics as Data,
} from "@/server/services/website-analytics";

function monthName(month: string, style: "long" | "short") {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: style,
  }).format(new Date(`${month}-01T00:00:00Z`));
}

export function tone(current: number, previous: number) {
  return current > previous ? ("good" as const) : ("muted" as const);
}

/** Empty, waiting and paused states: never a made-up number. */
export function AnalyticsState({
  data,
}: {
  data: Exclude<Data, ReadyAnalytics>;
}) {
  const copy = {
    "not-connected": [
      "Visitor numbers aren’t connected yet",
      "Once we link your Google Analytics and Search Console, you’ll see visits, where people came from and what they searched here, updated every morning.",
    ],
    waiting: [
      "Your first numbers are on the way",
      "We’ve connected your Google accounts. The first numbers usually arrive within a day.",
    ],
    paused: [
      "Data paused",
      "We can’t reach your Google numbers right now. Our team has been told and is fixing it; nothing for you to do.",
    ],
  }[data.state];
  return (
    <section className={card}>
      <EmptyState title={copy[0]}>{copy[1]}</EmptyState>
    </section>
  );
}

export function PausedNote({ data }: { data: ReadyAnalytics }) {
  if (!data.paused) return null;
  return (
    <p
      role="status"
      className="rounded-2xl bg-amber-soft px-4 py-3 text-sm text-amber-text"
    >
      <strong>Data paused.</strong> We can’t reach your Google numbers right now
      and our team is fixing it. What you see runs up to{" "}
      {formatLagos(new Date(`${data.current.end}T12:00:00Z`), "date")}.
    </p>
  );
}

export function labels(data: ReadyAnalytics) {
  const { current, previous } = data;
  const range = (month: string, days: number) =>
    `${monthName(month, "short")} 1–${days}`;
  return {
    currentLabel: range(current.month, current.days),
    previousLabel: range(previous.month, previous.days),
    currentShort: monthName(current.month, "short"),
    previousShort: monthName(previous.month, "short"),
    updated: data.syncedAt
      ? `Updated ${formatLagos(data.syncedAt)}`
      : "From Google Analytics and Search Console",
  };
}
