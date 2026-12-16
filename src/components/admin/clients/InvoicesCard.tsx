"use client";

import { useActionState } from "react";

import {
  addInvoice,
  getPaymentLink,
  voidInvoice,
} from "@/app/_actions/client-admin";
import { Card } from "@/components/admin/orders/Card";
import {
  control,
  field,
  outlineButton,
  primaryButton,
} from "@/components/admin/orders/form-styles";
import { InvoicePill } from "@/components/portal/Pill";
import { FormMessage } from "@/components/shell/FormMessage";
import { useSavedForm } from "@/hooks/use-saved-form";
import type { InvoiceState } from "@/lib/invoices";

import { CopyBox } from "./CopyBox";

export type AdminInvoice = {
  id: string;
  number: string;
  item: string;
  amount: string;
  date: string;
  state: InvoiceState;
};

function InvoiceActions({
  clientId,
  invoice,
}: {
  clientId: string;
  invoice: AdminInvoice;
}) {
  const [link, getLink, linking] = useActionState(getPaymentLink, null);
  const [cancelled, cancel, cancelling] = useActionState(voidInvoice, null);
  const ids = (
    <>
      <input type="hidden" name="clientId" value={clientId} />
      <input type="hidden" name="invoiceId" value={invoice.id} />
    </>
  );
  return (
    <div className="flex flex-col gap-2 pt-2">
      <div className="flex flex-wrap items-center gap-3">
        <form action={getLink}>
          {ids}
          <button type="submit" disabled={linking} className={outlineButton}>
            {linking ? "Asking Paystack…" : "Payment link"}
            <span className="sr-only"> for {invoice.number}</span>
          </button>
        </form>
        <form action={cancel}>
          {ids}
          <button
            type="submit"
            disabled={cancelling}
            className="min-h-11 cursor-pointer text-sm font-semibold text-red-text disabled:opacity-70"
          >
            Cancel invoice
            <span className="sr-only"> {invoice.number}</span>
          </button>
        </form>
      </div>
      {link?.link ? (
        <CopyBox label="Payment link" text={link.link} />
      ) : (
        <FormMessage state={link} />
      )}
      {cancelled && !cancelled.ok && <FormMessage state={cancelled} />}
    </div>
  );
}

/** OWNER only: the page doesn't render it for anyone else. */
export function InvoicesCard({
  clientId,
  invoices,
  defaults,
}: {
  clientId: string;
  invoices: AdminInvoice[];
  defaults: { item: string; amount: string; email: string; dueDate: string };
}) {
  const { state, saving, form } = useSavedForm(addInvoice, { clear: true });
  return (
    <Card title="Invoices">
      {invoices.length === 0 ? (
        <p className="text-sm text-muted-foreground">No invoices yet.</p>
      ) : (
        <ul>
          {invoices.map((invoice) => (
            <li
              key={invoice.id}
              className="border-t border-track py-3 text-sm first:border-t-0"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold break-words">
                    {invoice.number} · {invoice.item}
                  </p>
                  <p className="text-[13px] text-muted-foreground">
                    {invoice.amount} · {invoice.date}
                  </p>
                </div>
                <InvoicePill state={invoice.state} />
              </div>
              {(invoice.state === "DUE" || invoice.state === "OVERDUE") && (
                <InvoiceActions clientId={clientId} invoice={invoice} />
              )}
            </li>
          ))}
        </ul>
      )}
      <details className="mt-3 border-t border-border">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-green">
          + New invoice
        </summary>
        <form {...form} className="flex flex-col gap-4 pt-2">
          <input type="hidden" name="clientId" value={clientId} />
          <label className={field}>
            What it’s for
            <input
              name="item"
              required
              maxLength={120}
              defaultValue={defaults.item}
              className={control}
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={field}>
              Amount (₦)
              <input
                name="amountKobo"
                required
                inputMode="decimal"
                defaultValue={defaults.amount}
                className={control}
              />
            </label>
            <label className={field}>
              Due date
              <input
                type="date"
                name="dueAt"
                required
                defaultValue={defaults.dueDate}
                className={control}
              />
            </label>
          </div>
          <label className={field}>
            Receipt goes to
            <input
              type="email"
              name="billedEmail"
              required
              maxLength={200}
              defaultValue={defaults.email}
              className={control}
            />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? "Making…" : "Make invoice"}
            </button>
            <FormMessage state={state} />
          </div>
        </form>
      </details>
      {/* Outside the form, so it stays after the fields reset. */}
      {state?.link && (
        <div className="mt-3">
          <CopyBox label="Payment link" text={state.link} />
        </div>
      )}
    </Card>
  );
}
