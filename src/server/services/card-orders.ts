import "server-only";

import { randomUUID } from "node:crypto";

import {
  formatOrderNumber,
  priceOrder,
  servicesForCard,
} from "@/lib/service-catalog";
import type { CardOrderInput } from "@/lib/validation/card";
import { db } from "@/server/db";
import { ValidationError } from "@/server/errors";
import { paystackMode } from "@/server/integrations/paystack/config";
import { requireAcceptedTerms } from "@/server/services/accepted-terms";
import { cardOffers, getCardDraft } from "@/server/services/card-drafts";
import { hashClientIp } from "@/server/services/ip-hash";
import { openCheckout } from "@/server/services/orders";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";

/** Everything /start/cards/order shows, or null for an unknown draft. */
export async function getCardOrderDraft(id: string) {
  const draft = await getCardDraft(id);
  if (!draft) return null;
  return {
    ...draft,
    priced: priceOrder(
      null,
      servicesForCard(draft.config.mode),
      await cardOffers(),
    ),
    paymentMode: paystackMode(),
  };
}
export type CardOrderDraft = NonNullable<
  Awaited<ReturnType<typeof getCardOrderDraft>>
>;

/**
 * An order for cards alone (plus the logo, if the card uses one that isn't
 * paid for). No name check: there is nothing to register.
 */
export async function placeCardOrder(
  input: CardOrderInput,
  context: { ip: string; origin: string },
): Promise<string> {
  const now = new Date();
  if (paystackMode() === "off") {
    throw new ValidationError(
      "Online payment isn’t switched on yet. Please order on WhatsApp.",
    );
  }
  await consumeRateLimit(db, "start.order", hashClientIp(context.ip), now);
  const draft = await getCardOrderDraft(input.cardId);
  if (!draft) {
    throw new ValidationError(
      "We couldn’t find your card. Please open the card builder again.",
    );
  }
  const { config, priced } = draft;
  if (!priced.ok) throw new ValidationError(priced.problem);
  if (priced.totalKobo !== input.shownTotalKobo) {
    throw new ValidationError(
      "Our prices just changed. Please check the new total, then pay.",
    );
  }

  const termsVersion = requireAcceptedTerms(priced.items, input.acceptedTerms);

  const reference = `gl-${randomUUID()}`;
  const customerEmail = input.email;
  const order = await db.order.create({
    data: {
      customerName: input.name,
      customerEmail,
      customerPhone: input.phone,
      firstName: config.logo.name,
      description: "",
      items: priced.items,
      totalKobo: priced.totalKobo,
      termsVersion,
      termsAcceptedAt: now,
      payments: { create: { reference, amountKobo: priced.totalKobo } },
      // Copies, so editing the draft later changes nothing here.
      cardDesign: { create: { config, customerEmail } },
      ...(config.mode === "logo"
        ? { logoDesign: { create: { config: config.logo, customerEmail } } }
        : {}),
    },
    select: { number: true },
  });
  return openCheckout({
    email: customerEmail,
    amountKobo: priced.totalKobo,
    reference,
    orderNumber: formatOrderNumber(order.number),
    origin: context.origin,
  });
}
