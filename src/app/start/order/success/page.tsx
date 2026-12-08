import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { OrderMessage, primaryLink } from "@/components/order/OrderMessage";
import { RefreshUntilPaid } from "@/components/order/RefreshUntilPaid";
import { SetupHeader } from "@/components/start/SetupHeader";
import { formatOrderNumber } from "@/lib/service-catalog";
import { getOrderByReference } from "@/server/services/orders";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

async function Result({ searchParams }: PageProps<"/start/order/success">) {
  // Paystack adds ?reference= when it sends the customer back.
  const { reference } = await searchParams;
  const order =
    typeof reference === "string" && reference.length <= 100
      ? await getOrderByReference(reference)
      : null;

  if (!order) {
    return (
      <OrderMessage title="We can’t find that order">
        <p className="text-ink-3">
          If you paid, your receipt email has the link to your order.
        </p>
        <Link href="/start" className={primaryLink}>
          Back to business setup
        </Link>
      </OrderMessage>
    );
  }

  const number = formatOrderNumber(order.number);
  // Only the signed webhook marks a payment PAID; coming back here doesn't.
  if (order.paymentStatus === "PAID") {
    return (
      <OrderMessage title="Payment received. Thank you!">
        <p className="text-ink-3">
          Your order number is <strong className="text-ink">{number}</strong>.
          We’re emailing your receipt, and we’ll contact you about the documents
          we need.
        </p>
        <Link href={`/start/orders/${order.id}`} className={primaryLink}>
          Track your order
        </Link>
      </OrderMessage>
    );
  }
  if (order.paymentStatus === "MISMATCH") {
    return (
      <OrderMessage title="We’re checking your payment">
        <p className="text-ink-3">
          The amount we received doesn’t match order {number}. Please don’t pay
          again. Our team will look into it and contact you.
        </p>
      </OrderMessage>
    );
  }
  return (
    <OrderMessage title="Confirming your payment…">
      <p className="text-ink-3">
        Order <strong className="text-ink">{number}</strong>
      </p>
      <RefreshUntilPaid />
      {order.nameCheckId && (
        <Link
          href={`/start/order?check=${order.nameCheckId}`}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
        >
          I didn’t pay. Go back to my order
        </Link>
      )}
    </OrderMessage>
  );
}

export default function OrderSuccessPage(
  props: PageProps<"/start/order/success">,
) {
  return (
    <>
      <SetupHeader current={2} />
      <main id="main" className="mx-auto max-w-[1248px] px-6 py-8">
        <Suspense fallback={<p role="status">Loading your order…</p>}>
          <Result {...props} />
        </Suspense>
      </main>
    </>
  );
}
