import "server-only";

import { matchIndustry } from "@/lib/logo/brief";
import {
  brandName,
  logoConfigSchema,
  type LogoConfig,
} from "@/lib/logo/config";
import { activeName } from "@/lib/order-status";
import { db } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import {
  canEditOrderLogo,
  logoOrdersWhere,
} from "@/server/services/logo-access-logic";
import { requestLogoFiles } from "@/server/services/logo-orders";
import type { OrderViewer } from "@/server/services/order-access-logic";
import { orderItemsSchema } from "@/server/services/order-items";

export const LOGO_REPLACED = "logo.replaced";

/**
 * What the logo screen needs, and nothing more: a DESIGNER gets no contact
 * details, payments, notes or documents.
 */
const LOGO_ORDER_FIELDS = {
  id: true,
  number: true,
  status: true,
  items: true,
  description: true,
  firstName: true,
  backupName: true,
  firstNameDecision: true,
  backupNameDecision: true,
  createdAt: true,
  logoDesign: {
    select: {
      id: true,
      config: true,
      status: true,
      version: true,
      updatedAt: true,
    },
  },
} as const;

/** Paid orders with a logo, newest first; none for other roles. */
export async function listLogoOrders(viewer: OrderViewer) {
  const where = logoOrdersWhere(viewer);
  if (!where) return [];
  return db.order.findMany({
    where,
    select: LOGO_ORDER_FIELDS,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

/** The logo of one order. Anything the viewer may not edit is "not found". */
export async function getOrderLogo(viewer: OrderViewer, orderId: string) {
  const found = await db.order.findUnique({
    where: { id: orderId },
    select: LOGO_ORDER_FIELDS,
  });
  const order = found && {
    ...found,
    items: orderItemsSchema.parse(found.items),
  };
  if (!order || !canEditOrderLogo(viewer, order)) throw new NotFoundError();
  const design = order.logoDesign;
  return {
    id: order.id,
    number: order.number,
    registeredName: activeName(order),
    name: brandName(activeName(order)),
    description: order.description,
    industry: matchIndustry(order.description),
    design: design && {
      status: design.status,
      version: design.version,
      updatedAt: design.updatedAt,
      config: logoConfigSchema.safeParse(design.config).data ?? null,
    },
  };
}
export type OrderLogo = Awaited<ReturnType<typeof getOrderLogo>>;

/**
 * Saves the OWNER's or DESIGNER's version and replaces the customer's files.
 * Also used to make the files again when an earlier attempt failed.
 */
export async function replaceOrderLogo(
  viewer: OrderViewer,
  input: { orderId: string; config: LogoConfig },
) {
  const order = await getOrderLogo(viewer, input.orderId);
  const design = await db.$transaction(async (tx) => {
    const { customerEmail } = await tx.order.findUniqueOrThrow({
      where: { id: order.id },
      select: { customerEmail: true },
    });
    const saved = await tx.logoDesign.upsert({
      where: { orderId: order.id },
      create: {
        orderId: order.id,
        customerEmail,
        config: input.config,
        status: "PAID",
      },
      update: {
        config: input.config,
        status: "PAID",
        version: { increment: 1 },
      },
      select: { id: true, version: true },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: viewer.id,
        action: LOGO_REPLACED,
        detail: {
          orderId: order.id,
          version: saved.version,
          before: order.design?.config ?? null,
          after: input.config,
        },
      },
    });
    return saved;
  });
  await requestLogoFiles(order.id, design);
}
