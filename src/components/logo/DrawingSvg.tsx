import { createElement, type SVGProps } from "react";

import {
  SHAPE_PATHS,
  type Drawing,
  type DrawingItem,
} from "@/lib/logo/drawing";
import { cssFontFamily, getFont } from "@/lib/logo/fonts";
import { getIcon } from "@/lib/logo/icons";

function Item({ item }: { item: DrawingItem }) {
  if (item.kind === "path") {
    return (
      <path
        transform={`translate(${item.x} ${item.y}) scale(${item.scale})`}
        d={item.d}
        fill={item.color}
      />
    );
  }
  if (item.kind === "shape") {
    return (
      <path
        transform={`translate(${item.x} ${item.y}) scale(${item.size / 100})`}
        d={SHAPE_PATHS[item.shape]}
        fill={item.color}
      />
    );
  }
  if (item.kind === "icon") {
    return (
      <g
        transform={`translate(${item.x} ${item.y}) scale(${item.size / 24})`}
        fill="none"
        stroke={item.color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {getIcon(item.icon)?.nodes.map(([tag, attributes], i) =>
          createElement(tag, { key: i, ...attributes }),
        )}
      </g>
    );
  }
  return (
    <text
      x={item.x}
      y={item.y}
      fill={item.color}
      style={{
        fontFamily: `"${cssFontFamily(item.font)}", sans-serif`,
        fontWeight: getFont(item.font).weight,
        fontSize: item.size,
        letterSpacing: `${item.letterSpacing}em`,
        fontKerning: "normal",
        fontVariantLigatures: "none",
        whiteSpace: "pre",
        // Otherwise small previews round each letter and run too wide.
        textRendering: "geometricPrecision",
      }}
    >
      {item.text}
    </text>
  );
}

/** "Growlinkz preview" across the whole drawing. */
function Watermark({ drawing, dark }: { drawing: Drawing; dark: boolean }) {
  const { width, height } = drawing;
  const size = Math.max(width * 0.05, height * 0.1);
  const step = size * 2.4;
  const reach = width + height;
  return (
    <g
      data-watermark=""
      aria-hidden="true"
      transform={`rotate(-24 ${width / 2} ${height / 2})`}
      fill={dark ? "#ffffff" : "#0f1b14"}
      fillOpacity={dark ? 0.34 : 0.24}
      fontFamily="sans-serif"
      fontWeight="700"
      fontSize={size}
    >
      {Array.from({ length: Math.ceil((reach * 2) / step) }, (_, row) => (
        <text
          key={row}
          x={-reach / 2 - (row % 2) * size * 4}
          y={-reach / 2 + row * step}
          style={{ whiteSpace: "pre" }}
        >
          {"Growlinkz preview   ".repeat(
            Math.ceil((reach * 2.2) / (size * 10)),
          )}
        </text>
      ))}
    </g>
  );
}

/**
 * Draws a logo or one side of a card in the page. Text is live text in the web font, never the
 * outlines we sell, and it carries a watermark unless a caller that knows the
 * logo is paid for (or is our own team) turns it off.
 */
export function DrawingSvg({
  drawing,
  label,
  dark = false,
  watermark = true,
  ...svg
}: {
  drawing: Drawing;
  label: string;
  dark?: boolean;
  watermark?: boolean;
} & Omit<SVGProps<SVGSVGElement>, "viewBox" | "role" | "aria-label">) {
  return (
    <svg
      viewBox={`0 0 ${drawing.width} ${drawing.height}`}
      role="img"
      aria-label={label}
      {...svg}
    >
      {drawing.items.map((item, i) => (
        <Item key={i} item={item} />
      ))}
      {watermark && <Watermark drawing={drawing} dark={dark} />}
    </svg>
  );
}
