import "server-only";

import type { LeadStatus, Prisma } from "@/generated/prisma/client";
import { LEAD_STATUSES } from "@/lib/leads";
import type { LeadFilters } from "@/lib/validation/portal";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/errors";

/** Rows shown on the page. The CSV has everything. */
export const LEADS_SHOWN = 200;
const MAX_EXPORT = 20_000;
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/** Always this client's, whatever the filters say. */
function leadWhere(clientId: string, { status, q }: LeadFilters) {
  const text = q && { contains: q, mode: "insensitive" as const };
  return {
    clientId,
    ...(status && { status }),
    ...(text && {
      OR: [
        { name: text },
        { phone: text },
        { email: text },
        { interest: text },
        { sourceLabel: text },
        { channel: text },
      ],
    }),
  } satisfies Prisma.LeadWhereInput;
}

async function countByStatus(where: Prisma.LeadWhereInput) {
  const groups = await db.lead.groupBy({
    by: ["status"],
    where,
    _count: { _all: true },
  });
  const counts = Object.fromEntries(
    LEAD_STATUSES.map((status) => [status, 0]),
  ) as Record<LeadStatus, number>;
  for (const group of groups) counts[group.status] = group._count._all;
  return counts;
}

/** Callers have passed requirePortalAccess(clientId, "leads"). */
export async function getLeadsPage(
  clientId: string,
  filters: LeadFilters,
  now: Date,
) {
  const [leads, counts, recent] = await Promise.all([
    db.lead.findMany({
      where: leadWhere(clientId, filters),
      orderBy: { createdAt: "desc" },
      take: LEADS_SHOWN,
    }),
    countByStatus({ clientId }),
    countByStatus({
      clientId,
      createdAt: { gte: new Date(now.getTime() - THIRTY_DAYS_MS) },
    }),
  ]);
  const total = (by: Record<LeadStatus, number>) =>
    LEAD_STATUSES.reduce((sum, status) => sum + by[status], 0);
  return {
    leads,
    counts,
    total: total(counts),
    /** The last 30 days: every enquiry, the ones followed up, the wins. */
    funnel: {
      enquiries: total(recent),
      followedUp: total(recent) - recent.NEW,
      won: recent.WON,
    },
  };
}
export type LeadRow = Awaited<ReturnType<typeof getLeadsPage>>["leads"][number];

export function listLeadsForExport(clientId: string, filters: LeadFilters) {
  return db.lead.findMany({
    where: leadWhere(clientId, filters),
    orderBy: { createdAt: "desc" },
    take: MAX_EXPORT,
  });
}

export async function setLeadStatus(input: {
  clientId: string;
  leadId: string;
  status: LeadStatus;
}) {
  const { count } = await db.lead.updateMany({
    where: { id: input.leadId, clientId: input.clientId },
    data: { status: input.status },
  });
  if (count === 0) throw new NotFoundError();
}
