"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";

import { submitCardOrder } from "@/app/_actions/cards";
import type { PlaceOrderState } from "@/app/_actions/place-order";
import { ContactFields } from "@/components/order/ContactFields";
import { PriceBreakdown } from "@/components/order/PriceBreakdown";
import { TermsBox } from "@/components/order/TermsBox";
import type { CardOrderDraft } from "@/server/services/card-orders";

import { LOGO_TOO } from "./card-kit";

/** Contact, terms and payment for an order of cards alone. */
export function CardOrderForm({
  draft,
  preview,
}: {
  draft: CardOrderDraft;
  preview: ReactNode;
}) {
  const { config, priced } = draft;
  const router = useRouter();
  const [contact, setContact] = useState({
    name: config.details.name,
    email: config.details.email,
    phone: config.details.phone,
  });
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [state, setState] = useState<PlaceOrderState | null>(null);
  const [paying, startPaying] = useTransition();
  const error = state?.status === "error" ? state : null;

  function pay() {
    if (!priced.ok) return;
    startPaying(async () => {
      const next = await submitCardOrder({
        cardId: draft.id,
        shownTotalKobo: priced.totalKobo,
        ...contact,
        acceptTerms,
      });
      setState(next);
      if (next.status === "redirect") window.location.assign(next.url);
      // Prices may have changed since the page loaded.
      else if (!next.fieldErrors) router.refresh();
    });
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        pay();
      }}
      className="flex flex-wrap items-start gap-6"
    >
      <div className="flex min-w-0 flex-[1.4_1_520px] flex-col gap-4 max-sm:basis-full">
        <div>
          <h1 className="text-[30px] leading-[1.1] font-bold break-words sm:text-[34px]">
            Business card for {config.details.name}
          </h1>
          <Link
            href={`/start/cards?card=${draft.id}`}
            className="inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
          >
            Change the card
          </Link>
        </div>
        {preview}
        <p className="text-sm text-ink-3">
          Check the spelling and scan the code before you pay. The watermark
          goes once you’ve paid.
        </p>
        <ContactFields
          contact={contact}
          errors={error?.fieldErrors}
          onChange={setContact}
        />
        <TermsBox
          accepted={acceptTerms}
          errors={error?.fieldErrors?.acceptTerms}
          onChange={setAcceptTerms}
        />
      </div>
      <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 max-sm:basis-full lg:sticky lg:top-4">
        {draft.paymentMode === "test" && (
          <p
            role="note"
            className="rounded-[14px] border border-amber bg-amber-soft px-4 py-3 text-sm text-amber-text"
          >
            <strong>Test mode.</strong> Prices are samples and no real money is
            taken. To order for real, use WhatsApp.
          </p>
        )}
        <PriceBreakdown
          priced={priced}
          paying={paying || state?.status === "redirect"}
          message={error?.message ?? null}
          note={`Files only: printing isn’t included.${config.mode === "logo" ? ` ${LOGO_TOO}` : ""}`}
        />
      </aside>
    </form>
  );
}
