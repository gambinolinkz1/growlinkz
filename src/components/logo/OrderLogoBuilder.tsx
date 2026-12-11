"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addLogo } from "@/app/_actions/logo";
import { TermsBox } from "@/components/order/TermsBox";
import { whatsappUrl } from "@/components/start/whatsapp";
import { LOGO_TERMS } from "@/config/order-terms";
import type { LogoConfig } from "@/lib/logo/config";
import { formatNaira } from "@/lib/money";
import { formatOrderNumber } from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import type { OrderLogoStart } from "@/server/services/logo-orders";

import { ActionBar, limeButton, LOGO_KIT } from "./ActionBar";
import { LogoBuilder } from "./LogoBuilder";

const TERMS = [LOGO_TERMS];

/** Opened from the tracker: uses a logo already bought, or sells one. */
export function OrderLogoBuilder({
  token,
  order,
}: {
  token: string;
  order: OrderLogoStart;
}) {
  const router = useRouter();
  const [accepted, setAccepted] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [sending, startSending] = useTransition();
  const [leaving, setLeaving] = useState(false);
  const { included, offer } = order;
  const number = formatOrderNumber(order.number);

  function add(config: LogoConfig) {
    startSending(async () => {
      const result = await addLogo({
        token,
        config,
        shownPriceKobo: offer?.priceKobo ?? null,
        acceptedTerms: accepted,
      });
      if (!result.ok) {
        setMessage(result.message);
        // The price may have changed since the page loaded.
        router.refresh();
        return;
      }
      setMessage(null);
      setLeaving(true);
      if (result.data.status === "pay") window.location.assign(result.data.url);
      else router.push(trackerPath(token));
    });
  }

  const busy = sending || leaving;
  return (
    <LogoBuilder start={order}>
      {(logo) => {
        if (included) {
          return (
            <ActionBar
              title="Your order includes this logo"
              text="We’ll make your files as soon as you choose it. You can’t change it here afterwards, so check the spelling."
              message={message}
            >
              <button
                type="button"
                disabled={!logo || busy}
                onClick={() => logo && add(logo)}
                className={limeButton}
              >
                {busy ? "Saving…" : "Use this logo"}
              </button>
            </ActionBar>
          );
        }
        if (!offer) {
          return (
            <ActionBar
              title={`Add a logo to order ${number}`}
              text="We’re taking logo orders on WhatsApp for now."
              message={message}
            >
              <a
                href={whatsappUrl(
                  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
                  `Hi Growlinkz, I'd like to add a logo to my order ${number}.`,
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={limeButton}
              >
                Order on WhatsApp
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </ActionBar>
          );
        }
        return (
          <>
            {order.paymentMode === "test" && (
              <p
                role="note"
                className="rounded-[14px] border border-amber bg-amber-soft px-4 py-3 text-sm text-amber-text"
              >
                <strong>Test mode.</strong> Prices are samples and no real money
                is taken.
              </p>
            )}
            <TermsBox
              terms={TERMS}
              accepted={accepted}
              onChange={setAccepted}
            />
            <ActionBar
              title={`Add this logo to order ${number}`}
              text={
                <>
                  {LOGO_KIT}{" "}
                  <strong className="text-white">
                    {formatNaira(offer.priceKobo)}
                  </strong>
                </>
              }
              message={message}
            >
              <button
                type="button"
                disabled={!logo || busy}
                onClick={() => logo && add(logo)}
                className={limeButton}
              >
                {busy
                  ? "Opening Paystack…"
                  : `Add to order · ${formatNaira(offer.priceKobo)}`}
              </button>
            </ActionBar>
          </>
        );
      }}
    </LogoBuilder>
  );
}
