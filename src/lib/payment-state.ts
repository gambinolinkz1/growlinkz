import { z } from "zod";

import type { OrderStatus, PaymentStatus } from "@/generated/prisma/client";

/** What the payment page shows. "review" = money received, needs a person. */
export const paymentStateSchema = z.enum([
  "confirming",
  "paid",
  "failed",
  "review",
]);
export type PaymentState = z.infer<typeof paymentStateSchema>;

export function paymentState(
  payment: PaymentStatus,
  order: OrderStatus,
): PaymentState {
  if (payment === "MISMATCH") return "review";
  if (payment === "PAID") return order === "CANCELLED" ? "review" : "paid";
  return payment === "FAILED" || order === "CANCELLED"
    ? "failed"
    : "confirming";
}
