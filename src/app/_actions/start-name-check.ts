"use server";

import * as Sentry from "@sentry/nextjs";
import { z } from "zod";

import { nameCheckSchema, nameIdeasSchema } from "@/lib/validation/name-check";
import {
  getNameIdeas,
  runNameCheck,
  type NameCheckReport,
  type NameIdeaResult,
} from "@/server/services/names";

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
    return { status: "done", report: await runNameCheck(parsed.data) };
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "start.name-check" } });
    return {
      status: "error",
      message: "We couldn’t run the check just now. Please try again.",
    };
  }
}

export type NameIdeasState =
  | { status: "done"; ideas: NameIdeaResult[]; usesTestData: boolean }
  | { status: "error"; message: string };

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
    return { status: "done", ...(await getNameIdeas(parsed.data)) };
  } catch (error) {
    Sentry.captureException(error, { tags: { action: "start.name-ideas" } });
    return {
      status: "error",
      message: "We couldn’t suggest names just now. Please try again.",
    };
  }
}
