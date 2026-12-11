import "server-only";

import type { NameDecision, OrderStatus } from "@/generated/prisma/client";
import { inngest } from "@/inngest/client";
import {
  bothNamesRejected,
  ERASED,
  settableStatuses,
  type SettableStatus,
} from "@/lib/order-status";
import { hasRegistration } from "@/lib/service-catalog";
import { db } from "@/server/db";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import {
  canAssignLawyer,
  canSeeOrder,
  canSetStatus,
  type OrderViewer,
} from "@/server/services/order-access-logic";
import { orderItemsSchema } from "@/server/services/order-items";

export const ORDER_STATUS_CHANGED_EVENT = "order/status-changed";

const STALE = "Someone just changed this order. Reload the page and try again.";

/** The order, if this viewer may see it; otherwise NotFoundError. */
export async function loadOrder(viewer: OrderViewer, orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      items: true,
      assignedLawyerId: true,
      nameCheckId: true,
      customerEmail: true,
      firstName: true,
      backupName: true,
      firstNameDecision: true,
      backupNameDecision: true,
    },
  });
  if (!order || !canSeeOrder(viewer, order)) throw new NotFoundError();
  return { ...order, items: orderItemsSchema.parse(order.items) };
}

/** The customer is emailed about every status change (public text only). */
export async function emitStatusChanged(orderId: string, updateId: string) {
  await inngest.send({
    id: `order-status-${updateId}`,
    name: ORDER_STATUS_CHANGED_EVENT,
    data: { orderId, updateId },
  });
}

export async function changeOrderStatus(
  viewer: OrderViewer,
  input: { orderId: string; status: SettableStatus; message?: string },
) {
  const order = await loadOrder(viewer, input.orderId);
  if (order.status === "PENDING_PAYMENT") {
    throw new ValidationError("This order isn’t paid yet.");
  }
  if (order.customerEmail === ERASED) {
    throw new ValidationError(
      "This order was never paid and the customer’s details are erased. Start a new order instead.",
    );
  }
  if (!canSetStatus(viewer, input.status)) {
    throw new ForbiddenError("Only the owner can refund or cancel an order.");
  }
  if (!settableStatuses(order.items).includes(input.status)) {
    throw new ValidationError(
      "That step is only for orders with a registration.",
    );
  }
  if (order.status === input.status) {
    throw new ValidationError("The order is already at that step.");
  }
  const update = await db.$transaction(async (tx) => {
    // Matching the status we read makes two people's changes not both win.
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: order.status },
      data: { status: input.status },
    });
    if (count === 0) throw new ValidationError(STALE);
    return tx.orderUpdate.create({
      data: {
        orderId: order.id,
        kind: "STATUS",
        status: input.status,
        message: input.message || null,
        public: true,
        authorUserId: viewer.id,
      },
    });
  });
  await emitStatusChanged(order.id, update.id);
}

function decisionMessage(
  order: { firstName: string; backupName: string | null },
  which: "first" | "backup",
  decision: NameDecision,
) {
  const name = which === "first" ? order.firstName : order.backupName;
  if (decision === "APPROVED") return `CAC approved ${name}.`;
  return which === "first"
    ? `CAC didn’t accept ${order.firstName}. We’re moving to your backup name, ${order.backupName}.`
    : `CAC didn’t accept your backup name, ${order.backupName}, either. We’ll contact you to choose a new name.`;
}

/**
 * CAC's answer on the name being filed. Rejecting the first choice switches
 * the order to the backup name; rejecting the backup means a new name.
 */
export async function recordNameDecision(
  viewer: OrderViewer,
  input: { orderId: string; decision: NameDecision },
) {
  const order = await loadOrder(viewer, input.orderId);
  if (order.status !== "NAME_FILED") {
    throw new ValidationError("Mark the name as filed with CAC first.");
  }
  if (bothNamesRejected(order)) {
    throw new ValidationError(
      "Both names were rejected. Agree a new name with the customer first.",
    );
  }
  const which = order.firstNameDecision === "REJECTED" ? "backup" : "first";
  const status: OrderStatus =
    input.decision === "APPROVED" ? "NAME_APPROVED" : "NAME_REJECTED";
  const update = await db.$transaction(async (tx) => {
    const { count } = await tx.order.updateMany({
      where: { id: order.id, status: "NAME_FILED" },
      data: {
        status,
        ...(which === "first"
          ? { firstNameDecision: input.decision }
          : { backupNameDecision: input.decision }),
      },
    });
    if (count === 0) throw new ValidationError(STALE);
    return tx.orderUpdate.create({
      data: {
        orderId: order.id,
        kind: "NAME_DECISION",
        status,
        message: decisionMessage(order, which, input.decision),
        public: true,
        authorUserId: viewer.id,
      },
    });
  });
  await emitStatusChanged(order.id, update.id);
}

export async function assignLawyer(
  viewer: OrderViewer,
  input: { orderId: string; lawyerId: string | null },
) {
  if (!canAssignLawyer(viewer)) {
    throw new ForbiddenError("Only the owner assigns lawyers.");
  }
  const order = await loadOrder(viewer, input.orderId);
  if (input.lawyerId && !hasRegistration(order.items)) {
    throw new ValidationError("This order has nothing for a lawyer to do.");
  }
  const lawyer = input.lawyerId
    ? await db.user.findFirst({
        where: { id: input.lawyerId, agencyRole: "LAWYER" },
        select: { id: true, name: true },
      })
    : null;
  if (input.lawyerId && !lawyer) {
    throw new ValidationError("Pick someone with the lawyer role.");
  }
  await db.$transaction([
    db.order.update({
      where: { id: order.id },
      data: { assignedLawyerId: lawyer?.id ?? null },
    }),
    db.orderUpdate.create({
      data: {
        orderId: order.id,
        kind: "ASSIGNED",
        message: lawyer ? `Assigned to ${lawyer.name}.` : "Lawyer unassigned.",
        authorUserId: viewer.id,
      },
    }),
  ]);
}

/** An internal note, or a public update the customer sees on the tracker. */
export async function addOrderUpdate(
  viewer: OrderViewer,
  input: { orderId: string; message: string; public: boolean },
) {
  const order = await loadOrder(viewer, input.orderId);
  await db.orderUpdate.create({
    data: {
      orderId: order.id,
      kind: "NOTE",
      message: input.message,
      public: input.public,
      authorUserId: viewer.id,
    },
  });
}
