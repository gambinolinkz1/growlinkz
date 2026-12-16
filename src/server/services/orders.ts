import "server-only";

import { randomUUID } from "node:crypto";

import * as Sentry from "@sentry/nextjs";
import { z } from "zod";

import { inngest } from "@/inngest/client";
import { INVOICE_REFERENCE_PREFIX } from "@/lib/invoices";
import { paymentState } from "@/lib/payment-state";
import {
  formatOrderNumber,
  hasRegistration,
  includesCard,
  includesLogo,
  offersFor,
  priceOrder,
} from "@/lib/service-catalog";
import type { OrderInput } from "@/lib/validation/order";
import { db } from "@/server/db";
import { ValidationError } from "@/server/errors";
import { paystackMode } from "@/server/integrations/paystack/config";
import { initializeTransaction } from "@/server/integrations/paystack/initialize-transaction";
import { isPaystackSignatureValid } from "@/server/integrations/paystack/signature";
import { isPaymentUnsuccessful } from "@/server/integrations/paystack/verify-transaction";
import { requireAcceptedTerms } from "@/server/services/accepted-terms";
import { withBundleSplit } from "@/server/services/bundle-prices";
import { hashClientIp } from "@/server/services/ip-hash";
import { recordInvoiceCharge } from "@/server/services/invoice-payment-logic";
import {
  handlePaystackWebhook,
  recordCharge,
} from "@/server/services/paystack-webhook-logic";
import { findOrderCard } from "@/server/services/card-store";
import { getLogoDraft } from "@/server/services/logo-drafts";
import { addOnSchema, orderItemsSchema } from "@/server/services/order-items";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import { listOffers } from "@/server/services/service-prices";

export const ORDER_PAID_EVENT = "order/paid";
/** A service was added to an order that was already paid. */
export const ORDER_ADD_ON_PAID_EVENT = "order/add-on-paid";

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

/** What a branding-only order can have on it now, and how to pay for it. */
export async function getBrandingSale() {
  return {
    offers: offersFor(null, await listOffers()),
    paymentMode: paystackMode(),
  };
}

/** Who and what the order is for: the saved name check, or just a name. */
async function orderSubject(input: OrderInput) {
  if (input.kind === "branding") {
    return {
      firstName: input.businessName,
      backupName: null,
      businessType: null,
      description: "",
      scumlCategoryId: null,
      nameCheckId: null,
    };
  }
  const check = await db.nameCheck.findUnique({ where: { id: input.checkId } });
  if (!check) {
    throw new ValidationError(
      "We couldn’t find your name check. Please check your names again.",
    );
  }
  return {
    firstName: check.firstName,
    backupName: check.backupName,
    businessType: check.businessType,
    description: check.description,
    scumlCategoryId: check.scumlCategoryId,
    nameCheckId: check.id,
  };
}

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

  const subject = await orderSubject(input);
  const priced = priceOrder(
    subject.businessType,
    input.services,
    await listOffers(),
  );
  if (!priced.ok) throw new ValidationError(priced.problem);
  if (priced.totalKobo !== input.shownTotalKobo) {
    throw new ValidationError(
      "Our prices just changed. Please check the new total, then pay.",
    );
  }

  const termsVersion = requireAcceptedTerms(priced.items, input.acceptedTerms);

  // A copy of the customer's draft, so editing it later changes nothing here.
  const logo =
    input.logoDesignId && includesLogo(priced.items)
      ? await getLogoDraft(input.logoDesignId)
      : null;
  // With a registration they can still design it from the tracker. On its
  // own, the logo they saw is the whole order.
  if (!logo && input.kind === "branding" && includesLogo(priced.items)) {
    throw new ValidationError(
      "We couldn’t find your logo. Please open the logo builder and add it again.",
    );
  }
  const reference = `gl-${randomUUID()}`;
  const order = await db.order.create({
    data: {
      customerName: input.name,
      customerEmail: input.email,
      customerPhone: input.phone,
      ...subject,
      items: await withBundleSplit(priced.items),
      totalKobo: priced.totalKobo,
      termsVersion,
      termsAcceptedAt: now,
      payments: { create: { reference, amountKobo: priced.totalKobo } },
      ...(logo
        ? {
            logoDesign: {
              create: { config: logo.config, customerEmail: input.email },
            },
          }
        : {}),
    },
    select: { number: true },
  });

  return openCheckout({
    email: input.email,
    amountKobo: priced.totalKobo,
    reference,
    orderNumber: formatOrderNumber(order.number),
    origin: context.origin,
  });
}

/** Opens Paystack for a saved PENDING payment; marks it FAILED if it can't. */
export async function openCheckout(payment: {
  email: string;
  amountKobo: number;
  reference: string;
  orderNumber: string;
  origin: string;
}) {
  const { origin, ...details } = payment;
  const returnUrl = new URL("/start/order/success", origin);
  const cancelUrl = new URL(returnUrl);
  cancelUrl.searchParams.set("reference", payment.reference);
  try {
    return await initializeTransaction({
      ...details,
      // Paystack adds the reference to this one itself.
      callbackUrl: returnUrl.href,
      cancelUrl: cancelUrl.href,
    });
  } catch (error) {
    // Only if still pending: after a timeout the customer can't have paid,
    // but a webhook must always win.
    await db.payment.updateMany({
      where: { reference: payment.reference, status: "PENDING" },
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
      amountKobo: true,
      addOn: true,
      order: {
        select: {
          id: true,
          number: true,
          status: true,
          items: true,
          nameCheckId: true,
          trackingToken: true,
          logoDesign: { select: { id: true } },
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
  const items = orderItemsSchema.parse(payment.order.items);
  const addOn = payment.addOn ? addOnSchema.parse(payment.addOn).items : null;
  const registration = hasRegistration(items);
  return {
    ...payment.order,
    hasRegistration: registration,
    amountKobo: payment.amountKobo,
    /** What was added to an order they already had, if anything. */
    addOn:
      addOn && (includesCard(addOn) ? ("cards" as const) : ("logo" as const)),
    /** To open the same card again after a payment that didn't go through. */
    cardId:
      !registration && includesCard(items)
        ? ((await findOrderCard(payment.order.id))?.id ?? null)
        : null,
    // Paystack sends no webhook for a cancelled checkout, so ask once.
    state:
      state === "confirming" && (await isPaymentUnsuccessful(reference))
        ? ("failed" as const)
        : state,
  };
}

export function receivePaystackWebhook(
  rawBody: string,
  signature: string | null,
) {
  return handlePaystackWebhook(
    {
      secretKey: process.env.PAYSTACK_SECRET_KEY,
      verify: isPaystackSignatureValid,
      record: (event) =>
        event.data.reference.startsWith(INVOICE_REFERENCE_PREFIX)
          ? recordInvoiceCharge(db, event, new Date())
          : recordCharge(db, event, new Date()),
      emitPaid: async (orderId, addOnPaymentId) => {
        // Inngest drops repeats of the same id; the emails check too.
        await inngest.send(
          addOnPaymentId
            ? {
                id: `order-add-on-paid-${addOnPaymentId}`,
                name: ORDER_ADD_ON_PAID_EVENT,
                data: { orderId, paymentId: addOnPaymentId },
              }
            : {
                id: `order-paid-${orderId}`,
                name: ORDER_PAID_EVENT,
                data: { orderId },
              },
        );
      },
      alert: (message, recordId) => {
        Sentry.captureMessage(message, {
          level: "error",
          tags: { action: "paystack.webhook" },
          extra: { recordId },
        });
      },
    },
    rawBody,
    signature,
  );
}
