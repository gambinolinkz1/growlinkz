import { IntegrationError } from "@/server/errors";

import type { CacProvider } from "./types";

/**
 * Stub for a licensed KYB provider (Dojah or Prembly). Not built: every
 * search fails, which the name card shows as "Couldn't reach CAC". Build it
 * once there is a key and a real sample response, with a timeout, a 30-day
 * cache and a daily limit.
 */
export function createLicensedCacProvider(
  id: "dojah" | "prembly",
): CacProvider {
  return {
    id,
    async searchName() {
      throw new IntegrationError(id, "This CAC provider is not built yet");
    },
  };
}
