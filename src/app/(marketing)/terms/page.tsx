import type { Metadata } from "next";
import Link from "next/link";

import {
  ContactEmail,
  LegalList,
  LegalPage,
  LegalSection,
} from "@/components/legal/LegalPage";
import { LEGAL } from "@/config/legal";
import {
  BUNDLE_TERMS,
  CARD_TERMS,
  LOGO_TERMS,
  ORDER_TERMS,
} from "@/config/order-terms";

export const metadata: Metadata = {
  title: "Terms",
  description:
    "The terms for Growlinkz services: business registration, logos, business cards, the client portal and agency plans.",
  alternates: { canonical: "/terms" },
};

/** The same text every checkout shows, so the two can't drift apart. */
const REFUND_TERMS = [ORDER_TERMS, BUNDLE_TERMS, LOGO_TERMS, CARD_TERMS];

export default function TermsPage() {
  return (
    <LegalPage title="Terms">
      <LegalSection title="About these terms">
        <p>
          Growlinkz is a trading name of {LEGAL.company}, {LEGAL.city}. These
          terms apply when you use this site or buy from us. At checkout you
          accept the terms for what you are buying; the version you accepted is
          saved with your order.
        </p>
      </LegalSection>

      <LegalSection title="Our services">
        <LegalList
          items={[
            "Agency services: websites, social media, ads, lead capture and reports. What we do, the fee and the minimum term are set out in your plan or proposal.",
            "Business setup: name checks, CAC business name and company registration, SCUML registration, logos and business card files. Registration is filed by our CAC-accredited lawyer.",
            "Ad spend is never paid to us. You pay Meta and Google directly.",
          ]}
        />
      </LegalSection>

      <LegalSection title="Name and SCUML checks are guidance">
        <p>
          Our name and SCUML checks are guidance only, not legal advice and not
          a guarantee. CAC decides whether a name is approved, and our lawyer
          confirms whether you need SCUML.
        </p>
      </LegalSection>

      <LegalSection title="Prices and payment">
        <p>
          Prices are in naira and are shown before you pay; CAC’s own fees are
          included. You pay through Paystack by card, bank transfer or the other
          ways Paystack offers. We start work once Paystack confirms your
          payment.
        </p>
      </LegalSection>

      <LegalSection title="Refunds">
        {REFUND_TERMS.map((terms) => (
          <div key={terms.version} className="flex flex-col gap-2">
            <h3 className="font-semibold text-ink">{terms.title}</h3>
            <p>{terms.refundPolicy}</p>
            {terms.points.length > 0 && <LegalList items={terms.points} />}
          </div>
        ))}
        <p>
          Refunds for agency plans and other invoices are as agreed in your plan
          or proposal. Refunds go back through Paystack.
        </p>
      </LegalSection>

      <LegalSection title="The client portal">
        <LegalList
          items={[
            "Keep your sign-in to yourself, and invite only people you trust to your business’s account. You are responsible for what happens under your account.",
            "Use the portal only for your own business.",
            "We may suspend an account that is misused or puts other people’s data at risk.",
          ]}
        />
      </LegalSection>

      <LegalSection title="The lead form on your website">
        <p>
          If we give your website a lead key, you agree that it will only send
          real enquiries that people chose to send you. Don’t use it to send
          bulk or bought lists, test floods or anything you don’t have the right
          to collect. Tell the people who fill in your form how you use their
          details. We may limit or replace a key that is misused.
        </p>
      </LegalSection>

      <LegalSection title="Your content">
        <p>
          You keep the rights in what you send us (photos, text, logos). You let
          us use it to do the work you asked for. Don’t send us anything you
          don’t have the right to use.
        </p>
      </LegalSection>

      <LegalSection title="Our liability">
        <p>
          We do the work with reasonable care and skill. As far as the law
          allows, we are not liable for indirect losses such as lost profits, or
          for decisions made by CAC, SCUML, Meta, Google or other third parties,
          and our total liability for any order or plan is limited to what you
          paid us for it. Nothing here limits liability that the law doesn’t
          allow us to limit.
        </p>
      </LegalSection>

      <LegalSection title="Law, changes and contact">
        <p>
          These terms are governed by the laws of the Federal Republic of
          Nigeria, and the courts of Lagos State deal with any dispute. When we
          change them we update the date at the top; an order keeps the terms
          you accepted when you placed it. How we handle your data is in our{" "}
          <Link href="/privacy" className="text-green underline">
            privacy policy
          </Link>
          . Questions: <ContactEmail />.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
