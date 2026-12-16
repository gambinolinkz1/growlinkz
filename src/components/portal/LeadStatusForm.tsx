"use client";

import { useActionState } from "react";

import { saveLeadStatus } from "@/app/_actions/portal";
import type { LeadStatus } from "@/generated/prisma/client";
import { LEAD_STATUS_LABELS, LEAD_STATUSES } from "@/lib/leads";

const TONES: Record<LeadStatus, string> = {
  NEW: "bg-green-soft text-green-dark",
  CONTACTED: "bg-amber-soft text-amber-text",
  WON: "bg-ink text-lime",
  LOST: "bg-toggle text-ink-2",
};

/** A menu that looks like the status pill and saves as soon as it changes. */
export function LeadStatusForm({
  clientId,
  leadId,
  name,
  status,
}: {
  clientId: string;
  leadId: string;
  name: string;
  status: LeadStatus;
}) {
  const [state, action, saving] = useActionState(saveLeadStatus, null);
  return (
    <form action={action}>
      <input type="hidden" name="clientId" value={clientId} />
      <input type="hidden" name="leadId" value={leadId} />
      <select
        name="status"
        aria-label={`Status of ${name}`}
        defaultValue={status}
        disabled={saving}
        onChange={(event) => event.target.form?.requestSubmit()}
        className={`min-h-11 cursor-pointer rounded-full px-3 text-[13px] font-semibold disabled:opacity-70 ${TONES[status]}`}
      >
        {LEAD_STATUSES.map((option) => (
          <option key={option} value={option} className="bg-white text-ink">
            {LEAD_STATUS_LABELS[option]}
          </option>
        ))}
      </select>
      {state && !state.ok && (
        <p role="alert" className="mt-1 max-w-40 text-xs text-red-text">
          {state.message}
        </p>
      )}
    </form>
  );
}
