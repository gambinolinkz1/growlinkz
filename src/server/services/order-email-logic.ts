import { termsFor } from "@/config/order-terms";
import type { Order, PrismaClient } from "@/generated/prisma/client";
import { escapeHtml } from "@/lib/escape-html";
import { formatNaira } from "@/lib/money";
import { formatOrderNumber, hasRegistration } from "@/lib/service-catalog";
import type { Email } from "@/server/integrations/resend/send-email";

import { BUSINESS_TYPES } from "./names-logic";
import { addOnSchema, orderItemsSchema } from "./order-items";

export { orderItemsSchema };

export type Content = Pick<Email, "subject" | "text" | "html">;
export type Row = [label: string, value: string];

export function render(
  subject: string,
  intro: string,
  rows: Row[],
  outro: string[],
) {
  const text = [
    intro,
    "",
    ...rows.map(([label, value]) => `${label}: ${value}`),
    "",
    ...outro,
  ].join("\n");
  const html = [
    `<p>${escapeHtml(intro)}</p>`,
    `<table cellpadding="4">`,
    ...rows.map(
      ([label, value]) =>
        `<tr><td><strong>${escapeHtml(label)}</strong></td><td>${escapeHtml(value)}</td></tr>`,
    ),
    "</table>",
    ...outro.map((line) => `<p>${escapeHtml(line)}</p>`),
  ].join("\n");
  return { subject, text, html };
}

function orderRows(order: Order): Row[] {
  const items = orderItemsSchema.parse(order.items);
  const names: Row[] = hasRegistration(items)
    ? [
        ["First choice", order.firstName],
        ...(order.backupName
          ? [["Backup name", order.backupName] satisfies Row]
          : []),
        ...(order.businessType
          ? [
              [
                "Business type",
                BUSINESS_TYPES[order.businessType],
              ] satisfies Row,
            ]
          : []),
      ]
    : [["Business name", order.firstName]];
  return [
    ...names,
    ...items.map((item): Row => [item.label, formatNaira(item.priceKobo)]),
    ["Total paid", formatNaira(order.totalKobo)],
  ];
}

function refundPolicies(items: readonly { key: string }[]) {
  const terms = termsFor(items);
  return terms.map(({ title, refundPolicy }) =>
    terms.length > 1
      ? `Refund policy (${title}): ${refundPolicy}`
      : `Refund policy: ${refundPolicy}`,
  );
}

export function buildReceipt(order: Order, trackerUrl: string): Content {
  const number = formatOrderNumber(order.number);
  const items = orderItemsSchema.parse(order.items);
  return render(
    `Receipt for order ${number}`,
    `Hi ${order.customerName}, thanks for your payment. Your order number is ${number}.`,
    orderRows(order),
    [
      `Track your order: ${trackerUrl}`,
      "Keep this link private: anyone who has it can see your order.",
      hasRegistration(items)
        ? "We’ll contact you about the documents we need."
        : "Your files will be on that page. We’ll email you when they’re ready.",
      ...refundPolicies(items),
    ],
  );
}

export function buildOwnerNotice(order: Order): Content {
  const number = formatOrderNumber(order.number);
  return render(
    `New paid order ${number}: ${formatNaira(order.totalKobo)}`,
    `${order.customerName} just paid for order ${number}.`,
    [
      ["Email", order.customerEmail],
      ["Phone", order.customerPhone],
      ...(order.description
        ? [["What they do", order.description] satisfies Row]
        : []),
      ...orderRows(order),
    ],
    [],
  );
}

type AddOnPayment = {
  amountKobo: number;
  addOn: unknown;
  order: Order;
};

/** For a service added to an order that was already paid. */
export function buildAddOnEmail(
  payment: AddOnPayment,
  kind: "receipt" | "owner",
  trackerUrl: string,
): Content {
  const { order } = payment;
  const number = formatOrderNumber(order.number);
  const { items } = addOnSchema.parse(payment.addOn);
  const rows: Row[] = [
    ...items.map((item): Row => [item.label, formatNaira(item.priceKobo)]),
    ["Paid now", formatNaira(payment.amountKobo)],
  ];
  return kind === "receipt"
    ? render(
        `Receipt: added to order ${number}`,
        `Hi ${order.customerName}, thanks for your payment. We’ve added this to order ${number}.`,
        rows,
        [
          `Track your order: ${trackerUrl}`,
          "Keep this link private: anyone who has it can see your order.",
          ...refundPolicies(items),
        ],
      )
    : render(
        `Added to order ${number}: ${formatNaira(payment.amountKobo)}`,
        `${order.customerName} just added to order ${number}.`,
        [
          ["Email", order.customerEmail],
          ["Phone", order.customerPhone],
          ...rows,
        ],
        [],
      );
}

export type OrderEmailDeps = {
  db: { order: Pick<PrismaClient["order"], "findUnique" | "update"> };
  now: () => Date;
  from: string;
  ownerEmails: string[];
  /** The customer's tracker, from the order's tracking token. */
  trackerUrl: (token: string) => string;
  send: (email: Email) => Promise<unknown>;
};

/** Sends one of the two emails once; a repeat after success does nothing. */
export async function sendOrderEmail(
  deps: OrderEmailDeps,
  orderId: string,
  kind: "receipt" | "owner",
): Promise<"sent" | "already-sent" | "missing"> {
  const order = await deps.db.order.findUnique({ where: { id: orderId } });
  if (!order) return "missing";
  const sentField = kind === "receipt" ? "receiptSentAt" : "ownerNotifiedAt";
  if (order[sentField]) return "already-sent";

  const to = kind === "receipt" ? [order.customerEmail] : deps.ownerEmails;
  if (to.length === 0) throw new Error("OWNER_EMAILS is not set");
  await deps.send({
    from: deps.from,
    to,
    ...(kind === "receipt"
      ? buildReceipt(order, deps.trackerUrl(order.trackingToken))
      : buildOwnerNotice(order)),
    idempotencyKey: `order-${kind}/${order.id}`,
  });
  await deps.db.order.update({
    where: { id: order.id },
    data: { [sentField]: deps.now() },
  });
  return "sent";
}
