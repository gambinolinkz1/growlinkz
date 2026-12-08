import { expect, it } from "vitest";

import { paymentState } from "./payment-state";

it.each([
  ["PENDING", "PENDING_PAYMENT", "confirming"],
  ["PAID", "PAID", "paid"],
  ["FAILED", "PENDING_PAYMENT", "failed"],
  ["PENDING", "CANCELLED", "failed"],
  // Money was received: never invite them to pay again.
  ["PAID", "CANCELLED", "review"],
  ["MISMATCH", "PENDING_PAYMENT", "review"],
  ["MISMATCH", "CANCELLED", "review"],
] as const)("payment %s on order %s is %s", (payment, order, state) => {
  expect(paymentState(payment, order)).toBe(state);
});
