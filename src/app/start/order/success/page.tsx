import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";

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

/** Once per request: it may ask Paystack. */
const loadConfirmation = cache(async (reference: string) =>
  reference && reference.length <= 100 ? getOrderConfirmation(reference) : null,
);

// Paystack adds ?reference= when it sends the customer back.
async function readReference(
  searchParams: PageProps<"/start/order/success">["searchParams"],
) {
  return String((await searchParams).reference ?? "");
}

/** Ticks off the name check only if the order had one. */
async function ResultHeader({
  searchParams,
}: PageProps<"/start/order/success">) {
  const order = await loadConfirmation(await readReference(searchParams));
  return <SetupHeader current={2} showDone={order?.hasRegistration ?? false} />;
}

async function Result({ searchParams }: PageProps<"/start/order/success">) {
  const reference = await readReference(searchParams);
  const order = await loadConfirmation(reference);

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
  const logo = order.logoDesign?.id;
  const retryHref = order.addOn
    ? `${tracker}/${order.addOn}`
    : order.nameCheckId
      ? `/start/order?${logoQuery({ check: order.nameCheckId, logo })}`
      : order.hasRegistration
        ? "/start"
        : order.cardId
          ? `/start/cards/order?card=${order.cardId}`
          : logo
            ? `/start/order?${logoQuery({ logo })}`
            : "/start/logo";
  const forCard = order.addOn === "cards" || order.cardId !== null;
  const saved = forCard
    ? "card"
    : order.addOn || !order.hasRegistration
      ? "logo"
      : "names";

  return (
    <PaymentConfirmation
      reference={reference}
      initialState={order.state}
      orderId={order.id}
      trackerHref={tracker}
      addOn={order.addOn}
      saved={saved}
      hasRegistration={order.hasRegistration}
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
      <Suspense fallback={<SetupHeader current={2} showDone={false} />}>
        <ResultHeader {...props} />
      </Suspense>
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <Suspense fallback={<ConfirmingCard />}>
          <Result {...props} />
        </Suspense>
      </main>
    </>
  );
}
