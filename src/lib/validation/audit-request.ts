import { z } from "zod";

/**
 * Turns common Nigerian and international formats into E.164.
 * "0803 123 4567" → "+2348031234567"; "+44 7700 900123" → "+447700900123".
 * Returns null when the input can't be a phone number.
 */
export function normalizeWhatsapp(raw: string): string | null {
  const trimmed = raw.trim();
  if (!/^\+?[\d\s().-]+$/.test(trimmed)) return null;

  const digits = trimmed.replace(/\D/g, "");
  let e164: string;
  if (trimmed.startsWith("+")) {
    e164 = `+${digits}`;
  } else if (digits.startsWith("234")) {
    e164 = `+${digits}`;
  } else if (digits.startsWith("0") && digits.length === 11) {
    e164 = `+234${digits.slice(1)}`;
  } else {
    return null;
  }

  // E.164: up to 15 digits; Nigerian mobiles are +234 plus 10 digits.
  if (e164.startsWith("+234") && e164.length !== 14) return null;
  if (e164.length < 9 || e164.length > 16) return null;
  return e164;
}

export const auditRequestSchema = z.object({
  business: z
    .string()
    .trim()
    .min(2, "Enter your business name or Instagram handle.")
    .max(100, "Keep it under 100 characters.")
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
      message: "Remove any special characters.",
    }),
  whatsapp: z
    .string()
    .trim()
    .min(1, "Enter your WhatsApp number.")
    .transform((value, ctx) => {
      const normalized = normalizeWhatsapp(value);
      if (!normalized) {
        ctx.addIssue({
          code: "custom",
          message: "Enter a valid WhatsApp number, e.g. +234 803 123 4567.",
        });
        return z.NEVER;
      }
      return normalized;
    }),
});

export type AuditRequestInput = z.infer<typeof auditRequestSchema>;
