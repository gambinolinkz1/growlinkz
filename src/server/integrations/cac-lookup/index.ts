import { mockCacLookupProvider } from "./mock";
import type { CacLookupProvider } from "./types";

export type { CacLookupProvider, CacNameSearchResult } from "./types";

/**
 * Picks the provider from CAC_LOOKUP_PROVIDER. Only "mock" exists today;
 * add "dojah" or "prembly" here once a key is available.
 */
export function getCacLookupProvider(
  provider = process.env.CAC_LOOKUP_PROVIDER ?? "mock",
): CacLookupProvider {
  switch (provider) {
    case "mock":
      return mockCacLookupProvider;
    default:
      throw new Error(`CAC lookup provider "${provider}" is not set up yet`);
  }
}
