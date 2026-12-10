import { existsSync } from "node:fs";
import path from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { LAYOUTS } from "@/lib/logo/config";
import { fontFileName, LOGO_FONTS } from "@/lib/logo/font-list";
import { testLogo } from "@/lib/logo/test-config";

import { renderLogoFiles } from "./logo-render";

describe("renderLogoFiles", () => {
  it("turns text into outlines, in every font and layout", async () => {
    for (const [i, font] of LOGO_FONTS.entries()) {
      const { svg } = await renderLogoFiles(
        testLogo({
          font: font.id,
          layout: LAYOUTS[i % LAYOUTS.length].id,
          name: "Crestgate Ventures",
          tagline: "Quality 1st",
        }),
      );
      const text = svg.toString();
      expect(text).not.toMatch(/<text|font-family|@font-face/);
      // opentype.js once wrote NaN, which cut letters off.
      expect(text, font.id).not.toMatch(/NaN|undefined|Infinity/);
      expect(text).not.toContain("preview");
    }
  }, 30_000);

  it("makes each size, with transparent PNGs", async () => {
    const files = await renderLogoFiles(testLogo({ name: "Mama Ọlá" }));
    for (const size of [512, 1024, 2048] as const) {
      const image = sharp(files[`png-${size}`]);
      const meta = await image.metadata();
      expect(Math.max(meta.width, meta.height)).toBe(size);
      expect((await image.stats()).isOpaque).toBe(false);
      const { data } = await image
        .extract({ left: 0, top: 0, width: 1, height: 1 })
        .raw()
        .toBuffer({ resolveWithObject: true });
      expect(data.at(-1)).toBe(0);
    }
    expect(await sharp(files.avatar).metadata()).toMatchObject({
      width: 1080,
      height: 1080,
    });
    // Type 1 = icon, with three sizes.
    expect(files.favicon.readUInt16LE(2)).toBe(1);
    expect(files.favicon.readUInt16LE(4)).toBe(3);
  });

  it("escapes the name in the title", async () => {
    const { svg } = await renderLogoFiles(testLogo({ name: "A & B <x>" }));
    expect(svg.toString()).toContain("<title>A &amp; B &lt;x></title>");
  });

  it("has every font file it needs", () => {
    for (const { id, subsets } of LOGO_FONTS)
      for (const subset of subsets)
        expect(
          existsSync(path.join("public/logo-fonts", fontFileName(id, subset))),
        ).toBe(true);
  });
});
