import { EmptyState } from "@/components/portal/EmptyState";
import { WebsiteAnalytics } from "@/components/portal/analytics/WebsiteAnalytics";
import { ChangeRequestForm } from "@/components/portal/ChangeRequestForm";
import { Kpi, KpiGrid } from "@/components/portal/Kpi";
import { RequestPill, WEBSITE_LABELS } from "@/components/portal/Pill";
import { PortalPage } from "@/components/portal/PortalPage";
import { card, outlineButton } from "@/components/portal/styles";
import { formatAgo, formatLagos } from "@/lib/lagos-time";
import { websiteDomain } from "@/lib/website-url";
import { openPortalPage } from "@/server/portal-page";
import { listChangeRequests } from "@/server/services/change-requests";
import { getWebsiteAnalytics } from "@/server/services/website-analytics";

export default async function WebsitePage() {
  const { client } = await openPortalPage("website");
  const now = new Date();
  const [requests, analytics] = await Promise.all([
    listChangeRequests(client.id),
    getWebsiteAnalytics(client.id, now),
  ]);
  const status = WEBSITE_LABELS[client.websiteStatus];
  const domain = client.websiteUrl && websiteDomain(client.websiteUrl);
  const open = requests.filter(({ status }) => status !== "DONE").length;

  return (
    <PortalPage
      title="Website"
      intro="Your site, who visits it, and changes you’d like."
      actions={
        client.websiteUrl && (
          <a
            href={client.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={outlineButton}
          >
            Visit {domain} ↗
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        )
      }
    >
      <KpiGrid>
        <Kpi
          label="Status"
          value={status.label}
          note={status.hint}
          tone={client.websiteStatus === "LIVE" ? "good" : "muted"}
        />
        <Kpi
          label="Address"
          value={domain ?? "Not set yet"}
          note={domain ? "Your web address" : "We’ll add it when it’s ready"}
        />
        <Kpi
          label="Open change requests"
          value={open}
          note={open ? "We’re on it" : "Nothing waiting"}
        />
      </KpiGrid>

      <WebsiteAnalytics data={analytics} />

      <div className="flex flex-wrap items-start gap-4">
        <section className={`${card} min-w-0 flex-[2_1_480px] overflow-hidden`}>
          <h2 className="px-5 py-4 text-[19px] font-bold">Your site</h2>
          {client.websiteShotAt ? (
            // A private file behind a redirect: next/image can't optimise it.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`/portal/files/${client.id}/screenshot?v=${client.websiteShotAt.getTime()}`}
              alt={`The ${domain ?? client.name} website`}
              className="block aspect-[16/10] w-full border-y border-border bg-bg object-cover object-top"
            />
          ) : (
            <div className="border-y border-border bg-bg">
              <EmptyState title="No picture yet">
                We’ll put a picture of your website here once there’s something
                to show.
              </EmptyState>
            </div>
          )}
          <div className="px-5 py-4">
            <h3 className="font-bold">Last update</h3>
            {client.websiteNote ? (
              <p className="mt-1 whitespace-pre-line">
                {client.websiteNote}
                {client.websiteNoteAt && (
                  <span className="mt-1 block text-[13px] text-muted-foreground">
                    {formatLagos(client.websiteNoteAt, "date")}
                  </span>
                )}
              </p>
            ) : (
              <p className="mt-1 text-muted-foreground">
                When we change something on your site, we’ll note it here.
              </p>
            )}
          </div>
        </section>

        <section className={`${card} min-w-0 flex-[1_1_320px] p-5`}>
          <h2 className="mb-3 text-lg font-bold">Change requests</h2>
          {requests.length === 0 ? (
            <p className="border-t border-track py-3 text-sm text-muted-foreground">
              Nothing yet. Tell us below what you’d like changed.
            </p>
          ) : (
            <ul>
              {requests.map((request) => (
                <li
                  key={request.id}
                  className="flex items-start justify-between gap-3 border-t border-track py-2.5"
                >
                  <div className="min-w-0">
                    <p className="line-clamp-3 text-sm font-semibold break-words whitespace-pre-line">
                      {request.details}
                    </p>
                    <p className="text-[13px] text-muted-foreground">
                      {request.doneAt
                        ? `Done ${formatLagos(request.doneAt, "date")}`
                        : `Asked ${formatAgo(request.createdAt, now).toLowerCase()}`}
                    </p>
                  </div>
                  <RequestPill status={request.status} />
                </li>
              ))}
            </ul>
          )}
          <ChangeRequestForm clientId={client.id} />
        </section>
      </div>
    </PortalPage>
  );
}
