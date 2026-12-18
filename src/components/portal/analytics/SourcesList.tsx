import { channelLabel, formatCount } from "@/lib/analytics-labels";

/** Visits by channel this month: one bar each, last month's in words. */
export function SourcesList({
  rows,
  previousLabel,
}: {
  rows: { label: string; current: number; previous: number }[];
  previousLabel: string;
}) {
  const max = Math.max(...rows.map((row) => row.current), 1);
  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => {
        const name = row.label === "Other" ? "Other" : channelLabel(row.label);
        return (
          <li key={row.label} className="flex flex-col gap-1 text-sm">
            <span className="flex flex-wrap justify-between gap-x-3">
              <span className="font-semibold">{name}</span>
              <span className="text-muted-foreground tabular-nums">
                {formatCount(row.previous)} in {previousLabel}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span
                className="h-2.5 flex-1 rounded-r bg-track"
                aria-hidden="true"
              >
                <span
                  className="block h-full rounded-r bg-green"
                  style={{ width: `${(row.current / max) * 100}%` }}
                />
              </span>
              <span className="min-w-[3ch] text-right font-semibold tabular-nums">
                {formatCount(row.current)}
                <span className="sr-only"> visits</span>
              </span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
