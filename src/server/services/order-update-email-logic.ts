import type {
  Order,
  OrderUpdate,
  PrismaClient,
} from "@/generated/prisma/client";
import { customerStatusLabel } from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/service-catalog";
import type { Email } from "@/server/integrations/resend/send-email";

import { render, type Content } from "./order-email-logic";
import { orderItemsSchema } from "./order-items";

const KEEP_PRIVATE =
  "Keep this link private: anyone who has it can see your order.";

/** Only a public update is ever passed in: internal notes never get here. */
export function buildStatusEmail(
  order: Pick<Order, "number" | "customerName" | "items">,
  update: Pick<OrderUpdate, "status" | "message">,
  trackerUrl: string,
): Content {
  const number = formatOrderNumber(order.number);
  const label = update.status
    ? customerStatusLabel(update.status, orderItemsSchema.parse(order.items))
    : "Update";
  return render(
    `Order ${number}: ${label}`,
    `Hi ${order.customerName}, there’s news on your order ${number}.`,
    [["Status", label]],
    [
      ...(update.message ? [update.message] : []),
      `See every step: ${trackerUrl}`,
      KEEP_PRIVATE,
    ],
  );
}

export function buildTrackerLinkEmail(
  order: Pick<Order, "number" | "customerName">,
  trackerUrl: string,
): Content {
  const number = formatOrderNumber(order.number);
  return render(
    `Your tracking link for order ${number}`,
    `Hi ${order.customerName}, here is the link to track order ${number}.`,
    [],
    [
      trackerUrl,
      KEEP_PRIVATE,
      "If you didn’t ask for this, you can ignore this email.",
    ],
  );
}

export type UpdateEmailDeps = {
  db: {
    orderUpdate: Pick<PrismaClient["orderUpdate"], "findUnique" | "update">;
    order: Pick<PrismaClient["order"], "findUnique">;
  };
  now: () => Date;
  from: string;
  trackerUrl: (token: string) => string;
  send: (email: Email) => Promise<unknown>;
};

/**
 * Emails the customer about one status change, once. A non-public update is
 * refused here as well as upstream, so an internal note can never be sent.
 */
export async function sendStatusEmail(
  deps: UpdateEmailDeps,
  updateId: string,
): Promise<"sent" | "already-sent" | "not-public" | "missing"> {
  const update = await deps.db.orderUpdate.findUnique({
    where: { id: updateId },
    include: { order: true },
  });
  if (!update) return "missing";
  if (!update.public) return "not-public";
  if (update.emailedAt) return "already-sent";

  await deps.send({
    from: deps.from,
    to: [update.order.customerEmail],
    ...buildStatusEmail(
      update.order,
      update,
      deps.trackerUrl(update.order.trackingToken),
    ),
    idempotencyKey: `order-status/${update.id}`,
  });
  await deps.db.orderUpdate.update({
    where: { id: update.id },
    data: { emailedAt: deps.now() },
  });
  return "sent";
}

/** "Find my order": always to the address on the order, never another. */
export async function sendTrackerLinkEmail(
  deps: UpdateEmailDeps,
  orderId: string,
  requestKey: string,
): Promise<"sent" | "missing"> {
  const order = await deps.db.order.findUnique({ where: { id: orderId } });
  if (!order) return "missing";
  await deps.send({
    from: deps.from,
    to: [order.customerEmail],
    ...buildTrackerLinkEmail(order, deps.trackerUrl(order.trackingToken)),
    idempotencyKey: `tracker-link/${requestKey}`,
  });
  return "sent";
}
