import type { Metadata } from "next";
import Link from "next/link";

import {
  ContactEmail,
  LegalList,
  LegalPage,
  LegalSection,
} from "@/components/legal/LegalPage";
import { LEGAL } from "@/config/legal";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "What Growlinkz collects, why, who we share it with, how long we keep it and your rights under Nigeria's Data Protection Act 2023.",
  alternates: { canonical: "/privacy" },
};

const COLLECT = [
  <>
    <strong>Contact details:</strong> your name, email address and phone or
    WhatsApp number, when you order, ask for an audit, sign in or are invited to
    a client account.
  </>,
  <>
    <strong>Business information:</strong> the names you check, your business
    type and what your business does, and the logo and business card you design.
  </>,
  <>
    <strong>Documents for CAC and SCUML filing:</strong> your ID, passport
    photo, signature and proof of address, only when an order needs them.
  </>,
  <>
    <strong>Payment records:</strong> the Paystack reference, amount and date.
    Paystack takes your card or bank details; we never see or store your card
    number.
  </>,
  <>
    <strong>Leads from our clients’ websites:</strong> when you send an enquiry
    on a website we run for a client, we receive what you typed (such as your
    name, phone, email and message) and the page you came from. We handle it for
    that client, who decides what happens with it.
  </>,
  <>
    <strong>Technical data:</strong> a scrambled (hashed) form of your IP
    address to stop abuse, never the address itself, and error reports when
    something breaks.
  </>,
  <>
    <strong>Analytics, only with your consent:</strong> Google Analytics and the
    Meta Pixel load only after you accept them in the cookie banner. You can
    change your choice at any time with “Cookie settings” at the bottom of the
    page.
  </>,
];

const USES = [
  "To do the work you ordered: check names, file with CAC and SCUML through our lawyer, make your logo and card files, and run the services in your plan.",
  "To take payments, send receipts and tell you how your order is going.",
  "To run the client portal: sign-in, your leads, reports, invoices and change requests.",
  "To keep the site safe: rate limits, fraud checks and fixing errors.",
  "To understand which pages and ads work, only if you accepted analytics.",
  "To meet our legal and tax duties.",
];

const SHARED = [
  ["Corporate Affairs Commission (CAC)", "to register your business"],
  ["SCUML", "to file your SCUML registration"],
  ["Paystack", "to take payments"],
  ["Clerk", "for sign-in to the portal and admin"],
  ["Resend", "to send emails"],
  ["Cloudflare R2", "to store documents, logos, card files and reports"],
  ["Neon", "our database"],
  ["Vercel", "hosts the site"],
  ["Inngest", "runs our background jobs, such as sending emails"],
  ["Sentry", "error reports, so we can fix problems"],
  [
    "Google Gemini",
    "suggests name ideas, and logo ideas when we can’t place your business from its description. It gets only what you typed for that, never ID documents.",
  ],
  ["Google Analytics and Meta", "only if you accepted analytics"],
] as const;

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <LegalSection title="Who we are">
        <p>
          Growlinkz is a trading name of {LEGAL.company}, {LEGAL.city}. We
          decide how your personal data is used on this site, except for leads
          from our clients’ websites, which we handle for those clients.
          Questions about your data: <ContactEmail />.
        </p>
      </LegalSection>

      <LegalSection title="What we collect">
        <LegalList items={COLLECT} />
      </LegalSection>

      <LegalSection title="Why we use it">
        <LegalList items={USES} />
        <p>
          We use your data to carry out the contract you entered with us, to
          meet the law, for our legitimate interest in keeping the site safe,
          and, for analytics, with your consent. We don’t sell your data.
        </p>
      </LegalSection>

      <LegalSection title="Who we share it with">
        <p>
          Only what each one needs for its job, and nobody else unless the law
          requires it.
        </p>
        <LegalList
          items={SHARED.map(([who, why]) => (
            <>
              <strong>{who}:</strong> {why}
            </>
          ))}
        />
        <p>
          Your ID documents go only to our lawyer and to CAC or SCUML. They are
          never sent to an AI service. Some of these providers store data
          outside Nigeria; we use them under their data protection terms.
        </p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <LegalList
          items={[
            "Orders that are never paid for: your name, email and phone are erased 30 days after the order was made. Unpaid business card drafts are deleted 30 days after their last change.",
            "Documents for filing: kept while your order is active, then only as long as the law requires.",
            "Payment records: as long as tax and accounting law requires.",
            "Everything else: only as long as we need it for the reason we collected it.",
          ]}
        />
      </LegalSection>

      <LegalSection title="How we protect it">
        <p>
          Documents are stored privately and opened only through links that
          expire after 5 minutes. Only the lawyer handling your order and the
          owner can see them, and every view is recorded. Staff see only what
          their role needs. Connections to the site are encrypted.
        </p>
      </LegalSection>

      <LegalSection title="Your rights">
        <p>Under Nigeria’s Data Protection Act 2023 you can ask us to:</p>
        <LegalList
          items={[
            "tell you what data we hold about you and give you a copy",
            "correct data that is wrong",
            "delete your data, where we don’t have to keep it",
            "stop or limit how we use it, or object to a use",
            "send your data to you or another company in a common format",
            "withdraw your consent to analytics at any time",
          ]}
        />
        <p>
          Email <ContactEmail /> and we’ll answer within 30 days. If you’re not
          happy with our answer, you can complain to the{" "}
          <a
            href="https://ndpc.gov.ng"
            className="text-green underline"
            rel="noopener noreferrer"
          >
            Nigeria Data Protection Commission (NDPC)
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>
          When we change this policy we update the date at the top. Our{" "}
          <Link href="/terms" className="text-green underline">
            terms
          </Link>{" "}
          explain how our services work.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
