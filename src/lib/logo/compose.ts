import { layOutText, textItems } from "./compose-text";
import type { LogoConfig } from "./config";
import {
  logoColors,
  type Drawing,
  type DrawingItem,
  type Surface,
} from "./drawing";

const PADDING = 20;

const round = (value: number) => Math.round(value * 100) / 100;

/** Draws the full logo for a white or dark background. */
export function composeLogo(config: LogoConfig, surface: Surface): Drawing {
  const colors = logoColors(config, surface);
  const block = layOutText(config, colors);
  const { layout, shape } = config;

  if (layout === "wordmark") {
    return {
      width: round(block.width + PADDING * 2),
      height: round(block.above + block.height + block.below + PADDING * 2),
      items: textItems(config, block, PADDING, PADDING + block.above, false),
    };
  }

  const isBadge = layout === "badge";
  // Circles and squares sit beside the name; shields and hexagons above it.
  const beside = isBadge
    ? shape === "circle" || shape === "rounded"
    : layout === "icon-left";
  const symbolSize = beside
    ? Math.min(
        230,
        Math.max(isBadge ? 130 : 110, block.height * (isBadge ? 1.35 : 1.15)),
      )
    : isBadge
      ? 190
      : 150;
  const gap = config.iconGap * symbolSize;
  const symbol = (x: number, y: number): DrawingItem[] =>
    isBadge
      ? [
          { kind: "shape", shape, x, y, size: symbolSize, color: colors.badge },
          {
            kind: "icon",
            icon: config.icon,
            x: x + symbolSize * 0.24,
            y: y + symbolSize * 0.24,
            size: symbolSize * 0.52,
            color: colors.badgeIcon,
          },
        ]
      : [
          {
            kind: "icon",
            icon: config.icon,
            x,
            y,
            size: symbolSize,
            color: colors.accent,
          },
        ];

  if (beside) {
    const inner = Math.max(
      symbolSize,
      block.above * 2 + block.height,
      block.height + block.below * 2,
    );
    const middle = PADDING + inner / 2;
    return {
      width: round(PADDING * 2 + symbolSize + gap + block.width),
      height: round(inner + PADDING * 2),
      items: [
        ...symbol(PADDING, middle - symbolSize / 2),
        ...textItems(
          config,
          block,
          PADDING + symbolSize + gap,
          middle - block.height / 2,
          false,
        ),
      ],
    };
  }
  const inner = Math.max(symbolSize, block.width);
  const top = PADDING + symbolSize + gap;
  return {
    width: round(inner + PADDING * 2),
    height: round(top + block.height + block.below + PADDING),
    items: [
      ...symbol(PADDING + (inner - symbolSize) / 2, PADDING),
      ...textItems(
        config,
        block,
        PADDING + (inner - block.width) / 2,
        top,
        true,
      ),
    ],
  };
}
