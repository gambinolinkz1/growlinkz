import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { ConfirmingCard } from "@/components/order/ConfirmationCard";
import { OrderMessage, primaryLink } from "@/components/order/OrderMessage";
import { PaymentConfirmation } from "@/components/order/PaymentConfirmation";
import { SetupHeader } from "@/components/start/SetupHeader";
import { formatOrderNumber } from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import { logoQuery } from "@/lib/logo/links";
import { getOrderConfirmation } from "@/server/services/orders";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

async function Result({ searchParams }: PageProps<"/start/order/success">) {
  // Paystack adds ?reference= when it sends the customer back.
  const params = await searchParams;
  const reference = String(params.reference ?? "");
  const order =
    reference && reference.length <= 100
      ? await getOrderConfirmation(reference)
      : null;

  if (!order) {
    return (
      <OrderMessage title="We can’t find that order">
        <p className="text-ink-3">
          If you paid, your receipt email has the link to track your order. Lost
          it?{" "}
          <Link href="/start/track" className="font-semibold text-green">
            Find your order
          </Link>
          .
        </p>
        <Link href="/start" className={primaryLink}>
          Back to business setup
        </Link>
      </OrderMessage>
    );
  }

  const tracker = trackerPath(order.trackingToken);
  // Work has started (or it was refunded), or they added a logo or cards to
  // an order they already had: the order page has the news.
  if (order.state === "paid" && (order.status !== "PAID" || order.addOn)) {
    redirect(tracker);
  }
  const retryHref = order.addOn
    ? `${tracker}/${order.addOn}`
    : order.brandingOnly
      ? `/start/cards${order.cardId ? `/order?card=${order.cardId}` : ""}`
      : order.nameCheckId
        ? `/start/order?${logoQuery({
            check: order.nameCheckId,
            logo: order.logoDesign?.id,
          })}`
        : "/start";

  return (
    <PaymentConfirmation
      reference={reference}
      initialState={order.state}
      orderId={order.id}
      trackerHref={tracker}
      addOn={order.addOn}
      brandingOnly={order.brandingOnly}
      number={formatOrderNumber(order.number)}
      totalKobo={order.amountKobo}
      retryHref={retryHref}
    />
  );
}

export default function OrderSuccessPage(
  props: PageProps<"/start/order/success">,
) {
  return (
    <>
      <SetupHeader current={2} />
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <Suspense fallback={<ConfirmingCard />}>
          <Result {...props} />
        </Suspense>
      </main>
    </>
  );
}
