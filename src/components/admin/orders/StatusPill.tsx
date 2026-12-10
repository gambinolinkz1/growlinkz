import type { OrderStatus } from "@/generated/prisma/client";
import { ORDER_STATUS_LABELS } from "@/lib/order-status";
import { cn } from "@/lib/utils";

const TONE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "bg-chip text-muted-foreground",
  PAID: "bg-green-soft text-green-dark",
  DOCUMENTS_NEEDED: "bg-amber-soft text-amber-text",
  LAWYER_REVIEWING: "bg-blue-soft text-blue-text",
  NAME_FILED: "bg-blue-soft text-blue-text",
  NAME_APPROVED: "bg-green-soft text-green-dark",
  NAME_REJECTED: "bg-red-soft text-red-text",
  REGISTRATION_FILED: "bg-blue-soft text-blue-text",
  CERTIFICATE_READY: "bg-lime text-ink",
  COMPLETED: "bg-lime text-ink",
  REFUNDED: "bg-chip text-muted-foreground",
  CANCELLED: "bg-chip text-muted-foreground",
};

export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-block rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
        TONE[status],
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}
