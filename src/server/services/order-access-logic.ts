import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { OWNER_ONLY_STATUSES } from "@/lib/order-status";
import type { AgencyRole } from "@/server/access-policy";

export type OrderViewer = { id: string; agencyRole: AgencyRole | null };
type AssignedOrder = { assignedLawyerId: string | null };

/**
 * The orders a team member may see in /admin/orders, as a Prisma filter, or
 * null for none. OWNER: all. LAWYER: only orders assigned to them. The
 * DESIGNER works from logo-admin.ts instead, which shows the logo only.
 */
export function visibleOrdersWhere(
  viewer: OrderViewer,
): Prisma.OrderWhereInput | null {
  if (viewer.agencyRole === "OWNER") return {};
  if (viewer.agencyRole === "LAWYER") return { assignedLawyerId: viewer.id };
  return null;
}

export function canSeeOrder(viewer: OrderViewer, order: AssignedOrder) {
  return (
    viewer.agencyRole === "OWNER" ||
    (viewer.agencyRole === "LAWYER" && order.assignedLawyerId === viewer.id)
  );
}

/** Customer ID documents: the OWNER and the order's own lawyer, nobody else. */
export function canViewDocuments(viewer: OrderViewer, order: AssignedOrder) {
  return (
    viewer.agencyRole === "OWNER" ||
    (viewer.agencyRole === "LAWYER" && order.assignedLawyerId === viewer.id)
  );
}

export function canAssignLawyer(viewer: OrderViewer) {
  return viewer.agencyRole === "OWNER";
}

export function canSetStatus(viewer: OrderViewer, status: OrderStatus) {
  return viewer.agencyRole === "OWNER" || !OWNER_ONLY_STATUSES.includes(status);
}
