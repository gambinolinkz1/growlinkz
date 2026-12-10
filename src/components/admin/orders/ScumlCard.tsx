import { formatLagos } from "@/lib/lagos-time";
import type { AdminOrder } from "@/server/services/order-admin";

import { Card, Facts } from "./Card";
import { ScumlOverrideForm } from "./ScumlOverrideForm";

const DECISION_LABEL = {
  REQUIRED: "Required",
  MAY_BE_REQUIRED: "May be required",
  NOT_REQUIRED: "Not required",
} as const;

export function ScumlCard({
  order,
  categories,
}: {
  order: AdminOrder;
  categories: { id: string; name: string }[];
}) {
  const check = order.nameCheck;
  return (
    <Card title="SCUML">
      <Facts
        rows={[
          [
            "Rules match (guidance)",
            order.scumlCategory
              ? `${order.scumlCategory.name}${check?.scumlBasedOn ? ` (“${check.scumlBasedOn}”)` : ""}`
              : "No match",
          ],
          [
            "Lawyer’s decision",
            check?.lawyerOverrideDecision
              ? [
                  DECISION_LABEL[check.lawyerOverrideDecision],
                  check.lawyerOverrideCategory?.name,
                  check.lawyerOverrideBy &&
                    check.lawyerOverrideAt &&
                    `by ${check.lawyerOverrideBy.name}, ${formatLagos(check.lawyerOverrideAt)}`,
                ]
                  .filter(Boolean)
                  .join(" · ")
              : "Not reviewed",
          ],
          ...(check?.lawyerOverrideNote
            ? [["Note", check.lawyerOverrideNote] as [string, string]]
            : []),
        ]}
      />
      {check ? (
        <ScumlOverrideForm
          orderId={order.id}
          categories={categories}
          current={{
            decision: check.lawyerOverrideDecision,
            categoryId: check.lawyerOverrideCategory?.id ?? null,
          }}
        />
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">
          This order has no saved name check, so there’s nothing to override.
        </p>
      )}
    </Card>
  );
}
