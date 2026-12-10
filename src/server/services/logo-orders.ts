import "server-only";

import { randomUUID } from "node:crypto";

import { ORDER_TERMS } from "@/config/order-terms";
import { inngest } from "@/inngest/client";
import {
  brandName,
  logoConfigSchema,
  type LogoConfig,
} from "@/lib/logo/config";
import { matchIndustry } from "@/lib/logo/brief";
import { activeName, isPaidOrder } from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/service-catalog";
import { isTrackingToken } from "@/lib/tracker-link";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { paystackMode } from "@/server/integrations/paystack/config";
import { hashClientIp } from "@/server/services/ip-hash";
import { hasPaidLogo } from "@/server/services/logo-access-logic";
import { orderItemsSchema, type AddOn } from "@/server/services/order-items";
import { openCheckout } from "@/server/services/orders";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import { listOffers } from "@/server/services/service-prices";

export const LOGO_FILES_REQUESTED_EVENT = "logo/files-requested";

const ALREADY_FINAL =
  "Your logo is already being made. Message us on WhatsApp to change it.";

async function findOrder(token: string) {
  const order = isTrackingToken(token)
    ? await db.order.findUnique({
        where: { trackingToken: token },
        select: {
          id: true,
          number: true,
          status: true,
          items: true,
          description: true,
          customerEmail: true,
          firstName: true,
          backupName: true,
          firstNameDecision: true,
          backupNameDecision: true,
          logoDesign: { select: { config: true, status: true } },
        },
      })
    : null;
  return order && { ...order, items: orderItemsSchema.parse(order.items) };
}

/** Today's price of a logo, or null when we can't take payment for one. */
export async function logoOffer() {
  if (paystackMode() === "off") return null;
  const offer = (await listOffers()).find(({ key }) => key === "LOGO");
  return offer ?? null;
}

/** The builder opened from the tracker; null when the link is no good. */
export async function getOrderLogoStart(token: string) {
  const order = await findOrder(token);
  if (!order || !isPaidOrder(order.status)) return null;
  const included = hasPaidLogo(order);
  return {
    number: order.number,
    name: brandName(activeName(order)),
    description: order.description.slice(0, 300),
    industry: matchIndustry(order.description),
    /** They already bought a logo, so using this one costs nothing. */
    included,
    /** Chosen and paid for: only our designer changes it from here. */
    final: order.logoDesign !== null && order.logoDesign.status !== "DRAFT",
    config: logoConfigSchema.safeParse(order.logoDesign?.config).data ?? null,
    offer: included ? null : await logoOffer(),
    paymentMode: paystackMode(),
  };
}
export type OrderLogoStart = NonNullable<
  Awaited<ReturnType<typeof getOrderLogoStart>>
>;

/** Asks for the files to be made. Safe to repeat for the same version. */
export async function requestLogoFiles(
  orderId: string,
  design: { id: string; version: number },
) {
  await inngest.send({
    id: `logo-files-${design.id}-${design.version}`,
    name: LOGO_FILES_REQUESTED_EVENT,
    data: { orderId },
  });
}

/**
 * Puts the design on a paid order. If a logo was already bought, the files
 * are made straight away; otherwise the customer pays for the logo first.
 */
export async function addLogoToOrder(
  input: {
    token: string;
    config: LogoConfig;
    shownPriceKobo: number | null;
    acceptTerms: boolean;
  },
  context: { ip: string; origin: string },
): Promise<{ status: "added" } | { status: "pay"; url: string }> {
  const order = await findOrder(input.token);
  if (!order || !isPaidOrder(order.status)) throw new NotFoundError();
  if (order.logoDesign && order.logoDesign.status !== "DRAFT") {
    throw new ValidationError(ALREADY_FINAL);
  }
  await consumeRateLimit(
    db,
    "start.order",
    hashClientIp(context.ip),
    new Date(),
  );

  const paid = hasPaidLogo(order);
  const offer = paid ? null : await logoOffer();
  if (!paid) {
    if (!offer) {
      throw new ValidationError(
        "We can’t take payment for logos here yet. Please order on WhatsApp.",
      );
    }
    if (!input.acceptTerms) {
      throw new ValidationError("Please accept the terms to continue.");
    }
    if (offer.priceKobo !== input.shownPriceKobo) {
      throw new ValidationError(
        "Our price just changed. Please check it, then pay.",
      );
    }
  }

  const design = await saveOnOrder(order, input.config, paid);
  if (!offer) {
    try {
      await requestLogoFiles(order.id, design);
    } catch (error) {
      // Unlock it again, or the customer could never retry.
      await db.logoDesign.updateMany({
        where: { id: design.id, version: design.version, status: "PAID" },
        data: { status: "DRAFT" },
      });
      throw error;
    }
    return { status: "added" };
  }

  const reference = `gl-${randomUUID()}`;
  const addOn: AddOn = {
    items: [{ key: offer.key, label: offer.label, priceKobo: offer.priceKobo }],
    termsVersion: ORDER_TERMS.version,
    termsAcceptedAt: new Date().toISOString(),
  };
  await db.payment.create({
    data: {
      orderId: order.id,
      reference,
      amountKobo: offer.priceKobo,
      addOn,
    },
  });
  const url = await openCheckout({
    email: order.customerEmail,
    amountKobo: offer.priceKobo,
    reference,
    orderNumber: formatOrderNumber(order.number),
    origin: context.origin,
  });
  return { status: "pay", url };
}

/** One design per order. The DRAFT condition stops a late change to a paid one. */
async function saveOnOrder(
  order: { id: string; customerEmail: string; logoDesign: object | null },
  config: LogoConfig,
  paid: boolean,
) {
  const status = paid ? "PAID" : "DRAFT";
  const select = { id: true, version: true } as const;
  if (!order.logoDesign) {
    return db.logoDesign.create({
      data: {
        orderId: order.id,
        customerEmail: order.customerEmail,
        config,
        status,
      },
      select,
    });
  }
  const { count } = await db.logoDesign.updateMany({
    where: { orderId: order.id, status: "DRAFT" },
    data: {
      config,
      status,
      // Files already being made from the earlier version are then dropped.
      ...(paid ? { version: { increment: 1 } } : {}),
    },
  });
  if (count === 0) throw new ValidationError(ALREADY_FINAL);
  return db.logoDesign.findUniqueOrThrow({
    where: { orderId: order.id },
    select,
  });
}
