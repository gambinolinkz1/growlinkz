export const HEX = /^#[0-9a-f]{6}$/;

type Rgb = [number, number, number];

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 to 21. */
export function contrast(a: string, b: string) {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** `amount` of `b` mixed into `a`, 0 to 1. */
export function mix(a: string, b: string, amount: number) {
  const to = toRgb(b);
  return `#${toRgb(a)
    .map((c, i) => Math.round(c + (to[i] - c) * amount))
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("")}`;
}

const WHITE = "#ffffff";
const INK = "#0f1b14";

/** The brand's dark background: its main colour, darkened until white reads. */
export function darkSurface(primary: string) {
  for (let amount = 0; amount < 1; amount += 0.1) {
    const shade = mix(primary, INK, amount);
    if (contrast(shade, WHITE) >= 7) return shade;
  }
  return INK;
}

/** The first colour that shows up on `background` (3:1), or the last. */
export function readable(background: string, ...choices: string[]) {
  return (
    choices.find((choice) => contrast(choice, background) >= 3) ??
    choices[choices.length - 1]
  );
}

export const LOGO_PALETTES = [
  {
    id: "navy-gold",
    label: "Navy and gold",
    primary: "#1d2f5a",
    accent: "#c9a227",
    moods: ["Premium", "Trustworthy"],
  },
  {
    id: "forest-sand",
    label: "Forest and sand",
    primary: "#1f4d3a",
    accent: "#d9b56c",
    moods: ["Local", "Trustworthy"],
  },
  {
    id: "charcoal-coral",
    label: "Charcoal and coral",
    primary: "#2b2b2f",
    accent: "#e0674b",
    moods: ["Modern", "Bold"],
  },
  {
    id: "teal-cream",
    label: "Teal and cream",
    primary: "#0f5c63",
    accent: "#e8d9b0",
    moods: ["Premium", "Modern"],
  },
  {
    id: "royal-sky",
    label: "Royal blue and sky",
    primary: "#1e40af",
    accent: "#38a3d8",
    moods: ["Trustworthy", "Modern"],
  },
  {
    id: "plum-rose",
    label: "Plum and rose",
    primary: "#5b2149",
    accent: "#d9738f",
    moods: ["Premium", "Playful"],
  },
  {
    id: "black-amber",
    label: "Black and amber",
    primary: "#17181c",
    accent: "#f0a202",
    moods: ["Bold", "Premium"],
  },
  {
    id: "red-charcoal",
    label: "Red and charcoal",
    primary: "#b3261e",
    accent: "#3a3a3f",
    moods: ["Bold", "Local"],
  },
  {
    id: "green-lime",
    label: "Green and lime",
    primary: "#14663a",
    accent: "#7fb800",
    moods: ["Local", "Modern"],
  },
  {
    id: "terracotta-ochre",
    label: "Terracotta and ochre",
    primary: "#8f3b1b",
    accent: "#d99a2b",
    moods: ["Local", "Playful"],
  },
  {
    id: "violet-orange",
    label: "Violet and orange",
    primary: "#4c2a9c",
    accent: "#f2762e",
    moods: ["Playful", "Bold"],
  },
  {
    id: "ocean-mint",
    label: "Ocean and mint",
    primary: "#0b4f6c",
    accent: "#2bb39a",
    moods: ["Modern", "Trustworthy"],
  },
] as const;
export type LogoPalette = (typeof LOGO_PALETTES)[number];
export type PaletteId = LogoPalette["id"];
