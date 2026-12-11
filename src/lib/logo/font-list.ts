import type { Mood } from "./moods";

export type FontSubset = "latin" | "latin-ext" | "vietnamese";

export type LogoFont = {
  id: string;
  label: string;
  weight: number;
  moods: readonly Mood[];
  /** Files in public/logo-fonts. "vietnamese" has ẹ, ọ, ị and ụ. */
  subsets: readonly FontSubset[];
};

const EXT = ["latin", "latin-ext"] as const;
const ALL = ["latin", "latin-ext", "vietnamese"] as const;

/**
 * The curated Google Fonts (all SIL OFL 1.1). After changing this list, run
 * `pnpm logo:assets` to fetch the files and rebuild the metrics.
 */
export const LOGO_FONTS = [
  {
    id: "montserrat",
    label: "Montserrat",
    weight: 800,
    moods: ["Modern", "Trustworthy", "Bold"],
    subsets: ALL,
  },
  {
    id: "poppins",
    label: "Poppins",
    weight: 700,
    moods: ["Modern", "Playful"],
    subsets: EXT,
  },
  {
    id: "sora",
    label: "Sora",
    weight: 700,
    moods: ["Modern", "Trustworthy"],
    subsets: EXT,
  },
  {
    id: "space-grotesk",
    label: "Space Grotesk",
    weight: 700,
    moods: ["Modern", "Bold"],
    subsets: ALL,
  },
  {
    id: "outfit",
    label: "Outfit",
    weight: 700,
    moods: ["Modern", "Local"],
    subsets: EXT,
  },
  {
    id: "manrope",
    label: "Manrope",
    weight: 800,
    moods: ["Trustworthy", "Modern"],
    subsets: ALL,
  },
  {
    id: "raleway",
    label: "Raleway",
    weight: 700,
    moods: ["Premium", "Modern"],
    subsets: ALL,
  },
  {
    id: "archivo-black",
    label: "Archivo Black",
    weight: 400,
    moods: ["Bold", "Local"],
    subsets: EXT,
  },
  {
    id: "bebas-neue",
    label: "Bebas Neue",
    weight: 400,
    moods: ["Bold"],
    subsets: EXT,
  },
  {
    id: "oswald",
    label: "Oswald",
    weight: 600,
    moods: ["Bold", "Trustworthy"],
    subsets: ALL,
  },
  {
    id: "playfair-display",
    label: "Playfair Display",
    weight: 700,
    moods: ["Premium"],
    subsets: ALL,
  },
  {
    id: "dm-serif-display",
    label: "DM Serif Display",
    weight: 400,
    moods: ["Premium", "Trustworthy"],
    subsets: EXT,
  },
  {
    id: "cormorant-garamond",
    label: "Cormorant Garamond",
    weight: 700,
    moods: ["Premium"],
    subsets: ALL,
  },
  {
    id: "nunito",
    label: "Nunito",
    weight: 800,
    moods: ["Playful", "Local"],
    subsets: ALL,
  },
  {
    id: "fredoka",
    label: "Fredoka",
    weight: 600,
    moods: ["Playful", "Local"],
    subsets: EXT,
  },
] as const satisfies readonly LogoFont[];

export type LogoFontId = (typeof LOGO_FONTS)[number]["id"];

/** Small print on business cards. Not offered for logos. */
export const BODY_FONT = {
  id: "inter",
  label: "Inter",
  weight: 500,
  moods: [],
  subsets: ALL,
} as const satisfies LogoFont;

/** Every font with files and metrics. */
export const ALL_FONTS = [...LOGO_FONTS, BODY_FONT] as const;
export type FontId = (typeof ALL_FONTS)[number]["id"];

/** /logo-fonts/montserrat-latin.woff: one file for the browser and exports. */
export function fontFileName(id: string, subset: FontSubset) {
  return `${id}-${subset}.woff`;
}
