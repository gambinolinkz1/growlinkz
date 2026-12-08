import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { OrderMessage } from "@/components/order/OrderMessage";
import { SetupHeader } from "@/components/start/SetupHeader";
import type { OrderStatus } from "@/generated/prisma/client";
import { formatNaira } from "@/lib/money";
import { formatOrderNumber } from "@/lib/service-catalog";
import { orderItemsSchema } from "@/server/services/order-email-logic";
import { getPublicOrder } from "@/server/services/orders";

export const metadata: Metadata = {
  title: "Track your order",
  robots: { index: false },
};

const STATUS_TEXT: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Waiting for payment",
  PAID: "Paid. We’ll contact you to get started",
  IN_PROGRESS: "In progress",
  NAME_APPROVED: "Name approved by CAC",
  NAME_REJECTED: "Name rejected by CAC. We’ll contact you",
  FILED: "Filed",
  COMPLETED: "Completed",
  REFUNDED: "Refunded",
  CANCELLED: "Cancelled",
};

async function OrderStatusCard({
  params,
}: PageProps<"/start/orders/[orderId]">) {
  const { orderId } = await params;
  const order = await getPublicOrder(orderId);
  if (!order) notFound();

  return (
    <OrderMessage title={`Order ${formatOrderNumber(order.number)}`}>
      <p className="rounded-full bg-green-soft px-3.5 py-1.5 text-sm font-bold text-green-dark">
        {STATUS_TEXT[order.status]}
      </p>
      <dl className="w-full text-sm">
        {[
          ["First choice", order.firstName],
          ["Backup name", order.backupName],
          ...orderItemsSchema
            .parse(order.items)
            .map((item) => [item.label, formatNaira(item.priceKobo)]),
          ["Total", formatNaira(order.totalKobo)],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-4 border-b border-border py-2"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">
        Step-by-step tracking is coming to this page. Keep the link private:
        anyone who has it can see this order.
      </p>
    </OrderMessage>
  );
}

export default function TrackOrderPage(
  props: PageProps<"/start/orders/[orderId]">,
) {
  return (
    <>
      <SetupHeader current={3} />
      <main id="main" className="mx-auto max-w-[1248px] px-6 py-8">
        <Suspense fallback={<p role="status">Loading your order…</p>}>
          <OrderStatusCard {...props} />
        </Suspense>
      </main>
    </>
  );
}
