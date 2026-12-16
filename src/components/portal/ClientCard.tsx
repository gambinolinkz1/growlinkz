import { switchClient } from "@/app/_actions/portal";
import type { PortalClient } from "@/server/services/portal";

import { CLIENT_STATUS_LABELS } from "./Pill";

/** The open business, and a switcher for people with more than one. */
export function ClientCard({
  client,
  others,
}: {
  client: PortalClient;
  others: { id: string; name: string }[];
}) {
  return (
    <div className="mx-2 mb-3 rounded-xl bg-ink-soft p-3">
      <p className="text-xs text-on-dark-muted">Business</p>
      <p className="font-semibold break-words text-white">{client.name}</p>
      <p className="text-xs text-lime">
        {client.plan ? `${client.plan} plan · ` : ""}
        {CLIENT_STATUS_LABELS[client.status]}
      </p>
      {others.length > 0 && (
        <details className="mt-1">
          <summary className="flex min-h-11 cursor-pointer items-center text-[13px] font-semibold text-on-dark-link">
            Switch business ▾
          </summary>
          <ul className="flex flex-col gap-1">
            {others.map((other) => (
              <li key={other.id}>
                <form action={switchClient}>
                  <input type="hidden" name="clientId" value={other.id} />
                  <button
                    type="submit"
                    className="min-h-11 w-full cursor-pointer rounded-lg border border-line-dark-strong px-3 text-left text-sm text-white hover:border-on-dark-muted"
                  >
                    {other.name}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
