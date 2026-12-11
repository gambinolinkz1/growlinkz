import "server-only";

import { startingCard, type CardConfig } from "@/lib/cards/config";
import { brandName, logoConfigSchema } from "@/lib/logo/config";
import { activeName } from "@/lib/order-status";
import { db } from "@/server/db";
import { NotFoundError, ValidationError } from "@/server/errors";
import {
  canEditOrderCard,
  canExportCard,
  designOrdersWhere,
} from "@/server/services/card-access-logic";
import { requestCardFiles } from "@/server/services/card-add-on";
import {
  findOrderCard,
  listCardStatuses,
  withOrderLogo,
} from "@/server/services/card-store";
import type { OrderViewer } from "@/server/services/order-access-logic";
import { orderItemsSchema } from "@/server/services/order-items";

export const CARD_REPLACED = "card.replaced";

/** No contact details from the order, payments, notes or documents. */
const FIELDS = {
  id: true,
  number: true,
  status: true,
  items: true,
  firstName: true,
  backupName: true,
  firstNameDecision: true,
  backupNameDecision: true,
  createdAt: true,
} as const;

/** Paid orders with a logo or cards, newest first; none for other roles. */
export async function listDesignOrders(viewer: OrderViewer) {
  const where = designOrdersWhere(viewer);
  if (!where) return [];
  const orders = await db.order.findMany({
    where,
    select: { ...FIELDS, logoDesign: { select: { status: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  const cards = await listCardStatuses(orders.map(({ id }) => id));
  return orders.map(({ logoDesign, ...order }) => ({
    ...order,
    items: orderItemsSchema.parse(order.items),
    logoStatus: logoDesign?.status ?? null,
    cardStatus: cards.get(order.id) ?? null,
  }));
}
export type DesignOrder = Awaited<ReturnType<typeof listDesignOrders>>[number];

/** The card of one order. Anything the viewer may not edit is "not found". */
export async function getOrderCard(viewer: OrderViewer, orderId: string) {
  const found = await db.order.findUnique({
    where: { id: orderId },
    select: { ...FIELDS, logoDesign: { select: { config: true } } },
  });
  const order = found && {
    ...found,
    items: orderItemsSchema.parse(found.items),
  };
  if (!order || !canEditOrderCard(viewer, order)) throw new NotFoundError();
  const card = await findOrderCard(order.id);
  // Only a logo that is paid for may go on the card.
  const logo = canExportCard(order, "logo")
    ? (logoConfigSchema.safeParse(order.logoDesign?.config).data ?? null)
    : null;
  return {
    id: order.id,
    number: order.number,
    businessName: activeName(order),
    logo,
    card: card && {
      status: card.status,
      version: card.version,
      updatedAt: card.updatedAt,
      config: card.config,
    },
    /** The editor opens with this: the card in the order's current logo. */
    start:
      (card?.config && withOrderLogo(card.config, logo)) ??
      startingCard(logo, brandName(activeName(order))),
  };
}
export type OrderCard = Awaited<ReturnType<typeof getOrderCard>>;

/** Saves the OWNER's or DESIGNER's version and replaces the files. */
export async function replaceOrderCard(
  viewer: OrderViewer,
  input: { orderId: string; config: CardConfig },
) {
  const order = await getOrderCard(viewer, input.orderId);
  const config = withOrderLogo(input.config, order.logo);
  if (!config) {
    throw new ValidationError(
      "This order has no paid logo. Use the business name instead.",
    );
  }
  const design = await db.$transaction(async (tx) => {
    const { customerEmail } = await tx.order.findUniqueOrThrow({
      where: { id: order.id },
      select: { customerEmail: true },
    });
    const saved = await tx.businessCardDesign.upsert({
      where: { orderId: order.id },
      create: { orderId: order.id, customerEmail, config, status: "PAID" },
      update: { config, status: "PAID", version: { increment: 1 } },
      select: { id: true, version: true },
    });
    await tx.auditLog.create({
      data: {
        actorUserId: viewer.id,
        action: CARD_REPLACED,
        detail: {
          orderId: order.id,
          version: saved.version,
          before: order.card?.config ?? null,
          after: config,
        },
      },
    });
    return saved;
  });
  await requestCardFiles(order.id, design);
}
