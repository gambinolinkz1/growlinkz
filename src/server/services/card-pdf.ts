import {
  LineCapStyle,
  LineJoinStyle,
  PDFDocument,
  rgb,
  setLineJoin,
  type PDFPage,
} from "pdf-lib";

import { BLEED } from "@/lib/cards/layout";
import {
  SHAPE_PATHS,
  type Drawing,
  type DrawingItem,
} from "@/lib/logo/drawing";
import { getIcon } from "@/lib/logo/icons";
import { textOutline } from "@/server/services/logo-render";

/** Tenths of a millimetre to PDF points. */
const PT = 72 / 254;
/** Paper around the card for the crop marks. */
const MARGIN = 100;
/** The marks start 1 mm outside the bleed and are 5 mm long. */
const MARK_GAP = BLEED + 10;
const MARK_LENGTH = 50;

function color(hex: string) {
  const [r, g, b] = [1, 3, 5].map(
    (at) => parseInt(hex.slice(at, at + 2), 16) / 255,
  );
  return rgb(r, g, b);
}

/** Icon shapes as paths, which is all a PDF page can draw. */
function nodePath(tag: string, attributes: Record<string, string | number>) {
  const num = (name: string) => Number(attributes[name] ?? 0);
  const ellipse = (rx: number, ry: number) =>
    `M${num("cx") - rx} ${num("cy")}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
  switch (tag) {
    case "path":
      return String(attributes.d);
    case "circle":
      return ellipse(num("r"), num("r"));
    case "ellipse":
      return ellipse(num("rx"), num("ry"));
    case "line":
      return `M${num("x1")} ${num("y1")}L${num("x2")} ${num("y2")}`;
    case "polyline":
    case "polygon":
      return `M${String(attributes.points)}${tag === "polygon" ? "Z" : ""}`;
    case "rect": {
      const [x, y, w, h] = ["x", "y", "width", "height"].map(num);
      const r = Math.min(num("rx") || num("ry"), w / 2, h / 2);
      const corner = (dx: number, dy: number) =>
        r ? `a${r} ${r} 0 0 1 ${dx} ${dy}` : "";
      return `M${x + r} ${y}h${w - 2 * r}${corner(r, r)}v${h - 2 * r}${corner(-r, r)}h${2 * r - w}${corner(-r, -r)}v${2 * r - h}${corner(r, -r)}Z`;
    }
    default:
      throw new Error(`Can't print a <${tag}>`);
  }
}

async function drawItem(
  page: PDFPage,
  item: DrawingItem,
  place: (x: number, y: number) => { x: number; y: number },
) {
  const fill = color(item.color);
  switch (item.kind) {
    case "text":
      // The outline already has its place in it.
      page.drawSvgPath(await textOutline(item), {
        ...place(0, 0),
        scale: PT,
        color: fill,
      });
      return;
    case "path":
      page.drawSvgPath(item.d, {
        ...place(item.x, item.y),
        scale: item.scale * PT,
        color: fill,
      });
      return;
    case "shape":
      page.drawSvgPath(SHAPE_PATHS[item.shape], {
        ...place(item.x, item.y),
        scale: (item.size / 100) * PT,
        color: fill,
      });
      return;
    case "icon":
      for (const [tag, attributes] of getIcon(item.icon)?.nodes ?? []) {
        page.drawSvgPath(nodePath(tag, attributes), {
          ...place(item.x, item.y),
          scale: (item.size / 24) * PT,
          borderColor: fill,
          borderWidth: 2,
          borderLineCap: LineCapStyle.Round,
          ...("fill" in attributes && attributes.fill !== "none"
            ? { color: fill }
            : {}),
        });
      }
  }
}

function drawCropMarks(
  page: PDFPage,
  { width, height }: Drawing,
  place: (x: number, y: number) => { x: number; y: number },
) {
  const line = (x1: number, y1: number, x2: number, y2: number) =>
    page.drawLine({
      start: place(x1, y1),
      end: place(x2, y2),
      thickness: 0.25,
      color: rgb(0, 0, 0),
    });
  const [near, far] = [MARK_GAP, MARK_GAP + MARK_LENGTH];
  for (const x of [0, width]) {
    line(x, -far, x, -near);
    line(x, height + near, x, height + far);
  }
  for (const y of [0, height]) {
    line(-far, y, -near, y);
    line(width + near, y, width + far, y);
  }
}

/**
 * The file for the printer: one page per side with 3 mm bleed and crop
 * marks, and the trim and bleed boxes set. Letters are shapes, so no font is
 * needed. Colours are RGB; printers convert them to their own inks.
 */
export async function cardToPdf(sides: Drawing[], title: string) {
  const pdf = await PDFDocument.create();
  pdf.setTitle(title);
  pdf.setCreator("Growlinkz");
  for (const side of sides) {
    const pageHeight = (side.height + MARGIN * 2) * PT;
    const page = pdf.addPage([(side.width + MARGIN * 2) * PT, pageHeight]);
    // PDF counts up from the bottom-left corner; drawings go down.
    const place = (x: number, y: number) => ({
      x: (x + MARGIN) * PT,
      y: pageHeight - (y + MARGIN) * PT,
    });
    const box = (around: number) =>
      [
        (MARGIN - around) * PT,
        (MARGIN - around) * PT,
        (side.width + around * 2) * PT,
        (side.height + around * 2) * PT,
      ] as const;
    page.setTrimBox(...box(0));
    page.setBleedBox(...box(BLEED));
    page.pushOperators(setLineJoin(LineJoinStyle.Round));
    for (const item of side.items) await drawItem(page, item, place);
    drawCropMarks(page, side, place);
  }
  return Buffer.from(await pdf.save());
}
