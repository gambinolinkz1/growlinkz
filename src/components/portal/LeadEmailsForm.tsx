"use client";

import { saveLeadEmails } from "@/app/_actions/portal";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";
import type { LeadEmails } from "@/generated/prisma/client";
import { LEAD_EMAIL_LABELS } from "@/lib/leads";

import { card, outlineButton } from "./styles";

/** Each person at the client chooses for themselves. */
export function LeadEmailsForm({
  clientId,
  current,
}: {
  clientId: string;
  current: LeadEmails;
}) {
  const { state, saving, form } = useSavedForm(saveLeadEmails);
  return (
    <form {...form} className={`${card} p-5`}>
      <input type="hidden" name="clientId" value={clientId} />
      <fieldset>
        <legend className="text-lg font-bold">Emails to you</legend>
        <p className="text-sm text-muted-foreground">
          The daily summary comes at 7am with yesterday’s leads.
        </p>
        <div className="my-2 flex flex-wrap gap-x-6">
          {(Object.keys(LEAD_EMAIL_LABELS) as LeadEmails[]).map((option) => (
            <label key={option} className="flex min-h-11 items-center gap-2">
              <input
                type="radio"
                name="leadEmails"
                value={option}
                defaultChecked={option === current}
                className="size-5 accent-green"
              />
              {LEAD_EMAIL_LABELS[option]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={saving} className={outlineButton}>
          {saving ? "Saving…" : "Save"}
        </button>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
