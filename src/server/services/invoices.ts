import "server-only";

import { randomUUID } from "node:crypto";

import * as Sentry from "@sentry/nextjs";

import { formatInvoiceNumber, INVOICE_REFERENCE_PREFIX } from "@/lib/invoices";
import type { InvoiceInput } from "@/lib/validation/client-admin";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { paystackMode } from "@/server/integrations/paystack/config";
import { initializeTransaction } from "@/server/integrations/paystack/initialize-transaction";

/** Newest first. Callers have checked access to the client. */
export async function listInvoices(clientId: string) {
  return db.invoice.findMany({
    where: { clientId },
    select: {
      id: true,
      number: true,
      item: true,
      amountKobo: true,
      status: true,
      dueAt: true,
      paidAt: true,
      createdAt: true,
      billedEmail: true,
    },
    orderBy: { number: "desc" },
  });
}
export type InvoiceRow = Awaited<ReturnType<typeof listInvoices>>[number];

/** The unpaid invoice due first, overdue ones included. */
export function getNextInvoice(clientId: string) {
  return db.invoice.findFirst({
    where: { clientId, status: "DUE" },
    select: { id: true, number: true, amountKobo: true, dueAt: true },
    orderBy: { dueAt: "asc" },
  });
}

/**
 * A new Paystack checkout for an unpaid invoice. Each call is its own
 * reference, because Paystack accepts a reference once; the webhook marks
 * the invoice paid whichever one is used.
 */
export async function createInvoiceCheckout(
  ids: { clientId: string; invoiceId: string },
  urls: { callbackUrl: string; cancelUrl: string },
): Promise<string> {
  if (paystackMode() === "off") {
    throw new ValidationError("Online payment isn’t switched on yet.");
  }
  const invoice = await db.invoice.findFirst({
    where: { id: ids.invoiceId, clientId: ids.clientId },
  });
  if (!invoice) throw new NotFoundError();
  if (invoice.status !== "DUE") {
    throw new ValidationError(
      invoice.status === "PAID"
        ? "This invoice is already paid."
        : "This invoice was cancelled.",
    );
  }
  const reference = `${INVOICE_REFERENCE_PREFIX}${randomUUID()}`;
  await db.invoicePayment.create({
    data: { invoiceId: invoice.id, reference, amountKobo: invoice.amountKobo },
  });
  try {
    return await initializeTransaction({
      email: invoice.billedEmail,
      amountKobo: invoice.amountKobo,
      reference,
      orderNumber: formatInvoiceNumber(invoice.number),
      ...urls,
    });
  } catch (error) {
    // Only if still pending: a webhook must always win.
    await db.invoicePayment.updateMany({
      where: { reference, status: "PENDING" },
      data: { status: "FAILED" },
    });
    throw error;
  }
}

/** OWNER only (checked by the caller). The amount can't be edited later. */
export async function createInvoice(actorUserId: string, input: InvoiceInput) {
  return db.$transaction(async (tx) => {
    const invoice = await tx.invoice.create({
      data: { ...input, createdByUserId: actorUserId },
      select: { id: true, number: true },
    });
    await tx.auditLog.create({
      data: {
        actorUserId,
        clientId: input.clientId,
        action: "invoice.created",
        detail: { invoiceId: invoice.id, amountKobo: input.amountKobo },
      },
    });
    return invoice;
  });
}

/** The link the OWNER sends: anyone with it can pay, without signing in. */
export async function createPaymentLink(
  ids: { clientId: string; invoiceId: string },
  origin: string,
) {
  const thanks = new URL("/pay/thanks", origin).href;
  return createInvoiceCheckout(ids, { callbackUrl: thanks, cancelUrl: thanks });
}

/** The same, but the invoice is already saved, so a failure isn't fatal. */
export async function tryPaymentLink(
  ids: { clientId: string; invoiceId: string },
  origin: string,
) {
  try {
    return await createPaymentLink(ids, origin);
  } catch (error) {
    if (!(error instanceof ValidationError)) {
      Sentry.captureException(error, { tags: { action: "invoice.link" } });
    }
    return null;
  }
}

export async function cancelInvoice(
  actorUserId: string,
  ids: { clientId: string; invoiceId: string },
) {
  const { count } = await db.invoice.updateMany({
    where: { id: ids.invoiceId, clientId: ids.clientId, status: "DUE" },
    data: { status: "CANCELLED" },
  });
  if (count === 0) {
    throw new ValidationError("Only an unpaid invoice can be cancelled.");
  }
  await db.auditLog.create({
    data: {
      actorUserId,
      clientId: ids.clientId,
      action: "invoice.cancelled",
      detail: { invoiceId: ids.invoiceId },
    },
  });
}

/** After Paystack sends someone back: has our webhook confirmed it yet? */
export async function getInvoicePaymentState(
  clientId: string,
  reference: string,
) {
  const payment = await db.invoicePayment.findFirst({
    where: { reference, invoice: { clientId } },
    select: { status: true },
  });
  return payment?.status ?? null;
}
