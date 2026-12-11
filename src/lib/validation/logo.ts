import { z } from "zod";

import { logoConfigSchema } from "@/lib/logo/config";

import { termsVersions } from "./order";

export const saveLogoSchema = z.object({
  id: z.uuid().nullable(),
  config: logoConfigSchema,
});

export const addLogoSchema = z.object({
  token: z.string().min(1).max(128),
  config: logoConfigSchema,
  /** The price on the customer's screen. Only compared, never charged. */
  shownPriceKobo: z.number().int().nullable(),
  acceptedTerms: termsVersions,
});

export const replaceLogoSchema = z.object({
  orderId: z.string().min(1).max(64),
  config: logoConfigSchema,
});
