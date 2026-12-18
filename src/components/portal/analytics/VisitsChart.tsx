"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { formatCount } from "@/lib/analytics-labels";

const HEIGHT = 220;
const PAD = { top: 16, right: 56, bottom: 28, left: 44 };
// This month: brand green. Last month: grey context, named in the legend,
// at its line end and in the table, so it never relies on colour alone.
const CURRENT = "#1e7a3a";
const PREVIOUS = "#8d988f";

function niceMax(value: number) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  const nice = [1, 2, 2.5, 5, 10]
    .map((n) => n * step)
    .find((n) => n * 4 >= value);
  return (nice ?? step * 10) * 4;
}

export type VisitsChartProps = {
  title: string;
  /** "December" and "November". */
  currentLabel: string;
  previousLabel: string;
  /** "Dec" and "Nov", for the x-axis and tooltip. */
  currentShort: string;
  previousShort: string;
  current: number[];
  previous: number[];
  unit: string;
};

export function VisitsChart(props: VisitsChartProps) {
  const { current, previous, currentShort, previousShort, unit } = props;
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(280, Math.round(entry.contentRect.width))),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const days = Math.max(current.length, previous.length, 2);
  const max = niceMax(Math.max(...current, ...previous, 0));
  const plotW = width - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (i / (days - 1)) * plotW;
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH;
  const path = (values: number[]) =>
    values.map((v, i) => `${i ? "L" : "M"}${x(i)},${y(v)}`).join("");
  const ticks = [0, 1, 2, 3, 4].map((n) => (max / 4) * n);
  const xTicks = [...new Set([0, Math.floor((days - 1) / 2), days - 1])];

  function pick(clientX: number, rect: DOMRect) {
    const i = Math.round(
      ((clientX - rect.left - PAD.left) / plotW) * (days - 1),
    );
    setActive(Math.min(days - 1, Math.max(0, i)));
  }
  function onKey(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((i) => Math.min(days - 1, Math.max(0, (i ?? days - 1) + step)));
  }

  const lastIndex = current.length - 1;
  const endLabels = [
    { values: previous, label: previousShort, color: PREVIOUS },
    { values: current, label: currentShort, color: CURRENT },
  ].filter(({ values }) => values.length);
  // Keep the two end labels apart when the lines end close together.
  const endY = endLabels.map(({ values }) => y(values.at(-1) ?? 0));
  if (endY.length === 2 && Math.abs(endY[0] - endY[1]) < 14) {
    const mid = (endY[0] + endY[1]) / 2;
    const prevAbove = endY[0] <= endY[1];
    endY[0] = mid + (prevAbove ? -7 : 7);
    endY[1] = mid + (prevAbove ? 7 : -7);
  }

  const tip = active === null ? null : active;
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
        <span className="font-semibold text-ink">{props.title}</span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-0.5 w-4 rounded"
            style={{ background: CURRENT }}
          />
          {props.currentLabel}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="h-0.5 w-4 rounded"
            style={{ background: PREVIOUS }}
          />
          {props.previousLabel}
        </span>
      </figcaption>
      <div ref={box} className="relative w-full overflow-hidden">
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`${props.title}: ${formatCount(current.reduce((a, b) => a + b, 0))} ${unit} in ${props.currentLabel} so far, ${formatCount(previous.reduce((a, b) => a + b, 0))} in the same days of ${props.previousLabel}. Use the arrow keys for each day, or open the table below.`}
          tabIndex={0}
          onKeyDown={onKey}
          onFocus={() => setActive((i) => i ?? lastIndex)}
          onBlur={() => setActive(null)}
          onPointerMove={(event) =>
            pick(event.clientX, event.currentTarget.getBoundingClientRect())
          }
          onPointerLeave={() => setActive(null)}
          className="block touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-green"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="#eef1e9"
              />
              <text
                x={PAD.left - 8}
                y={y(tick) + 4}
                textAnchor="end"
                className="fill-muted-foreground text-[11px] tabular-nums"
              >
                {formatCount(tick)}
              </text>
            </g>
          ))}
          {xTicks.map((i) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              textAnchor={i === 0 ? "start" : i === days - 1 ? "end" : "middle"}
              className="fill-muted-foreground text-[11px] tabular-nums"
            >
              {i + 1}
            </text>
          ))}
          {tip !== null && (
            <line
              x1={x(tip)}
              x2={x(tip)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke="#c9d1c2"
            />
          )}
          <path
            d={path(previous)}
            fill="none"
            stroke={PREVIOUS}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={path(current)}
            fill="none"
            stroke={CURRENT}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {lastIndex >= 0 && (
            <circle
              cx={x(lastIndex)}
              cy={y(current[lastIndex])}
              r={4}
              fill={CURRENT}
              stroke="#fff"
              strokeWidth={2}
            />
          )}
          {endLabels.map(({ values, label }, n) => (
            <text
              key={label}
              x={x(values.length - 1) + 8}
              y={endY[n] + 4}
              className="fill-ink-2 text-[11px] font-semibold tabular-nums"
            >
              {formatCount(values.at(-1) ?? 0)} {label}
            </text>
          ))}
        </svg>
        {tip !== null && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-0 rounded-lg border border-border bg-white px-3 py-2 text-[13px] shadow-sm"
            style={{
              left: Math.min(Math.max(x(tip) - 70, 0), width - 150),
            }}
          >
            {[
              { short: currentShort, values: current, color: CURRENT },
              { short: previousShort, values: previous, color: PREVIOUS },
            ].map(({ short, values, color }) => (
              <p
                key={short}
                className="flex items-center gap-2 whitespace-nowrap"
              >
                <span
                  aria-hidden="true"
                  className="h-0.5 w-3 rounded"
                  style={{ background: color }}
                />
                <strong className="tabular-nums">
                  {tip < values.length ? formatCount(values[tip]) : "—"}
                </strong>
                <span className="text-muted-foreground">
                  {short} {tip + 1}
                </span>
              </p>
            ))}
          </div>
        )}
      </div>
      <details className="text-sm">
        <summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold text-green">
          Show as a table
        </summary>
        <div
          className="max-h-72 overflow-auto"
          role="region"
          aria-label={`${props.title}, by day`}
          tabIndex={0}
        >
          <table className="w-full text-left tabular-nums">
            <thead>
              <tr className="text-muted-foreground">
                <th scope="col" className="py-1 pr-4 font-medium">
                  Day
                </th>
                <th scope="col" className="py-1 pr-4 font-medium">
                  {props.currentLabel}
                </th>
                <th scope="col" className="py-1 font-medium">
                  {props.previousLabel}
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: days }, (_, i) => (
                <tr key={i} className="border-t border-track">
                  <td className="py-1 pr-4">{i + 1}</td>
                  <td className="py-1 pr-4">
                    {i < current.length ? formatCount(current[i]) : "—"}
                  </td>
                  <td className="py-1">
                    {i < previous.length ? formatCount(previous[i]) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
