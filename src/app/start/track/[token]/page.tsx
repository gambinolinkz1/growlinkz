import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";

import { SetupHeader } from "@/components/start/SetupHeader";
import { CardsCard } from "@/components/track/CardsCard";
import { CheckOnCac } from "@/components/track/CheckOnCac";
import { DocumentsCard } from "@/components/track/DocumentsCard";
import { LogoCard } from "@/components/track/LogoCard";
import { TrackerTimeline } from "@/components/track/TrackerTimeline";
import { UpdatesCard } from "@/components/track/UpdatesCard";
import { formatLagos } from "@/lib/lagos-time";
import { activeName, customerStatusLabel } from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/service-catalog";
import { getTrackedOrder } from "@/server/services/order-tracker";

export const metadata: Metadata = {
  title: "Track your order",
  // The token is the only key: keep the page out of search and referrers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const OFF_PATH: Partial<Record<string, string>> = {
  PENDING_PAYMENT:
    "We haven’t received your payment yet. If you paid, it can take a few minutes to show here.",
  REFUNDED:
    "This order was refunded. Message us on WhatsApp if you have questions.",
  CANCELLED:
    "This order was cancelled. Message us on WhatsApp if you have questions.",
};

/** Once per request: the step bar and the page both need it. */
const loadOrder = cache(getTrackedOrder);

/** Ticks off the earlier steps only if the order went through them. */
async function TrackerHeader({ params }: PageProps<"/start/track/[token]">) {
  const order = await loadOrder((await params).token);
  return <SetupHeader current={3} showDone={order?.hasRegistration ?? false} />;
}

async function Tracker({ params }: PageProps<"/start/track/[token]">) {
  const { token } = await params;
  const order = await loadOrder(token);
  if (!order) notFound();
  const number = formatOrderNumber(order.number);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-bold text-green uppercase">
            Order {number}
            {order.paidAt && ` · Paid ${formatLagos(order.paidAt, "date")}`}
          </p>
          <h1 className="text-[34px] leading-tight font-bold break-words">
            {activeName(order)}
          </h1>
          <p className="mt-1.5 text-ink-3">
            {order.items.map((item) => item.label).join(" + ")}
            {order.lawyerName && ` · handled by ${order.lawyerName}`}
          </p>
        </div>
        <p className="rounded-full bg-white px-3.5 py-1.5 text-sm font-bold">
          {customerStatusLabel(order.status, order.items)}
        </p>
      </div>

      <div className="flex flex-wrap items-start gap-5">
        <section
          aria-labelledby="progress-heading"
          className="min-w-0 flex-[1.4_1_520px] rounded-[20px] border border-border bg-white p-6"
        >
          <h2 id="progress-heading" className="mb-4 text-xl font-bold">
            Progress
          </h2>
          {order.timeline ? (
            <TrackerTimeline steps={order.timeline} />
          ) : (
            <p className="text-ink-3">{OFF_PATH[order.status]}</p>
          )}
        </section>
        <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-4">
          <DocumentsCard order={order} orderNumber={number} />
          <LogoCard order={order} orderNumber={number} />
          <CardsCard order={order} orderNumber={number} />
          <UpdatesCard updates={order.updates} items={order.items} />
        </aside>
      </div>

      {order.hasRegistration && <CheckOnCac />}
    </>
  );
}

export default function TrackOrderPage(
  props: PageProps<"/start/track/[token]">,
) {
  return (
    <>
      <Suspense fallback={<SetupHeader current={3} showDone={false} />}>
        <TrackerHeader {...props} />
      </Suspense>
      <main
        id="main"
        className="mx-auto flex max-w-[1248px] flex-col gap-5 px-4 py-8 sm:px-6"
      >
        <Suspense fallback={<p role="status">Loading your order…</p>}>
          <Tracker {...props} />
        </Suspense>
      </main>
    </>
  );
}
