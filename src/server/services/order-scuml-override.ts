import "server-only";

import type { ScumlDecision } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { ValidationError } from "@/server/errors";
import type { OrderViewer } from "@/server/services/order-access-logic";
import { loadOrder } from "@/server/services/order-admin-actions";

/** The lawyer's SCUML decision, saved on the order's name check. */
export async function overrideScuml(
  viewer: OrderViewer,
  input: {
    orderId: string;
    decision: ScumlDecision;
    categoryId: string | null;
    note: string;
  },
) {
  const order = await loadOrder(viewer, input.orderId);
  if (!order.nameCheckId) {
    throw new ValidationError("This order has no name check to update.");
  }
  const category = input.categoryId
    ? await db.scumlCategory.findFirst({
        where: { id: input.categoryId, active: true },
        select: { id: true, name: true },
      })
    : null;
  if (input.decision !== "NOT_REQUIRED" && !category) {
    throw new ValidationError("Pick the SCUML category.");
  }
  const now = new Date();
  const decision = {
    lawyerOverrideDecision: input.decision,
    lawyerOverrideCategoryId:
      input.decision === "NOT_REQUIRED" ? null : (category?.id ?? null),
    lawyerOverrideNote: input.note || null,
    lawyerOverrideByUserId: viewer.id,
    lawyerOverrideAt: now,
  };
  await db.$transaction([
    db.nameCheck.update({ where: { id: order.nameCheckId }, data: decision }),
    db.orderUpdate.create({
      data: {
        orderId: order.id,
        kind: "SCUML_OVERRIDE",
        message: [
          `SCUML: ${input.decision.toLowerCase().replaceAll("_", " ")}`,
          decision.lawyerOverrideCategoryId && category ? category.name : null,
          input.note || null,
        ]
          .filter(Boolean)
          .join(" · "),
        authorUserId: viewer.id,
      },
    }),
    db.auditLog.create({
      data: {
        actorUserId: viewer.id,
        action: "scuml.override",
        detail: {
          orderId: order.id,
          nameCheckId: order.nameCheckId,
          ...decision,
          lawyerOverrideAt: now.toISOString(),
        },
      },
    }),
  ]);
}
