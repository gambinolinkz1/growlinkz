import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { cardConfigSchema, type CardConfig } from "@/lib/cards/config";
import type { LogoConfig } from "@/lib/logo/config";
import { db } from "@/server/db";

/**
 * A preview site's database gets this table only when someone migrates it.
 * Until then, pages that merely mention cards must still open.
 */
async function orIfNoTable<T>(query: Promise<T>, fallback: T) {
  try {
    return await query;
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2021"
    ) {
      return fallback;
    }
    throw error;
  }
}

function withConfig<T extends { config: unknown }>(card: T | null) {
  return (
    card && {
      ...card,
      config: cardConfigSchema.safeParse(card.config).data ?? null,
    }
  );
}

/** The card on an order, if there is one. */
export async function findOrderCard(orderId: string) {
  return withConfig(
    await orIfNoTable(
      db.businessCardDesign.findUnique({ where: { orderId } }),
      null,
    ),
  );
}

/** The same for the customer's tracker, which never learns the order's id. */
export async function findTrackedCard(trackingToken: string) {
  return withConfig(
    await orIfNoTable(
      db.businessCardDesign.findFirst({
        where: { order: { trackingToken } },
        select: { config: true, status: true },
      }),
      null,
    ),
  );
}

/** Card status by order id, for lists. */
export async function listCardStatuses(orderIds: string[]) {
  const cards = await orIfNoTable(
    db.businessCardDesign.findMany({
      where: { orderId: { in: orderIds } },
      select: { orderId: true, status: true },
    }),
    [],
  );
  return new Map(cards.map(({ orderId, status }) => [orderId, status]));
}

/** A card in logo mode always carries the order's own logo. */
export function withOrderLogo(
  config: CardConfig,
  logo: LogoConfig | null,
): CardConfig | null {
  if (config.mode === "name") return config;
  return logo && { ...config, logo };
}
