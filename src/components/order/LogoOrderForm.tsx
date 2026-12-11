"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";

import { acceptedVersions, LOGO_TERMS } from "@/config/order-terms";
import { logoQuery } from "@/lib/logo/links";
import {
  priceOrder,
  type ServiceKey,
  type ServiceOffer,
} from "@/lib/service-catalog";

import { ContactFields, type Contact } from "./ContactFields";
import { PriceBreakdown } from "./PriceBreakdown";
import { TermsBox } from "./TermsBox";
import { TestModeNote } from "./TestModeNote";
import { TrustList } from "./TrustList";
import { usePlaceOrder } from "./use-place-order";

const SERVICES: ServiceKey[] = ["LOGO"];
const TERMS = [LOGO_TERMS];

const textLink =
  "inline-flex min-h-11 items-center self-start text-sm font-semibold text-green hover:text-green-dark";

/** The logo on its own: no name check and no registration. */
export function LogoOrderForm({
  logo,
  preview,
  offers,
  testMode,
  whatsappHref,
}: {
  logo: { id: string; name: string };
  preview: ReactNode;
  offers: ServiceOffer[];
  testMode: boolean;
  whatsappHref: string;
}) {
  const [typed, setTyped] = useState<Contact>({
    name: "",
    email: "",
    phone: "",
  });
  // Next.js can keep this form while they change the logo, so the prefill is
  // read fresh: only a name they typed here is kept.
  const contact = { ...typed, businessName: typed.businessName ?? logo.name };
  const [accepted, setAccepted] = useState<string[]>([]);
  const { error, paying, place } = usePlaceOrder();

  // Shown only: the server works the total out again from its own prices.
  const priced = priceOrder(null, SERVICES, offers);

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!priced.ok) return;
        place({
          kind: "branding",
          services: SERVICES,
          logoDesignId: logo.id,
          shownTotalKobo: priced.totalKobo,
          ...contact,
          acceptedTerms: acceptedVersions(TERMS, accepted),
        });
      }}
      className="flex flex-wrap items-start gap-6"
    >
      <div className="flex min-w-0 flex-[1.4_1_520px] flex-col gap-4 max-sm:basis-full">
        <div>
          <h1 className="text-[30px] leading-[1.1] font-bold break-words sm:text-[34px]">
            Order your logo
          </h1>
          <p className="mt-2 text-ink-3">
            Pay once and download your files. No name check or registration
            needed.
          </p>
        </div>
        <section
          aria-labelledby="chosen-logo"
          className="flex flex-col gap-2 rounded-[18px] border border-border bg-white p-5"
        >
          <h2 id="chosen-logo" className="text-[19px] font-bold">
            Your logo
          </h2>
          {preview}
          <p className="text-sm text-ink-3">
            This is the logo we’ll make your files from. The watermark goes once
            you’ve paid.
          </p>
          <Link
            href={`/start/logo?${logoQuery({ design: logo.id })}`}
            className={textLink}
          >
            Change your logo
          </Link>
        </section>
        <ContactFields
          contact={contact}
          errors={error?.fieldErrors}
          onChange={(next) =>
            setTyped({
              ...next,
              businessName:
                next.businessName === logo.name ? undefined : next.businessName,
            })
          }
        />
        <TermsBox
          terms={TERMS}
          accepted={accepted}
          errors={error?.fieldErrors?.acceptedTerms}
          onChange={setAccepted}
        />
      </div>
      <aside className="flex min-w-0 flex-[1_1_340px] flex-col gap-4 max-sm:basis-full lg:sticky lg:top-4">
        {testMode && <TestModeNote />}
        <PriceBreakdown
          priced={priced}
          paying={paying}
          message={error?.message ?? null}
          note={null}
        />
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center text-sm font-semibold text-green hover:text-green-dark"
        >
          Or order on WhatsApp
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        <section
          aria-labelledby="register-too"
          className="flex flex-col gap-1 rounded-[18px] border border-border bg-white p-[18px]"
        >
          <h2 id="register-too" className="text-[17px] font-bold">
            Not registered yet?
          </h2>
          <p className="text-sm text-ink-3">
            Optional. Check your names free first, and we’ll keep this logo on
            the order.
          </p>
          <Link
            href={`/start?${logoQuery({ logo: logo.id })}`}
            className={textLink}
          >
            Also register this business with CAC
          </Link>
        </section>
        <TrustList logoOnly />
      </aside>
    </form>
  );
}
