import Link from "next/link";

import { EmptyState } from "@/components/portal/EmptyState";
import { LeadEmailsForm } from "@/components/portal/LeadEmailsForm";
import { LeadFunnel } from "@/components/portal/LeadFunnel";
import { LeadsTable } from "@/components/portal/LeadsTable";
import { PortalPage } from "@/components/portal/PortalPage";
import { card, outlineButton } from "@/components/portal/styles";
import { LEAD_STATUS_LABELS, LEAD_STATUSES } from "@/lib/leads";
import { leadFiltersSchema, type LeadFilters } from "@/lib/validation/portal";
import { openPortalPage } from "@/server/portal-page";
import { getLeadEmails } from "@/server/services/lead-emails";
import { getLeadsPage, LEADS_SHOWN } from "@/server/services/leads";

function query({ status, q }: LeadFilters) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  return params.size ? `?${params}` : "";
}

export default async function LeadsPage({
  searchParams,
}: PageProps<"/portal/leads">) {
  const { client, user } = await openPortalPage("leads");
  const filters = leadFiltersSchema.parse(await searchParams);
  const now = new Date();
  const [{ leads, counts, total, funnel }, emails] = await Promise.all([
    getLeadsPage(client.id, filters, now),
    getLeadEmails(user.id, client.id),
  ]);

  return (
    <PortalPage
      title="Leads"
      intro="Every enquiry, where it came from and what happened next."
      actions={
        total > 0 && (
          // Not a <Link>: it downloads a file.
          <a
            href={`/portal/files/${client.id}/leads${query(filters)}`}
            className={outlineButton}
          >
            Export CSV
          </a>
        )
      }
    >
      {funnel.enquiries > 0 && <LeadFunnel {...funnel} />}
      <section className={`${card} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <nav aria-label="Filter by status" className="flex flex-wrap gap-1.5">
            {[undefined, ...LEAD_STATUSES].map((status) => {
              const active = filters.status === status;
              return (
                <Link
                  key={status ?? "all"}
                  href={`/portal/leads${query({ ...filters, status })}`}
                  aria-current={active ? "true" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-semibold no-underline ${
                    active
                      ? "border-ink bg-ink text-white"
                      : "border-border-strong bg-white text-ink hover:bg-bg"
                  }`}
                >
                  {status ? LEAD_STATUS_LABELS[status] : "All"} ·{" "}
                  {status ? counts[status] : total}
                </Link>
              );
            })}
          </nav>
          <form role="search" className="flex flex-wrap gap-2">
            {filters.status && (
              <input type="hidden" name="status" value={filters.status} />
            )}
            <input
              type="search"
              name="q"
              aria-label="Search leads"
              placeholder="Name, phone or interest"
              defaultValue={filters.q}
              className="min-h-11 w-56 rounded-full border border-border-strong bg-white px-4 text-sm placeholder:text-muted-foreground"
            />
            <button type="submit" className={`${outlineButton} text-sm`}>
              Search
            </button>
          </form>
        </div>
        {leads.length > 0 ? (
          <LeadsTable clientId={client.id} leads={leads} now={now} />
        ) : total > 0 ? (
          <EmptyState title="No leads match">
            Try another status or clear the search.
          </EmptyState>
        ) : (
          <EmptyState title="Your leads will show here">
            We’re connecting the contact form on your website. From then on,
            every enquiry lands here with where it came from, and we email you
            the moment it arrives.
          </EmptyState>
        )}
        {leads.length === LEADS_SHOWN && (
          <p className="border-t border-track px-5 py-3 text-sm text-muted-foreground">
            Showing the newest {LEADS_SHOWN}. Export CSV has all of them.
          </p>
        )}
      </section>
      {emails && <LeadEmailsForm clientId={client.id} current={emails} />}
    </PortalPage>
  );
}
