import Link from "next/link";

import { card, textLink } from "@/components/portal/styles";
import { formatCount } from "@/lib/analytics-labels";
import type { WebsiteAnalytics as Data } from "@/server/services/website-analytics";

import { AnalyticsState, labels, PausedNote } from "./analytics-parts";
import { SourcesList } from "./SourcesList";
import { VisitsChart } from "./VisitsChart";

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
