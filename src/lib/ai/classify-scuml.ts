import { z } from "zod";

import { runStructured, type AiResult } from "./run-structured";
import type { AiProvider } from "./types";

export type ScumlCategoryOption = {
  slug: string;
  name: string;
  requirement: "REQUIRED" | "MAY_BE_REQUIRED";
  keywords: string[];
};

export type ScumlClassification = {
  status: "required" | "maybe" | "not_required";
  category: ScumlCategoryOption | null;
  reason: string;
  basedOn: string | null;
  followUpQuestion: string | null;
};

/** The slug is an enum of the given list, so the model can't invent one. */
export function scumlOutputSchema(slugs: [string, ...string[]]) {
  return z.object({
    status: z.enum(["required", "maybe", "not_required"]),
    categorySlug: z.enum(slugs).nullable(),
    reason: z.string(),
    basedOn: z.string().nullable(),
    followUpQuestion: z.string().nullable(),
  });
}

type ScumlOutput = z.infer<ReturnType<typeof scumlOutputSchema>>;

export function checkScumlOutput(
  categories: ScumlCategoryOption[],
  description: string,
) {
  return (
    output: ScumlOutput,
  ):
    | { ok: true; value: ScumlClassification }
    | { ok: false; problem: string } => {
    const reason = output.reason.trim();
    if (!reason || reason.length > 400) {
      return {
        ok: false,
        problem: "The reason must be one or two short sentences.",
      };
    }
    const category =
      categories.find((c) => c.slug === output.categorySlug) ?? null;
    if (output.categorySlug !== null && !category) {
      return {
        ok: false,
        problem: "categorySlug must be a slug from the list.",
      };
    }
    if (output.status === "not_required" && category) {
      return {
        ok: false,
        problem: "not_required must have categorySlug null.",
      };
    }
    if (output.status === "required" && !category) {
      return {
        ok: false,
        problem: "required needs a categorySlug from the list.",
      };
    }
    const followUp = output.followUpQuestion?.trim() || null;
    if (output.status === "maybe" && !category && !followUp) {
      return {
        ok: false,
        problem: "maybe without a category needs a followUpQuestion.",
      };
    }

    // A "may be required" category can never come back as "required".
    const status =
      output.status === "required" &&
      category?.requirement === "MAY_BE_REQUIRED"
        ? "maybe"
        : output.status;
    const basedOn = output.basedOn?.trim() || null;

    return {
      ok: true,
      value: {
        status,
        category,
        reason,
        // Only quote the customer back to themselves if they really said it.
        basedOn:
          basedOn && description.toLowerCase().includes(basedOn.toLowerCase())
            ? basedOn
            : null,
        followUpQuestion: status === "maybe" ? followUp : null,
      },
    };
  };
}

/**
 * Picks a SCUML category for a business, only from `categories` (the
 * ScumlCategory table). Guidance only: the lawyer confirms.
 */
export function classifyScuml(
  deps: { provider: AiProvider; system: string },
  input: { description: string; businessType: string },
  categories: ScumlCategoryOption[],
): Promise<AiResult<ScumlClassification>> {
  const slugs = categories.map((c) => c.slug);
  if (slugs.length === 0) {
    throw new Error("classifyScuml needs at least one category");
  }
  return runStructured({
    provider: deps.provider,
    system: deps.system,
    user: JSON.stringify({
      description: input.description,
      businessType: input.businessType,
      categories: categories.map(({ slug, name, requirement, keywords }) => ({
        slug,
        name,
        requirement,
        keywords,
      })),
    }),
    schema: scumlOutputSchema(slugs as [string, ...string[]]),
    check: checkScumlOutput(categories, input.description),
    maxTokens: 2000,
  });
}
