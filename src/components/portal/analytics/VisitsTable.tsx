import { formatCount } from "@/lib/analytics-labels";

/** The chart's numbers by day, for anyone who can't or won't read the lines. */
export function VisitsTable(props: {
  title: string;
  currentLabel: string;
  previousLabel: string;
  current: number[];
  previous: number[];
  days: number;
}) {
  const { current, previous, days } = props;
  return (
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
  );
}
