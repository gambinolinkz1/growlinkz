import { formatLagos } from "@/lib/lagos-time";
import { ORDER_STATUS_LABELS } from "@/lib/order-status";
import type { AdminOrder } from "@/server/services/order-admin";

/** Everything that happened, newest first, marked public or internal. */
export function ActivityList({ updates }: { updates: AdminOrder["updates"] }) {
  if (updates.length === 0) {
    return <p className="text-sm text-muted-foreground">Nothing yet.</p>;
  }
  return (
    <ol className="text-sm">
      {updates.map((update) => (
        <li
          key={update.id}
          className="border-t border-track py-2.5 first:border-t-0"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <time dateTime={update.createdAt.toISOString()}>
              {formatLagos(update.createdAt)}
            </time>
            <span>· {update.author?.name ?? "System"}</span>
            <span
              className={
                update.public
                  ? "rounded-full bg-green-soft px-2 py-0.5 font-bold text-green-dark"
                  : "rounded-full bg-chip px-2 py-0.5 font-bold text-ink-2"
              }
            >
              {update.public ? "Customer sees this" : "Internal"}
            </span>
            {update.emailedAt && <span>· Emailed</span>}
          </div>
          {update.status && (
            <p className="font-semibold">
              → {ORDER_STATUS_LABELS[update.status]}
            </p>
          )}
          {update.message && (
            <p className="whitespace-pre-line">{update.message}</p>
          )}
        </li>
      ))}
    </ol>
  );
}
