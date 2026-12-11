import { contrast, darkSurface, readable } from "./color";
import type { BadgeShape, LogoConfig } from "./config";
import type { FontId } from "./font-list";

/**
 * A logo as plain shapes and text, in units where the name is 100 tall.
 * The browser preview and the paid files are both drawn from this, so they
 * can't drift apart.
 */
export type Drawing = { width: number; height: number; items: DrawingItem[] };
export type DrawingItem =
  | {
      kind: "text";
      text: string;
      font: FontId;
      x: number;
      /** Baseline. */
      y: number;
      size: number;
      letterSpacing: number;
      color: string;
    }
  | {
      kind: "icon";
      icon: string;
      x: number;
      y: number;
      size: number;
      color: string;
    }
  | {
      /** Any filled outline: card panels, corners and QR codes. */
      kind: "path";
      d: string;
      x: number;
      y: number;
      scale: number;
      color: string;
    }
  | {
      kind: "shape";
      shape: BadgeShape;
      x: number;
      y: number;
      size: number;
      color: string;
    };

export type Surface = "light" | "dark";

/** Background and ink colours for a logo on white or on its dark colour. */
export function logoColors(config: LogoConfig, surface: Surface) {
  const { primary, accent } = config;
  if (surface === "light") {
    return {
      background: "#ffffff",
      text: primary,
      accent: readable("#ffffff", accent, primary),
      badge: primary,
      badgeIcon: readable(primary, accent, "#ffffff", "#0f1b14"),
    };
  }
  const background = darkSurface(primary);
  const badge = readable(background, accent, "#ffffff");
  return {
    background,
    text: "#ffffff",
    accent: badge,
    badge,
    badgeIcon: readable(badge, background, "#0f1b14"),
  };
}

/** True when the name would be hard to read on a white page. */
export function isHardToReadOnWhite(config: Pick<LogoConfig, "primary">) {
  return contrast(config.primary, "#ffffff") < 3;
}

/** Badge outlines in a 100 × 100 box. */
export const SHAPE_PATHS: Record<BadgeShape, string> = {
  circle: "M50 0a50 50 0 1 1 0 100a50 50 0 1 1 0-100Z",
  rounded:
    "M26 0H74A26 26 0 0 1 100 26V74A26 26 0 0 1 74 100H26A26 26 0 0 1 0 74V26A26 26 0 0 1 26 0Z",
  shield: "M50 0L92 14V48C92 74 74 91 50 100C26 91 8 74 8 48V14Z",
  hexagon:
    "M43 2.5Q50 -1.5 57 2.5L88 20.5Q95 24.5 95 32.5V67.5Q95 75.5 88 79.5L57 97.5Q50 101.5 43 97.5L12 79.5Q5 75.5 5 67.5V32.5Q5 24.5 12 20.5Z",
};
