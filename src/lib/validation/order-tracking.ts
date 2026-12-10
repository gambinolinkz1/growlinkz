import { z } from "zod";

import {
  DOCUMENT_KINDS,
  UPLOAD_TYPES,
  type UploadType,
} from "@/lib/order-documents";

const token = z.string().min(1).max(128);

/** "Find my order": order number as on the receipt, plus the order's email. */
export const trackerLookupSchema = z.object({
  number: z
    .string()
    .trim()
    .transform((value, ctx) => {
      const match = /^(?:gl-?)?0*(\d{1,9})$/i.exec(value);
      if (!match) {
        ctx.addIssue({
          code: "custom",
          message: "Enter your order number, e.g. GL-0012.",
        });
        return z.NEVER;
      }
      return Number(match[1]);
    }),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(200)
    .pipe(z.email("Enter the email you ordered with.")),
});

export const uploadRequestSchema = z.object({
  token,
  kind: z.enum(DOCUMENT_KINDS),
  contentType: z.enum(
    Object.keys(UPLOAD_TYPES) as [UploadType, ...UploadType[]],
  ),
  sizeBytes: z.number().int().positive(),
});

export const uploadConfirmSchema = z.object({
  token,
  documentId: z.string().uuid(),
});
