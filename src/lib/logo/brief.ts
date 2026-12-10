import { z } from "zod";

import { findHits } from "@/lib/keyword-match";

import { LOGO_PALETTES, type PaletteId } from "./color";
import { getIndustry, INDUSTRIES, type IndustryId } from "./industries";
import { MOODS, type Mood } from "./moods";

export const industryIdSchema = z.enum(
  INDUSTRIES.map((industry) => industry.id) as [IndustryId, ...IndustryId[]],
);
export const moodSchema = z.enum(MOODS);
const paletteIdSchema = z.enum(
  LOGO_PALETTES.map((p) => p.id) as [PaletteId, ...PaletteId[]],
);

export const MAX_MOODS = 3;

/** What the customer types. Industry, feel and colours are optional. */
export const logoBriefInputSchema = z.object({
  description: z.string().trim().max(300, "Keep it under 300 characters."),
  industry: industryIdSchema.nullable(),
  moods: z.array(moodSchema).max(MAX_MOODS),
});
export type LogoBriefInput = z.infer<typeof logoBriefInputSchema>;

export const logoBriefSchema = z.object({
  /** null = general business. */
  industry: industryIdSchema.nullable(),
  moods: z.array(moodSchema).min(1).max(MAX_MOODS),
});
export type LogoBrief = z.infer<typeof logoBriefSchema>;

export const paletteChoiceSchema = paletteIdSchema.nullable();

/** Words that name a feel directly; otherwise the industry decides. */
const MOOD_KEYWORDS: Record<Mood, string[]> = {
  Premium: [
    "luxury",
    "premium",
    "elegant",
    "exclusive",
    "high-end",
    "bespoke",
    "classy",
  ],
  Trustworthy: [
    "trusted",
    "reliable",
    "professional",
    "secure",
    "honest",
    "certified",
  ],
  Modern: ["modern", "digital", "smart", "innovative", "online", "minimal"],
  Playful: [
    "fun",
    "kids",
    "playful",
    "colourful",
    "colorful",
    "happy",
    "party",
  ],
  Bold: ["bold", "strong", "heavy duty", "fast", "powerful"],
  Local: [
    "local",
    "african",
    "nigerian",
    "traditional",
    "homemade",
    "naija",
    "community",
  ],
};

/** The industry mentioned most, then first. Like the SCUML rules. */
export function matchIndustry(description: string): IndustryId | null {
  const [best] = INDUSTRIES.map((industry) => {
    const hits = findHits(description, [...industry.keywords]);
    return {
      id: industry.id,
      count: hits.size,
      first: Math.min(...hits.keys()),
    };
  })
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count || a.first - b.first);
  return best?.id ?? null;
}

function matchMoods(description: string) {
  return MOODS.filter(
    (mood) => findHits(description, MOOD_KEYWORDS[mood]).size > 0,
  );
}

/** Customer's own choices first, then words in the text, then the industry. */
export function completeBrief(
  input: LogoBriefInput,
  industry: IndustryId | null,
  suggestedMoods: readonly Mood[] = [],
): LogoBrief {
  const moods =
    input.moods.length > 0 ? input.moods : matchMoods(input.description);
  const fallback =
    suggestedMoods.length > 0 ? suggestedMoods : getIndustry(industry).moods;
  return {
    industry,
    moods: [...(moods.length > 0 ? moods : fallback)].slice(0, MAX_MOODS),
  };
}

/** Rules only. null = no industry found, so it may be worth asking the AI. */
export function briefFromRules(input: LogoBriefInput): LogoBrief | null {
  const industry = input.industry ?? matchIndustry(input.description);
  return industry && completeBrief(input, industry);
}
