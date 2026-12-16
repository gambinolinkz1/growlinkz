import { z } from "zod";

import { normalizeWhatsapp } from "./audit-request";

/** Trims, and treats an empty field as not sent, like an HTML form does. */
const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || undefined)
    .optional();

const optionalLine = (max: number) =>
  optional(max).transform((value) =>
    value?.replace(/[\u0000-\u001f\u007f]+/g, " "),
  );

/** A hidden field people never fill in; bots do. */
export const HONEYPOT_FIELD = "_gotcha";

/** What a client's website posts. Unknown fields are ignored. */
export const leadSchema = z
  .object({
    name: z
      .string("Enter a name.")
      .trim()
      .min(1, "Enter a name.")
      .max(120)
      .transform((value) => value.replace(/[\u0000-\u001f\u007f]+/g, " ")),
    /** Kept as typed if we can't read it: a person still can. */
    phone: optionalLine(40).transform(
      (value) => value && (normalizeWhatsapp(value) ?? value),
    ),
    email: optional(200).pipe(z.email("Enter a valid email.").optional()),
    interest: optionalLine(200),
    message: optional(4000),
    page: optionalLine(500),
    /** The site's own id, so sending the same enquiry twice is safe. */
    id: optionalLine(100),
    utm_source: optionalLine(100),
    utm_medium: optionalLine(100),
    utm_campaign: optionalLine(100),
  })
  .refine((lead) => lead.phone || lead.email, {
    message: "Enter a phone number or an email.",
    path: ["phone"],
  });
export type LeadInput = z.output<typeof leadSchema>;
