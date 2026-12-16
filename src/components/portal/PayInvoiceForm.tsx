"use client";

import { useActionState } from "react";

import { payInvoice } from "@/app/_actions/portal";
import { FormMessage } from "@/components/shell/FormMessage";

import { darkButton } from "./styles";

export function PayInvoiceForm({
  clientId,
  invoiceId,
  label,
}: {
  clientId: string;
  invoiceId: string;
  label: string;
}) {
  const [state, action, opening] = useActionState(payInvoice, null);
  return (
    <form action={action} className="flex flex-col items-start gap-1.5">
      <input type="hidden" name="clientId" value={clientId} />
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <button type="submit" disabled={opening} className={darkButton}>
        {opening ? "Opening Paystack…" : "Pay now"}
        <span className="sr-only"> {label}</span>
      </button>
      <FormMessage state={state} />
    </form>
  );
}
