import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { viewAsClient } from "@/app/_actions/client-admin";
import { ConnectionsCard } from "@/components/admin/clients/ConnectionsCard";
import { ClientDetailsForm } from "@/components/admin/clients/ClientDetailsForm";
import { InvoicesCard } from "@/components/admin/clients/InvoicesCard";
import { LeadKeyCard } from "@/components/admin/clients/LeadKeyCard";
import { PeopleCard } from "@/components/admin/clients/PeopleCard";
import { ReportForm } from "@/components/admin/clients/ReportForm";
import { ReportRow } from "@/components/admin/clients/ReportRow";
import { WebsiteForm } from "@/components/admin/clients/WebsiteForm";
import { Card } from "@/components/admin/orders/Card";
import { ClientPill, RequestPill } from "@/components/portal/Pill";
import { outlineButton, textLink } from "@/components/portal/styles";
import { formatInvoiceNumber, invoiceState } from "@/lib/invoices";
import {
  formatLagos,
  lagosDay,
  lagosMonthStart,
  monthLabel,
} from "@/lib/lagos-time";
import { formatNaira } from "@/lib/money";
import { getSiteUrl } from "@/lib/site-url";
import { websiteDomain } from "@/lib/website-url";
import { requireAdminClient } from "@/server/access";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { listChangeRequests } from "@/server/services/change-requests";
import { getClientDetail, listManagers } from "@/server/services/clients-admin";
import { listInvoices } from "@/server/services/invoices";
import { listReports } from "@/server/services/reports";
import { analyticsConnection } from "@/server/services/website-analytics-admin";

export const metadata: Metadata = { title: "Client", robots: { index: false } };

async function load(clientId: string) {
  try {
    const viewer = await requireAdminClient(clientId);
    const isOwner = viewer.agencyRole === "OWNER";
    const [client, reports, requests, managers, invoices, analytics] =
      await Promise.all([
        getClientDetail(clientId),
        listReports(clientId, { drafts: true }),
        listChangeRequests(clientId),
        isOwner ? listManagers() : null,
        isOwner ? listInvoices(clientId) : null,
        analyticsConnection(clientId),
      ]);
    return {
      client,
      reports,
      requests,
      managers,
      invoices,
      analytics,
      isOwner,
    };
  } catch (error) {
    // A manager can't tell someone else's client from a missing one.
    if (error instanceof ForbiddenError || error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }
}

export default async function ClientDetailPage({
  params,
}: PageProps<"/admin/clients/[clientId]">) {
  const { clientId } = await params;
  const { client, reports, requests, managers, invoices, analytics, isOwner } =
    await load(clientId);
  const now = new Date();
  const owner =
    client.memberships.find(({ role }) => role === "CLIENT_OWNER")?.user
      .email ??
    client.invites.find(({ role }) => role === "CLIENT_OWNER")?.email ??
    "";

  return (
    <main className="flex flex-col gap-[18px] px-4 py-7 sm:px-8">
      <Link href="/admin/clients" className={`${textLink} self-start text-sm`}>
        ← Clients
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[30px] leading-tight font-bold break-words">
            {client.name}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
            <ClientPill status={client.status} />
            {[
              client.plan && `${client.plan} plan`,
              client.manager?.name ?? "No manager",
              `client since ${formatLagos(client.createdAt, "date")}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <form action={viewAsClient}>
          <input type="hidden" name="clientId" value={client.id} />
          <button type="submit" className={outlineButton}>
            View as client
          </button>
        </form>
      </div>
      <div className="grid items-start gap-[18px] lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-[18px]">
          <Card title="Details">
            <ClientDetailsForm client={client} managers={managers} />
          </Card>
          <PeopleCard client={client} />
          <LeadKeyCard
            clientId={client.id}
            hint={client.leadKeyHint}
            domain={client.websiteUrl && websiteDomain(client.websiteUrl)}
            siteUrl={getSiteUrl().origin}
            totalLeads={client.totalLeads}
          />
          <Card
            title="Change requests"
            action={
              <Link href="/admin/inbox" className={`${textLink} text-sm`}>
                Open the inbox →
              </Link>
            }
          >
            {requests.length === 0 ? (
              <p className="text-sm text-muted-foreground">No requests yet.</p>
            ) : (
              <ul className="text-sm">
                {requests.slice(0, 5).map((request) => (
                  <li
                    key={request.id}
                    className="flex items-start justify-between gap-3 border-t border-track py-2 first:border-t-0"
                  >
                    <span className="line-clamp-2 min-w-0 break-words">
                      {request.details}
                    </span>
                    <RequestPill status={request.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="flex min-w-0 flex-col gap-[18px]">
          <Card title="Website page">
            <WebsiteForm client={client} />
          </Card>
          <ConnectionsCard
            clientId={client.id}
            connection={{
              ga4PropertyId: analytics.ga4PropertyId,
              searchConsoleSite: analytics.searchConsoleSite,
              serviceAccount: analytics.serviceAccount,
              accountReady: analytics.accountReady,
              syncedLabel: analytics.analyticsSyncedAt
                ? `Last synced ${formatLagos(analytics.analyticsSyncedAt)}.`
                : "Not synced yet.",
              problem: analytics.analyticsProblem,
              problemSince:
                analytics.analyticsProblemAt &&
                formatLagos(analytics.analyticsProblemAt),
            }}
          />
          <Card title="Reports">
            {reports.length > 0 && (
              <ul className="mb-3 text-sm">
                {reports.map((report) => (
                  <ReportRow
                    key={report.id}
                    clientId={client.id}
                    report={report}
                    canPreview={isOwner}
                  />
                ))}
              </ul>
            )}
            <details open={reports.length === 0}>
              <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-green">
                + Add or replace a month
              </summary>
              <ReportForm
                clientId={client.id}
                defaultMonth={lagosDay(lagosMonthStart(now, -1)).slice(0, 7)}
              />
            </details>
          </Card>
          {invoices && (
            <InvoicesCard
              clientId={client.id}
              invoices={invoices.map((invoice) => ({
                id: invoice.id,
                number: formatInvoiceNumber(invoice.number),
                item: invoice.item,
                amount: formatNaira(invoice.amountKobo),
                date: invoice.paidAt
                  ? `paid ${formatLagos(invoice.paidAt, "date")}`
                  : `due ${formatLagos(invoice.dueAt, "date")}`,
                state: invoiceState(invoice, now),
              }))}
              defaults={{
                item: client.plan
                  ? `${client.plan} plan · ${monthLabel(lagosDay(lagosMonthStart(now, 1)).slice(0, 7))}`
                  : "",
                amount: client.feeKobo ? String(client.feeKobo / 100) : "",
                email: owner,
                dueDate: lagosDay(lagosMonthStart(now, 1)),
              }}
            />
          )}
        </div>
      </div>
    </main>
  );
}
