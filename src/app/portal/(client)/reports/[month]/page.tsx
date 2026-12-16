import { notFound } from "next/navigation";

import { ReportsView } from "@/components/portal/ReportsView";
import { openPortalPage } from "@/server/portal-page";
import { listReports } from "@/server/services/reports";

export default async function ReportPage({
  params,
}: PageProps<"/portal/reports/[month]">) {
  const { client } = await openPortalPage("reports");
  const { month } = await params;
  const reports = await listReports(client.id);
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
