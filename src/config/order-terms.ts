import {
  hasRegistration,
  includesCard,
  includesLogo,
} from "@/lib/service-catalog";

/**
 * What customers accept before they pay. Change the version with the text:
 * each order stores the versions it was placed under. No "+" in a version.
 */
export type Terms = {
  /** What they cover, shown when an order has more than one set. */
  title: string;
  version: string;
  refundPolicy: string;
  points: readonly string[];
};

export const ORDER_TERMS: Terms = {
  title: "Registration",
  version: "2026-12-08",
  refundPolicy:
    "If your first name is rejected we file your backup free. If both are rejected and you don’t want to try again, we refund our fee minus CAC charges already paid.",
  points: [
    "CAC decides whether a name is approved. Our checks are guidance only.",
    "We start work once your payment is confirmed, and contact you for any documents we need.",
  ],
};

const FAULTY = "Faulty or broken files are fixed free.";

/** For a logo: nothing about CAC. */
export const LOGO_TERMS: Terms = {
  title: "Logo",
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
  title: "Business cards",
  version: "cards-2026-12-11",
  refundPolicy:
    "We make your card files as soon as you pay, so we can’t refund a card once its files are ready. If we can’t deliver your files, we refund you in full.",
  points: [
    "You get files only. Printing isn’t included.",
    "Check the spelling and scan the QR code before you pay. After that, only our team can change the card.",
    FAULTY,
  ],
};

/** For the Starter bundle, on top of the terms of everything in it. */
export const BUNDLE_TERMS: Terms = {
  title: "Starter bundle",
  version: "bundle-2026-12-11",
  refundPolicy:
    "Each part of the bundle follows its own refund rule. If your names are rejected, you can keep your logo and cards, or get them refunded if their files aren’t ready yet.",
  points: [],
};

/**
 * The terms for what is being bought, one set per kind of item: a whole order
 * or an add-on to one. The Starter bundle holds all three, and its own.
 */
export function termsFor(items: readonly { key: string }[]): Terms[] {
  const terms = [
    ...(items.some(({ key }) => key === "STARTER") ? [BUNDLE_TERMS] : []),
    ...(hasRegistration(items) ? [ORDER_TERMS] : []),
    ...(includesLogo(items) ? [LOGO_TERMS] : []),
    ...(includesCard(items) ? [CARD_TERMS] : []),
  ];
  return terms.length > 0 ? terms : [ORDER_TERMS];
}

/**
 * The versions of these terms if every one was accepted, otherwise none. A
 * service added after ticking the box brings terms they haven't accepted.
 */
export function acceptedVersions(
  terms: readonly Terms[],
  accepted: readonly string[],
) {
  const versions = terms.map(({ version }) => version);
  return versions.every((version) => accepted.includes(version))
    ? versions
    : [];
}

/** Versions as Order.termsVersion stores them: "2026-12-08+logo-…+cards-…". */
export function joinVersions(...versions: string[]) {
  return [...new Set(versions.flatMap((joined) => joined.split("+")))].join(
    "+",
  );
}
