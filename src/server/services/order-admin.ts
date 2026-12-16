import "server-only";

import type { OrderStatus, Prisma } from "@/generated/prisma/client";
import { requiredDocuments } from "@/lib/order-documents";
import { refundsFor } from "@/lib/refunds";
import { hasRegistration, REGISTRATION_KEYS } from "@/lib/service-catalog";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import {
  canAssignLawyer,
  canSeeOrder,
  canViewDocuments,
  visibleOrdersWhere,
  type OrderViewer,
} from "@/server/services/order-access-logic";
import { findOrderCard } from "@/server/services/card-store";
import { orderItemsSchema } from "@/server/services/order-email-logic";

export type OrderFilters = {
  status?: OrderStatus;
  service?: string;
  /** Orders with a CAC registration, or branding on its own. */
  type?: "registration" | "branding";
  q?: string;
};

/** "GL-0007", "gl7" or "7" → 7. */
function parseOrderNumber(text: string) {
  const match = /^(?:gl-?)?0*(\d{1,9})$/i.exec(text.trim());
  return match ? Number(match[1]) : null;
}

function searchWhere(q: string): Prisma.OrderWhereInput {
  const number = parseOrderNumber(q);
  const text = { contains: q, mode: "insensitive" as const };
  return {
    OR: [
      ...(number === null ? [] : [{ number }]),
      { customerName: text },
      { customerEmail: text },
      { firstName: text },
      { backupName: text },
    ],
  };
}

/** hasRegistration() as a Prisma filter. */
const HAS_REGISTRATION: Prisma.OrderWhereInput = {
  OR: REGISTRATION_KEYS.map((key) => ({
    items: { array_contains: [{ key }] },
  })),
};

/** Newest first; a LAWYER gets only the orders assigned to them. */
export async function listOrders(viewer: OrderViewer, filters: OrderFilters) {
  const visible = visibleOrdersWhere(viewer);
  if (!visible) return [];
  const q = filters.q?.trim();
  return db.order.findMany({
    where: {
      AND: [
        visible,
        filters.status ? { status: filters.status } : {},
        filters.service
          ? { items: { array_contains: [{ key: filters.service }] } }
          : {},
        q ? searchWhere(q) : {},
        filters.type === "registration" ? HAS_REGISTRATION : {},
        filters.type === "branding" ? { NOT: HAS_REGISTRATION } : {},
      ],
    },
    select: {
      id: true,
      number: true,
      customerName: true,
      customerEmail: true,
      firstName: true,
      backupName: true,
      items: true,
      status: true,
      createdAt: true,
      assignedLawyer: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

/**
 * One order with everything the detail page shows. An order the viewer may
 * not see is "not found", so its existence isn't confirmed either.
 */
export async function getAdminOrder(viewer: OrderViewer, orderId: string) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      assignedLawyer: { select: { id: true, name: true } },
      scumlCategory: { select: { name: true } },
      nameCheck: {
        select: {
          scumlBasedOn: true,
          lawyerOverrideDecision: true,
          lawyerOverrideNote: true,
          lawyerOverrideAt: true,
          lawyerOverrideCategory: { select: { id: true, name: true } },
          lawyerOverrideBy: { select: { name: true } },
        },
      },
      payments: {
        where: { status: { in: ["PAID", "MISMATCH"] } },
        select: {
          reference: true,
          status: true,
          amountKobo: true,
          paidAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
      logoDesign: { select: { files: true } },
      documents: {
        where: { status: "UPLOADED" },
        select: {
          id: true,
          kind: true,
          contentType: true,
          sizeBytes: true,
          uploadedAt: true,
        },
        orderBy: { uploadedAt: "desc" },
      },
      updates: {
        include: { author: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!order || !canSeeOrder(viewer, order)) throw new NotFoundError();

  const items = orderItemsSchema.parse(order.items);
  const card = await findOrderCard(order.id);
  return {
    ...order,
    items,
    refunds: refundsFor({
      ...order,
      items,
      paid: order.payments.some(({ status }) => status === "PAID"),
      // Kept while a newer version is made, so "ready" stays true.
      logoReady: Boolean(order.logoDesign?.files),
      cardReady: Boolean(card?.files),
    }),
    hasRegistration: hasRegistration(items),
    requiredDocuments: requiredDocuments(
      order.businessType,
      items.map((item) => item.key),
    ),
    canViewDocuments: canViewDocuments(viewer, order),
    canAssignLawyer: canAssignLawyer(viewer),
  };
}
export type AdminOrder = Awaited<ReturnType<typeof getAdminOrder>>;

/** Who the OWNER can assign, and the SCUML categories for an override. */
export async function getOrderFormOptions(viewer: OrderViewer) {
  const [lawyers, scumlCategories] = await Promise.all([
    canAssignLawyer(viewer)
      ? db.user.findMany({
          where: { agencyRole: "LAWYER" },
          select: { id: true, name: true, email: true },
          orderBy: { name: "asc" },
        })
      : [],
    db.scumlCategory.findMany({
      where: { active: true },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return { lawyers, scumlCategories };
}
