import { createLicensedCacProvider } from "./licensed";
import type { CacProvider } from "./types";

export type { CacProvider, CacNameSearchResult } from "./types";

/**
 * The provider CAC_PROVIDER picks, or null for "rules" (the default): check
 * our naming rules only and leave CAC to the lawyer. Unknown values also
 * mean rules only, so a typo can never switch lookups on.
 */
export function getCacProvider(
  value = process.env.CAC_PROVIDER,
): CacProvider | null {
  const id = (value ?? "").trim().toLowerCase();
  return id === "dojah" || id === "prembly"
    ? createLicensedCacProvider(id)
    : null;
}
