import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { isPaidOrder, PAID_STATUSES } from "@/lib/order-status";
import { includesCard, includesLogo } from "@/lib/service-catalog";
import { canAccessOrderType } from "@/server/access-policy";

import type { OrderViewer } from "./order-access-logic";

type CardOrder = { status: OrderStatus; items: readonly { key: string }[] };

/** The order is paid, still stands, and a card is among its services. */
export function hasPaidCard(order: CardOrder) {
  return isPaidOrder(order.status) && includesCard(order.items);
}

/**
 * The one rule for clean card files. A card with a logo on it also needs the
 * logo paid for, or buying a card would be a cheaper way to get the logo.
 */
export function canExportCard(order: CardOrder, mode: "logo" | "name") {
  return hasPaidCard(order) && (mode === "name" || includesLogo(order.items));
}

/** The editor and the files: OWNER and DESIGNER, on paid card orders only. */
export function canEditOrderCard(viewer: OrderViewer, order: CardOrder) {
  return canAccessOrderType(viewer.agencyRole, "CARDS") && hasPaidCard(order);
}

/** Paid orders with a logo or a card: what a DESIGNER works through. */
export function designOrdersWhere(
  viewer: OrderViewer,
): Prisma.OrderWhereInput | null {
  if (
    !canAccessOrderType(viewer.agencyRole, "LOGO") ||
    !canAccessOrderType(viewer.agencyRole, "CARDS")
  ) {
    return null;
  }
  return {
    status: { in: PAID_STATUSES },
    OR: ["LOGO", "BUSINESS_CARD", "STARTER"].map((key) => ({
      items: { array_contains: [{ key }] },
    })),
  };
}
