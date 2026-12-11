import {
  background,
  BLEED,
  CAPTION_HEIGHT,
  logoItems,
  polygon,
  rect,
  SAFE,
} from "./layout";
import {
  cornerQr,
  GAP,
  logoBack,
  QR,
  START,
  type Template,
} from "./template-parts";
import { textBlock } from "./text-block";

/** Designs with a white front. */
export const LIGHT_TEMPLATES = {
  minimal(c) {
    const { config, W, H, colors, front } = c;
    const code = cornerQr(c);
    const right = { x: W - SAFE - 250, width: 250, height: 75 };
    const x = SAFE + 25;
    return [
      [
        background({ width: W, height: H }, "#ffffff"),
        rect(
          { x: -BLEED, y: -BLEED, width: BLEED + 18, height: H + BLEED * 2 },
          colors.accentOnLight,
        ),
        ...textBlock(
          config,
          { x, y: SAFE, width: right.x - GAP - x, height: H - SAFE * 2 },
          colors.onLight,
          { x: "start", y: "middle", scale: 1.1 },
        ),
        ...logoItems(
          config,
          "light",
          { ...right, y: front ? SAFE : H - SAFE - right.height },
          { x: "end", y: front ? "start" : "end" },
        ),
        ...(front?.(code, colors.onLight.text) ?? []),
      ],
      logoBack(c, "light", [background({ width: W, height: H }, colors.tint)]),
    ];
  },

  centre(c) {
    const { config, W, H, colors, front } = c;
    const code = cornerQr(c);
    const logo = { x: W * 0.25, y: SAFE, width: W * 0.5, height: 105 };
    const top = logo.y + logo.height + GAP * 0.9;
    const bottom = H - SAFE - top;
    return [
      [
        background({ width: W, height: H }, "#ffffff"),
        ...logoItems(
          config,
          "light",
          front ? { ...logo, x: SAFE, width: code.x - GAP - SAFE } : logo,
          { x: "middle", y: "start" },
        ),
        ...textBlock(
          config,
          front
            ? { x: SAFE, y: top, width: code.x - GAP - SAFE, height: bottom }
            : { x: W * 0.14, y: top, width: W * 0.72, height: bottom },
          colors.onLight,
          { x: "middle", y: "middle" },
        ),
        ...(front?.(
          { ...code, y: (H - QR - CAPTION_HEIGHT) / 2 },
          colors.onLight.text,
        ) ?? []),
      ],
      logoBack(c, "dark", [background({ width: W, height: H }, colors.dark)]),
    ];
  },

  corner(c) {
    const { config, W, H, colors, front } = c;
    const [right, bottom] = [W + BLEED, H + BLEED];
    const corner = (from: number, color: string) =>
      polygon(
        [
          [W * from, bottom],
          [right, H * (from - 0.28)],
          [right, bottom],
        ],
        color,
      );
    const logo = { x: SAFE, y: SAFE, width: W * 0.48, height: 85 };
    const top = logo.y + logo.height + GAP;
    const width = front ? W - SAFE * 2 - QR - GAP : W * 0.6 - SAFE;
    return [
      [
        background({ width: W, height: H }, "#ffffff"),
        corner(0.66, colors.accentOnLight),
        corner(0.73, colors.dark),
        ...logoItems(config, "light", logo, START),
        ...textBlock(
          config,
          { x: SAFE, y: top, width, height: H - SAFE - top },
          colors.onLight,
          { x: "start", y: "end" },
        ),
        ...(front?.(
          { x: W - SAFE - QR, y: SAFE, width: QR, height: QR },
          colors.onLight.text,
        ) ?? []),
      ],
      logoBack(c, "dark", [background({ width: W, height: H }, colors.dark)]),
    ];
  },

  band(c) {
    const { config, W, H, colors, front } = c;
    const band = 150;
    const code = cornerQr(c);
    const top = band + GAP + 8;
    return [
      [
        background({ width: W, height: H }, "#ffffff"),
        rect(
          { x: -BLEED, y: -BLEED, width: W + BLEED * 2, height: band + BLEED },
          colors.dark,
        ),
        rect(
          { x: -BLEED, y: band, width: W + BLEED * 2, height: 8 },
          colors.accentOnLight,
        ),
        ...logoItems(
          config,
          "dark",
          { x: SAFE, y: 35, width: W * 0.6, height: band - 70 },
          { x: "start", y: "middle" },
        ),
        ...textBlock(
          config,
          {
            x: SAFE,
            y: top,
            width: (front ? code.x - GAP : W - SAFE) - SAFE,
            height: H - SAFE - top,
          },
          colors.onLight,
          { x: "start", y: "middle" },
        ),
        ...(front?.({ ...code, y: top - 2 }, colors.onLight.text) ?? []),
      ],
      logoBack(c, "light", [
        background({ width: W, height: H }, "#ffffff"),
        rect(
          { x: -BLEED, y: H - 34, width: W + BLEED * 2, height: 34 + BLEED },
          colors.dark,
        ),
      ]),
    ];
  },
} satisfies Record<string, Template>;
