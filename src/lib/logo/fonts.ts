import metrics from "./data/font-metrics.json";
import { LOGO_FONTS, type FontId, type FontSubset } from "./font-list";

type Metrics = {
  /** All in thousandths of the font size. */
  cap: number;
  descent: number;
  /** Every character the font has, in the order of `advances`. */
  chars: string;
  advances: number[];
  kerning: Record<string, number>;
};
const METRICS = metrics as Record<FontId, Metrics>;

const ADVANCES = new Map<FontId, Map<string, number>>();
function advancesOf(font: FontId) {
  let map = ADVANCES.get(font);
  if (!map) {
    const { chars, advances } = METRICS[font];
    map = new Map([...chars].map((char, i) => [char, advances[i]]));
    ADVANCES.set(font, map);
  }
  return map;
}

export function getFont(id: FontId) {
  return LOGO_FONTS.find((font) => font.id === id) ?? LOGO_FONTS[0];
}

/** Height of capitals and depth of "g", in ems. */
export function fontHeights(font: FontId) {
  const { cap, descent } = METRICS[font];
  return { cap: cap / 1000, descent: descent / 1000 };
}

/** Characters this font can't draw: ọ or ṣ in some fonts, emoji in all. */
export function missingChars(font: FontId, text: string) {
  const advances = advancesOf(font);
  return [...new Set([...text.normalize("NFC")])].filter(
    (char) => !advances.has(char),
  );
}

export type PlacedChar = { char: string; x: number };

/**
 * Where each letter goes, in ems from the left edge, with kerning. The
 * preview's width and the exported outlines both come from here.
 */
export function placeText(font: FontId, text: string, letterSpacing: number) {
  const advances = advancesOf(font);
  const { kerning } = METRICS[font];
  const chars = [...text.normalize("NFC")];
  let x = 0;
  const placed: PlacedChar[] = chars.map((char, i) => {
    const at = x;
    const kern = (kerning[char + (chars[i + 1] ?? "")] ?? 0) / 1000;
    x += (advances.get(char) ?? 0.6 * 1000) / 1000;
    if (i < chars.length - 1) x += kern + letterSpacing;
    return { char, x: at };
  });
  return { placed, width: x };
}

export function cssFontFamily(id: FontId) {
  return `Logo ${getFont(id).label}`;
}

/** The ranges Google Fonts uses, so each file loads only when needed. */
const UNICODE_RANGE: Record<FontSubset, string> = {
  latin:
    "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD",
  "latin-ext":
    "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF",
  vietnamese:
    "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB",
};

/** @font-face rules for every logo font. Files load only once used. */
export function logoFontCss() {
  return LOGO_FONTS.flatMap((font) =>
    font.subsets.map(
      (subset) =>
        `@font-face{font-family:"${cssFontFamily(font.id)}";font-weight:${font.weight};font-display:swap;src:url(/logo-fonts/${font.id}-${subset}.woff) format("woff");unicode-range:${UNICODE_RANGE[subset]}}`,
    ),
  ).join("\n");
}
