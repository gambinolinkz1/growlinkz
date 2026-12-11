import type { ReactNode } from "react";

import { formatLagos } from "@/lib/lagos-time";
import { formatNaira } from "@/lib/money";
import { activeName, ERASED } from "@/lib/order-status";
import { BUSINESS_TYPES } from "@/server/services/names-logic";
import type { AdminOrder } from "@/server/services/order-admin";

import { Card, Facts } from "./Card";

const DECISION = { APPROVED: "Approved", REJECTED: "Rejected" } as const;

function contactRows(order: AdminOrder): [string, ReactNode][] {
  return [
    ["Name", order.customerName],
    [
      "Email",
      <a
        key="email"
        href={`mailto:${order.customerEmail}`}
        className="text-green"
      >
        {order.customerEmail}
      </a>,
    ],
    [
      "Phone",
      <a key="phone" href={`tel:${order.customerPhone}`} className="text-green">
        {order.customerPhone}
      </a>,
    ],
  ];
}

export function CustomerCard({ order }: { order: AdminOrder }) {
  return (
    <Card title="Customer">
      <Facts
        rows={[
          ...(order.customerEmail === ERASED
            ? [
                ["Contact", "Erased: not paid within 30 days"] as [
                  string,
                  string,
                ],
              ]
            : contactRows(order)),
          ...(order.businessType
            ? [
                ["Business type", BUSINESS_TYPES[order.businessType]] as [
                  string,
                  string,
                ],
              ]
            : []),
          ...(order.description
            ? [["What they do", order.description] as [string, string]]
            : []),
        ]}
      />
    </Card>
  );
}

export function NamesCard({ order }: { order: AdminOrder }) {
  const filing = activeName(order);
  const label = (name: string, decision: keyof typeof DECISION | null) =>
    [name, decision && `(${DECISION[decision]})`, name === filing && "← filing"]
      .filter(Boolean)
      .join(" ");
  return (
    <Card title="Names">
      <Facts
        rows={[
          ["First choice", label(order.firstName, order.firstNameDecision)],
          [
            "Backup",
            order.backupName
              ? label(order.backupName, order.backupNameDecision)
              : "None",
          ],
        ]}
      />
    </Card>
  );
}

export function PaymentCard({ order }: { order: AdminOrder }) {
  const payment = order.payments[0];
  return (
    <Card title="Payment">
      <Facts
        rows={[
          ...order.items.map((item): [string, string] => [
            item.label,
            formatNaira(item.priceKobo),
          ]),
          ["Total", formatNaira(order.totalKobo)],
          [
            "Paid",
            payment?.paidAt
              ? `${formatLagos(payment.paidAt)}${payment.status === "MISMATCH" ? " (amount mismatch: check Paystack)" : ""}`
              : "Not paid",
          ],
          ["Paystack reference", payment?.reference ?? "—"],
        ]}
      />
    </Card>
  );
}
