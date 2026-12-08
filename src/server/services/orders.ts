import "server-only";

import { randomUUID } from "node:crypto";

import * as Sentry from "@sentry/nextjs";
import { z } from "zod";

import { ORDER_TERMS } from "@/config/order-terms";
import { inngest } from "@/inngest/client";
import { paymentState } from "@/lib/payment-state";
import { formatOrderNumber, priceOrder } from "@/lib/service-catalog";
import type { OrderInput } from "@/lib/validation/order";
import { db } from "@/server/db";
import { ValidationError } from "@/server/errors";
import { paystackMode } from "@/server/integrations/paystack/config";
import { initializeTransaction } from "@/server/integrations/paystack/initialize-transaction";
import { isPaystackSignatureValid } from "@/server/integrations/paystack/signature";
import { isPaymentUnsuccessful } from "@/server/integrations/paystack/verify-transaction";
import { hashClientIp } from "@/server/services/ip-hash";
import {
  handlePaystackWebhook,
  recordCharge,
} from "@/server/services/paystack-webhook-logic";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import { listOffers } from "@/server/services/service-prices";

export const ORDER_PAID_EVENT = "order/paid";

/** The part of NameCheck.rulesResult the order page needs. */
const rulesSchema = z.object({
  first: z.object({ passed: z.boolean() }),
  backup: z.object({ passed: z.boolean() }),
});

/** Everything /start/order shows for a saved name check, or null. */
export async function getOrderDraft(checkId: string) {
  const check = await db.nameCheck.findUnique({
    where: { id: checkId },
    select: {
      id: true,
      firstName: true,
      backupName: true,
      businessType: true,
      rulesResult: true,
      scumlCategory: { select: { name: true } },
    },
  });
  if (!check) return null;
  const rules = rulesSchema.safeParse(check.rulesResult).data;
  return {
    checkId: check.id,
    first: check.firstName,
    backup: check.backupName,
    type: check.businessType,
    scumlCategory: check.scumlCategory?.name ?? null,
    /** Names our rules check flagged: they can still be ordered. */
    flaggedNames: [
      ...(rules?.first.passed === false ? [check.firstName] : []),
      ...(rules?.backup.passed === false ? [check.backupName] : []),
    ],
    offers: await listOffers(),
    paymentMode: paystackMode(),
  };
}
export type OrderDraft = NonNullable<Awaited<ReturnType<typeof getOrderDraft>>>;

/** Saves the order at our own prices and returns Paystack's checkout URL. */
export async function placeOrder(
  input: OrderInput,
  context: { ip: string; origin: string },
): Promise<string> {
  const now = new Date();
  if (paystackMode() === "off") {
    throw new ValidationError(
      "Online payment isn’t switched on yet. Please order on WhatsApp.",
    );
  }
  await consumeRateLimit(db, "start.order", hashClientIp(context.ip), now);

  const check = await db.nameCheck.findUnique({ where: { id: input.checkId } });
  if (!check) {
    throw new ValidationError(
      "We couldn’t find your name check. Please check your names again.",
    );
  }
  const priced = priceOrder(
    check.businessType,
    input.services,
    await listOffers(),
  );
  if (!priced.ok) throw new ValidationError(priced.problem);
  if (priced.totalKobo !== input.shownTotalKobo) {
    throw new ValidationError(
      "Our prices just changed. Please check the new total, then pay.",
    );
  }

  const reference = `gl-${randomUUID()}`;
  const order = await db.order.create({
    data: {
      customerName: input.name,
      customerEmail: input.email,
      customerPhone: input.phone,
      firstName: check.firstName,
      backupName: check.backupName,
      businessType: check.businessType,
      description: check.description,
      scumlCategoryId: check.scumlCategoryId,
      items: priced.items,
      totalKobo: priced.totalKobo,
      nameCheckId: check.id,
      termsVersion: ORDER_TERMS.version,
      termsAcceptedAt: now,
      payments: { create: { reference, amountKobo: priced.totalKobo } },
    },
    select: { number: true },
  });

  const returnUrl = new URL("/start/order/success", context.origin);
  const cancelUrl = new URL(returnUrl);
  cancelUrl.searchParams.set("reference", reference);
  try {
    return await initializeTransaction({
      email: input.email,
      amountKobo: priced.totalKobo,
      reference,
      // Paystack adds the reference to this one itself.
      callbackUrl: returnUrl.href,
      cancelUrl: cancelUrl.href,
      orderNumber: formatOrderNumber(order.number),
    });
  } catch (error) {
    // Only if still pending: after a timeout the customer can't have paid,
    // but a webhook must always win.
    await db.payment.updateMany({
      where: { reference, status: "PENDING" },
      data: { status: "FAILED" },
    });
    throw error;
  }
}

async function findPayment(reference: string) {
  return db.payment.findUnique({
    where: { reference },
    select: {
      status: true,
      order: {
        select: {
          id: true,
          number: true,
          status: true,
          totalKobo: true,
          nameCheckId: true,
        },
      },
    },
  });
}

/** For polling: our database only, which the signed webhook updates. */
export async function getPaymentState(reference: string) {
  const payment = await findPayment(reference);
  return payment && paymentState(payment.status, payment.order.status);
}

/** For the page Paystack returns to. The reference is unguessable. */
export async function getOrderConfirmation(reference: string) {
  const payment = await findPayment(reference);
  if (!payment) return null;
  const state = paymentState(payment.status, payment.order.status);
  return {
    ...payment.order,
    // Paystack sends no webhook for a cancelled checkout, so ask once.
    state:
      state === "confirming" && (await isPaymentUnsuccessful(reference))
        ? ("failed" as const)
        : state,
  };
}

/** Public order page: no contact details. The id is unguessable. */
export async function getPublicOrder(id: string) {
  return db.order.findUnique({
    where: { id },
    select: {
      number: true,
      status: true,
      firstName: true,
      backupName: true,
      items: true,
      totalKobo: true,
    },
  });
}

export function receivePaystackWebhook(
  rawBody: string,
  signature: string | null,
) {
  return handlePaystackWebhook(
    {
      secretKey: process.env.PAYSTACK_SECRET_KEY,
      verify: isPaystackSignatureValid,
      record: (event) => recordCharge(db, event, new Date()),
      emitPaid: async (orderId) => {
        // Inngest drops repeats of the same id; the emails check too.
        await inngest.send({
          id: `order-paid-${orderId}`,
          name: ORDER_PAID_EVENT,
          data: { orderId },
        });
      },
      alert: (message, orderId) => {
        Sentry.captureMessage(message, {
          level: "error",
          tags: { action: "paystack.webhook" },
          extra: { orderId },
        });
      },
    },
    rawBody,
    signature,
  );
}
