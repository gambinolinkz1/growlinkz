"use client";

import { useActionState } from "react";

import { saveNameDecision } from "@/app/_actions/order-admin";

import { ActionMessage } from "./ActionMessage";
import { outlineButton, primaryButton } from "./form-styles";

/** Shown while a name is filed with CAC. Rejecting the first moves to backup. */
export function NameDecisionForm({
  orderId,
  name,
  isBackup,
  backupName,
}: {
  orderId: string;
  name: string;
  isBackup: boolean;
  backupName: string | null;
}) {
  const [state, action, saving] = useActionState(saveNameDecision, null);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <p className="text-sm">
        CAC’s answer on <strong>{name}</strong>
        {isBackup ? " (backup name)" : " (first choice)"}:
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          name="decision"
          value="APPROVED"
          disabled={saving}
          className={primaryButton}
        >
          Approved
        </button>
        <button
          type="submit"
          name="decision"
          value="REJECTED"
          disabled={saving}
          className={outlineButton}
        >
          Rejected
        </button>
      </div>
      <p className="text-xs text-muted-foreground">
        {isBackup
          ? "Rejected means both names failed: agree a new name with the customer."
          : `Rejected switches the order to the backup name, ${backupName ?? "none given"}.`}{" "}
        The customer is emailed either way.
      </p>
      <ActionMessage state={state} />
    </form>
  );
}
