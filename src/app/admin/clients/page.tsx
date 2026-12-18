import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AddClientForm } from "@/components/admin/clients/AddClientForm";
import { ClientPill, Pill } from "@/components/portal/Pill";
import { Kpi, KpiGrid } from "@/components/portal/Kpi";
import { card, cell, headCell } from "@/components/portal/styles";
import { websiteDomain } from "@/lib/website-url";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError } from "@/server/errors";
import { listClients, listManagers } from "@/server/services/clients-admin";

export const metadata: Metadata = {
  title: "Clients",
  robots: { index: false },
};

const COLUMNS = [
  "Client",
  "Plan",
  "Status",
  "Manager",
  "Leads this month",
  "Requests",
  "People",
];

export default async function ClientsPage() {
  let viewer;
  try {
    viewer = await requireAdminSection("clients");
  } catch (error) {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  }
  const isOwner = viewer.agencyRole === "OWNER";
  const [clients, managers] = await Promise.all([
    listClients(viewer, new Date()),
    isOwner ? listManagers() : null,
  ]);
  const sum = (pick: (client: (typeof clients)[number]) => number) =>
    clients.reduce((total, client) => total + pick(client), 0);

  return (
    <main className="flex flex-col gap-[18px] px-4 py-7 sm:px-8">
      <div>
        <h1 className="text-[30px] font-bold">
          {isOwner ? "All clients" : "Your clients"}
        </h1>
        <p className="mt-1 text-muted-foreground">
          Every client’s portal, people and website in one place.
        </p>
      </div>
      <KpiGrid>
        <Kpi
          label="Active clients"
          value={clients.filter(({ status }) => status === "ACTIVE").length}
          note={`${clients.length} in total`}
        />
        <Kpi
          label="Leads this month"
          value={sum((client) => client.leadsThisMonth)}
          note="from client websites"
        />
        <Kpi
          label="Open change requests"
          value={sum((client) => client.openRequests)}
          note="Open the inbox →"
          href="/admin/inbox"
        />
      </KpiGrid>
      <details className={`${card} group`} open={clients.length === 0}>
        <summary className="flex min-h-14 cursor-pointer items-center px-5 font-semibold">
          + Add client
        </summary>
        <div className="border-t border-border p-5">
          <AddClientForm managers={managers} />
        </div>
      </details>
      <section className={`${card} relative overflow-x-auto`}>
        {clients.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            {isOwner
              ? "No clients yet. Add your first one above."
              : "No clients are assigned to you yet. Add one, or ask the owner to assign you."}
          </p>
        ) : (
          <table className="w-full min-w-[820px] text-left text-sm">
            <caption className="sr-only">Clients</caption>
            <thead className="bg-bg">
              <tr>
                {COLUMNS.map((heading) => (
                  <th key={heading} scope="col" className={headCell}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map((client) => (
                <tr key={client.id} className="border-t border-track">
                  <td className={cell}>
                    <Link
                      href={`/admin/clients/${client.id}`}
                      className="inline-flex min-h-11 items-center font-semibold text-green hover:text-green-dark"
                    >
                      {client.name}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {client.websiteUrl
                        ? websiteDomain(client.websiteUrl)
                        : "No website yet"}
                    </span>
                  </td>
                  <td className={cell}>{client.plan ?? "—"}</td>
                  <td className={cell}>
                    <span className="flex flex-wrap gap-1.5">
                      <ClientPill status={client.status} />
                      {client.analyticsProblem && (
                        <span title={client.analyticsProblem}>
                          <Pill tone="red">Analytics paused</Pill>
                        </span>
                      )}
                    </span>
                  </td>
                  <td className={cell}>
                    {client.manager?.name ?? (
                      <span className="text-muted-foreground">
                        Not assigned
                      </span>
                    )}
                  </td>
                  <td className={cell}>{client.leadsThisMonth}</td>
                  <td className={cell}>{client.openRequests}</td>
                  <td className={cell}>
                    {client.people || (
                      <span className="text-muted-foreground">Nobody yet</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
