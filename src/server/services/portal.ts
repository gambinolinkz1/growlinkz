import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";

import { lagosMonthStart } from "@/lib/lagos-time";
import { canAccessSection, clientScope } from "@/server/access-policy";
import { db } from "@/server/db";
import { getNextInvoice } from "@/server/services/invoices";
import { listReports } from "@/server/services/reports";
import { syncCurrentUser } from "@/server/services/users";

/** Which client is open. Only a preference: access is checked every time. */
export const PORTAL_CLIENT_COOKIE = "portal_client";

const manager = {
  where: {
    user: { agencyRole: { in: ["OWNER" as const, "MANAGER" as const] } },
  },
  select: { user: { select: { name: true } } },
  orderBy: { createdAt: "asc" as const },
  take: 1,
};

/**
 * Who is here, the clients they can switch between and the open one. A team
 * member gets only a client they picked with "View as client".
 */
export const getPortalContext = cache(async () => {
  const user = await syncCurrentUser();
  if (!user) return null;
  const chosen = (await cookies()).get(PORTAL_CLIENT_COOKIE)?.value;
  const isTeam = user.agencyRole !== null;
  const none = { user, isTeam, clients: [], client: null };
  if (isTeam && (!chosen || !canAccessSection(user.agencyRole, "clients"))) {
    return none;
  }
  const clients = await db.client.findMany({
    where: { ...(isTeam && { id: chosen }), AND: clientScope(user) },
    select: {
      id: true,
      name: true,
      plan: true,
      status: true,
      feeKobo: true,
      websiteUrl: true,
      websiteStatus: true,
      websiteNote: true,
      websiteNoteAt: true,
      websiteShotAt: true,
      assignments: manager,
    },
    orderBy: { name: "asc" },
  });
  const client = clients.find(({ id }) => id === chosen) ?? clients[0] ?? null;
  return { user, isTeam, clients, client };
});
export type PortalClient = NonNullable<
  NonNullable<Awaited<ReturnType<typeof getPortalContext>>>["client"]
>;

/** The dashboard's numbers for one client. The caller has checked access. */
export async function getDashboard(
  clientId: string,
  now: Date,
  withBilling: boolean,
) {
  const thisMonth = lagosMonthStart(now);
  const lastMonth = lagosMonthStart(now, -1);
  const [leadsThisMonth, leadsLastMonth, latestLeads, reports, nextInvoice] =
    await Promise.all([
      db.lead.count({ where: { clientId, createdAt: { gte: thisMonth } } }),
      db.lead.count({
        where: { clientId, createdAt: { gte: lastMonth, lt: thisMonth } },
      }),
      db.lead.findMany({
        where: { clientId },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      listReports(clientId),
      withBilling ? getNextInvoice(clientId) : null,
    ]);
  return {
    leadsThisMonth,
    leadsLastMonth,
    latestLeads,
    latestReport: reports[0] ?? null,
    nextInvoice,
  };
}
