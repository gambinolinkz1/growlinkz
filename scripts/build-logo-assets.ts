/**
 * Fetches the logo and card builders' fonts and icons (pinned versions) and writes:
 *   public/logo-fonts/*.woff + LICENSES.txt
 *   src/lib/logo/data/font-metrics.json, icons.json
 * Run `pnpm logo:assets` after editing font-list.ts or icon-list.ts. Kerning
 * is measured in Chromium (Playwright), so exports space letters exactly like
 * the browser preview.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";
import * as opentype from "opentype.js";

import { ALL_FONTS, fontFileName } from "../src/lib/logo/font-list";
import { ICON_NAMES } from "../src/lib/logo/icon-list";

const CDN = "https://cdn.jsdelivr.net/npm";
const LUCIDE = "lucide-static@1.89.0";
const FONT_VERSIONS: Record<string, string> = { manrope: "5.3.2" };
const FONT_VERSION = "5.3.1";

const FONT_DIR = path.resolve("public/logo-fonts");
const DATA_DIR = path.resolve("src/lib/logo/data");

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
/** Latin, Latin-1, Latin Extended-A, plus Yoruba, Igbo and Hausa letters. */
const CHARS = [
  ...range(0x20, 0x7e),
  ...range(0xa1, 0x17f),
  ..."ƁɓƊɗƘƙƳƴẸẹỌọỊịỤụṢṣṄṅǸǹḾḿẼẽ–—‘’“”•₦",
];
/** Ignore pairs under 1% of the font size: nobody can see them. */
const MIN_KERN = 10;

function range(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, i) =>
    String.fromCodePoint(from + i),
  );
}

async function download(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} for ${url}`);
  return response;
}

async function buildFonts() {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const metrics: Record<string, unknown> = {};
  const licences: string[] = [];

  for (const font of ALL_FONTS) {
    const pkg = `@fontsource/${font.id}@${FONT_VERSIONS[font.id] ?? FONT_VERSION}`;
    const advances = new Map<string, number>();
    let head: opentype.Font | undefined;
    let latin = "";
    for (const subset of font.subsets) {
      const data = Buffer.from(
        await (
          await download(
            `${CDN}/${pkg}/files/${font.id}-${subset}-${font.weight}-normal.woff`,
          )
        ).arrayBuffer(),
      );
      await writeFile(path.join(FONT_DIR, fontFileName(font.id, subset)), data);
      const parsed = opentype.parse(new Uint8Array(data).buffer);
      if (subset === "latin") {
        head = parsed;
        latin = data.toString("base64");
      }
      for (const char of CHARS) {
        if (advances.has(char) || parsed.charToGlyphIndex(char) <= 0) continue;
        advances.set(
          char,
          Math.round(
            ((parsed.charToGlyph(char).advanceWidth ?? 0) * 1000) /
              parsed.unitsPerEm,
          ),
        );
      }
    }
    if (!head) throw new Error(`No latin file for ${font.id}`);

    const kerning = await page.evaluate(
      async ({ latin, letters }) => {
        const bytes = Uint8Array.from(atob(latin), (c) => c.charCodeAt(0));
        const face = new FontFace("measured", bytes);
        await face.load();
        document.fonts.clear();
        document.fonts.add(face);
        const context = document.createElement("canvas").getContext("2d");
        if (!context) throw new Error("No canvas");
        context.font = "1000px measured";
        context.fontKerning = "normal";
        // Any letter spacing turns ligatures off (fi, ff), as in the logo;
        // this much disappears when rounded.
        context.letterSpacing = "0.01px";
        // No named functions here: tsx would wrap them in a missing helper.
        const single = new Map(
          [...letters].map((c) => [c, context.measureText(c).width]),
        );
        const pairs: Record<string, number> = {};
        for (const a of letters)
          for (const b of letters)
            pairs[a + b] = Math.round(
              context.measureText(a + b).width -
                (single.get(a) ?? 0) -
                (single.get(b) ?? 0),
            );
        return pairs;
      },
      { latin, letters: LETTERS },
    );

    const em = (value: number) => Math.round((value * 1000) / head.unitsPerEm);
    const os2 = head.tables.os2 as { sCapHeight?: number; sxHeight?: number };
    const bounds = (char: string) => head.charToGlyph(char).getBoundingBox();
    metrics[font.id] = {
      cap: em(os2.sCapHeight || bounds("H").y2),
      descent: em(-bounds("g").y1),
      chars: [...advances.keys()].join(""),
      advances: [...advances.values()],
      kerning: Object.fromEntries(
        Object.entries(kerning).filter(([, k]) => Math.abs(k) >= MIN_KERN),
      ),
    };
    licences.push(
      `${"=".repeat(72)}\n${font.label} (Google Fonts)\n${"=".repeat(72)}\n\n` +
        (await (await download(`${CDN}/${pkg}/LICENSE`)).text()).trim(),
    );
    process.stdout.write(`${font.id}: ${advances.size} characters\n`);
  }
  await browser.close();
  return { metrics, licences };
}

async function buildIcons() {
  const [nodes, tags, licence] = await Promise.all([
    download(`${CDN}/${LUCIDE}/icon-nodes.json`).then((r) => r.json()),
    download(`${CDN}/${LUCIDE}/tags.json`).then((r) => r.json()),
    download(`${CDN}/${LUCIDE}/LICENSE`).then((r) => r.text()),
  ]);
  const icons = ICON_NAMES.map((name) => {
    if (!nodes[name]) throw new Error(`No Lucide icon called "${name}"`);
    return {
      name,
      tags: (tags[name] ?? []).slice(0, 12),
      nodes: nodes[name],
    };
  });
  return { icons, licence };
}

async function main() {
  await mkdir(FONT_DIR, { recursive: true });
  await mkdir(DATA_DIR, { recursive: true });
  const [{ metrics, licences }, { icons, licence }] = await Promise.all([
    buildFonts(),
    buildIcons(),
  ]);
  await writeFile(
    path.join(DATA_DIR, "font-metrics.json"),
    JSON.stringify(metrics),
  );
  await writeFile(path.join(DATA_DIR, "icons.json"), JSON.stringify(icons));
  await writeFile(
    path.join(FONT_DIR, "LICENSES.txt"),
    [
      "Fonts and icons used by the Growlinkz logo and business card builders.",
      "",
      "=".repeat(72),
      "Lucide icons (https://lucide.dev)",
      "=".repeat(72),
      "",
      licence.trim(),
      "",
      licences.join("\n\n"),
      "",
    ].join("\n"),
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.stack : error}\n`);
  process.exit(1);
});
