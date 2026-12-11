import type { DrawingItem } from "@/lib/logo/drawing";
import { BODY_FONT, type FontId } from "@/lib/logo/font-list";
import { fontHeights, placeText } from "@/lib/logo/fonts";

import type { CardConfig } from "./config";
import { formatPhone } from "./contact";
import { offset, type Align, type Box } from "./layout";

type TextLine = {
  text: string;
  font: FontId;
  size: number;
  letterSpacing: number;
  color: string;
  /** Space above it, in its own size. */
  lead: number;
};

const widthOf = (line: Pick<TextLine, "text" | "font" | "letterSpacing">) =>
  placeText(line.font, line.text, line.letterSpacing).width;

/** Splits at spaces into as few lines as fit; a long word keeps its line. */
function wrap(line: TextLine, width: number): TextLine[] {
  const lines: string[] = [];
  for (const word of line.text.split(" ")) {
    const longer = `${lines.at(-1) ?? ""} ${word}`.trim();
    if (
      lines.length > 0 &&
      widthOf({ ...line, text: longer }) * line.size > width
    ) {
      lines.push(word);
    } else {
      lines.splice(-1, 1, longer);
    }
  }
  return lines.map((text, i) => ({
    ...line,
    text,
    lead: i === 0 ? line.lead : 1.28,
  }));
}

function cardLines(
  config: CardConfig,
  colors: { name: string; title: string; text: string },
  scale: number,
): TextLine[] {
  const { details, font } = config;
  const small = { font: BODY_FONT.id, letterSpacing: 0.005 };
  const contacts = [
    formatPhone(details.phone),
    details.email,
    details.website,
    details.instagram && `@${details.instagram.replace(/^@/, "")}`,
    details.address,
  ].filter((text) => text.trim());
  return [
    {
      text: details.name.trim() || "Your name",
      font,
      size: 42 * scale,
      letterSpacing: 0,
      color: colors.name,
      lead: 0,
    },
    ...(details.title.trim()
      ? [
          {
            text: details.title.toUpperCase(),
            ...small,
            letterSpacing: 0.08,
            size: 20 * scale,
            color: colors.title,
            lead: 1.75,
          },
        ]
      : []),
    ...contacts.map((text, i) => ({
      text,
      ...small,
      size: 25 * scale,
      color: colors.text,
      lead: i === 0 ? 2.1 : 1.36,
    })),
  ];
}

const MIN_SCALE = 0.68;

/**
 * Name, title and contact lines in a box. Long lines wrap or shrink, then
 * everything shrinks together, so nothing runs off the card.
 */
export function textBlock(
  config: CardConfig,
  box: Box,
  colors: { name: string; title: string; text: string },
  { x, y, scale: start = 1 }: { x: Align; y: Align; scale?: number },
): DrawingItem[] {
  const layOut = (scale: number) => {
    const lines = cardLines(config, colors, scale)
      .flatMap((line) => wrap(line, box.width))
      .map((line) => ({
        ...line,
        size: Math.min(line.size, box.width / widthOf(line)),
      }));
    let baseline = fontHeights(lines[0].font).cap * lines[0].size;
    const placed = lines.map((line, i) => {
      if (i > 0) baseline += line.lead * line.size;
      return { ...line, baseline };
    });
    const last = placed[placed.length - 1];
    const below = fontHeights(last.font).descent * last.size;
    return { placed, height: last.baseline + below };
  };

  let scale = start;
  let block = layOut(scale);
  while (block.height > box.height && scale > MIN_SCALE) {
    scale -= 0.04;
    block = layOut(scale);
  }
  const top = box.y + offset(box.height - block.height, y);
  return block.placed.map(
    ({ text, font, size, letterSpacing, color, baseline }) => ({
      kind: "text",
      text,
      font,
      size,
      letterSpacing,
      color,
      x:
        box.x +
        offset(box.width - widthOf({ text, font, letterSpacing }) * size, x),
      y: top + baseline,
    }),
  );
}
