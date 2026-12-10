"use client";

import { useActionState } from "react";

import { saveLawyer } from "@/app/_actions/order-admin";

import { ActionMessage } from "./ActionMessage";
import { control, field, outlineButton } from "./form-styles";

export function AssignLawyerForm({
  orderId,
  current,
  lawyers,
}: {
  orderId: string;
  current: string | null;
  lawyers: { id: string; name: string; email: string }[];
}) {
  const [state, action, saving] = useActionState(saveLawyer, null);
  if (lawyers.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No one has the lawyer role yet. Give a team member the LAWYER role to
        assign orders.
      </p>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="orderId" value={orderId} />
      <label className={`${field} flex-1`}>
        Lawyer
        <select
          name="lawyerId"
          defaultValue={current ?? ""}
          className={control}
        >
          <option value="">Not assigned</option>
          {lawyers.map((lawyer) => (
            <option key={lawyer.id} value={lawyer.id}>
              {lawyer.name} ({lawyer.email})
            </option>
          ))}
        </select>
      </label>
      <button type="submit" disabled={saving} className={outlineButton}>
        {saving ? "Saving…" : "Assign"}
      </button>
      <div className="basis-full">
        <ActionMessage state={state} />
      </div>
    </form>
  );
}
