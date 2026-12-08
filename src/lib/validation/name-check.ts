import { z } from "zod";

const businessType = z.enum(["BUSINESS_NAME", "LTD", "TRUSTEE"]);

const businessName = (label: string) =>
  z
    .string()
    .trim()
    .min(3, `Enter your ${label}.`)
    .max(120, "Keep the name under 120 characters.")
    .regex(
      /^[\p{L}\p{N}][\p{L}\p{N} &'’.,()-]*$/u,
      "Use letters, numbers and simple punctuation only.",
    );

export const nameCheckSchema = z
  .object({
    description: z
      .string()
      .trim()
      .min(5, "Tell us in a few words what your business does.")
      .max(300, "Keep it under 300 characters."),
    type: businessType,
    first: businessName("first choice"),
    backup: businessName("backup name"),
  })
  .refine((v) => v.first.toLowerCase() !== v.backup.toLowerCase(), {
    path: ["backup"],
    message: "Pick a backup that’s different from your first choice.",
  });

export const nameIdeasSchema = z.object({
  description: z
    .string()
    .trim()
    .min(5, "Tell us in a few words what your business does.")
    .max(300, "Keep it under 300 characters."),
  type: businessType,
  feels: z
    .array(z.enum(["Premium", "Trustworthy", "Modern", "Local", "Friendly"]))
    .max(5),
});
