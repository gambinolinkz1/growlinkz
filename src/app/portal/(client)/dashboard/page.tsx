import Link from "next/link";

import { DashboardAnalytics } from "@/components/portal/analytics/DashboardAnalytics";
import { EmptyState } from "@/components/portal/EmptyState";
import { Kpi, KpiGrid } from "@/components/portal/Kpi";
import { LeadPill, WEBSITE_LABELS } from "@/components/portal/Pill";
import { PortalPage } from "@/components/portal/PortalPage";
import {
  card,
  cell,
  darkButton,
  headCell,
  textLink,
} from "@/components/portal/styles";
import { invoiceState } from "@/lib/invoices";
import { formatAgo, formatLagos, monthLabel } from "@/lib/lagos-time";
import { formatNaira } from "@/lib/money";
import { canViewPortalPage } from "@/server/access-policy";
import { openPortalPage } from "@/server/portal-page";
import { listMyOrders, openOrders } from "@/server/services/my-orders";
import { getDashboard } from "@/server/services/portal";
import { getVerifiedEmails } from "@/server/services/users";
import { getWebsiteAnalytics } from "@/server/services/website-analytics";

function greeting(now: Date) {
  const hour = (now.getUTCHours() + 1) % 24;
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function DashboardPage() {
  const { client, user, isTeam } = await openPortalPage("dashboard");
  const now = new Date();
  const billing = canViewPortalPage(user.agencyRole, "billing");
  const website = canViewPortalPage(user.agencyRole, "website");
  const [data, orders, analytics] = await Promise.all([
    getDashboard(client.id, now, billing),
    // The viewer's own setup orders; a team member's have nothing to do here.
    isTeam ? [] : getVerifiedEmails().then(listMyOrders),
    website ? getWebsiteAnalytics(client.id, now) : null,
  ]);
  const { leadsThisMonth, leadsLastMonth, latestReport, nextInvoice } = data;
  const open = openOrders(orders);
  const websiteStatus = WEBSITE_LABELS[client.websiteStatus];

  return (
    <PortalPage
      title={`${greeting(now)}, ${user.name.includes("@") ? client.name : user.name.split(" ")[0]}`}
      intro={`Here’s how ${client.name} is growing · ${monthLabel(new Date(now.getTime() + 3_600_000).toISOString().slice(0, 7))}`}
      actions={
        latestReport && (
          // Not a <Link>: it redirects to the file.
          <a
            href={`/portal/files/${client.id}/reports/${latestReport.id}`}
            className={darkButton}
          >
            Download report
          </a>
        )
      }
    >
      <KpiGrid>
        <Kpi
          label="Website"
          value={websiteStatus.label}
          note={websiteStatus.hint}
          tone={client.websiteStatus === "LIVE" ? "good" : "muted"}
        />
        <Kpi
          label="Leads this month"
          value={leadsThisMonth}
          note={
            leadsLastMonth === 0
              ? "None last month"
              : `${leadsThisMonth > leadsLastMonth ? "▲ " : ""}${leadsLastMonth} in all of last month`
          }
          tone={leadsThisMonth > leadsLastMonth ? "good" : "muted"}
        />
        <Kpi
          label="Latest report"
          value={latestReport ? monthLabel(latestReport.month) : "None yet"}
          note={latestReport ? "Read it →" : "Comes after your first month"}
          href={latestReport ? "/portal/reports" : undefined}
        />
        {!isTeam && (
          <Kpi
            label="Open orders"
            value={open.length}
            note={open.length ? "See progress →" : "Nothing in progress"}
            href={open.length ? "/portal/billing#orders" : undefined}
          />
        )}
        {billing && (
          <Kpi
            label="Next invoice"
            value={nextInvoice ? formatNaira(nextInvoice.amountKobo) : "None"}
            note={
              nextInvoice
                ? `${invoiceState({ status: "DUE", ...nextInvoice }, now) === "OVERDUE" ? "Was due" : "Due"} ${formatLagos(nextInvoice.dueAt, "date")} →`
                : "Nothing to pay"
            }
            href={nextInvoice ? "/portal/billing" : undefined}
          />
        )}
      </KpiGrid>

      {analytics && <DashboardAnalytics data={analytics} />}

      <div className="flex flex-wrap items-start gap-4">
        <section className={`${card} min-w-0 flex-[2_1_480px] overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 px-5 py-3">
            <h2 id="latest-leads" className="text-[19px] font-bold">
              Latest leads
            </h2>
            <Link href="/portal/leads" className={`${textLink} text-sm`}>
              View all →
            </Link>
          </div>
          {data.latestLeads.length === 0 ? (
            <EmptyState title="No leads yet">
              Every enquiry from your website will show here with where it came
              from. We’re connecting your contact form.
            </EmptyState>
          ) : (
            <div
              className="relative overflow-x-auto"
              role="region"
              aria-labelledby="latest-leads"
              tabIndex={0}
            >
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-bg">
                  <tr>
                    {[
                      "Name",
                      "Interested in",
                      "Came from",
                      "When",
                      "Status",
                    ].map((heading) => (
                      <th key={heading} scope="col" className={headCell}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.latestLeads.map((lead) => (
                    <tr key={lead.id} className="border-t border-track">
                      <td className={`${cell} font-semibold`}>{lead.name}</td>
                      <td className={cell}>{lead.interest ?? "—"}</td>
                      <td className={cell}>{lead.channel}</td>
                      <td
                        className={`${cell} whitespace-nowrap text-muted-foreground`}
                      >
                        {formatAgo(lead.createdAt, now)}
                      </td>
                      <td className={cell}>
                        <LeadPill status={lead.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="flex min-w-0 flex-[1_1_300px] flex-col gap-3 rounded-[18px] bg-ink p-[22px] text-on-dark">
          <h2 className="text-[19px] font-bold text-white">
            {latestReport
              ? `Your ${monthLabel(latestReport.month)} report`
              : "What’s coming"}
          </h2>
          {latestReport ? (
            <>
              <p>{latestReport.headline}</p>
              <Link
                href="/portal/reports"
                className="inline-flex min-h-11 items-center font-semibold text-lime hover:text-white"
              >
                Read the report →
              </Link>
            </>
          ) : (
            <ul className="flex flex-col gap-2">
              {[
                "Enquiries from your website, the moment they arrive",
                "A one-page report every month",
                "Posts to approve and ad results, once those pages open",
              ].map((item) => (
                <li key={item} className="flex gap-2.5">
                  <span aria-hidden="true" className="text-lime">
                    →
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </PortalPage>
  );
}
