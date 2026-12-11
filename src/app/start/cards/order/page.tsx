import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { CardOrderForm } from "@/components/cards/CardOrderForm";
import { CardSides } from "@/components/cards/CardPreview";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { OrderMessage, primaryLink } from "@/components/order/OrderMessage";
import { SetupHeader } from "@/components/start/SetupHeader";
import { whatsappUrl } from "@/components/start/whatsapp";
import { idParam } from "@/lib/logo/links";
import { absoluteUrl } from "@/lib/site-url";
import { getCardOrderDraft } from "@/server/services/card-orders";
import { cardQr } from "@/server/services/card-render";

export const metadata: Metadata = {
  title: "Order your business card",
  robots: { index: false },
  referrer: "same-origin",
};

async function Order({ searchParams }: PageProps<"/start/cards/order">) {
  const id = idParam((await searchParams).card);
  const draft = id ? await getCardOrderDraft(id) : null;
  if (!draft) {
    return (
      <OrderMessage title="Make your card first">
        <p className="text-ink-3">
          Add your details and pick a design. It’s free to try.
        </p>
        <Link href="/start/cards" className={primaryLink}>
          Make my card
        </Link>
      </OrderMessage>
    );
  }
  if (draft.paymentMode === "off" || !draft.priced.ok) {
    return (
      <OrderMessage title="Order your business card">
        <p className="text-ink-3">
          We’re taking card orders on WhatsApp for now. A link to your card is
          already in the message.
        </p>
        <a
          href={whatsappUrl(
            process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
            `Hi Growlinkz, I'd like the files for this business card: ${absoluteUrl(`/start/cards?card=${draft.id}`)}`,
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
      <LogoFonts />
      <CardOrderForm
        draft={draft}
        preview={
          <CardSides config={draft.config} code={cardQr(draft.config)} />
        }
      />
    </>
  );
}

export default function CardOrderPage(props: PageProps<"/start/cards/order">) {
  return (
    <>
      <SetupHeader current={5} showDone={false} />
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <Suspense fallback={<p role="status">Loading your card…</p>}>
          <Order {...props} />
        </Suspense>
      </main>
    </>
  );
}
