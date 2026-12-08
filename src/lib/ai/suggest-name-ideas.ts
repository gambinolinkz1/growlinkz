import { z } from "zod";

import { runStructured, type AiResult } from "./run-structured";
import type { AiProvider } from "./types";

export const nameIdeasOutputSchema = z.object({
  ideas: z.array(
    z.object({
      name: z.string(),
      meaning: z.string(),
      rating: z.number().int(),
      ratingReason: z.string(),
    }),
  ),
});

export type NameIdea = z.infer<typeof nameIdeasOutputSchema>["ideas"][number];

export type NameIdeasInput = {
  description: string;
  businessType: string;
  feels: string[];
  requiredEnding: string | null;
  forbiddenWords: string[];
};

const MIN_IDEAS = 3;
const MAX_IDEAS = 6;

/**
 * Keeps ideas that pass `validateName` (our CAC naming rules) with a sane
 * rating and meaning; fails if fewer than three survive.
 */
export function checkNameIdeas(validateName: (name: string) => string | null) {
  return (output: z.infer<typeof nameIdeasOutputSchema>) => {
    const kept: NameIdea[] = [];
    const seen = new Set<string>();
    let firstProblem = "";
    for (const idea of output.ideas) {
      const name = idea.name.trim().replace(/\s+/g, " ");
      const meaning = idea.meaning.trim();
      const problem =
        validateName(name) ??
        (idea.rating < 1 || idea.rating > 10
          ? "Ratings must be 1 to 10."
          : null) ??
        (meaning ? null : "Every idea needs a meaning.");
      if (problem) {
        firstProblem ||= `“${name}”: ${problem}`;
        continue;
      }
      if (seen.has(name.toLowerCase())) continue;
      seen.add(name.toLowerCase());
      kept.push({
        name,
        meaning,
        rating: idea.rating,
        ratingReason: idea.ratingReason.trim(),
      });
    }
    if (kept.length < MIN_IDEAS) {
      return {
        ok: false as const,
        problem:
          `Only ${kept.length} ideas followed the rules. ${firstProblem}`.trim(),
      };
    }
    return { ok: true as const, value: kept.slice(0, MAX_IDEAS) };
  };
}

export function suggestNameIdeas(
  deps: { provider: AiProvider; system: string },
  input: NameIdeasInput,
  validateName: (name: string) => string | null,
): Promise<AiResult<NameIdea[]>> {
  return runStructured({
    provider: deps.provider,
    system: deps.system,
    user: JSON.stringify(input),
    schema: nameIdeasOutputSchema,
    check: checkNameIdeas(validateName),
    maxTokens: 4000,
  });
}
