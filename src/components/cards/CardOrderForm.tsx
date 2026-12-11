"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { submitCardOrder } from "@/app/_actions/cards";
import { ContactFields } from "@/components/order/ContactFields";
import { PriceBreakdown } from "@/components/order/PriceBreakdown";
import { TermsBox } from "@/components/order/TermsBox";
import { TestModeNote } from "@/components/order/TestModeNote";
import { usePlaceOrder } from "@/components/order/use-place-order";
import { acceptedVersions, termsFor } from "@/config/order-terms";
import { servicesForCard } from "@/lib/service-catalog";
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
  const [contact, setContact] = useState({
    name: config.details.name,
    email: config.details.email,
    phone: config.details.phone,
  });
  const [accepted, setAccepted] = useState<string[]>([]);
  const terms = termsFor(servicesForCard(config.mode).map((key) => ({ key })));
  const { error, paying, place } = usePlaceOrder(submitCardOrder);

  function pay() {
    if (!priced.ok) return;
    place({
      cardId: draft.id,
      shownTotalKobo: priced.totalKobo,
      ...contact,
      acceptedTerms: acceptedVersions(terms, accepted),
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
          terms={terms}
          accepted={accepted}
          errors={error?.fieldErrors?.acceptedTerms}
          onChange={setAccepted}
        />
      </div>
      <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 max-sm:basis-full lg:sticky lg:top-4">
        {draft.paymentMode === "test" && <TestModeNote />}
        <PriceBreakdown
          priced={priced}
          paying={paying}
          message={error?.message ?? null}
          note={`Files only: printing isn’t included.${config.mode === "logo" ? ` ${LOGO_TOO}` : ""}`}
        />
      </aside>
    </form>
  );
}
