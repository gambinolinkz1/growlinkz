import { darkSurface, readable } from "./color";
import type { LogoConfig } from "./config";
import type { Drawing } from "./drawing";
import { fontHeights, placeText } from "./fonts";

/** Up to two initials, for brands that use their name only. */
export function monogram(name: string) {
  const words = name
    .split(/[\s&-]+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word));
  return words
    .slice(0, 2)
    .map((word) => [...word.replace(/[^\p{L}\p{N}]/gu, "")][0])
    .join("")
    .toUpperCase();
}

/**
 * The square mark for the favicon and social avatar: the icon (or initials)
 * on the brand colour, small enough to survive a round crop.
 */
export function composeMark(
  config: LogoConfig,
): Drawing & { background: string } {
  const background = darkSurface(config.primary);
  const color = readable(background, config.accent, "#ffffff");
  const size = 200;
  if (config.layout !== "wordmark") {
    const icon = size * 0.52;
    const at = (size - icon) / 2;
    return {
      width: size,
      height: size,
      background,
      items: [
        { kind: "icon", icon: config.icon, x: at, y: at, size: icon, color },
      ],
    };
  }
  const text = monogram(config.name);
  const { width } = placeText(config.font, text, 0);
  const { cap } = fontHeights(config.font);
  const fontSize = Math.min((size * 0.6) / width, (size * 0.44) / cap);
  return {
    width: size,
    height: size,
    background,
    items: [
      {
        kind: "text",
        text,
        font: config.font,
        x: (size - width * fontSize) / 2,
        y: (size + cap * fontSize) / 2,
        size: fontSize,
        letterSpacing: 0,
        color,
      },
    ],
  };
}
