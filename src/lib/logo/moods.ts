/** "The feel" of a brand, as on the canvas. */
export const MOODS = [
  "Premium",
  "Trustworthy",
  "Modern",
  "Playful",
  "Bold",
  "Local",
] as const;
export type Mood = (typeof MOODS)[number];
