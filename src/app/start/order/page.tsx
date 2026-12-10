import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LogoFonts } from "@/components/logo/LogoFonts";
import { LogoPreview } from "@/components/logo/LogoPreview";
import { OrderForm } from "@/components/order/OrderForm";
import { OrderMessage, primaryLink } from "@/components/order/OrderMessage";
import { SetupHeader } from "@/components/start/SetupHeader";
import { registerMessage, whatsappUrl } from "@/components/start/whatsapp";
import { idParam, logoQuery } from "@/lib/logo/links";
import { canOrder } from "@/lib/service-catalog";
import { absoluteUrl } from "@/lib/site-url";
import { getLogoDraft } from "@/server/services/logo-drafts";
import { getOrderDraft } from "@/server/services/orders";

export const metadata: Metadata = {
  title: "Order business registration",
  robots: { index: false },
};

async function Order({ searchParams }: PageProps<"/start/order">) {
  const { check, logo: logoParam } = await searchParams;
  const checkId = idParam(check);
  const logoId = idParam(logoParam);
  const [draft, logo] = await Promise.all([
    checkId ? getOrderDraft(checkId) : null,
    logoId ? getLogoDraft(logoId) : null,
  ]);

  if (!draft) {
    return (
      <OrderMessage title="Check your names first">
        <p className="text-ink-3">
          Tell us your first choice and a backup. It’s free, and we bring them
          here for you.
        </p>
        <Link
          href={logo ? `/start?${logoQuery({ logo: logo.id })}` : "/start"}
          className={primaryLink}
        >
          Check my names
        </Link>
      </OrderMessage>
    );
  }
  if (draft.paymentMode === "off" || !canOrder(draft.type, draft.offers)) {
    return (
      <OrderMessage title={`Register ${draft.first}`}>
        <p className="text-ink-3">
          We’re taking this kind of order on WhatsApp. Your names are already in
          the message.
        </p>
        <a
          href={whatsappUrl(
            process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
            [
              registerMessage(draft),
              ...(logo
                ? [
                    `My logo: ${absoluteUrl(`/start/logo?${logoQuery({ design: logo.id })}`)}`,
                  ]
                : []),
            ].join("\n"),
          )}
          target="_blank"
          rel="noopener noreferrer"
          className={primaryLink}
        >
          Order on WhatsApp
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </OrderMessage>
    );
  }
  return (
    <>
      {logo && <LogoFonts />}
      <OrderForm
        draft={draft}
        logoId={logo?.id ?? null}
        logoPreview={
          logo && (
            <LogoPreview
              config={logo.config}
              className="h-[150px] rounded-[14px] border border-border"
            />
          )
        }
      />
    </>
  );
}

export default function OrderPage(props: PageProps<"/start/order">) {
  return (
    <>
      <SetupHeader current={2} />
      <main id="main" className="mx-auto max-w-[1248px] px-6 py-8">
        <Suspense fallback={<p role="status">Loading your order…</p>}>
          <Order {...props} />
        </Suspense>
      </main>
    </>
  );
}
