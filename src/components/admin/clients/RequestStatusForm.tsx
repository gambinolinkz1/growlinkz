"use client";

import { useActionState } from "react";

import { saveRequestStatus } from "@/app/_actions/client-admin";
import { control } from "@/components/admin/orders/form-styles";
import { FormMessage } from "@/components/shell/FormMessage";
import type { ChangeRequestStatus } from "@/generated/prisma/client";

const LABELS: Record<ChangeRequestStatus, string> = {
  NEW: "New",
  IN_PROGRESS: "In progress",
  DONE: "Done",
};

/** Saves as soon as it changes. The client sees the new status. */
export function RequestStatusForm({
  requestId,
  client,
  status,
}: {
  requestId: string;
  client: string;
  status: ChangeRequestStatus;
}) {
  const [state, action, saving] = useActionState(saveRequestStatus, null);
  return (
    <form action={action} className="w-40">
      <input type="hidden" name="requestId" value={requestId} />
      <select
        name="status"
        aria-label={`Status of the request from ${client}`}
        defaultValue={status}
        disabled={saving}
        onChange={(event) => event.target.form?.requestSubmit()}
        className={control}
      >
        {Object.entries(LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      {state && !state.ok && <FormMessage state={state} />}
    </form>
  );
}
