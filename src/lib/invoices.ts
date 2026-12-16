import type { InvoiceStatus } from "@/generated/prisma/client";

/** How the Paystack webhook tells an invoice payment from a setup order. */
export const INVOICE_REFERENCE_PREFIX = "glinv-";

export function formatInvoiceNumber(number: number) {
  return `GLZ-${String(number).padStart(4, "0")}`;
}

/** DUE becomes OVERDUE by itself once the due day has passed in Lagos. */
export function invoiceState(
  invoice: { status: InvoiceStatus; dueAt: Date },
  now: Date,
) {
  return invoice.status === "DUE" && invoice.dueAt < now
    ? "OVERDUE"
    : invoice.status;
}
export type InvoiceState = ReturnType<typeof invoiceState>;
