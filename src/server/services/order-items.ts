import { z } from "zod";

/** Order.items as saved. */
export const orderItemsSchema = z.array(
  z.object({ key: z.string(), label: z.string(), priceKobo: z.number().int() }),
);

/** Payment.addOn: what this payment adds, and the terms accepted for it. */
export const addOnSchema = z.object({
  items: orderItemsSchema.min(1),
  termsVersion: z.string(),
  termsAcceptedAt: z.string(),
});
export type AddOn = z.infer<typeof addOnSchema>;
