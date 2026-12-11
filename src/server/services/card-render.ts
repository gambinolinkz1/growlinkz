import type { CardConfig } from "@/lib/cards/config";
import type { CardFileKind } from "@/lib/cards/files";
import { composeCard } from "@/lib/cards/templates";
import { buildVcard } from "@/lib/cards/vcard";
import type { Drawing } from "@/lib/logo/drawing";

import { cardToPdf } from "./card-pdf";
import { makeQr } from "./card-qr";
import { drawingToSvg, svgToPng } from "./logo-render";

const DPI = 300;
const pixels = (tenthsOfMm: number) => Math.round((tenthsOfMm / 254) * DPI);

/** The code for a card, or null if it has none. */
export function cardQr(config: CardConfig) {
  const { details, logo, qr } = config;
  return qr && makeQr({ business: logo.name, details, qr });
}

async function sideToPng(side: Drawing, title: string) {
  return svgToPng(
    await drawingToSvg(side, title),
    pixels(side.width),
    pixels(side.height),
  )
    .withMetadata({ density: DPI })
    .toBuffer();
}

/**
 * Every file the customer gets, without a watermark. Only card-files.ts may
 * call this, after its paid check.
 */
export async function renderCardFiles(
  config: CardConfig,
): Promise<Record<CardFileKind, Buffer>> {
  const { details, logo } = config;
  const { front, back } = composeCard(config, cardQr(config));
  const title = `${details.name}, ${logo.name}`;
  const [pdf, frontPng, backPng] = await Promise.all([
    cardToPdf([front, back], `${title} business card`),
    sideToPng(front, title),
    sideToPng(back, title),
  ]);
  return {
    "print-pdf": pdf,
    "front-png": frontPng,
    "back-png": backPng,
    contact: Buffer.from(buildVcard(details, logo.name)),
  };
}
