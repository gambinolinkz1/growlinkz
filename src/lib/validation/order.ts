import { z } from "zod";

import { SERVICE_KEYS } from "@/lib/service-catalog";

import { normalizeWhatsapp } from "./audit-request";

/** One line of text that a person typed, such as a name. */
const line = (missing: string) =>
  z
    .string()
    .trim()
    .min(2, missing)
    .max(100, "Keep it under 100 characters.")
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
      message: "Remove any special characters.",
    });

/** The terms versions ticked on the page; none is for the caller to refuse. */
export const termsVersions = z.array(z.string().max(60)).max(10);

/** What every order asks for, whatever is on it. */
export const orderFields = {
  services: z.array(z.enum(SERVICE_KEYS)).max(SERVICE_KEYS.length),
  /** The saved /start/logo draft to copy onto the order, if any. */
  logoDesignId: z.uuid().nullish(),
  /** The total on the customer's screen. Only compared, never charged. */
  shownTotalKobo: z.number().int(),
  name: line("Enter your full name."),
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
  acceptedTerms: termsVersions.min(1, "Please accept the terms to continue."),
};

export const orderSchema = z.discriminatedUnion("kind", [
  /** Names and business details come from the saved NameCheck, not the form. */
  z.object({
    kind: z.literal("registration"),
    checkId: z.string().min(1).max(64),
    ...orderFields,
  }),
  /** A logo (later business cards) on its own: no name check. */
  z.object({
    kind: z.literal("branding"),
    businessName: line("Enter your business name."),
    ...orderFields,
  }),
]);
export type OrderInput = z.infer<typeof orderSchema>;
