import type { OrderStatus } from "@/generated/prisma/client";
import { isPaidOrder } from "@/lib/order-status";
import { includesLogo } from "@/lib/service-catalog";
import { canAccessOrderType } from "@/server/access-policy";

import type { OrderViewer } from "./order-access-logic";

type LogoOrder = { status: OrderStatus; items: readonly { key: string }[] };

/**
 * The one rule for clean (unwatermarked) files: the order is paid, still
 * stands, and a logo is among the services on it.
 */
export function hasPaidLogo(order: LogoOrder) {
  return isPaidOrder(order.status) && includesLogo(order.items);
}

/**
 * Opening the editor and replacing the files: OWNER and DESIGNER, and only
 * on orders with a paid logo. The LAWYER's orders are registrations.
 */
export function canEditOrderLogo(viewer: OrderViewer, order: LogoOrder) {
  return canAccessOrderType(viewer.agencyRole, "LOGO") && hasPaidLogo(order);
}
