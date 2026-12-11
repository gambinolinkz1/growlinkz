import "server-only";

import * as Sentry from "@sentry/nextjs";

import type { Prisma } from "@/generated/prisma/client";
import { ERASED } from "@/lib/order-status";
import { db } from "@/server/db";

const KEEP_DAYS = 30;

export function keptSince(now: Date) {
  return new Date(now.getTime() - KEEP_DAYS * 86_400_000);
}

/**
 * No money ever arrived. A MISMATCH leaves the order waiting for payment, but
 * the customer did pay something, so a person still has to reach them.
 */
export const NEVER_PAID = {
  status: "PENDING_PAYMENT",
  payments: { none: { status: { in: ["PAID", "MISMATCH"] } } },
} satisfies Prisma.OrderWhereInput;

/**
 * Erases who the customer was on orders still unpaid 30 days after they were
 * made, and cancels them. The row stays for reporting: items, totals, dates
 * and the business names.
 */
export async function eraseUnpaidOrders(now: Date) {
  const counts = await db.$transaction(async (tx) => {
    // One statement, so a payment arriving now either wins or finds the order
    // cancelled, which alerts us (recordCharge).
    const erased = await tx.order.updateManyAndReturn({
      where: { ...NEVER_PAID, createdAt: { lt: keptSince(now) } },
      data: {
        status: "CANCELLED",
        customerName: ERASED,
        customerEmail: ERASED,
        customerPhone: ERASED,
        // Free text: people put phone numbers in it.
        description: "",
      },
      select: { id: true },
    });
    const orderId = { in: erased.map(({ id }) => id) };
    // Cards are full of contact details; a logo only has the email beside it.
    const cards = await tx.businessCardDesign.deleteMany({
      where: { orderId },
    });
    await tx.logoDesign.updateMany({
      where: { orderId },
      data: { customerEmail: null },
    });
    await tx.orderUpdate.createMany({
      data: erased.map(({ id }) => ({
        orderId: id,
        kind: "STATUS" as const,
        status: "CANCELLED" as const,
        message: `Not paid within ${KEEP_DAYS} days. Contact details erased.`,
        public: false,
      })),
    });
    // A name check is shared by every order made from it. The lawyer needs
    // its description while any of those is paid or could still be.
    const nameChecks = await tx.nameCheck.updateMany({
      where: {
        description: { not: "" },
        orders: { some: {}, every: { customerEmail: ERASED } },
      },
      data: { description: "" },
    });
    return {
      orders: erased.length,
      cards: cards.count,
      nameChecks: nameChecks.count,
    };
  });
  Sentry.addBreadcrumb({
    category: "retention",
    message: "Erased unpaid orders",
    level: "info",
    data: counts,
  });
  return counts;
}
