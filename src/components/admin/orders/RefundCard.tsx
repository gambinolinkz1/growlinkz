import type { ReactNode } from "react";

import { formatNaira } from "@/lib/money";
import type { Refund } from "@/lib/refunds";

import { Card, Facts } from "./Card";

function amount({ refundableKobo, upTo }: Refund) {
  if (refundableKobo === null) return "Work out by hand";
  return `${upTo ? "Up to " : ""}${formatNaira(refundableKobo)}`;
}

/** What our terms give back today. Refunds themselves are made in Paystack. */
export function RefundCard({ refunds }: { refunds: Refund[] }) {
  return (
    <Card title="Refundable now">
      <Facts
        rows={refunds.map((refund): [string, ReactNode] => [
          refund.label,
          <span key="amount" className="flex flex-col">
            {amount(refund)}
            <span className="text-[13px] font-normal text-muted-foreground">
              {refund.note}
            </span>
          </span>,
        ])}
      />
      <p className="mt-2 text-[13px] text-muted-foreground">
        By our refund terms. If we can’t deliver an item, refund it in full.
      </p>
    </Card>
  );
}
