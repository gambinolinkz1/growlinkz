"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveCard } from "@/app/_actions/cards";
import { ActionBar, limeButton } from "@/components/logo/ActionBar";
import type { CardConfig } from "@/lib/cards/config";
import { formatNaira } from "@/lib/money";
import { priceBranding, servicesForCard } from "@/lib/service-catalog";
import type { CardStart } from "@/server/services/card-drafts";

import { CARD_KIT, LOGO_TOO } from "./card-kit";
import { CardBuilder } from "./CardBuilder";

const textLink = "font-semibold text-green hover:text-green-dark";

/** /start/cards: the card is saved as a draft, then goes to its own order. */
export function PublicCardBuilder({ start }: { start: CardStart }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [savedId, setSavedId] = useState(start.draftId);
  const [saving, startSaving] = useTransition();
  const ownLogo = start.config.mode === "logo" ? start.config.logo : null;

  function order(config: CardConfig) {
    startSaving(async () => {
      const saved = await saveCard({ id: savedId, config });
      if (!saved.ok) {
        setMessage(saved.message);
        return;
      }
      setMessage(null);
      const { id } = saved.data;
      setSavedId(id);
      // So "Back" returns to this card, not to an empty one.
      window.history.replaceState(null, "", `/start/cards?card=${id}`);
      router.push(`/start/cards/order?card=${id}`);
    });
  }

  return (
    <CardBuilder start={start.config} ownLogo={ownLogo}>
      {({ config, submit, problem }) => {
        const priced =
          start.paymentMode === "off"
            ? null
            : priceBranding(servicesForCard(config.mode), start.offers);
        return (
          <>
            <ActionBar
              title="Get the files for your card"
              text={
                <>
                  {CARD_KIT} {config.mode === "logo" && `${LOGO_TOO} `}
                  {priced?.ok && (
                    <strong className="text-white">
                      {formatNaira(priced.totalKobo)}
                    </strong>
                  )}
                </>
              }
              message={problem ?? message}
            >
              <button
                type="button"
                disabled={saving}
                onClick={() => submit(order)}
                className={limeButton}
              >
                {saving ? "Saving…" : "Add to order"}
              </button>
            </ActionBar>
            <p className="text-sm text-muted-foreground">
              Already ordered with us?{" "}
              <Link href="/start/track" className={textLink}>
                Open your order
              </Link>{" "}
              and make the card from there: it uses the logo you paid for.
              {!ownLogo && (
                <>
                  {" "}
                  No logo yet?{" "}
                  <Link href="/start/logo" className={textLink}>
                    Design one first
                  </Link>
                  .
                </>
              )}
            </p>
          </>
        );
      }}
    </CardBuilder>
  );
}
