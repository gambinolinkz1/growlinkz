"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addCard } from "@/app/_actions/cards";
import { ActionBar, limeButton } from "@/components/logo/ActionBar";
import { TermsBox } from "@/components/order/TermsBox";
import { whatsappUrl } from "@/components/start/whatsapp";
import { termsFor } from "@/config/order-terms";
import type { CardConfig } from "@/lib/cards/config";
import { formatNaira } from "@/lib/money";
import {
  formatOrderNumber,
  priceOrder,
  servicesForCard,
} from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import type { OrderCardStart } from "@/server/services/card-add-on";

import { CARD_KIT, LOGO_TOO } from "./card-kit";
import { CardBuilder } from "./CardBuilder";

/** Opened from the tracker: uses what was already bought, or sells the rest. */
export function OrderCardBuilder({
  token,
  order,
}: {
  token: string;
  order: OrderCardStart;
}) {
  const router = useRouter();
  const [accepted, setAccepted] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [sending, startSending] = useTransition();
  const [leaving, setLeaving] = useState(false);
  const number = formatOrderNumber(order.number);
  const busy = sending || leaving;

  function add(config: CardConfig, shownTotalKobo: number | null) {
    startSending(async () => {
      const result = await addCard({
        token,
        config,
        shownTotalKobo,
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

  return (
    <CardBuilder start={order.config} ownLogo={order.logo}>
      {({ config, submit, problem }) => {
        const keys = servicesForCard(config.mode, order.paid);
        if (keys.length === 0) {
          return (
            <>
              <ActionBar
                title="Your order includes this card"
                text="We’ll make your files as soon as you choose it. You can’t change it here afterwards, so check the spelling and scan the code."
                message={problem ?? message}
              >
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => submit((card) => add(card, null))}
                  className={limeButton}
                >
                  {busy ? "Saving…" : "Use this card"}
                </button>
              </ActionBar>
              {!order.logo && (
                <p className="text-sm text-muted-foreground">
                  Want your logo on it?{" "}
                  <Link
                    href={`${trackerPath(token)}/logo`}
                    className="font-semibold text-green hover:text-green-dark"
                  >
                    Design your logo first
                  </Link>
                  , then come back.
                </p>
              )}
            </>
          );
        }
        const priced = priceOrder(
          null,
          keys,
          order.paymentMode === "off" ? [] : order.offers,
        );
        if (!priced.ok) {
          return (
            <ActionBar
              title={`Add cards to order ${number}`}
              text="We’re taking card orders on WhatsApp for now."
              message={null}
            >
              <a
                href={whatsappUrl(
                  process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
                  `Hi Growlinkz, I'd like to add business cards to my order ${number}.`,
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
              terms={termsFor(priced.items)}
              accepted={accepted}
              onChange={setAccepted}
            />
            <ActionBar
              title={`Add this card to order ${number}`}
              text={
                <>
                  {CARD_KIT} {keys.includes("LOGO") && `${LOGO_TOO} `}
                  <strong className="text-white">
                    {formatNaira(priced.totalKobo)}
                  </strong>
                </>
              }
              message={problem ?? message}
            >
              <button
                type="button"
                disabled={busy}
                onClick={() => submit((card) => add(card, priced.totalKobo))}
                className={limeButton}
              >
                {busy
                  ? "Opening Paystack…"
                  : `Add to order · ${formatNaira(priced.totalKobo)}`}
              </button>
            </ActionBar>
          </>
        );
      }}
    </CardBuilder>
  );
}
