import "server-only";

import * as Sentry from "@sentry/nextjs";

import { splitBundle } from "@/lib/bundle-split";
import { STARTER_INCLUDES, type OrderItem } from "@/lib/service-catalog";
import { db } from "@/server/db";

/**
 * Adds to a Starter item what each part of it cost, so one part can be
 * refunded later. Saved with the order: changing prices afterwards must not
 * change what a customer gets back.
 *
 * Reads every price, also ones that aren't on sale or that the OWNER hasn't
 * saved yet (see listOffers): here they only set the proportions.
 */
export async function withBundleSplit(
  items: readonly OrderItem[],
): Promise<OrderItem[]> {
  if (!items.some(({ key }) => key === "STARTER")) return [...items];
  const rows = await db.servicePrice.findMany({
    where: { key: { in: [...STARTER_INCLUDES] } },
    select: { key: true, label: true, priceKobo: true },
  });
  const parts = STARTER_INCLUDES.flatMap(
    (key) => rows.find((row) => row.key === key) ?? [],
  );
  return items.map((item) => {
    if (item.key !== "STARTER") return item;
    const split =
      parts.length === STARTER_INCLUDES.length
        ? splitBundle(item.priceKobo, parts)
        : null;
    if (split) return { ...item, parts: split };
    // Not worth losing a sale over: admin says the split is missing.
    Sentry.captureMessage("A Starter order was saved without a price split", {
      level: "warning",
      tags: { action: "order.bundle-split" },
    });
    return item;
  });
}
