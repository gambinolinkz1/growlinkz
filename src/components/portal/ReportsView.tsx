import Link from "next/link";

import { monthLabel } from "@/lib/lagos-time";
import type { ClientReport } from "@/server/services/reports";

import { EmptyState } from "./EmptyState";
import { PortalPage } from "./PortalPage";
import { card, darkButton, outlineButton } from "./styles";

export function ReportsView({
  clientId,
  manager,
  reports,
  selected,
}: {
  clientId: string;
  manager: string | null;
  reports: ClientReport[];
  selected: ClientReport | null;
}) {
  const file = selected && `/portal/files/${clientId}/reports/${selected.id}`;
  return (
    <PortalPage
      title="Reports"
      intro="A one-page report every month, written by your team."
    >
      {selected?.status === "DRAFT" && (
        <p
          role="status"
          className="rounded-2xl bg-amber-soft px-5 py-3.5 font-semibold text-amber-text"
        >
          Draft. The client can’t see this report until you publish it.
        </p>
      )}
      {!selected || !file ? (
        <section className={card}>
          <EmptyState title="Your first report is on its way">
            At the start of each month we write up what we did, what worked and
            what’s next. It’ll be here to read and download.
          </EmptyState>
        </section>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          <nav
            aria-label="Months"
            className="flex min-w-0 flex-[1_1_220px] flex-col gap-2 min-[900px]:max-w-[260px]"
          >
            {reports.map((report) => {
              const active = report.id === selected.id;
              return (
                <Link
                  key={report.id}
                  href={`/portal/reports/${report.month}`}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-[14px] border px-4 py-3 no-underline ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-border bg-white text-ink hover:border-border-strong"
                  }`}
                >
                  <span className="block font-semibold">
                    {monthLabel(report.month)}
                  </span>
                  <span
                    className={`line-clamp-1 text-[13px] ${active ? "text-on-dark" : "text-muted-foreground"}`}
                  >
                    {report.headline}
                  </span>
                </Link>
              );
            })}
          </nav>
          <article className={`${card} min-w-0 flex-[3_1_480px] p-6 sm:p-8`}>
            <p className="text-[13px] font-bold text-green uppercase">
              Monthly report · {monthLabel(selected.month)}
            </p>
            <h2 className="mt-1 text-[26px] leading-tight font-bold break-words">
              {selected.headline}
            </h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {/* Not <Link>: both redirect to the file. */}
              <a
                href={`${file}?view`}
                target="_blank"
                rel="noopener noreferrer"
                className={outlineButton}
              >
                View PDF<span className="sr-only"> (opens in a new tab)</span>
              </a>
              <a href={file} className={darkButton}>
                Download PDF
              </a>
            </div>
            {selected.numbers.length > 0 && (
              <dl className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
                {selected.numbers.map((number) => (
                  <div
                    key={number.label}
                    className="flex flex-col rounded-[14px] bg-bg p-3.5"
                  >
                    <dt className="text-[13px] text-muted-foreground">
                      {number.label}
                    </dt>
                    <dd className="font-heading text-[26px] leading-snug font-bold break-words">
                      {number.value}
                    </dd>
                    {number.note && (
                      <dd className="text-xs text-muted-foreground">
                        {number.note}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            )}
            {selected.summary && (
              <p className="mt-6 break-words whitespace-pre-line text-ink-2">
                {selected.summary}
              </p>
            )}
            <p className="mt-6 border-t border-border pt-4 text-sm text-muted-foreground">
              Prepared by {manager ? `${manager} · ` : ""}Growlinkz
            </p>
          </article>
        </div>
      )}
    </PortalPage>
  );
}
