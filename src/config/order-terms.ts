import {
  hasRegistration,
  includesCard,
  includesLogo,
} from "@/lib/service-catalog";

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

const FAULTY = "Faulty or broken files are fixed free.";

/** For a logo without a registration: nothing about CAC. */
export const LOGO_TERMS: Terms = {
  version: "logo-2026-12-11b",
  refundPolicy:
    "We make your logo files as soon as you pay, so we can’t refund a logo once its files are ready. If we can’t deliver your files, we refund you in full.",
  points: [
    "Check the spelling, colours and icon before you pay. After that, only our team can change the logo.",
    "The icons and fonts are open-licence, so another business can use the same ones. We don’t check trademarks.",
    FAULTY,
  ],
};

/** For business cards: files only, we print nothing. */
export const CARD_TERMS: Terms = {
  version: "cards-2026-12-11",
  refundPolicy:
    "We make your card files as soon as you pay, so we can’t refund a card once its files are ready. If we can’t deliver your files, we refund you in full.",
  points: [
    "You get files only. Printing isn’t included.",
    "Check the spelling and scan the QR code before you pay. After that, only our team can change the card.",
    FAULTY,
  ],
};

/** A card with a logo that isn't paid for yet sells both. */
export const LOGO_AND_CARD_TERMS: Terms = {
  version: `${LOGO_TERMS.version}+${CARD_TERMS.version}`,
  refundPolicy:
    "We make your logo and card files as soon as you pay, so we can’t refund them once they’re ready. If we can’t deliver your files, we refund you in full.",
  points: [...new Set([...CARD_TERMS.points, ...LOGO_TERMS.points])],
};

/** The terms for what is being bought: a whole order, or an add-on to one. */
export function termsFor(items: readonly { key: string }[]) {
  if (hasRegistration(items)) return ORDER_TERMS;
  if (!includesCard(items)) return LOGO_TERMS;
  return includesLogo(items) ? LOGO_AND_CARD_TERMS : CARD_TERMS;
}
