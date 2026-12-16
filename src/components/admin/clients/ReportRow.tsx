"use client";

import { useActionState } from "react";

import { previewReport, saveReportStatus } from "@/app/_actions/client-admin";
import { ReportPill } from "@/components/portal/Pill";
import { textLink } from "@/components/portal/styles";
import { FormMessage } from "@/components/shell/FormMessage";
import { monthLabel } from "@/lib/lagos-time";
import type { ClientReport } from "@/server/services/reports";

/** One month in Client detail. `canPreview` is for the OWNER. */
export function ReportRow({
  clientId,
  report,
  canPreview,
}: {
  clientId: string;
  report: Pick<ClientReport, "id" | "month" | "headline" | "status">;
  canPreview: boolean;
}) {
  const [state, setStatus, saving] = useActionState(saveReportStatus, null);
  const published = report.status === "PUBLISHED";
  const month = monthLabel(report.month);
  const button = `${textLink} cursor-pointer disabled:opacity-70`;
  return (
    <li className="border-t border-track py-2 first:border-t-0">
      <div className="flex items-start justify-between gap-3">
        <span className="min-w-0 break-words">
          <strong>{month}</strong> · {report.headline}
        </span>
        <ReportPill status={report.status} />
      </div>
      <div className="flex flex-wrap items-center gap-x-4">
        <form action={setStatus}>
          <input type="hidden" name="clientId" value={clientId} />
          <input type="hidden" name="reportId" value={report.id} />
          <input
            type="hidden"
            name="status"
            value={published ? "DRAFT" : "PUBLISHED"}
          />
          <button type="submit" disabled={saving} className={button}>
            {published ? "Back to draft" : "Publish"}
            <span className="sr-only"> {month}</span>
          </button>
        </form>
        {canPreview && (
          <form action={previewReport}>
            <input type="hidden" name="clientId" value={clientId} />
            <input type="hidden" name="month" value={report.month} />
            <button type="submit" className={button}>
              Preview as client
              <span className="sr-only">: {month}</span>
            </button>
          </form>
        )}
        <a
          href={`/portal/files/${clientId}/reports/${report.id}`}
          className={textLink}
        >
          PDF<span className="sr-only"> for {month}</span>
        </a>
      </div>
      <FormMessage state={state} />
    </li>
  );
}
