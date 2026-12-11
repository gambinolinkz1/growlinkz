import "server-only";

import { inngest } from "@/inngest/client";
import { startingCard, type CardConfig } from "@/lib/cards/config";
import { brandName, logoConfigSchema } from "@/lib/logo/config";
import { activeName, isPaidOrder } from "@/lib/order-status";
import { priceOrder, servicesForCard } from "@/lib/service-catalog";
import { isTrackingToken } from "@/lib/tracker-link";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import { paystackMode } from "@/server/integrations/paystack/config";
import { requireAcceptedTerms } from "@/server/services/accepted-terms";
import { startAddOnPayment } from "@/server/services/add-on-payments";
import { cardOffers } from "@/server/services/card-drafts";
import { findOrderCard, withOrderLogo } from "@/server/services/card-store";
import { hashClientIp } from "@/server/services/ip-hash";
import { orderItemsSchema } from "@/server/services/order-items";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";

export const CARD_FILES_REQUESTED_EVENT = "card/files-requested";

const ALREADY_FINAL =
  "Your card is already being made. Message us on WhatsApp to change it.";

/** The paid order behind a tracker link, with its logo and card. */
async function findPaidOrder(token: string) {
  const order = isTrackingToken(token)
    ? await db.order.findUnique({
        where: { trackingToken: token },
        select: {
          id: true,
          number: true,
          status: true,
          items: true,
          customerEmail: true,
          firstName: true,
          backupName: true,
          firstNameDecision: true,
          backupNameDecision: true,
          logoDesign: { select: { config: true } },
        },
      })
    : null;
  if (!order || !isPaidOrder(order.status)) return null;
  return {
    ...order,
    items: orderItemsSchema.parse(order.items),
    logo: logoConfigSchema.safeParse(order.logoDesign?.config).data ?? null,
    card: await findOrderCard(order.id),
  };
}

/** The builder opened from the tracker; null when the link is no good. */
export async function getOrderCardStart(token: string) {
  const order = await findPaidOrder(token);
  if (!order) return null;
  const { logo, card, items } = order;
  const saved = card?.config && withOrderLogo(card.config, logo);
  return {
    number: order.number,
    /** Chosen and paid for: only our designer changes it from here. */
    final: card !== null && card.status !== "DRAFT",
    config: saved ?? startingCard(logo, brandName(activeName(order))),
    /** The order's logo, so a card can switch to it or away from it. */
    logo,
    /** Keys already on the order, so nothing is sold twice. */
    paid: items.map(({ key }) => ({ key })),
    offers: await cardOffers(),
    paymentMode: paystackMode(),
  };
}
export type OrderCardStart = NonNullable<
  Awaited<ReturnType<typeof getOrderCardStart>>
>;

/** Asks for the files to be made. Safe to repeat for the same version. */
export async function requestCardFiles(
  orderId: string,
  design: { id: string; version: number },
) {
  await inngest.send({
    id: `card-files-${design.id}-${design.version}`,
    name: CARD_FILES_REQUESTED_EVENT,
    data: { orderId },
  });
}

/**
 * Puts the card on a paid order. With everything on it already paid for, the
 * files are made straight away; otherwise the customer pays first.
 */
export async function addCardToOrder(
  input: {
    token: string;
    config: CardConfig;
    shownTotalKobo: number | null;
    acceptedTerms: string[];
  },
  context: { ip: string; origin: string },
): Promise<{ status: "added" } | { status: "pay"; url: string }> {
  const order = await findPaidOrder(input.token);
  if (!order) throw new NotFoundError();
  if (order.card && order.card.status !== "DRAFT") {
    throw new ValidationError(ALREADY_FINAL);
  }
  const config = withOrderLogo(input.config, order.logo);
  if (!config) throw new ValidationError("Design your logo first.");
  await consumeRateLimit(
    db,
    "start.order",
    hashClientIp(context.ip),
    new Date(),
  );

  const keys = servicesForCard(config.mode, order.items);
  if (keys.length === 0) {
    const design = await saveOnOrder(order, config, true);
    try {
      await requestCardFiles(order.id, design);
    } catch (error) {
      // Unlock it again, or the customer could never retry.
      await db.businessCardDesign.updateMany({
        where: { id: design.id, version: design.version, status: "PAID" },
        data: { status: "DRAFT" },
      });
      throw error;
    }
    return { status: "added" };
  }

  const priced = priceOrder(
    null,
    keys,
    paystackMode() === "off" ? [] : await cardOffers(),
  );
  if (!priced.ok) {
    throw new ValidationError(
      "We can’t take payment for cards here yet. Please order on WhatsApp.",
    );
  }
  const termsVersion = requireAcceptedTerms(priced.items, input.acceptedTerms);
  if (priced.totalKobo !== input.shownTotalKobo) {
    throw new ValidationError(
      "Our price just changed. Please check it, then pay.",
    );
  }
  await saveOnOrder(order, config, false);
  const url = await startAddOnPayment(
    order,
    priced.items,
    termsVersion,
    context.origin,
  );
  return { status: "pay", url };
}

/** One card per order. The DRAFT condition stops a late change to a paid one. */
async function saveOnOrder(
  order: { id: string; customerEmail: string; card: object | null },
  config: CardConfig,
  paid: boolean,
) {
  const status = paid ? "PAID" : "DRAFT";
  const select = { id: true, version: true } as const;
  if (!order.card) {
    return db.businessCardDesign.create({
      data: {
        orderId: order.id,
        customerEmail: order.customerEmail,
        config,
        status,
      },
      select,
    });
  }
  const { count } = await db.businessCardDesign.updateMany({
    where: { orderId: order.id, status: "DRAFT" },
    data: {
      config,
      status,
      // Files already being made from the earlier version are then dropped.
      ...(paid ? { version: { increment: 1 } } : {}),
    },
  });
  if (count === 0) throw new ValidationError(ALREADY_FINAL);
  return db.businessCardDesign.findUniqueOrThrow({
    where: { orderId: order.id },
    select,
  });
}
