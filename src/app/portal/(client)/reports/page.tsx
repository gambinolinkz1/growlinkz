import { ReportsView } from "@/components/portal/ReportsView";
import { openPortalPage } from "@/server/portal-page";
import { listReports } from "@/server/services/reports";

/** The latest report; /portal/reports/2026-11 opens a given month. */
export default async function ReportsPage() {
  const { client } = await openPortalPage("reports");
  const reports = await listReports(client.id);
  return (
    <ReportsView
      clientId={client.id}
      manager={client.assignments[0]?.user.name ?? null}
      reports={reports}
      selected={reports[0] ?? null}
    />
  );
}
