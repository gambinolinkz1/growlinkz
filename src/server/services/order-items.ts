import { z } from "zod";

const itemSchema = z.object({
  key: z.string(),
  label: z.string(),
  priceKobo: z.number().int(),
});

/** Order.items as saved. `parts`: see withBundleSplit (none on old orders). */
export const orderItemsSchema = z.array(
  itemSchema.extend({ parts: z.array(itemSchema).optional() }),
);

/** Payment.addOn: what this payment adds, and the terms accepted for it. */
export const addOnSchema = z.object({
  items: orderItemsSchema.min(1),
  termsVersion: z.string(),
  termsAcceptedAt: z.string(),
});
export type AddOn = z.infer<typeof addOnSchema>;

/** LogoDesign.files and BusinessCardDesign.files, once delivered. */
export const storedFilesSchema = z.object({
  version: z.number().int(),
  files: z.array(
    z.object({ kind: z.string(), key: z.string(), sizeBytes: z.number() }),
  ),
});
