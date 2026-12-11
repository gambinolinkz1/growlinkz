import * as Sentry from "@sentry/nextjs";
import type { z } from "zod";

import {
  ForbiddenError,
  NotFoundError,
  RateLimitedError,
  ValidationError,
} from "@/server/errors";

export type ActionResult<T> =
  { ok: true; data: T } | { ok: false; message: string };

/** Parse → run → a message the customer can act on. */
export async function runAction<S extends z.ZodType, T>(
  schema: S,
  raw: unknown,
  action: string,
  work: (input: z.output<S>) => Promise<T>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }
  try {
    return { ok: true, data: await work(parsed.data) };
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof RateLimitedError) {
      return {
        ok: false,
        message: "You’ve done that a lot in the last hour. Please wait a bit.",
      };
    }
    if (error instanceof NotFoundError || error instanceof ForbiddenError) {
      return { ok: false, message: "We couldn’t find that order." };
    }
    Sentry.captureException(error, { tags: { action } });
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}
