import type { PrismaClient } from "@/generated/prisma/client";

import {
  chargePaidAt,
  withoutCardToken,
  type ChargeOutcome,
  type ChargeSuccess,
} from "./paystack-webhook-logic";

/**
 * Records a successful charge for an invoice, once per reference. The invoice
 * becomes PAID only if the amount is exactly its total, in naira.
 */
export async function recordInvoiceCharge(
  db: Pick<PrismaClient, "$transaction">,
  event: ChargeSuccess,
  now: Date,
): Promise<ChargeOutcome> {
  const { reference, amount, currency } = event.data;
  return db.$transaction(async (tx) => {
    const payment = await tx.invoicePayment.findUnique({
      where: { reference },
      select: {
        id: true,
        invoiceId: true,
        amountKobo: true,
        invoice: { select: { amountKobo: true } },
      },
    });
    if (!payment) return { result: "unknown-reference" };
    const { invoiceId } = payment;
    const raw = withoutCardToken(event);
    const matches =
      currency === "NGN" &&
      amount === payment.amountKobo &&
      amount === payment.invoice.amountKobo;
    const paidAt = chargePaidAt(event, now);

    // The status condition makes one of two simultaneous deliveries win.
    const claimed = await tx.invoicePayment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: matches
        ? { status: "PAID", paidAt, raw }
        : { status: "MISMATCH", raw },
    });
    if (claimed.count === 0) return { result: "invoice-already-paid" };
    if (!matches) return { result: "invoice-mismatch", invoiceId };

    const invoice = await tx.invoice.updateMany({
      where: { id: invoiceId, status: "DUE" },
      data: { status: "PAID", paidAt },
    });
    return invoice.count === 1
      ? { result: "invoice-paid" }
      : { result: "invoice-not-due", invoiceId };
  });
}
