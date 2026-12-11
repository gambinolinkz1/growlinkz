import { z } from "zod";

import { HEX } from "./color";
import { LOGO_FONTS, type FontId } from "./font-list";
import { getFont, missingChars } from "./fonts";
import { getIcon } from "./icons";

export const LAYOUTS = [
  { id: "icon-left", label: "Icon left" },
  { id: "icon-top", label: "Icon on top" },
  { id: "badge", label: "Badge" },
  { id: "wordmark", label: "Name only" },
] as const;
export type LayoutId = (typeof LAYOUTS)[number]["id"];

export const BADGE_SHAPES = [
  { id: "circle", label: "Circle" },
  { id: "rounded", label: "Rounded square" },
  { id: "shield", label: "Shield" },
  { id: "hexagon", label: "Hexagon" },
] as const;
export type BadgeShape = (typeof BADGE_SHAPES)[number]["id"];

const idsOf = <T extends { id: string }>(list: readonly T[]) =>
  list.map((item) => item.id) as [T["id"], ...T["id"][]];

/** Editor limits: letter spacing in ems of the name, gap in icon heights. */
export const LETTER_SPACING = { min: -0.04, max: 0.3, step: 0.01 };
export const ICON_GAP = { min: 0.05, max: 0.6, step: 0.01 };
export const MAX_NAME = 40;
export const MAX_TAGLINE = 50;

const text = (max: number) =>
  z
    .string()
    .transform((value) => value.normalize("NFC").trim().replace(/\s+/g, " "))
    .pipe(z.string().max(max, `Keep it under ${max + 1} characters.`));

const hex = z
  .string()
  .trim()
  .toLowerCase()
  .regex(HEX, "Use a colour like #1d2f5a.");

/**
 * Everything that makes a logo. Saved as LogoDesign.config; the preview and
 * the paid files are both drawn from it.
 */
export const logoConfigSchema = z
  .object({
    version: z.literal(1),
    name: text(MAX_NAME).pipe(z.string().min(1, "Enter your business name.")),
    tagline: text(MAX_TAGLINE),
    font: z.enum(idsOf(LOGO_FONTS)),
    primary: hex,
    accent: hex,
    icon: z.string().refine((name) => getIcon(name) !== null, {
      message: "Pick an icon from the list.",
    }),
    layout: z.enum(idsOf(LAYOUTS)),
    shape: z.enum(idsOf(BADGE_SHAPES)),
    uppercase: z.boolean(),
    letterSpacing: z.number().min(LETTER_SPACING.min).max(LETTER_SPACING.max),
    iconGap: z.number().min(ICON_GAP.min).max(ICON_GAP.max),
  })
  .superRefine((config, ctx) => {
    for (const path of ["name", "tagline"] as const) {
      const problem = fontProblem(config.font, config[path]);
      if (problem)
        ctx.addIssue({ code: "custom", path: [path], message: problem });
    }
  });
export type LogoConfig = z.output<typeof logoConfigSchema>;

/**
 * Letters like ọ̀ are a letter plus a separate tone mark. None of our fonts
 * can place those marks yet, so say what to type, not "try another font".
 */
export function toneMarkProblem(text: string) {
  const marked = text.normalize("NFC").match(/\p{L}\p{M}+/u)?.[0];
  return marked
    ? `We can’t print “${marked}” yet. Use “${[...marked][0]}” instead.`
    : null;
}

/** Why this font can't set this text, or null. Both cases are checked. */
export function fontProblem(font: FontId, text: string) {
  const marked = toneMarkProblem(text);
  if (marked) return marked;
  const missing = missingChars(font, text + text.toUpperCase());
  return missing.length === 0
    ? null
    : `${getFont(font).label} doesn’t have “${missing[0]}”. Try another font.`;
}

/** Fonts that can set the whole name and tagline. */
export function fontsFor(text: string) {
  return LOGO_FONTS.filter((font) => fontProblem(font.id, text) === null);
}

/** "Crestgate Homes Limited" → "Crestgate Homes": logos skip the ending. */
export function brandName(registeredName: string) {
  const short = registeredName.trim().replace(/[\s,]+(limited|ltd)\.?$/i, "");
  return (short || registeredName.trim()).slice(0, MAX_NAME).trim();
}
