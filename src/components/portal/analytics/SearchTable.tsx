import { cell, headCell } from "@/components/portal/styles";
import { formatCount } from "@/lib/analytics-labels";

type Query = {
  query: string;
  clicks: number;
  impressions: number;
  position: number | null;
  previousPosition: number | null;
};

function positionChange(now: number | null, before: number | null) {
  if (now === null || before === null) return "New";
  const moved = Math.round((before - now) * 10) / 10;
  if (Math.abs(moved) < 0.5) return "Same";
  return moved > 0 ? `▲ ${moved} up` : `▼ ${Math.abs(moved)} down`;
}

/** The searches that showed the site on Google this month. */
export function SearchTable({ id, queries }: { id: string; queries: Query[] }) {
  return (
    <div
      className="relative overflow-x-auto"
      role="region"
      aria-labelledby={id}
      tabIndex={0}
    >
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead className="bg-bg">
          <tr>
            {["Search", "Clicks", "Seen", "Avg. place", "vs last month"].map(
              (heading) => (
                <th key={heading} scope="col" className={headCell}>
                  {heading}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {queries.map((row) => (
            <tr key={row.query} className="border-t border-track">
              <td className={`${cell} font-semibold break-words`}>
                {row.query}
              </td>
              <td className={cell}>{formatCount(row.clicks)}</td>
              <td className={cell}>{formatCount(row.impressions)}</td>
              <td className={cell}>
                {row.position === null ? "—" : row.position.toFixed(1)}
              </td>
              <td className={`${cell} whitespace-nowrap text-muted-foreground`}>
                {positionChange(row.position, row.previousPosition)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
