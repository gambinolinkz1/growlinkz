import { mix } from "@/lib/logo/color";
import { composeMark } from "@/lib/logo/compose-mark";

import {
  background,
  BLEED,
  CAPTION_HEIGHT,
  fit,
  logoItems,
  rect,
  SAFE,
  type Box,
} from "./layout";
import {
  cornerQr,
  GAP,
  logoBack,
  markLogo,
  MIDDLE,
  QR,
  START,
  type Side,
  type Template,
} from "./template-parts";
import { textBlock } from "./text-block";

/** Designs whose front is mostly the brand's dark colour. */
export const DARK_TEMPLATES = {
  classic(c) {
    const { config, W, H, colors, front } = c;
    const code = cornerQr(c);
    const logo = { x: SAFE, y: SAFE, width: W * 0.5, height: 95 };
    const top = logo.y + logo.height + GAP;
    return [
      [
        background({ width: W, height: H }, colors.dark),
        ...logoItems(config, "dark", logo, START),
        ...textBlock(
          config,
          {
            x: SAFE,
            y: top,
            width: (front ? code.x - GAP : W - SAFE) - SAFE,
            height: H - SAFE - top,
          },
          colors.onDark,
          { x: "start", y: "end" },
        ),
        ...(front?.(code, colors.onDark.text) ?? []),
      ],
      logoBack(c, "light", [background({ width: W, height: H }, "#ffffff")]),
    ];
  },

  split(c) {
    const { config, W, H, colors, front } = c;
    const panel = 300;
    const x = panel + SAFE;
    const width = W - SAFE - x;
    const mark = front
      ? { x: (panel - 110) / 2, y: SAFE, width: 110, height: 110 }
      : { x: (panel - 210) / 2, y: (H - 210) / 2, width: 210, height: 210 };
    return [
      [
        background({ width: W, height: H }, "#ffffff"),
        rect(
          { x: -BLEED, y: -BLEED, width: panel + BLEED, height: H + BLEED * 2 },
          colors.dark,
        ),
        rect(
          { x: panel, y: -BLEED, width: 8, height: H + BLEED * 2 },
          colors.accentOnLight,
        ),
        ...fit(composeMark(markLogo(config)), mark, MIDDLE, 48),
        ...logoItems(config, "light", { x, y: SAFE, width, height: 70 }, START),
        ...textBlock(
          config,
          { x, y: SAFE + 70 + GAP, width, height: H - SAFE * 2 - 70 - GAP },
          colors.onLight,
          { x: "start", y: "end" },
        ),
        ...(front?.(
          {
            x: (panel - QR) / 2,
            y: H - SAFE - QR - CAPTION_HEIGHT,
            width: QR,
            height: QR,
          },
          colors.onDark.text,
        ) ?? []),
      ],
      logoBack(c, "dark", [background({ width: W, height: H }, colors.dark)]),
    ];
  },

  bold(c) {
    const { config, W, H, colors, front } = c;
    const code = cornerQr(c);
    const bar = 34;
    const base = [
      background({ width: W, height: H }, colors.dark),
      rect(
        { x: -BLEED, y: H - bar, width: W + BLEED * 2, height: bar + BLEED },
        colors.accentOnDark,
      ),
    ];
    const bottom = H - bar - GAP;
    const shade = mix(colors.dark, "#ffffff", 0.1);
    const mark = {
      x: W - 400,
      y: (H - bar - 380) / 2,
      width: 380,
      height: 380,
    };
    return [
      [
        ...base,
        // A big, quiet mark behind the code or the empty right side.
        ...fit(composeMark(markLogo(config)), mark, MIDDLE, 48).map((item) => ({
          ...item,
          color: shade,
        })),
        ...textBlock(
          config,
          {
            x: SAFE,
            y: SAFE,
            width: (front ? code.x - GAP : W * 0.72) - SAFE,
            height: bottom - SAFE,
          },
          colors.onDark,
          { x: "start", y: "middle", scale: 1.3 },
        ),
        ...(front?.(
          { ...code, y: (H - bar - QR - CAPTION_HEIGHT) / 2 },
          colors.onDark.text,
        ) ?? []),
      ],
      logoBack(c, "dark", base),
    ];
  },

  frame(c) {
    const { config, W, H, colors, front } = c;
    const inset = 32;
    const line = 4;
    const box = (gap: number, reverse = false): [number, number][] => {
      const points: [number, number][] = [
        [gap, gap],
        [W - gap, gap],
        [W - gap, H - gap],
        [gap, H - gap],
      ];
      return reverse ? points.reverse() : points;
    };
    // Two rectangles drawn in opposite directions leave the middle empty.
    const ring = (points: [number, number][]) =>
      `M${points.map(([x, y]) => `${x} ${y}`).join("L")}Z`;
    const base: Side = [
      background({ width: W, height: H }, colors.dark),
      {
        kind: "path",
        d: ring(box(inset)) + ring(box(inset + line, true)),
        x: 0,
        y: 0,
        scale: 1,
        color: colors.accentOnDark,
      },
    ];
    const edge = inset + line + 30;
    const code: Box = {
      x: W - edge - QR,
      y: (H - QR - CAPTION_HEIGHT) / 2,
      width: QR,
      height: QR,
    };
    return [
      [
        ...base,
        ...textBlock(
          config,
          {
            x: edge,
            y: edge,
            width: (front ? code.x - GAP : W - edge) - edge,
            height: H - edge * 2,
          },
          colors.onDark,
          { x: front ? "start" : "middle", y: "middle", scale: 1.1 },
        ),
        ...(front?.(code, colors.onDark.text) ?? []),
      ],
      logoBack(c, "dark", base),
    ];
  },
} satisfies Record<string, Template>;
