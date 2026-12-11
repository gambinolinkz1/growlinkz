import { testLogo } from "@/lib/logo/test-config";

import { cardConfigSchema, startingCard, type CardConfig } from "./config";

/** A complete card for tests. */
export function testCard(
  changes: Partial<Omit<CardConfig, "details">> & {
    details?: Partial<CardConfig["details"]>;
  } = {},
): CardConfig {
  const base = startingCard(changes.logo ?? testLogo());
  return cardConfigSchema.parse({
    ...base,
    ...changes,
    details: {
      name: "Ada Okafor",
      title: "Lead Agent",
      phone: "0803 123 4567",
      email: "ada@crestgate.com.ng",
      website: "crestgate.com.ng",
      address: "12 Bourdillon Road, Ikoyi, Lagos",
      instagram: "@crestgatehomes",
      ...changes.details,
    },
  });
}
