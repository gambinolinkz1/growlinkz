import { notFound } from "next/navigation";

import { ReportsView } from "@/components/portal/ReportsView";
import { openPortalPage } from "@/server/portal-page";
import { listReports } from "@/server/services/reports";

/** With ?preview the OWNER also sees this month while it is a draft. */
export default async function ReportPage({
  params,
  searchParams,
}: PageProps<"/portal/reports/[month]">) {
  const { client, user } = await openPortalPage("reports");
  const { month } = await params;
  const preview =
    user.agencyRole === "OWNER" && (await searchParams).preview !== undefined;
  // Other months' drafts stay out: this is what the client will see.
  const reports = (await listReports(client.id, { drafts: preview })).filter(
    (report) => report.status === "PUBLISHED" || report.month === month,
  );
  const selected = reports.find((report) => report.month === month);
  if (!selected) notFound();
  return (
    <ReportsView
      clientId={client.id}
      manager={client.assignments[0]?.user.name ?? null}
      reports={reports}
      selected={selected}
    />
  );
}
