import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { OrderCardBuilder } from "@/components/cards/OrderCardBuilder";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { SetupHeader } from "@/components/start/SetupHeader";
import { formatOrderNumber } from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import { getOrderCardStart } from "@/server/services/card-add-on";

export const metadata: Metadata = {
  title: "Make your business card",
  // The token is the only key: keep the page out of search and referrers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function Builder({ params }: PageProps<"/start/track/[token]/cards">) {
  const { token } = await params;
  const order = await getOrderCardStart(token);
  // Unpaid, refunded or already chosen: the tracker says what's going on,
  // and shows "not found" for a bad link.
  if (!order || order.final) redirect(trackerPath(token));
  return (
    <>
      <Link
        href={trackerPath(token)}
        className="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
      >
        ← Order {formatOrderNumber(order.number)}
      </Link>
      <OrderCardBuilder token={token} order={order} />
    </>
  );
}

export default function OrderCardsPage(
  props: PageProps<"/start/track/[token]/cards">,
) {
  return (
    <>
      <LogoFonts />
      <SetupHeader current={5} showDone={false} />
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <Suspense fallback={<p role="status">Opening the card builder…</p>}>
          <Builder {...props} />
        </Suspense>
      </main>
    </>
  );
}
