import { z } from "zod";

import {
  cardConfigSchema,
  cardDetailsSchema,
  cardQrSchema,
  qrProblem,
} from "@/lib/cards/config";
import { MAX_NAME } from "@/lib/logo/config";

import { orderSchema } from "./order";

/** Made while they type, so it takes only what the code is made from. */
export const cardQrRequestSchema = z
  .object({
    business: z.string().max(MAX_NAME),
    details: cardDetailsSchema,
    qr: cardQrSchema,
  })
  .superRefine(({ details, qr }, ctx) => {
    const message = qrProblem(details, qr.type);
    if (message) ctx.addIssue({ code: "custom", message });
  });

export const saveCardSchema = z.object({
  id: z.uuid().nullable(),
  config: cardConfigSchema,
});

/** A new order for cards alone. */
export const cardOrderSchema = orderSchema
  .pick({
    name: true,
    email: true,
    phone: true,
    acceptTerms: true,
    shownTotalKobo: true,
  })
  .extend({ cardId: z.uuid() });
export type CardOrderInput = z.output<typeof cardOrderSchema>;

export const addCardSchema = z.object({
  token: z.string().min(1).max(128),
  config: cardConfigSchema,
  /** The total on the customer's screen. Only compared, never charged. */
  shownTotalKobo: z.number().int().nullable(),
  acceptTerms: z.boolean(),
});

export const replaceCardSchema = z.object({
  orderId: z.string().min(1).max(64),
  config: cardConfigSchema,
});
