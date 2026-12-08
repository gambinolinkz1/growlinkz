import type { Tone, Verdict } from "@/server/services/names-logic";

export const VERDICT_PILL: Record<
  Verdict,
  { label: string; className: string }
> = {
  clear: { label: "Looks clear", className: "bg-green-soft text-green-dark" },
  risky: { label: "Risky", className: "bg-amber-soft text-amber-text" },
  taken: { label: "Taken", className: "bg-red-soft text-red-text" },
};

export const IDEA_TAG: Record<Verdict, { label: string; className: string }> = {
  clear: { label: "Looks clear", className: "text-green" },
  risky: { label: "Risky: similar names", className: "text-[#8A6400]" },
  taken: { label: "Taken", className: "text-red-text" },
};

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-green",
  warn: "text-[#8A6400]",
  bad: "text-red-text",
  neutral: "text-ink",
};
