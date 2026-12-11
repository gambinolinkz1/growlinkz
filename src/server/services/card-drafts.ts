import "server-only";

import * as Sentry from "@sentry/nextjs";
import { z } from "zod";

import {
  cardConfigSchema,
  startingCard,
  type CardConfig,
} from "@/lib/cards/config";
import { servicesForCard } from "@/lib/service-catalog";
import { db } from "@/server/db";
import { paystackMode } from "@/server/integrations/paystack/config";
import { hashClientIp } from "@/server/services/ip-hash";
import { getLogoDraft } from "@/server/services/logo-drafts";
import { consumeRateLimit } from "@/server/services/rate-limit-logic";
import { listOffers } from "@/server/services/service-prices";
import { keptSince, NEVER_PAID } from "@/server/services/unpaid-orders";

/** A draft by its random id, or null. Never a card that is being made. */
export async function getCardDraft(id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const draft = await db.businessCardDesign.findUnique({
    where: { id },
    select: { id: true, config: true, status: true },
  });
  if (draft?.status !== "DRAFT") return null;
  const config = cardConfigSchema.safeParse(draft.config);
  return config.success ? { id: draft.id, config: config.data } : null;
}

/** The services a card can need, with today's prices. */
export async function cardOffers() {
  const keys = servicesForCard("logo");
  return (await listOffers()).filter(({ key }) => keys.includes(key));
}

/** What the builder opens with: an earlier draft, a logo, or neither. */
export async function getCardStart(ids: {
  cardId: string | null;
  logoId: string | null;
}) {
  const [draft, logo, offers] = await Promise.all([
    ids.cardId ? getCardDraft(ids.cardId) : null,
    ids.logoId ? getLogoDraft(ids.logoId) : null,
    cardOffers(),
  ]);
  return {
    draftId: draft?.id ?? null,
    config: draft?.config ?? startingCard(logo?.config ?? null),
    offers,
    paymentMode: paystackMode(),
  };
}
export type CardStart = Awaited<ReturnType<typeof getCardStart>>;

/** Saves the draft and returns its id; someone else's id gets a new one. */
export async function saveCardDraft(
  input: { id: string | null; config: CardConfig },
  context: { ip: string },
) {
  await consumeRateLimit(
    db,
    "start.card-save",
    hashClientIp(context.ip),
    new Date(),
  );
  if (input.id) {
    const { count } = await db.businessCardDesign.updateMany({
      where: { id: input.id, orderId: null, status: "DRAFT" },
      data: { config: input.config },
    });
    if (count === 1) return input.id;
  }
  const draft = await db.businessCardDesign.create({
    data: { config: input.config },
    select: { id: true },
  });
  return draft.id;
}

/**
 * Cards hold a name, phone, email and address, so ones nobody paid for go
 * 30 days after their last change: loose drafts, and copies on orders or
 * add-ons that were never paid. A card that was paid for is never touched,
 * even if its files are still waiting to be made.
 */
export async function deleteOldCardDrafts(now: Date) {
  const { count } = await db.businessCardDesign.deleteMany({
    where: {
      status: "DRAFT",
      updatedAt: { lt: keptSince(now) },
      OR: [
        { orderId: null },
        { order: NEVER_PAID },
        {
          order: {
            NOT: {
              OR: ["BUSINESS_CARD", "STARTER"].map((key) => ({
                items: { array_contains: [{ key }] },
              })),
            },
          },
        },
      ],
    },
  });
  Sentry.addBreadcrumb({
    category: "retention",
    message: "Deleted old card drafts",
    level: "info",
    data: { cards: count },
  });
  return count;
}
