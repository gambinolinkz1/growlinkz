import * as qrcode from "qrcode";

import type { QrDrawing } from "@/lib/cards/layout";
import { qrContent, SHORTEST, type QrInput } from "@/lib/cards/qr-content";

/** On 21 mm of card that is 0.32 mm a square: any finer and printing blurs it. */
const MAX_MODULES = 57;

/** Squares joined into rows: one outline with no hairlines between them. */
function toPath(modules: {
  size: number;
  get(row: number, col: number): unknown;
}) {
  const { size } = modules;
  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (!modules.get(row, col)) continue;
      const from = col;
      while (col + 1 < size && modules.get(row, col + 1)) col += 1;
      path += `M${from} ${row}h${col - from + 1}v1h-${col - from + 1}z`;
    }
  }
  return path;
}

/**
 * The QR code for a card. Medium error correction survives a scuffed card;
 * a very full contact card uses less, then drops its least useful lines, so
 * the squares stay big enough to scan.
 */
export function makeQr(input: QrInput): QrDrawing & { content: string } {
  for (let shorter = 0; ; shorter += 1) {
    const content = qrContent(input, shorter);
    for (const errorCorrectionLevel of ["M", "L"] as const) {
      const { modules } = qrcode.create(content, { errorCorrectionLevel });
      const last = shorter === SHORTEST && errorCorrectionLevel === "L";
      if (modules.size <= MAX_MODULES || last) {
        return { modules: modules.size, path: toPath(modules), content };
      }
    }
  }
}
