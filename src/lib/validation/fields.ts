import { z } from "zod";

/** One line a person typed. */
export const line = (missing: string, max = 120) =>
  z
    .string(missing)
    .trim()
    .min(2, missing)
    .max(max, `Keep it under ${max} characters.`)
    .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), {
      message: "Remove any special characters.",
    });

export const paragraph = (max: number) =>
  z.string().trim().max(max, `Keep it under ${max} characters.`);

export const emailField = z
  .string("Enter a valid email, e.g. ada@example.com.")
  .trim()
  .toLowerCase()
  .max(200)
  .pipe(z.email("Enter a valid email, e.g. ada@example.com."));

export const recordId = z.string().min(1).max(64);
