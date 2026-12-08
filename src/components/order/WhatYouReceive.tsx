import type { BusinessType } from "@/server/services/names-logic";

type Doc = { name: string; issuer: string; body: string; use: string };

const CAC_DOCS: Record<BusinessType, Doc[]> = {
  BUSINESS_NAME: [
    {
      name: "Certificate of Registration",
      issuer: "Issued by CAC",
      body: "Your business name, registration number and date",
      use: "bank account, contracts",
    },
  ],
  LTD: [
    {
      name: "Certificate of Incorporation",
      issuer: "Issued by CAC",
      body: "Your company name, RC number and date of registration",
      use: "bank account, contracts, tenders",
    },
    {
      name: "Status report (CAC 1.1)",
      issuer: "Issued by CAC",
      body: "Registered address, directors, shareholders and share capital",
      use: "bank account, KYC checks",
    },
    {
      name: "Memorandum and Articles",
      issuer: "Issued by CAC",
      body: "What your company does and how it is run",
      use: "bank account, investors",
    },
  ],
  TRUSTEE: [],
};

const SCUML_DOC: Doc = {
  name: "SCUML certificate",
  issuer: "Issued by EFCC’s SCUML unit",
  body: "Your SCUML registration number and business category",
  use: "opening a business account",
};

/** A plain list on purpose: never anything that looks like a certificate. */
export function WhatYouReceive({
  type,
  withScuml,
}: {
  type: BusinessType;
  withScuml: boolean;
}) {
  const docs = [...CAC_DOCS[type], ...(withScuml ? [SCUML_DOC] : [])];
  return (
    <section className="rounded-[18px] border border-border bg-white p-5">
      <h2 className="mb-1 text-[19px] font-bold">What you’ll receive</h2>
      <p className="mb-3 text-sm text-muted-foreground">
        Real documents, issued by CAC{withScuml && " and SCUML"}, sent to you
        when ready.
      </p>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(240px,100%),1fr))] gap-2.5">
        {docs.map((doc) => (
          <li
            key={doc.name}
            className="rounded-[14px] border border-border p-3.5"
          >
            <p className="font-bold">{doc.name}</p>
            <p className="mb-1.5 text-xs text-muted-foreground">{doc.issuer}</p>
            <p className="text-[13px] text-ink-3">{doc.body}</p>
            <p className="mt-1.5 text-xs font-semibold text-green">
              Used for: {doc.use}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
