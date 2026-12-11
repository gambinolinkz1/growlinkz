import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import {
  hasRegistration,
  includesCard,
  includesLogo,
} from "@/lib/service-catalog";
import { db } from "@/server/db";
import { emitStatusChanged } from "@/server/services/order-admin-actions";
import { orderItemsSchema } from "@/server/services/order-items";

type Tx = Prisma.TransactionClient;

/** True when the files are all there was to do. A registration never is. */
async function nothingLeftToMake(
  tx: Tx,
  orderId: string,
  items: readonly { key: string }[],
) {
  if (hasRegistration(items)) return false;
  const find = { where: { orderId }, select: { status: true } } as const;
  const designs = [
    ...(includesLogo(items) ? [await tx.logoDesign.findUnique(find)] : []),
    ...(includesCard(items)
      ? [await tx.businessCardDesign.findUnique(find)]
      : []),
  ];
  return designs.every((design) => design?.status === "DELIVERED");
}

/**
 * Tells the customer new files are there, and completes a branding-only order
 * once its last files are. Call it in the transaction that marks the design
 * DELIVERED.
 */
export async function recordFilesReady(
  tx: Tx,
  orderId: string,
  message: string,
) {
  // The logo and the card are made at the same time: one must wait here and
  // then see that the other is done, or neither would complete the order.
  await tx.$queryRaw`SELECT 1 FROM "Order" WHERE "id" = ${orderId} FOR UPDATE`;
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: { items: true },
  });
  const items = orderItemsSchema.parse(order?.items);
  const completed =
    (await nothingLeftToMake(tx, orderId, items)) &&
    (
      await tx.order.updateMany({
        where: { id: orderId, status: "PAID" },
        data: { status: "COMPLETED" },
      })
    ).count === 1;
  await tx.orderUpdate.create({
    data: {
      orderId,
      ...(completed
        ? { kind: "STATUS", status: "COMPLETED" }
        : { kind: "NOTE" }),
      message:
        completed && includesLogo(items) && includesCard(items)
          ? "Your logo and business card files are ready to download."
          : message,
      public: true,
    },
  });
}

/**
 * Queues the "Files ready" email when recordFilesReady completed the order.
 * Its own step, so a retry after the files were saved still sends it, once.
 */
export async function announceFilesReady(orderId: string) {
  const update = await db.orderUpdate.findFirst({
    where: {
      orderId,
      kind: "STATUS",
      status: "COMPLETED",
      // Set by us, not by a person: theirs is already queued.
      authorUserId: null,
      emailedAt: null,
    },
    select: { id: true },
  });
  if (update) await emitStatusChanged(orderId, update.id);
}
