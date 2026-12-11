import "server-only";

import { randomUUID } from "node:crypto";

import { termsFor } from "@/config/order-terms";
import { formatOrderNumber, type OrderItem } from "@/lib/service-catalog";
import { db } from "@/server/db";
import type { AddOn } from "@/server/services/order-items";
import { openCheckout } from "@/server/services/orders";

/**
 * Takes payment for services added to a paid order and returns Paystack's
 * checkout URL. The items join the order only when the webhook confirms it.
 * The caller has checked the order, the prices and the terms.
 */
export async function startAddOnPayment(
  order: { id: string; number: number; customerEmail: string },
  items: OrderItem[],
  origin: string,
) {
  const reference = `gl-${randomUUID()}`;
  const amountKobo = items.reduce((sum, item) => sum + item.priceKobo, 0);
  const addOn: AddOn = {
    items,
    termsVersion: termsFor(items).version,
    termsAcceptedAt: new Date().toISOString(),
  };
  await db.payment.create({
    data: { orderId: order.id, reference, amountKobo, addOn },
  });
  return openCheckout({
    email: order.customerEmail,
    amountKobo,
    reference,
    orderNumber: formatOrderNumber(order.number),
    origin,
  });
}
