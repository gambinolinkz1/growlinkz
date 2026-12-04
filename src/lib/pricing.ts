export type BillingCycle = "monthly" | "quarterly";

export const QUARTERLY_DISCOUNT = 0.1;

/** Per-month plan price in thousands of naira for the chosen billing cycle. */
export function planPriceK(monthlyK: number, cycle: BillingCycle) {
  return cycle === "quarterly"
    ? Math.round(monthlyK * (1 - QUARTERLY_DISCOUNT))
    : monthlyK;
}

export function formatPriceK(priceK: number) {
  return `₦${priceK}k`;
}
