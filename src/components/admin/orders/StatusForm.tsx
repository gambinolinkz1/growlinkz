"use client";

import { useActionState } from "react";

import { saveOrderStatus } from "@/app/_actions/order-admin";
import type { OrderStatus } from "@/generated/prisma/client";
import { ORDER_STATUS_LABELS, type SettableStatus } from "@/lib/order-status";

import { ActionMessage } from "./ActionMessage";
import { control, field, primaryButton } from "./form-styles";

export function StatusForm({
  orderId,
  status,
  options,
}: {
  orderId: string;
  status: OrderStatus;
  options: readonly SettableStatus[];
}) {
  const [state, action, saving] = useActionState(saveOrderStatus, null);
  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <label className={field}>
        Move to
        <select
          name="status"
          defaultValue={options.find((option) => option !== status) ?? ""}
          className={control}
        >
          {options.map((option) => (
            <option key={option} value={option} disabled={option === status}>
              {ORDER_STATUS_LABELS[option]}
              {option === status ? " (now)" : ""}
            </option>
          ))}
        </select>
      </label>
      <label className={field}>
        Message to the customer (optional)
        <textarea
          name="message"
          rows={2}
          maxLength={1000}
          className={control}
        />
        <span className="font-normal text-muted-foreground">
          Shown on their tracker and in the email we send them.
        </span>
      </label>
      <button type="submit" disabled={saving} className={primaryButton}>
        {saving ? "Saving…" : "Change status and email customer"}
      </button>
      <ActionMessage state={state} />
    </form>
  );
}
