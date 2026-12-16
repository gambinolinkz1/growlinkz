"use client";

import { useActionState } from "react";

import { newLeadKey } from "@/app/_actions/client-admin";
import { Card } from "@/components/admin/orders/Card";
import { outlineButton } from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";

import { CopyBox } from "./CopyBox";
import { leadFormSnippet } from "./lead-form-snippet";

export function LeadKeyCard({
  clientId,
  hint,
  domain,
  siteUrl,
  totalLeads,
}: {
  clientId: string;
  hint: string | null;
  domain: string | null;
  siteUrl: string;
  totalLeads: number;
}) {
  const [state, action, making] = useActionState(newLeadKey, null);
  const endpoint = state?.secret && `${siteUrl}/api/leads/${state.secret}`;
  return (
    <Card title="Website contact form">
      <div className="flex flex-col gap-3 text-sm">
        <p>
          {domain
            ? `Forms on ${domain} (with or without www) can send enquiries here.`
            : "Add the client’s website above first. Only that domain can send enquiries."}{" "}
          {hint
            ? `The key in use ends in ${hint}. ${totalLeads} ${totalLeads === 1 ? "lead" : "leads"} so far.`
            : "There’s no key yet."}
        </p>
        {endpoint ? (
          <>
            <FormMessage state={state} />
            <CopyBox label="Address" text={endpoint} />
            <CopyBox label="Example form" text={leadFormSnippet(endpoint)} />
          </>
        ) : (
          <form action={action} className="flex flex-col items-start gap-2">
            <input type="hidden" name="clientId" value={clientId} />
            <button type="submit" disabled={making} className={outlineButton}>
              {hint ? "Replace the key" : "Make a key"}
            </button>
            {hint && (
              <p className="text-muted-foreground">
                The old key stops working at once, so update the website
                straight after.
              </p>
            )}
            <FormMessage state={state} />
          </form>
        )}
      </div>
    </Card>
  );
}
