import Link from "next/link";

import { EmptyState } from "@/components/portal/EmptyState";
import { Kpi, KpiGrid } from "@/components/portal/Kpi";
import { card, textLink } from "@/components/portal/styles";
import { formatCount } from "@/lib/analytics-labels";
import { formatLagos } from "@/lib/lagos-time";
import type {
  ReadyAnalytics,
  WebsiteAnalytics as Data,
} from "@/server/services/website-analytics";
import { changeNote, sum } from "@/server/services/website-report-logic";

import { SearchTable } from "./SearchTable";
import { SourcesList } from "./SourcesList";
import { VisitsChart } from "./VisitsChart";

function monthName(month: string, style: "long" | "short") {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: style,
  }).format(new Date(`${month}-01T00:00:00Z`));
}

function tone(current: number, previous: number) {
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

function PausedNote({ data }: { data: ReadyAnalytics }) {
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

function labels(data: ReadyAnalytics) {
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

/** Numbers, chart, sources, pages and searches on the Website page. */
export function WebsiteAnalytics({ data }: { data: Data }) {
  if (data.state !== "ready") return <AnalyticsState data={data} />;
  const { traffic, search } = data;
  const words = labels(data);
  const visits = traffic && {
    current: sum(traffic.visits.current),
    previous: sum(traffic.visits.previous),
  };
  return (
    <div className="flex flex-col gap-4">
      <PausedNote data={data} />
      <KpiGrid>
        {visits && traffic && (
          <>
            <Kpi
              label={`Visits · ${words.currentLabel}`}
              value={formatCount(visits.current)}
              note={
                changeNote(visits.current, visits.previous) || words.updated
              }
              tone={tone(visits.current, visits.previous)}
            />
            <Kpi
              label="Enquiries from the site"
              value={formatCount(traffic.enquiries.current)}
              note={`${traffic.keyEvents.forms} forms · ${traffic.keyEvents.calls} calls · ${traffic.keyEvents.whatsapp} WhatsApp`}
            />
          </>
        )}
        {search && (
          <>
            <Kpi
              label="Clicks from Google search"
              value={formatCount(search.clicks.current)}
              note={
                changeNote(search.clicks.current, search.clicks.previous) ||
                words.updated
              }
              tone={tone(search.clicks.current, search.clicks.previous)}
            />
            <Kpi
              label="Times seen on Google"
              value={formatCount(search.impressions.current)}
              note={
                changeNote(
                  search.impressions.current,
                  search.impressions.previous,
                ) || words.updated
              }
              tone={tone(
                search.impressions.current,
                search.impressions.previous,
              )}
            />
          </>
        )}
      </KpiGrid>

      {traffic && (
        <div className="flex flex-wrap items-start gap-4">
          <section className={`${card} min-w-0 flex-[2_1_480px] p-5`}>
            <h2 className="mb-1 text-[19px] font-bold">Visits per day</h2>
            <p className="mb-3 text-[13px] text-muted-foreground">
              {words.updated}, from Google Analytics.
            </p>
            {traffic.hasData ? (
              <VisitsChart
                title="Visits"
                unit="visits"
                {...words}
                current={traffic.visits.current}
                previous={traffic.visits.previous}
              />
            ) : (
              <EmptyState title="No visits recorded yet">
                Google Analytics hasn’t counted any visits in these days.
              </EmptyState>
            )}
          </section>
          <section className={`${card} min-w-0 flex-[1_1_300px] p-5`}>
            <h2 className="mb-1 text-[19px] font-bold">
              Where visitors came from
            </h2>
            <p className="mb-4 text-[13px] text-muted-foreground">
              Visits, {words.currentLabel}
            </p>
            {traffic.channels.length ? (
              <SourcesList
                rows={traffic.channels}
                previousLabel={words.previousLabel}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                No visits yet this month.
              </p>
            )}
          </section>
        </div>
      )}

      <div className="flex flex-wrap items-start gap-4">
        {search && (
          <section
            className={`${card} min-w-0 flex-[2_1_480px] overflow-hidden`}
          >
            <div className="px-5 py-4">
              <h2 id="google-searches" className="text-[19px] font-bold">
                What people searched on Google
              </h2>
              <p className="text-[13px] text-muted-foreground">
                Searches that showed your site, {words.currentLabel}. Google
                leaves out rare searches to protect privacy.
              </p>
            </div>
            {search.queries.length ? (
              <SearchTable id="google-searches" queries={search.queries} />
            ) : (
              <EmptyState title="No searches yet">
                Google hasn’t shown your site for any searches in these days. It
                can take a few weeks for a new site.
              </EmptyState>
            )}
          </section>
        )}
        {traffic && traffic.pages.length > 0 && (
          <section className={`${card} min-w-0 flex-[1_1_300px] p-5`}>
            <h2 className="mb-3 text-[19px] font-bold">Top pages</h2>
            <ol className="text-sm">
              {traffic.pages.map((page) => (
                <li
                  key={page.path}
                  className="flex justify-between gap-3 border-t border-track py-2 first:border-t-0"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {page.path}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatCount(page.views)}
                    <span className="sr-only"> views</span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>
    </div>
  );
}

/** The dashboard's card: the chart and the top three sources. */
export function DashboardAnalytics({ data }: { data: Data }) {
  if (data.state !== "ready") return <AnalyticsState data={data} />;
  const words = labels(data);
  const { traffic, search } = data;
  return (
    <section className={`${card} flex flex-col gap-4 p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[19px] font-bold">
          Your website, {words.currentLabel}
        </h2>
        <Link href="/portal/website" className={`${textLink} text-sm`}>
          See it all →
        </Link>
      </div>
      <PausedNote data={data} />
      {traffic?.hasData && (
        <VisitsChart
          title="Visits"
          unit="visits"
          {...words}
          current={traffic.visits.current}
          previous={traffic.visits.previous}
        />
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {traffic && traffic.channels.length > 0 && (
          <div>
            <h3 className="mb-3 font-bold">Where visitors came from</h3>
            <SourcesList
              rows={traffic.channels.slice(0, 3)}
              previousLabel={words.previousLabel}
            />
          </div>
        )}
        {search && search.queries.length > 0 && (
          <div>
            <h3 className="mb-3 font-bold">What people searched on Google</h3>
            <ol className="text-sm">
              {search.queries.slice(0, 3).map((row) => (
                <li
                  key={row.query}
                  className="flex justify-between gap-3 border-t border-track py-2 first:border-t-0"
                >
                  <span className="min-w-0 break-words">{row.query}</span>
                  <span className="whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatCount(row.clicks)}{" "}
                    {row.clicks === 1 ? "click" : "clicks"}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
