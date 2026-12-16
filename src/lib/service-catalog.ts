import type { BundlePart } from "@/lib/bundle-split";
import type { BusinessType } from "@/server/services/names-logic";

/** Everything we can sell. Prices and labels are in the ServicePrice table. */
export const SERVICE_KEYS = [
  "STARTER",
  "CAC_BUSINESS_NAME",
  "CAC_LTD",
  "SCUML",
  "LOGO",
  "BUSINESS_CARD",
] as const;
export type ServiceKey = (typeof SERVICE_KEYS)[number];

export type ServiceOffer = {
  key: ServiceKey;
  label: string;
  description: string;
  priceKobo: number;
};

export type OrderItem = Pick<ServiceOffer, "key" | "label" | "priceKobo"> & {
  /** A bundle's price shared between its parts, for refunds. */
  parts?: BundlePart[];
};

export const STARTER_INCLUDES: ServiceKey[] = [
  "CAC_BUSINESS_NAME",
  "LOGO",
  "BUSINESS_CARD",
];

/**
 * The services that register each business type. An order for a type needs
 * exactly one; a branding-only order has no type and none of these.
 * Trustees have no listed price, so they are quoted on WhatsApp.
 */
const REGISTRATION: Record<BusinessType, ServiceKey[]> = {
  BUSINESS_NAME: ["CAC_BUSINESS_NAME", "STARTER"],
  LTD: ["CAC_LTD"],
  TRUSTEE: [],
};
const ADD_ONS: ServiceKey[] = ["SCUML", "LOGO", "BUSINESS_CARD"];

/** Can be ordered without registering a business. */
const BRANDING: ServiceKey[] = ["LOGO", "BUSINESS_CARD"];

export const REGISTRATION_KEYS = SERVICE_KEYS.filter(isRegistration);

export function isRegistration(key: ServiceKey) {
  return !ADD_ONS.includes(key);
}

/**
 * The one rule for CAC steps: false for a branding-only order (a logo, or
 * business cards), which has no names to file, documents or lawyer.
 */
export function hasRegistration(items: readonly { key: string }[]) {
  return items.some(({ key }) =>
    REGISTRATION_KEYS.some((registration) => registration === key),
  );
}

/** `type` is null for a branding-only order. */
export function offersFor(type: BusinessType | null, offers: ServiceOffer[]) {
  return offers.filter(({ key }) =>
    type === null
      ? BRANDING.includes(key)
      : REGISTRATION[type].includes(key) || ADD_ONS.includes(key),
  );
}

/** True when there is something on sale that registers this type. */
export function canOrder(type: BusinessType, offers: ServiceOffer[]) {
  return offers.some(({ key }) => REGISTRATION[type].includes(key));
}

/** The plain registration, plus SCUML only when a category matched. */
export function defaultSelection(
  type: BusinessType,
  offers: ServiceOffer[],
  scumlMatched: boolean,
): ServiceKey[] {
  const onSale = (key: ServiceKey) => offers.some((o) => o.key === key);
  const registration = REGISTRATION[type].find(onSale);
  return [
    ...(registration ? [registration] : []),
    ...(scumlMatched && onSale("SCUML") ? (["SCUML"] as const) : []),
  ];
}

/** Ticks or unticks a service, keeping one registration and no overlaps. */
export function toggleService(
  selected: ServiceKey[],
  key: ServiceKey,
): ServiceKey[] {
  if (isRegistration(key)) {
    const addOns = selected.filter((k) => !isRegistration(k));
    return key === "STARTER"
      ? [key, ...addOns.filter((k) => !STARTER_INCLUDES.includes(k))]
      : [key, ...addOns];
  }
  if (isIncluded(selected, key)) return selected;
  return selected.includes(key)
    ? selected.filter((k) => k !== key)
    : [...selected, key];
}

/** Already part of the chosen bundle, so it can't be bought again. */
export function isIncluded(selected: ServiceKey[], key: ServiceKey) {
  return selected.includes("STARTER") && STARTER_INCLUDES.includes(key);
}

/** True when the order's items include a logo, alone or in the bundle. */
export function includesLogo(items: readonly { key: string }[]) {
  return items.some(({ key }) => key === "LOGO" || key === "STARTER");
}

/** True when the order's items include a business card. */
export function includesCard(items: readonly { key: string }[]) {
  return items.some(({ key }) => key === "BUSINESS_CARD" || key === "STARTER");
}

/**
 * What a card needs paying for. Its print file holds the clean logo, so a
 * card with a logo also needs that logo paid for; a name-only card doesn't.
 */
export function servicesForCard(
  mode: "logo" | "name",
  paid: readonly { key: string }[] = [],
): ServiceKey[] {
  return [
    ...(mode === "logo" && !includesLogo(paid) ? (["LOGO"] as const) : []),
    ...(includesCard(paid) ? [] : (["BUSINESS_CARD"] as const)),
  ];
}

export type PricedOrder =
  | { ok: true; items: OrderItem[]; totalKobo: number }
  | { ok: false; problem: string };

/**
 * The only place an order total is worked out. The page uses it to show the
 * total; the server runs it again on its own prices before charging.
 * `type` is null for a branding-only order.
 */
export function priceOrder(
  type: BusinessType | null,
  selected: ServiceKey[],
  offers: ServiceOffer[],
): PricedOrder {
  const allowed = offersFor(type, offers);
  if (new Set(selected).size !== selected.length) {
    return { ok: false, problem: "A service was picked twice." };
  }
  if (selected.some((key) => !allowed.some((o) => o.key === key))) {
    return { ok: false, problem: "A service you picked isn’t available." };
  }
  if (type === null && selected.length === 0) {
    return { ok: false, problem: "Pick at least one service." };
  }
  if (type !== null && selected.filter(isRegistration).length !== 1) {
    return { ok: false, problem: "Pick one registration." };
  }
  if (selected.some((key) => isIncluded(selected, key))) {
    return { ok: false, problem: "That’s already in the bundle." };
  }
  const items = allowed
    .filter(({ key }) => selected.includes(key))
    .map(({ key, label, priceKobo }) => ({ key, label, priceKobo }));
  return {
    ok: true,
    items,
    totalKobo: items.reduce((sum, item) => sum + item.priceKobo, 0),
  };
}

/** 1 → "GL-0001". */
export function formatOrderNumber(number: number) {
  return `GL-${String(number).padStart(4, "0")}`;
}
