export type BundlePart = { key: string; label: string; priceKobo: number };

/**
 * Shares the bundle's price between its parts, in proportion to what each
 * costs on its own. Whole naira, and always adds up to exactly the bundle's
 * price. Null when there is nothing to go by.
 */
export function splitBundle(
  bundleKobo: number,
  parts: readonly BundlePart[],
): BundlePart[] | null {
  const total = parts.reduce((sum, part) => sum + part.priceKobo, 0);
  if (total <= 0) return null;
  // Rounding the running total, not each share, leaves no naira over.
  let seen = 0;
  let given = 0;
  return parts.map(({ key, label, priceKobo }, i) => {
    seen += priceKobo;
    const upTo =
      i === parts.length - 1
        ? bundleKobo
        : Math.min(
            bundleKobo,
            Math.round((bundleKobo * (seen / total)) / 100) * 100,
          );
    const share = upTo - given;
    given = upTo;
    return { key, label, priceKobo: share };
  });
}
