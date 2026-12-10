import { z } from "zod";

import { SERVICE_KEYS } from "@/lib/service-catalog";

import { normalizeWhatsapp } from "./audit-request";

/** Names and business details come from the saved NameCheck, not the form. */
export const orderSchema = z.object({
  checkId: z.string().min(1).max(64),
  services: z.array(z.enum(SERVICE_KEYS)).max(SERVICE_KEYS.length),
  /** The saved /start/logo draft to copy onto the order, if any. */
  logoDesignId: z.uuid().nullish(),
  /** The total on the customer's screen. Only compared, never charged. */
  shownTotalKobo: z.number().int(),
  name: z
    .string()
    .trim()
    .min(2, "Enter your full name.")
    .max(100, "Keep it under 100 characters.")
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
      message: "Remove any special characters.",
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(200)
    .pipe(z.email("Enter a valid email, e.g. ada@example.com.")),
  phone: z.string().transform((value, ctx) => {
    const normalized = normalizeWhatsapp(value);
    if (!normalized) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a valid phone number, e.g. 0803 123 4567.",
      });
      return z.NEVER;
    }
    return normalized;
  }),
  acceptTerms: z.literal(true, "Please accept the terms to continue."),
});
export type OrderInput = z.infer<typeof orderSchema>;
