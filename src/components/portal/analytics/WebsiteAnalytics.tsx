import { EmptyState } from "@/components/portal/EmptyState";
import { Kpi, KpiGrid } from "@/components/portal/Kpi";
import { card } from "@/components/portal/styles";
import { formatCount } from "@/lib/analytics-labels";
import type { WebsiteAnalytics as Data } from "@/server/services/website-analytics";
import { changeNote, sum } from "@/server/services/website-report-logic";

import { AnalyticsState, labels, PausedNote, tone } from "./analytics-parts";
import { SearchTable } from "./SearchTable";
import { SourcesList } from "./SourcesList";
import { VisitsChart } from "./VisitsChart";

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
