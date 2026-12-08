/**
 * What customers accept on /start/order. Change the version with the text:
 * each order stores the version it was placed under.
 */
export const ORDER_TERMS = {
  version: "2026-12-08",
  refundPolicy:
    "If your first name is rejected we file your backup free. If both are rejected and you don’t want to try again, we refund our fee minus CAC charges already paid.",
  points: [
    "CAC decides whether a name is approved. Our checks are guidance only.",
    "We start work once your payment is confirmed, and contact you for any documents we need.",
  ],
} as const;
