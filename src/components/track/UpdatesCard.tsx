import { formatLagos } from "@/lib/lagos-time";
import { customerStatusLabel } from "@/lib/order-status";
import type { TrackedOrder } from "@/server/services/order-tracker";

/** Public updates only: the service never loads internal notes for this page. */
export function UpdatesCard({
  updates,
  items,
}: Pick<TrackedOrder, "updates" | "items">) {
  return (
    <section
      aria-labelledby="updates-heading"
      className="rounded-[18px] bg-ink p-5 text-on-dark"
    >
      <h2 id="updates-heading" className="mb-2.5 text-lg font-bold text-white">
        Updates
      </h2>
      {updates.length === 0 ? (
        <p className="border-t border-line-dark pt-2 text-sm">
          No updates yet. We’ll post them here and email you at every step.
        </p>
      ) : (
        <ul>
          {updates.map((update) => (
            <li
              key={update.id}
              className="border-t border-line-dark py-2 text-sm"
            >
              <time
                dateTime={update.createdAt.toISOString()}
                className="block text-xs text-on-dark-muted"
              >
                {formatLagos(update.createdAt)}
              </time>
              {update.message ||
                (update.status &&
                  `Status: ${customerStatusLabel(update.status, items)}.`)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
