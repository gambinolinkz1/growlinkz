import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { LogoFonts } from "@/components/logo/LogoFonts";
import { OrderLogoBuilder } from "@/components/logo/OrderLogoBuilder";
import { SetupHeader } from "@/components/start/SetupHeader";
import { formatOrderNumber } from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import { getOrderLogoStart } from "@/server/services/logo-orders";

export const metadata: Metadata = {
  title: "Design your logo",
  // The token is the only key: keep the page out of search and referrers.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

async function Builder({ params }: PageProps<"/start/track/[token]/logo">) {
  const { token } = await params;
  const order = await getOrderLogoStart(token);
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
      <OrderLogoBuilder token={token} order={order} />
    </>
  );
}

export default function OrderLogoPage(
  props: PageProps<"/start/track/[token]/logo">,
) {
  return (
    <>
      <LogoFonts />
      <SetupHeader current={4} />
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <Suspense fallback={<p role="status">Opening the logo builder…</p>}>
          <Builder {...props} />
        </Suspense>
      </main>
    </>
  );
}
