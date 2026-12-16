import "server-only";

import { PAID_STATUSES } from "@/lib/order-status";
import { db } from "@/server/db";
import { r2Config } from "@/server/integrations/r2/config";
import { hasPaidCard } from "@/server/services/card-access-logic";
import { listCardStatuses } from "@/server/services/card-store";
import { hasPaidLogo } from "@/server/services/logo-access-logic";
import { orderItemsSchema } from "@/server/services/order-items";

/**
 * Setup orders (/start/order) placed with one of these addresses. Pass
 * getVerifiedEmails() only: each order comes with its private tracker link.
 * Order emails are saved in lowercase, so this is an exact match.
 */
export async function listMyOrders(verifiedEmails: string[]) {
  if (verifiedEmails.length === 0) return [];
  const orders = await db.order.findMany({
    where: {
      customerEmail: { in: verifiedEmails },
      status: { in: [...PAID_STATUSES, "REFUNDED"] },
    },
    select: {
      id: true,
      number: true,
      status: true,
      firstName: true,
      backupName: true,
      firstNameDecision: true,
      backupNameDecision: true,
      items: true,
      totalKobo: true,
      trackingToken: true,
      createdAt: true,
      logoDesign: { select: { status: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  const filesOn = r2Config() !== null;
  const cards = await listCardStatuses(orders.map(({ id }) => id));
  return orders.map((order) => {
    const items = orderItemsSchema.parse(order.items);
    return {
      ...order,
      items,
      /** Same rules as the tracker's own download routes. */
      logoReady:
        filesOn &&
        hasPaidLogo({ ...order, items }) &&
        order.logoDesign?.status === "DELIVERED",
      cardsReady:
        filesOn &&
        hasPaidCard({ ...order, items }) &&
        cards.get(order.id) === "DELIVERED",
    };
  });
}
export type MyOrder = Awaited<ReturnType<typeof listMyOrders>>[number];

const FINISHED = new Set(["COMPLETED", "REFUNDED", "CANCELLED"]);
export function openOrders(orders: MyOrder[]) {
  return orders.filter((order) => !FINISHED.has(order.status));
}
