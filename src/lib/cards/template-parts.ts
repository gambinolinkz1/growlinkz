import type { DrawingItem } from "@/lib/logo/drawing";

import { logoOnCard, type CardConfig } from "./config";
import {
  CAPTION_HEIGHT,
  type cardColors,
  logoItems,
  SAFE,
  type Box,
} from "./layout";

export type Side = DrawingItem[];
export type Context = {
  config: CardConfig;
  W: number;
  H: number;
  colors: ReturnType<typeof cardColors>;
  /** Draws the code if it goes on this side; null means no code here. */
  front: ((box: Box, captionColor: string) => Side) | null;
  back: ((box: Box, captionColor: string) => Side) | null;
};

/** 21 mm: a full contact card still scans at this size. */
export const QR = 210;
export const GAP = 30;

/** The usual spot: bottom right, with its caption inside the safe area. */
export function cornerQr({ W, H }: Context): Box {
  return {
    x: W - SAFE - QR,
    y: H - SAFE - QR - CAPTION_HEIGHT,
    width: QR,
    height: QR,
  };
}

export const START = { x: "start", y: "start" } as const;
export const MIDDLE = { x: "middle", y: "middle" } as const;

/** Logo in the middle, or beside the code. */
export function logoBack(
  c: Context,
  surface: "light" | "dark",
  base: Side,
): Side {
  const { config, W, H, colors, back } = c;
  if (!back) {
    const box = { x: W * 0.18, y: H * 0.24, width: W * 0.64, height: H * 0.52 };
    return [
      ...base,
      ...logoItems(config, surface, box, MIDDLE, { tagline: true }),
    ];
  }
  const size = QR + 30;
  const code: Box = {
    x: W - SAFE - 20 - size,
    y: (H - size - CAPTION_HEIGHT) / 2,
    width: size,
    height: size,
  };
  const left = SAFE + 15;
  const box = {
    x: left,
    y: H * 0.2,
    width: code.x - left - GAP * 1.4,
    height: H * 0.6,
  };
  return [
    ...base,
    ...logoItems(config, surface, box, MIDDLE, { tagline: true }),
    ...back(
      code,
      surface === "dark" ? colors.onDark.text : colors.onLight.text,
    ),
  ];
}

/** The mark uses initials for a name-only card, so it needs a name. */
export function markLogo(config: CardConfig) {
  const logo = logoOnCard(config);
  return /[\p{L}\p{N}]/u.test(logo.name)
    ? logo
    : { ...logo, name: "Your Business" };
}

export type Template = (c: Context) => [front: Side, back: Side];
