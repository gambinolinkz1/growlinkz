import { formatAgo, formatLagos } from "@/lib/lagos-time";
import type { LeadRow } from "@/server/services/leads";

import { LeadStatusForm } from "./LeadStatusForm";
import { cell, headCell } from "./styles";

const COLUMNS = [
  "Name",
  "Contact",
  "Interested in",
  "Came from",
  "When",
  "Status",
];

export function LeadsTable({
  clientId,
  leads,
  now,
}: {
  clientId: string;
  leads: LeadRow[];
  now: Date;
}) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-sm">
        <caption className="sr-only">Leads, newest first</caption>
        <thead className="bg-bg">
          <tr>
            {COLUMNS.map((heading) => (
              <th key={heading} scope="col" className={headCell}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id} className="border-t border-track align-top">
              <td className={`${cell} max-w-48 font-semibold break-words`}>
                {lead.name}
              </td>
              <td className={cell}>
                {lead.phone && (
                  <a
                    href={`tel:${lead.phone.replace(/[^\d+]/g, "")}`}
                    className="block font-semibold text-green hover:text-green-dark"
                  >
                    {lead.phone}
                  </a>
                )}
                {lead.email && (
                  <a
                    href={`mailto:${encodeURIComponent(lead.email)}`}
                    className="block break-all text-green hover:text-green-dark"
                  >
                    {lead.email}
                  </a>
                )}
              </td>
              <td className={`${cell} max-w-72`}>
                {lead.interest ?? (lead.message ? "" : "—")}
                {lead.message && (
                  <details>
                    <summary className="cursor-pointer text-[13px] font-semibold text-ink-2">
                      Message
                    </summary>
                    <p className="mt-1 break-words whitespace-pre-line text-ink-3">
                      {lead.message}
                    </p>
                  </details>
                )}
              </td>
              <td className={`${cell} max-w-48 break-words`}>
                {lead.channel}
                {lead.sourceLabel && (
                  <span className="block text-[13px] text-muted-foreground">
                    {lead.sourceLabel}
                  </span>
                )}
              </td>
              <td className={`${cell} whitespace-nowrap text-muted-foreground`}>
                <time
                  dateTime={lead.createdAt.toISOString()}
                  title={formatLagos(lead.createdAt)}
                >
                  {formatAgo(lead.createdAt, now)}
                </time>
              </td>
              <td className={cell}>
                <LeadStatusForm
                  // A change saved elsewhere resets the menu.
                  key={lead.status}
                  clientId={clientId}
                  leadId={lead.id}
                  name={lead.name}
                  status={lead.status}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
