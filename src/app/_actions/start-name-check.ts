"use server";

import * as Sentry from "@sentry/nextjs";
import { headers } from "next/headers";
import { z } from "zod";

import { clientIp } from "@/lib/client-ip";
import { nameCheckSchema, nameIdeasSchema } from "@/lib/validation/name-check";
import type { NameIdea } from "@/lib/ai/suggest-name-ideas";
import { RateLimitedError, ServiceUnavailableError } from "@/server/errors";
import { getNameIdeas } from "@/server/services/name-ideas";
import { runNameCheck, type NameCheckReport } from "@/server/services/names";

const RATE_LIMITED =
  "You’ve run a lot of checks in the last hour. Please try again later, or message us on WhatsApp.";
const IDEAS_RATE_LIMITED =
  "You’ve had 3 sets of name ideas this hour. Try again later, or check your own names below.";

type FieldErrors = Partial<
  Record<"description" | "type" | "first" | "backup", string[]>
>;

export type NameCheckState =
  | { status: "idle" }
  | { status: "done"; report: NameCheckReport }
  | { status: "error"; message: string; fieldErrors?: FieldErrors };

export async function checkNames(input: unknown): Promise<NameCheckState> {
  const parsed = nameCheckSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }
  try {
    const report = await runNameCheck(parsed.data, clientIp(await headers()));
    return { status: "done", report };
  } catch (error) {
    if (error instanceof RateLimitedError) {
      return { status: "error", message: RATE_LIMITED };
    }
    Sentry.captureException(error, { tags: { action: "start.name-check" } });
    return {
      status: "error",
      message: "We couldn’t run the check just now. Please try again.",
    };
  }
}

export type NameIdeasState =
  { status: "done"; ideas: NameIdea[] } | { status: "error"; message: string };

export async function suggestNameIdeas(
  input: unknown,
): Promise<NameIdeasState> {
  const parsed = nameIdeasSchema.safeParse(input);
  if (!parsed.success) {
    const errors = z.flattenError(parsed.error).fieldErrors;
    return {
      status: "error",
      message:
        errors.description?.[0] ?? "Tell us what your business does first.",
    };
  }
  try {
    return {
      status: "done",
      ideas: await getNameIdeas(parsed.data, clientIp(await headers())),
    };
  } catch (error) {
    if (error instanceof RateLimitedError) {
      return { status: "error", message: IDEAS_RATE_LIMITED };
    }
    if (error instanceof ServiceUnavailableError) {
      Sentry.captureException(error, { tags: { action: "start.name-ideas" } });
      return {
        status: "error",
        message:
          "Name ideas aren’t available right now. You can still check your own names below.",
      };
    }
    Sentry.captureException(error, { tags: { action: "start.name-ideas" } });
    return {
      status: "error",
      message: "We couldn’t suggest names just now. Please try again.",
    };
  }
}
