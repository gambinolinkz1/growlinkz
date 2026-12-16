import { z } from "zod";

import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { joinVersions } from "@/config/order-terms";
import { isPaidOrder } from "@/lib/order-status";

import { addOnSchema, orderItemsSchema } from "./order-items";

const chargeSchema = z.object({
  event: z.literal("charge.success"),
  data: z.looseObject({
    status: z.literal("success"),
    reference: z.string().min(1),
    amount: z.number().int(),
    currency: z.string(),
    paid_at: z.string().nullish(),
  }),
});
export type ChargeSuccess = z.infer<typeof chargeSchema>;

/** A successful charge, or null for anything we don't act on. */
export function parseChargeSuccess(body: unknown): ChargeSuccess | null {
  return chargeSchema.safeParse(body).data ?? null;
}

/** Drops the saved-card token: it could be used to charge the card again. */
export function withoutCardToken(event: ChargeSuccess): Prisma.InputJsonObject {
  const data: Record<string, unknown> = { ...event.data };
  delete data.authorization;
  return { event: event.event, data: data as Prisma.InputJsonObject };
}

export function chargePaidAt(event: ChargeSuccess, now: Date) {
  const date = new Date(event.data.paid_at ?? "");
  return Number.isNaN(date.getTime()) ? now : date;
}

export type ChargeOutcome =
  | { result: "unknown-reference" }
  | { result: "mismatch"; orderId: string }
  | {
      result: "paid" | "already-paid";
      orderId: string;
      /** Set when it paid for a service added to the order later. */
      addOnPaymentId?: string;
    }
  /** Money received for an order that was cancelled or refunded. */
  | { result: "paid-not-pending"; orderId: string }
  | { result: "invoice-paid" | "invoice-already-paid" }
  /** "Not due": paid twice, or cancelled. Someone has to refund it. */
  | { result: "invoice-mismatch" | "invoice-not-due"; invoiceId: string };

/**
 * Records a successful charge once per reference. The order becomes PAID only
 * if the amount is exactly its total, in naira.
 */
export async function recordCharge(
  db: Pick<PrismaClient, "$transaction">,
  event: ChargeSuccess,
  now: Date,
): Promise<ChargeOutcome> {
  const { reference, amount, currency } = event.data;
  return db.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { reference },
      include: { order: { select: { totalKobo: true } } },
    });
    if (!payment) return { result: "unknown-reference" };
    if (payment.addOn) return recordAddOn(tx, payment, event, now);
    const { orderId } = payment;
    if (payment.status === "PAID") return { result: "already-paid", orderId };

    const raw = withoutCardToken(event);
    if (
      currency !== "NGN" ||
      amount !== payment.amountKobo ||
      amount !== payment.order.totalKobo
    ) {
      await tx.payment.updateMany({
        where: { id: payment.id, status: { not: "PAID" } },
        data: { status: "MISMATCH", raw },
      });
      return { result: "mismatch", orderId };
    }

    // The status condition makes one of two simultaneous deliveries win.
    const claimed = await tx.payment.updateMany({
      where: { id: payment.id, status: { not: "PAID" } },
      data: { status: "PAID", paidAt: chargePaidAt(event, now), raw },
    });
    if (claimed.count === 0) return { result: "already-paid", orderId };

    const order = await tx.order.updateMany({
      where: { id: orderId, status: "PENDING_PAYMENT" },
      data: { status: "PAID" },
    });
    return {
      result: order.count === 1 ? "paid" : "paid-not-pending",
      orderId,
    };
  });
}

/**
 * A service added to an order that was already paid. The items and total
 * change only now, so an order never lists something nobody paid for. Its
 * status stays where the lawyer left it.
 */
async function recordAddOn(
  tx: Prisma.TransactionClient,
  payment: {
    id: string;
    orderId: string;
    status: string;
    amountKobo: number;
    addOn: Prisma.JsonValue;
  },
  event: ChargeSuccess,
  now: Date,
): Promise<ChargeOutcome> {
  const { id, orderId } = payment;
  const done = { orderId, addOnPaymentId: id };
  if (payment.status === "PAID") return { result: "already-paid", ...done };

  const raw = withoutCardToken(event);
  const order = await tx.order.findUniqueOrThrow({
    where: { id: orderId },
    select: { status: true, items: true, totalKobo: true, termsVersion: true },
  });
  const items = orderItemsSchema.parse(order.items);
  const { items: added, termsVersion } = addOnSchema.parse(payment.addOn);
  // A second tab may have paid for the same thing: a person must refund it.
  const duplicate = added.some((a) => items.some((item) => item.key === a.key));
  if (
    event.data.currency !== "NGN" ||
    event.data.amount !== payment.amountKobo ||
    duplicate ||
    !isPaidOrder(order.status)
  ) {
    await tx.payment.updateMany({
      where: { id, status: { not: "PAID" } },
      data: { status: "MISMATCH", raw },
    });
    return { result: "mismatch", orderId };
  }

  const claimed = await tx.payment.updateMany({
    where: { id, status: { not: "PAID" } },
    data: { status: "PAID", paidAt: chargePaidAt(event, now), raw },
  });
  if (claimed.count === 0) return { result: "already-paid", ...done };
  const updated = await tx.order.updateMany({
    where: { id: orderId, status: order.status, totalKobo: order.totalKobo },
    data: {
      items: [...items, ...added],
      totalKobo: order.totalKobo + payment.amountKobo,
      termsVersion: joinVersions(order.termsVersion, termsVersion),
    },
  });
  // Someone changed the order in between: undo, and let Paystack retry.
  if (updated.count === 0) throw new Error("Order changed during payment");
  await tx.orderUpdate.create({
    data: {
      orderId,
      kind: "NOTE",
      message: `${added.map((item) => item.label).join(" + ")} added to your order. Payment received.`,
      public: true,
    },
  });
  return { result: "paid", ...done };
}

export type WebhookDeps = {
  secretKey: string | undefined;
  verify: (body: string, signature: string | null, key: string) => boolean;
  record: (event: ChargeSuccess) => Promise<ChargeOutcome>;
  /** Must be safe to repeat for the same order or add-on payment. */
  emitPaid: (orderId: string, addOnPaymentId?: string) => Promise<void>;
  alert: (message: string, recordId?: string) => void;
};

/**
 * Returns the HTTP status. Anything but 200 makes Paystack try again, so a
 * failure to save or to queue the emails throws and is retried.
 */
export async function handlePaystackWebhook(
  deps: WebhookDeps,
  rawBody: string,
  signature: string | null,
): Promise<200 | 400 | 401 | 503> {
  if (!deps.secretKey) return 503;
  if (!deps.verify(rawBody, signature, deps.secretKey)) return 401;

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return 400;
  }
  const event = parseChargeSuccess(body);
  if (!event) return 200;

  const outcome = await deps.record(event);
  switch (outcome.result) {
    case "unknown-reference":
      deps.alert("Paystack charge for an unknown reference");
      return 200;
    case "mismatch":
      deps.alert("Paystack amount doesn't match the order", outcome.orderId);
      return 200;
    case "paid-not-pending":
      deps.alert("Payment for an order not awaiting one", outcome.orderId);
      return 200;
    case "invoice-mismatch":
      deps.alert(
        "Paystack amount doesn't match the invoice",
        outcome.invoiceId,
      );
      return 200;
    case "invoice-not-due":
      deps.alert("Payment for an invoice not awaiting one", outcome.invoiceId);
      return 200;
    case "invoice-paid":
    case "invoice-already-paid":
      return 200;
    case "paid":
    case "already-paid":
      // Repeats too: the first delivery may have failed right here.
      await deps.emitPaid(outcome.orderId, outcome.addOnPaymentId);
      return 200;
  }
}
