import type { LogoConfig } from "./config";
import type { DrawingItem, logoColors } from "./drawing";
import { fontHeights, placeText } from "./fonts";

const NAME_SIZE = 100;
const LINE_HEIGHT = 1.02;
/** Longer names break into two lines (except in "name only"). */
const WRAP_AT = 16;

function splitName(name: string, layout: LogoConfig["layout"]) {
  const words = name.split(" ");
  if (
    words.length < 2 ||
    name.length <= WRAP_AT + (layout === "wordmark" ? 8 : 0)
  ) {
    return [name];
  }
  // Break where the longer line is shortest.
  const breaks = words
    .slice(1)
    .map((_, i) => [
      words.slice(0, i + 1).join(" "),
      words.slice(i + 1).join(" "),
    ]);
  const longest = (lines: string[]) => Math.max(...lines.map((l) => l.length));
  return breaks.reduce((best, next) =>
    longest(next) < longest(best) ? next : best,
  );
}

type Line = {
  parts: { text: string; x: number; color: string }[];
  width: number;
  size: number;
  letterSpacing: number;
  /** Baseline from the top of the block. */
  baseline: number;
};

/** The name (one or two lines) and tagline, measured but not yet placed. */
export function layOutText(
  config: LogoConfig,
  colors: ReturnType<typeof logoColors>,
) {
  const { font, letterSpacing, layout } = config;
  const heights = fontHeights(font);
  const measure = (text: string, size: number, spacing: number) =>
    placeText(font, text, spacing).width * size;
  const cased = (text: string) =>
    config.uppercase ? text.toUpperCase() : text;

  const names = splitName(config.name, layout);
  const twoTone = layout === "wordmark" && config.name.includes(" ");
  const lines: Line[] = names.map((name, i) => {
    const text = cased(name);
    const baseline = (heights.cap + i * LINE_HEIGHT) * NAME_SIZE;
    const line = { size: NAME_SIZE, letterSpacing, baseline };
    // "Name only" has no symbol, so its last word takes the accent colour.
    const lastLine = i === names.length - 1;
    const cut =
      twoTone && lastLine && names.length === 1 ? text.lastIndexOf(" ") + 1 : 0;
    if (cut > 0) {
      const [start, end] = [text.slice(0, cut), text.slice(cut)];
      const x =
        measure(start, NAME_SIZE, letterSpacing) + letterSpacing * NAME_SIZE;
      return {
        ...line,
        parts: [
          { text: start, x: 0, color: colors.text },
          { text: end, x, color: colors.accent },
        ],
        width: x + measure(end, NAME_SIZE, letterSpacing),
      };
    }
    return {
      ...line,
      parts: [
        {
          text,
          x: 0,
          color: twoTone && lastLine ? colors.accent : colors.text,
        },
      ],
      width: measure(text, NAME_SIZE, letterSpacing),
    };
  });
  const nameWidth = Math.max(...lines.map((line) => line.width));
  let bottom = lines[lines.length - 1].baseline;

  if (config.tagline) {
    const text = config.tagline.toUpperCase();
    const spacing = 0.14;
    const size = Math.min(
      38,
      Math.max(20, nameWidth / measure(text, 1, spacing)),
    );
    const lastName = cased(names[names.length - 1]);
    // Tails (g, y) and Yoruba/Igbo dots below (ọ, ẹ) need room underneath.
    const hangs = /[gjpqyQ,;\u0323]/.test(lastName.normalize("NFD"));
    bottom +=
      (hangs ? heights.descent * NAME_SIZE : 0) + 26 + heights.cap * size;
    lines.push({
      parts: [{ text, x: 0, color: colors.text }],
      width: measure(text, size, spacing),
      size,
      letterSpacing: spacing,
      baseline: bottom,
    });
  }
  return {
    lines,
    width: Math.max(...lines.map((line) => line.width)),
    /** From the top of the capitals to the last baseline. */
    height: bottom,
    /** Room for letters like "g" and dotted ọ under the last line. */
    below: heights.descent * lines[lines.length - 1].size,
    /** Room for accents above capitals. */
    above: 0.22 * NAME_SIZE,
  };
}

export function textItems(
  config: LogoConfig,
  block: ReturnType<typeof layOutText>,
  x: number,
  top: number,
  centred: boolean,
): DrawingItem[] {
  return block.lines.flatMap((line) =>
    line.parts.map((part) => ({
      kind: "text" as const,
      text: part.text,
      font: config.font,
      x: x + part.x + (centred ? (block.width - line.width) / 2 : 0),
      y: top + line.baseline,
      size: line.size,
      letterSpacing: line.letterSpacing,
      color: part.color,
    })),
  );
}
