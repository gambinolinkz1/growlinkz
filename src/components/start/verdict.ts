import type { Tone, Verdict } from "@/server/services/check-name";

export const VERDICT_PILL: Record<
  Verdict,
  { label: string; className: string }
> = {
  "rules-passed": {
    label: "Follows naming rules",
    className: "bg-green-soft text-green-dark",
  },
  "needs-attention": {
    label: "Needs attention",
    className: "bg-amber-soft text-amber-text",
  },
  similar: {
    label: "Similar names exist",
    className: "bg-amber-soft text-amber-text",
  },
  taken: { label: "Taken", className: "bg-red-soft text-red-text" },
};

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-green",
  warn: "text-[#8A6400]",
  bad: "text-red-text",
  neutral: "text-ink",
};
