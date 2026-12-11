"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { acceptedVersions, termsFor } from "@/config/order-terms";
import { whatsappRegisterUrl } from "@/components/start/whatsapp";
import {
  defaultSelection,
  includesLogo,
  offersFor,
  priceOrder,
  toggleService,
} from "@/lib/service-catalog";
import { BUSINESS_TYPES } from "@/server/services/names-logic";
import type { OrderDraft } from "@/server/services/orders";

import { ChosenLogo } from "./ChosenLogo";
import { ContactFields } from "./ContactFields";
import { PriceBreakdown } from "./PriceBreakdown";
import { ServicePicker } from "./ServicePicker";
import { TermsBox } from "./TermsBox";
import { TestModeNote } from "./TestModeNote";
import { TrustList } from "./TrustList";
import { usePlaceOrder } from "./use-place-order";
import { WhatYouReceive } from "./WhatYouReceive";

export function OrderForm({
  draft,
  logoId,
  logoPreview,
}: {
  draft: OrderDraft;
  /** The design they made on /start/logo, if any. */
  logoId: string | null;
  logoPreview: ReactNode;
}) {
  const { type, offers } = draft;
  const [selected, setSelected] = useState(() => {
    const usual = defaultSelection(type, offers, draft.scumlCategory !== null);
    const sellsLogo = offersFor(type, offers).some(({ key }) => key === "LOGO");
    return logoId && sellsLogo ? toggleService(usual, "LOGO") : usual;
  });
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [accepted, setAccepted] = useState<string[]>([]);
  const { error, paying, place } = usePlaceOrder();

  // Shown only: the server works the total out again from its own prices.
  const priced = priceOrder(type, selected, offers);
  const items = selected.map((key) => ({ key }));
  const terms = termsFor(items);

  function pay() {
    if (!priced.ok) return;
    place({
      kind: "registration",
      checkId: draft.checkId,
      services: selected,
      logoDesignId: logoId,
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
            Register {draft.first}
          </h1>
          <p className="mt-2 text-ink-3">
            Backup name: {draft.backup} · {BUSINESS_TYPES[type]}
            {draft.scumlCategory && " · SCUML likely needed"}
          </p>
          <Link
            href="/start"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
          >
            Change names
          </Link>
        </div>
        {draft.flaggedNames.length > 0 && (
          <p
            role="note"
            className="rounded-[14px] border border-amber bg-amber-soft px-4 py-3 text-sm break-words text-amber-text"
          >
            <strong>Needs attention:</strong> {draft.flaggedNames.join(" and ")}{" "}
            didn’t pass our naming rules check, so CAC may reject{" "}
            {draft.flaggedNames.length > 1 ? "them" : "it"}. You can change
            names before you pay.
          </p>
        )}
        <ServicePicker
          offers={offersFor(type, offers)}
          selected={selected}
          onToggle={(key) => setSelected((now) => toggleService(now, key))}
        />
        <ChosenLogo
          checkId={draft.checkId}
          logoId={logoId}
          preview={logoPreview}
          included={includesLogo(items)}
        />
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
        <WhatYouReceive type={type} withScuml={selected.includes("SCUML")} />
      </div>
      <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 max-sm:basis-full lg:sticky lg:top-4">
        {draft.paymentMode === "test" && <TestModeNote />}
        <PriceBreakdown
          priced={priced}
          paying={paying}
          message={error?.message ?? null}
        />
        <a
          href={whatsappRegisterUrl(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER, {
            first: draft.first,
            backup: draft.backup,
            type,
          })}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-green hover:text-green-dark"
        >
          Or order on WhatsApp
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <TrustList />
      </aside>
    </form>
  );
}
