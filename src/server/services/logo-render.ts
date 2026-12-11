import { readFile } from "node:fs/promises";
import path from "node:path";

import * as opentype from "opentype.js";
import sharp from "sharp";

import { composeLogo } from "@/lib/logo/compose";
import { composeMark } from "@/lib/logo/compose-mark";
import {
  SHAPE_PATHS,
  type Drawing,
  type DrawingItem,
} from "@/lib/logo/drawing";
import type { LogoConfig } from "@/lib/logo/config";
import { fontFileName, type FontId } from "@/lib/logo/font-list";
import { getFont, placeText } from "@/lib/logo/fonts";
import { getIcon } from "@/lib/logo/icons";
import type { LogoFileKind } from "@/lib/logo/files";

const FONTS = new Map<FontId, Promise<opentype.Font[]>>();

/** The font's files, from public/logo-fonts (traced in next.config.ts). */
function loadFont(id: FontId) {
  let files = FONTS.get(id);
  if (!files) {
    files = Promise.all(
      getFont(id).subsets.map(async (subset) => {
        const data = await readFile(
          path.join(
            process.cwd(),
            "public/logo-fonts",
            fontFileName(id, subset),
          ),
        );
        return opentype.parse(new Uint8Array(data).buffer);
      }),
    );
    files.catch(() => FONTS.delete(id));
    FONTS.set(id, files);
  }
  return files;
}

function escapeAttribute(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;");
}

const n = (value: number) => String(Math.round(value * 1000) / 1000);

/**
 * Our own version of the library's toPathData(), which writes "NaN" when a
 * coordinate has a tiny remainder (101.50999999999999), cutting letters off.
 */
export function pathData(commands: opentype.PathCommand[]) {
  return commands
    .map((c) => {
      switch (c.type) {
        case "Z":
          return "Z";
        case "Q":
          return `Q${n(c.x1)} ${n(c.y1)} ${n(c.x)} ${n(c.y)}`;
        case "C":
          return `C${n(c.x1)} ${n(c.y1)} ${n(c.x2)} ${n(c.y2)} ${n(c.x)} ${n(c.y)}`;
        default:
          return `${c.type}${n(c.x)} ${n(c.y)}`;
      }
    })
    .join("");
}

async function itemMarkup(item: DrawingItem) {
  if (item.kind === "path") {
    return `<path transform="translate(${n(item.x)} ${n(item.y)}) scale(${item.scale})" d="${item.d}" fill="${item.color}"/>`;
  }
  if (item.kind === "shape") {
    return `<path transform="translate(${n(item.x)} ${n(item.y)}) scale(${n(item.size / 100)})" d="${SHAPE_PATHS[item.shape]}" fill="${item.color}"/>`;
  }
  if (item.kind === "icon") {
    const nodes = (getIcon(item.icon)?.nodes ?? [])
      .map(
        ([tag, attributes]) =>
          `<${tag} ${Object.entries(attributes)
            .map(
              ([name, value]) => `${name}="${escapeAttribute(String(value))}"`,
            )
            .join(" ")}/>`,
      )
      .join("");
    return `<g transform="translate(${n(item.x)} ${n(item.y)}) scale(${item.size / 24})" fill="none" stroke="${item.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${nodes}</g>`;
  }
  return `<path d="${await textOutline(item)}" fill="${item.color}"/>`;
}

/** Text as letter shapes, where it sits in the drawing. */
export async function textOutline(
  item: Extract<DrawingItem, { kind: "text" }>,
) {
  const files = await loadFont(item.font);
  return placeText(item.font, item.text, item.letterSpacing)
    .placed.map(({ char, x }) => {
      const file = files.find((font) => font.charToGlyphIndex(char) > 0);
      if (!file) throw new Error(`${item.font} has no glyph for "${char}"`);
      return pathData(
        file
          .charToGlyph(char)
          .getPath(item.x + x * item.size, item.y, item.size).commands,
      );
    })
    .join("");
}

/**
 * A finished SVG: text becomes outlines, so it looks right on any computer.
 * Clean files, so only logo-files.ts and card-files.ts may have them made,
 * after their paid checks.
 */
export async function drawingToSvg(
  drawing: Drawing & { background?: string },
  title: string,
) {
  const { width, height, background } = drawing;
  const items = await Promise.all(drawing.items.map(itemMarkup));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img">`,
    `<title>${escapeAttribute(title)}</title>`,
    background
      ? `<rect width="${width}" height="${height}" fill="${background}"/>`
      : "",
    ...items,
    "</svg>",
  ].join("");
}

/** PNG whose longer side is `longest` pixels; transparent unless painted. */
async function toPng(svg: string, drawing: Drawing, longest: number) {
  const scale = longest / Math.max(drawing.width, drawing.height);
  const [width, height] = [drawing.width, drawing.height].map((side) =>
    Math.max(1, Math.round(side * scale)),
  );
  return svgToPng(svg, width, height).toBuffer();
}

/** Sized in the SVG itself, so it is drawn at full size, not scaled up. */
export function svgToPng(svg: string, width: number, height: number) {
  const sized = svg.replace(
    / width="[^"]+" height="[^"]+"/,
    ` width="${width}" height="${height}"`,
  );
  return sharp(Buffer.from(sized)).png();
}

/** An .ico holding PNGs, which every current browser reads. */
export function toIco(images: { size: number; png: Buffer }[]) {
  const header = Buffer.alloc(6 + images.length * 16);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, png }, i) => {
    const at = 6 + i * 16;
    header.writeUInt8(size, at);
    header.writeUInt8(size, at + 1);
    header.writeUInt16LE(1, at + 4);
    header.writeUInt16LE(32, at + 6);
    header.writeUInt32LE(png.length, at + 8);
    header.writeUInt32LE(offset, at + 12);
    offset += png.length;
  });
  return Buffer.concat([header, ...images.map(({ png }) => png)]);
}

/** Every file the customer gets, without a watermark. */
export async function renderLogoFiles(
  config: LogoConfig,
): Promise<Record<LogoFileKind, Buffer>> {
  const light = composeLogo(config, "light");
  const mark = composeMark(config);
  const [svg, darkSvg, markSvg] = await Promise.all([
    drawingToSvg(light, config.name),
    drawingToSvg(composeLogo(config, "dark"), config.name),
    drawingToSvg(mark, config.name),
  ]);
  const [png512, png1024, png2048, avatar, ...icons] = await Promise.all([
    toPng(svg, light, 512),
    toPng(svg, light, 1024),
    toPng(svg, light, 2048),
    toPng(markSvg, mark, 1080),
    ...[16, 32, 48].map(async (size) => ({
      size,
      png: await toPng(markSvg, mark, size),
    })),
  ]);
  return {
    svg: Buffer.from(svg),
    "svg-dark": Buffer.from(darkSvg),
    "png-512": png512,
    "png-1024": png1024,
    "png-2048": png2048,
    favicon: toIco(icons),
    avatar,
  };
}
