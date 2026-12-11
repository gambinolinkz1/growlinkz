import { contrast, darkSurface, mix, readable } from "@/lib/logo/color";
import { composeLogo } from "@/lib/logo/compose";
import type { Drawing, DrawingItem, Surface } from "@/lib/logo/drawing";
import { BODY_FONT } from "@/lib/logo/font-list";
import { placeText } from "@/lib/logo/fonts";

import { logoOnCard, QR_TYPES, type CardConfig } from "./config";

export type Box = { x: number; y: number; width: number; height: number };

/** 3 mm past the cut line on every side, so no white edge shows. */
export const BLEED = 30;
/** Nothing that matters sits closer to the cut than this. */
export const SAFE = 45;

const INK = "#14151a";

export function cardColors(config: CardConfig) {
  const { primary, accent } = config;
  const dark = darkSurface(primary);
  // Small print needs more contrast (4.5:1) than a logo does.
  const small = (background: string, ...choices: string[]) =>
    choices.find((choice) => contrast(choice, background) >= 4.5) ??
    choices[choices.length - 1];
  return {
    dark,
    tint: mix("#ffffff", primary, 0.06),
    onDark: {
      name: "#ffffff",
      title: small(dark, accent, mix(accent, "#ffffff", 0.45), "#ffffff"),
      text: "#ffffff",
    },
    onLight: {
      name: small("#ffffff", primary, dark),
      title: small("#ffffff", accent, primary, dark),
      text: INK,
    },
    /** Bars and corners, which only need to be seen. */
    accentOnDark: readable(dark, accent, "#ffffff"),
    accentOnLight: contrast(accent, "#ffffff") >= 1.5 ? accent : dark,
  };
}

export function rect({ x, y, width, height }: Box, color: string): DrawingItem {
  return {
    kind: "path",
    d: `M0 0H${width}V${height}H0Z`,
    x,
    y,
    scale: 1,
    color,
  };
}

/** The whole side, out to the edge of the bleed. */
export function background(
  size: { width: number; height: number },
  color: string,
) {
  return rect(
    {
      x: -BLEED,
      y: -BLEED,
      width: size.width + BLEED * 2,
      height: size.height + BLEED * 2,
    },
    color,
  );
}

export type Align = "start" | "middle" | "end";
export const offset = (free: number, align: Align) =>
  align === "start" ? 0 : align === "middle" ? free / 2 : free;

/** The empty edge composeLogo leaves around every logo. */
const LOGO_PADDING = 20;

/** A drawing scaled to fit a box, ignoring `padding` around it. */
export function fit(
  drawing: Drawing,
  box: Box,
  align: { x: Align; y: Align },
  padding = 0,
): DrawingItem[] {
  const width = drawing.width - padding * 2;
  const height = drawing.height - padding * 2;
  const scale = Math.min(box.width / width, box.height / height);
  const left = box.x + offset(box.width - width * scale, align.x);
  const top = box.y + offset(box.height - height * scale, align.y);
  return drawing.items.map((item) => {
    const placed = {
      ...item,
      x: left + (item.x - padding) * scale,
      y: top + (item.y - padding) * scale,
    };
    return placed.kind === "path"
      ? { ...placed, scale: placed.scale * scale }
      : { ...placed, size: placed.size * scale };
  });
}

export function logoItems(
  config: CardConfig,
  surface: Surface,
  box: Box,
  align: { x: Align; y: Align },
  { tagline = false } = {},
) {
  const logo = logoOnCard(config);
  const name = logo.name.trim() || "Your business";
  const drawing = composeLogo(
    { ...logo, name, tagline: tagline ? logo.tagline : "" },
    surface,
  );
  return fit(drawing, box, align, LOGO_PADDING);
}

/** A QR code as one outline, `modules` units wide. Made on the server. */
export type QrDrawing = { modules: number; path: string };

/** The blank edge scanners need, in modules. */
const QUIET_ZONE = 4;
export const CAPTION_HEIGHT = 34;

/** The code on a white plate with what it does underneath. */
export function qrItems(
  config: CardConfig,
  code: QrDrawing | null,
  box: Box,
  captionColor: string,
): DrawingItem[] {
  if (!config.qr) return [];
  const caption =
    QR_TYPES.find(({ id }) => id === config.qr?.type)?.label ?? "Scan me";
  const size = box.width;
  const line = { text: caption, font: BODY_FONT.id, letterSpacing: 0 };
  const lineWidth = placeText(line.font, line.text, 0).width;
  const captionSize = Math.min(20, size / lineWidth);
  const modules = code ? code.modules + QUIET_ZONE * 2 : 1;
  const scale = size / modules;
  return [
    rect({ ...box, height: size }, "#ffffff"),
    ...(code
      ? [
          {
            kind: "path" as const,
            d: code.path,
            x: box.x + QUIET_ZONE * scale,
            y: box.y + QUIET_ZONE * scale,
            scale,
            color: "#000000",
          },
        ]
      : []),
    {
      kind: "text",
      ...line,
      size: captionSize,
      color: captionColor,
      x: box.x + (size - lineWidth * captionSize) / 2,
      y: box.y + size + 24,
    },
  ];
}

export function polygon(
  points: [number, number][],
  color: string,
): DrawingItem {
  return {
    kind: "path",
    d: `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`,
    x: 0,
    y: 0,
    scale: 1,
    color,
  };
}
