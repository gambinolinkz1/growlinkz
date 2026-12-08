import { z } from "zod";

import { parseNaira } from "@/lib/money";
import { SERVICE_KEYS } from "@/lib/service-catalog";

const MIN_KOBO = 100 * 100;
const MAX_KOBO = 2_000_000 * 100;

export const servicePriceSchema = z.object({
  key: z.enum(SERVICE_KEYS),
  label: z
    .string()
    .trim()
    .min(2, "Enter a label.")
    .max(80, "Keep the label under 80 characters."),
  priceKobo: z.string().transform((value, ctx) => {
    const kobo = parseNaira(value);
    if (kobo === null || kobo < MIN_KOBO || kobo > MAX_KOBO) {
      ctx.addIssue({
        code: "custom",
        message: "Enter a price from ₦100 to ₦2,000,000.",
      });
      return z.NEVER;
    }
    return kobo;
  }),
  active: z.boolean(),
  sortOrder: z.coerce
    .number("Order must be a whole number.")
    .int("Order must be a whole number.")
    .min(0)
    .max(999),
});
export type ServicePriceInput = z.infer<typeof servicePriceSchema>;
