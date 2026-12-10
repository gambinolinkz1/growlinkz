import { z } from "zod";

import { industryIdSchema, moodSchema } from "@/lib/logo/brief";
import { INDUSTRIES, type IndustryId } from "@/lib/logo/industries";
import { MOODS, type Mood } from "@/lib/logo/moods";

import { runStructured, type AiResult } from "./run-structured";
import type { AiProvider } from "./types";

export const logoBriefOutputSchema = z.object({
  industry: z.enum(["none", ...industryIdSchema.options]),
  moods: z.array(moodSchema),
});

export type AiLogoBrief = { industry: IndustryId | null; moods: Mood[] };

/**
 * Asked only when the keyword rules can't place a business. One call and no
 * retry: without an answer the builder uses its general icons.
 */
export function readLogoBrief(
  deps: { provider: AiProvider; system: string },
  description: string,
): Promise<AiResult<AiLogoBrief>> {
  return runStructured({
    provider: deps.provider,
    system: deps.system,
    user: JSON.stringify({
      description,
      industries: INDUSTRIES.map(({ id, label }) => ({ id, label })),
      moods: MOODS,
    }),
    schema: logoBriefOutputSchema,
    check: ({ industry, moods }) => ({
      ok: true,
      value: {
        industry: industry === "none" ? null : industry,
        moods: [...new Set(moods)].slice(0, 2),
      },
    }),
    maxTokens: 1000,
    maxAttempts: 1,
  });
}
