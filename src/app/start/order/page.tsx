import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { LogoFonts } from "@/components/logo/LogoFonts";
import { LogoPreview } from "@/components/logo/LogoPreview";
import { LogoOrderForm } from "@/components/order/LogoOrderForm";
import { OrderForm } from "@/components/order/OrderForm";
import { OrderMessage, primaryLink } from "@/components/order/OrderMessage";
import { SetupHeader } from "@/components/start/SetupHeader";
import { registerMessage, whatsappUrl } from "@/components/start/whatsapp";
import { idParam, logoQuery } from "@/lib/logo/links";
import { canOrder } from "@/lib/service-catalog";
import { absoluteUrl } from "@/lib/site-url";
import { getLogoDraft } from "@/server/services/logo-drafts";
import { getBrandingSale, getOrderDraft } from "@/server/services/orders";

export const metadata: Metadata = {
  title: "Order and pay",
  robots: { index: false },
};

type LogoDraft = NonNullable<Awaited<ReturnType<typeof getLogoDraft>>>;

const logoLink = (logo: LogoDraft) =>
  `My logo: ${absoluteUrl(`/start/logo?${logoQuery({ design: logo.id })}`)}`;

function Preview({ logo }: { logo: LogoDraft }) {
  return (
    <>
      <LogoFonts />
      <LogoPreview
        config={logo.config}
        className="h-[150px] rounded-[14px] border border-border"
      />
    </>
  );
}

/** A logo without a name check: ordered on its own, nothing to register. */
async function LogoOrder({ logo }: { logo: LogoDraft }) {
  const { offers, paymentMode } = await getBrandingSale();
  const whatsappHref = whatsappUrl(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    [
      `Hi Growlinkz, I'd like to order a logo for ${logo.config.name}.`,
      logoLink(logo),
    ].join("\n"),
  );
  if (paymentMode === "off" || !offers.some(({ key }) => key === "LOGO")) {
    return (
      <OrderMessage title="Order your logo">
        <p className="text-ink-3">
          We’re taking logo orders on WhatsApp for now. The link to your logo is
          already in the message.
        </p>
        <a
          href={whatsappHref}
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
    <LogoOrderForm
      logo={{ id: logo.id, name: logo.config.name }}
      preview={<Preview logo={logo} />}
      offers={offers}
      testMode={paymentMode === "test"}
      whatsappHref={whatsappHref}
    />
  );
}

/** Ticks off the name check only when the order comes from one. */
async function OrderHeader({ searchParams }: PageProps<"/start/order">) {
  const { check } = await searchParams;
  return <SetupHeader current={2} showDone={idParam(check) !== null} />;
}

async function Order({ searchParams }: PageProps<"/start/order">) {
  const { check, logo: logoParam } = await searchParams;
  const checkId = idParam(check);
  const logoId = idParam(logoParam);
  const [draft, logo] = await Promise.all([
    checkId ? getOrderDraft(checkId) : null,
    logoId ? getLogoDraft(logoId) : null,
  ]);

  if (!checkId && logo) return <LogoOrder logo={logo} />;
  if (!checkId && logoParam !== undefined) {
    return (
      <OrderMessage title="We can’t find that logo">
        <p className="text-ink-3">
          It may have been ordered already. You can design a new one free.
        </p>
        <Link href="/start/logo" className={primaryLink}>
          Design your logo
        </Link>
      </OrderMessage>
    );
  }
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
            [registerMessage(draft), ...(logo ? [logoLink(logo)] : [])].join(
              "\n",
            ),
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
    <OrderForm
      draft={draft}
      logoId={logo?.id ?? null}
      logoPreview={logo && <Preview logo={logo} />}
    />
  );
}

export default function OrderPage(props: PageProps<"/start/order">) {
  return (
    <>
      <Suspense fallback={<SetupHeader current={2} showDone={false} />}>
        <OrderHeader {...props} />
      </Suspense>
      <main id="main" className="mx-auto max-w-[1248px] px-6 py-8">
        <Suspense fallback={<p role="status">Loading your order…</p>}>
          <Order {...props} />
        </Suspense>
      </main>
    </>
  );
}
