import { hasRegistration } from "@/lib/service-catalog";

/**
 * What customers accept on /start/order. Change the version with the text:
 * each order stores the version it was placed under.
 */
export type Terms = {
  version: string;
  refundPolicy: string;
  points: readonly string[];
};

export const ORDER_TERMS: Terms = {
  version: "2026-12-08",
  refundPolicy:
    "If your first name is rejected we file your backup free. If both are rejected and you don’t want to try again, we refund our fee minus CAC charges already paid.",
  points: [
    "CAC decides whether a name is approved. Our checks are guidance only.",
    "We start work once your payment is confirmed, and contact you for any documents we need.",
  ],
};

/** For an order with a logo and no registration: nothing about CAC. */
export const LOGO_TERMS: Terms = {
  version: "logo-2026-12-11",
  refundPolicy:
    "We make your logo files as soon as you pay, so we can’t refund a logo once its files are ready. If we can’t deliver your files, we refund you in full.",
  points: [
    "Check the spelling, colours and icon before you pay. After that, only our team can change the logo.",
    "The icons and fonts are open-licence, so another business can use the same ones. We don’t check trademarks.",
  ],
};

/** The terms an order is placed under, from what is on it. */
export function termsFor(items: readonly { key: string }[]) {
  return hasRegistration(items) ? ORDER_TERMS : LOGO_TERMS;
}
