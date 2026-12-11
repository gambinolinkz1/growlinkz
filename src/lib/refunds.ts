import type { OrderStatus } from "@/generated/prisma/client";
import type { BundlePart } from "@/lib/bundle-split";
import { bothNamesRejected, type OrderNames } from "@/lib/order-status";

export type Refund = {
  label: string;
  /** Null when we can't tell: a bundle with no saved split. */
  refundableKobo: number | null;
  /** The real amount is lower: CAC charges come off, and we don't store them. */
  upTo: boolean;
  note: string;
};

export type RefundOrder = OrderNames & {
  status: OrderStatus;
  items: readonly (BundlePart & { parts?: BundlePart[] })[];
  /** A payment for it was confirmed. */
  paid: boolean;
  /** Files were made at least once, even if a new version is under way. */
  logoReady: boolean;
  cardReady: boolean;
};

/** CAC has said yes by the time an order gets here. */
const NAME_DONE: readonly OrderStatus[] = [
  "NAME_APPROVED",
  "REGISTRATION_FILED",
  "CERTIFICATE_READY",
  "COMPLETED",
];

function filesRefund(ready: boolean) {
  return (priceKobo: number) => ({
    refundableKobo: ready ? 0 : priceKobo,
    upTo: false,
    note: ready ? "Files are ready" : "Files aren’t ready yet",
  });
}

function registrationRefund(order: RefundOrder, priceKobo: number) {
  const approved =
    NAME_DONE.includes(order.status) ||
    order.firstNameDecision === "APPROVED" ||
    order.backupNameDecision === "APPROVED";
  if (approved) {
    return { refundableKobo: 0, upTo: false, note: "CAC approved the name" };
  }
  return bothNamesRejected(order)
    ? {
        refundableKobo: priceKobo,
        upTo: true,
        note: "Take off CAC charges already paid",
      }
    : {
        refundableKobo: 0,
        upTo: false,
        note: "Only if CAC rejects both names",
      };
}

/**
 * What our refund terms (config/order-terms) give back today for each thing
 * bought, with the bundle taken apart. Null when there is nothing to refund:
 * not paid, or refunded already. A cancelled order we were paid for counts.
 */
export function refundsFor(order: RefundOrder): Refund[] | null {
  if (!order.paid || order.status === "REFUNDED") return null;
  const rules: Record<string, (priceKobo: number) => Omit<Refund, "label">> = {
    LOGO: filesRefund(order.logoReady),
    BUSINESS_CARD: filesRefund(order.cardReady),
    STARTER: () => ({
      refundableKobo: null,
      upTo: false,
      note: "No price split was saved on this order",
    }),
  };
  return order.items
    .flatMap((item): readonly BundlePart[] => item.parts ?? [item])
    .map(({ key, label, priceKobo }) => ({
      label,
      // SCUML too: its terms are the registration's.
      ...(rules[key]?.(priceKobo) ?? registrationRefund(order, priceKobo)),
    }));
}
