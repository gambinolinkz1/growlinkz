import type { LogoBrief } from "./brief";
import { LOGO_PALETTES, type PaletteId } from "./color";
import { BADGE_SHAPES, fontsFor, LAYOUTS, type LogoConfig } from "./config";
import { GENERAL, getIndustry } from "./industries";
import type { Mood } from "./moods";
import { hashSeed, seededRandom, shuffled } from "./random";

export const PAGE_SIZE = 12;
export const MAX_PAGES = 10;

export type LogoRequest = {
  name: string;
  tagline: string;
  brief: LogoBrief;
  /** null = we choose the colours. */
  palette: PaletteId | null;
};

/** Items that suit the feel first, each half in seeded order. */
function rank<T extends { moods: readonly Mood[] }>(
  items: readonly T[],
  moods: Mood[],
  random: () => number,
) {
  const suits = (item: T) => item.moods.some((mood) => moods.includes(mood));
  const mixed = shuffled(items, random);
  return [...mixed.filter(suits), ...mixed.filter((item) => !suits(item))];
}

/**
 * Twelve ideas for a page. Rules and a seeded shuffle only, no AI: the same
 * request always gives the same ideas, and no idea repeats across pages.
 * Every page uses each layout three times and as many fonts as it can.
 */
export function generateLogos(
  request: LogoRequest,
  page: number,
): LogoConfig[] {
  const { name, tagline, brief } = request;
  const random = seededRandom(hashSeed(JSON.stringify(request)));
  const fonts = rank(fontsFor(name + tagline), brief.moods, random);
  if (fonts.length === 0) return [];
  const palettes = request.palette
    ? LOGO_PALETTES.filter((palette) => palette.id === request.palette)
    : rank(LOGO_PALETTES, brief.moods, random);
  const own = shuffled(getIndustry(brief.industry).icons, random);
  const icons = [
    ...own,
    ...shuffled(GENERAL.icons, random).filter((icon) => !own.includes(icon)),
  ];

  const seen = new Set<string>();
  const ideas: LogoConfig[] = [];
  const wanted = (Math.min(page, MAX_PAGES - 1) + 1) * PAGE_SIZE;
  let layouts: (typeof LAYOUTS)[number]["id"][] = [];

  for (let turn = 0; ideas.length < wanted; turn++) {
    if (layouts.length === 0) {
      layouts = shuffled(
        LAYOUTS.map((layout) => layout.id),
        random,
      );
    }
    // Each full round through the fonts shifts the rest, so pairs change.
    const round = Math.floor(turn / fonts.length);
    const font = fonts[turn % fonts.length];
    const palette = palettes[(turn + round) % palettes.length];
    // The industry's own icons come up more often than the general ones.
    const icon =
      icons[(turn + round * 2) % (random() < 0.75 ? own.length : icons.length)];
    const layout = layouts[0];
    const uppercase = font.id === "bebas-neue" || random() < 0.35;
    const spacings = uppercase ? [0.02, 0.06, 0.14] : [-0.01, 0, 0.02];
    const letterSpacing = spacings[Math.floor(random() * spacings.length)];
    const key = [
      font.id,
      palette.id,
      layout,
      ...(layout === "wordmark" ? [uppercase, letterSpacing] : [icon]),
    ].join();
    // A repeat is skipped; after many turns allow it rather than loop on.
    if (seen.has(key) && turn < wanted * 20) continue;
    seen.add(key);
    layouts.shift();

    ideas.push({
      version: 1,
      name,
      tagline,
      font: font.id,
      primary: palette.primary,
      accent: palette.accent,
      icon,
      layout,
      shape: BADGE_SHAPES[Math.floor(random() * BADGE_SHAPES.length)].id,
      uppercase,
      letterSpacing,
      iconGap: 0.22,
    });
  }
  return ideas.slice(-PAGE_SIZE);
}
