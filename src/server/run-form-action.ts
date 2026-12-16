import * as Sentry from "@sentry/nextjs";
import type { z } from "zod";

import {
  ForbiddenError,
  NotFoundError,
  RateLimitedError,
  ServiceUnavailableError,
  ValidationError,
} from "@/server/errors";

/** For useActionState. `link` and `secret` are shown once, never stored. */
export type FormState = {
  ok: boolean;
  message: string;
  link?: string;
  secret?: string;
} | null;

export const failure = (message: string) => ({ ok: false, message });

/** Parse → run → something the person can act on. Used by portal and admin. */
export async function runFormAction<S extends z.ZodType>(
  schema: S,
  raw: FormData | Record<string, unknown>,
  action: string,
  work: (
    input: z.output<S>,
  ) => Promise<string | { message: string; link?: string; secret?: string }>,
): Promise<NonNullable<FormState>> {
  const parsed = schema.safeParse(
    raw instanceof FormData ? Object.fromEntries(raw) : raw,
  );
  if (!parsed.success) return failure(parsed.error.issues[0].message);
  try {
    const done = await work(parsed.data);
    return {
      ok: true,
      ...(typeof done === "string" ? { message: done } : done),
    };
  } catch (error) {
    if (
      error instanceof ValidationError ||
      error instanceof ServiceUnavailableError
    ) {
      return failure(error.message);
    }
    if (error instanceof ForbiddenError) return failure("You can’t do that.");
    if (error instanceof NotFoundError) {
      return failure("That’s no longer there. Reload the page and try again.");
    }
    if (error instanceof RateLimitedError) {
      return failure("You’ve sent a lot in the last hour. Please wait a bit.");
    }
    Sentry.captureException(error, { tags: { action } });
    return failure("Something went wrong. Please try again.");
  }
}
