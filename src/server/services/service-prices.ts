import "server-only";

import { SERVICE_KEYS, type ServiceOffer } from "@/lib/service-catalog";
import type { ServicePriceInput } from "@/lib/validation/service-price";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { paystackMode } from "@/server/integrations/paystack/config";

const PRICE_UPDATED = "service-price.updated";

/**
 * What customers can buy now. With live keys, a price the OWNER has never
 * saved is left out, so a placeholder can't be charged for real.
 */
export async function listOffers(): Promise<ServiceOffer[]> {
  const rows = await db.servicePrice.findMany({
    where: {
      active: true,
      ...(paystackMode() === "live" ? { updatedByUserId: { not: null } } : {}),
    },
    select: { key: true, label: true, description: true, priceKobo: true },
    orderBy: [{ sortOrder: "asc" }, { key: "asc" }],
  });
  return rows.flatMap((row) => {
    const key = SERVICE_KEYS.find((k) => k === row.key);
    return key ? [{ ...row, key }] : [];
  });
}

/** For the admin page. The caller checks the user is OWNER. */
export async function getPriceSettings() {
  const [prices, changes] = await Promise.all([
    db.servicePrice.findMany({
      include: { updatedBy: { select: { name: true } } },
      orderBy: [{ sortOrder: "asc" }, { key: "asc" }],
    }),
    db.auditLog.findMany({
      where: { action: PRICE_UPDATED },
      include: { actor: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  return { prices, changes };
}

/** Saves a price and who changed it. The caller checks the user is OWNER. */
export async function updateServicePrice(
  input: ServicePriceInput,
  actorUserId: string,
) {
  const { key, ...after } = input;
  await db.$transaction(async (tx) => {
    const before = await tx.servicePrice.findUnique({
      where: { key },
      select: { label: true, priceKobo: true, active: true, sortOrder: true },
    });
    if (!before) throw new NotFoundError("No such service");
    await tx.servicePrice.update({
      where: { key },
      data: { ...after, updatedByUserId: actorUserId },
    });
    await tx.auditLog.create({
      data: {
        actorUserId,
        action: PRICE_UPDATED,
        detail: { key, before, after },
      },
    });
  });
}
