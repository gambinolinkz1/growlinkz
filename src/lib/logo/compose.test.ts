import { describe, expect, it } from "vitest";

import { contrast } from "./color";
import { composeLogo } from "./compose";
import { composeMark, monogram } from "./compose-mark";
import { BADGE_SHAPES, brandName, LAYOUTS, logoConfigSchema } from "./config";
import { logoColors } from "./drawing";
import { testLogo } from "./test-config";

describe("composeLogo", () => {
  it("keeps everything inside the drawing, in every layout and shape", () => {
    for (const { id: layout } of LAYOUTS)
      for (const { id: shape } of BADGE_SHAPES)
        for (const name of ["Ada", "Crestgate Homes and Properties Abuja"]) {
          const config = testLogo({
            layout,
            shape,
            name,
            tagline: "Since 1999",
          });
          const { width, height, items } = composeLogo(config, "light");
          for (const item of items) {
            const size = "size" in item && item.kind !== "text" ? item.size : 0;
            expect(item.x).toBeGreaterThanOrEqual(0);
            expect(item.y).toBeGreaterThanOrEqual(0);
            expect(item.x + size).toBeLessThanOrEqual(width);
            expect(item.y + size).toBeLessThanOrEqual(height);
          }
          expect(items.some((item) => item.kind === "icon")).toBe(
            layout !== "wordmark",
          );
        }
  });

  it("is readable on a dark background for any colours", () => {
    for (const [primary, accent] of [
      ["#1d2f5a", "#c9a227"],
      ["#ffff00", "#ffffff"],
      ["#000000", "#000000"],
    ]) {
      const colors = logoColors(testLogo({ primary, accent }), "dark");
      expect(contrast(colors.background, colors.text)).toBeGreaterThan(4.5);
      expect(contrast(colors.background, colors.accent)).toBeGreaterThan(2.9);
    }
  });

  it("uses initials in the square mark of a name-only logo", () => {
    expect(monogram("Crestgate & Homes Ltd")).toBe("CH");
    const [item] = composeMark(testLogo({ layout: "wordmark" })).items;
    expect(item).toMatchObject({ kind: "text", text: "CH" });
  });
});

describe("logoConfigSchema", () => {
  it("tidies text and refuses anything we can't draw", () => {
    expect(
      logoConfigSchema.parse(testLogo({ name: "  Ada   Foods " })).name,
    ).toBe("Ada Foods");
    for (const bad of [
      { name: "" },
      { name: "😀" },
      { name: "x".repeat(41) },
      { primary: "red" },
      { primary: '#fff" onload="x' },
      { icon: "not-an-icon" },
      { letterSpacing: 9 },
      { font: "comic-sans" },
    ])
      expect(
        logoConfigSchema.safeParse({ ...testLogo(), ...bad }).success,
        JSON.stringify(bad),
      ).toBe(false);
  });

  it("drops Limited from a registered name", () => {
    expect(brandName("Crestgate Homes Limited")).toBe("Crestgate Homes");
    expect(brandName("Limited")).toBe("Limited");
  });
});
