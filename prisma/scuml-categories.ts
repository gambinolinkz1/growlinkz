// PLACEHOLDER LIST, PENDING LAWYER APPROVAL. Every row is seeded with
// status PENDING_LAWYER_APPROVAL; the lawyer's list replaces it (Phase 1b).

export type ScumlCategorySeed = {
  slug: string;
  name: string;
  requirement: "REQUIRED" | "MAY_BE_REQUIRED";
  keywords: string[];
  reason: string;
};

export const SCUML_CATEGORY_PLACEHOLDERS: ScumlCategorySeed[] = [
  {
    slug: "real-estate",
    name: "Real estate agents",
    requirement: "REQUIRED",
    keywords: [
      "real estate",
      "property",
      "properties",
      "apartment",
      "apartments",
      "rent",
      "rental",
      "rentals",
      "land",
      "realtor",
      "estate agent",
      "houses",
    ],
    reason:
      "Banks ask for your SCUML certificate before they open a business account for real estate firms. We’ll file it right after your CAC registration, so you can open your account without delays.",
  },
  {
    slug: "car-dealers",
    name: "Car dealers",
    requirement: "REQUIRED",
    keywords: [
      "car dealer",
      "car dealership",
      "car sales",
      "cars",
      "vehicles",
      "auto sales",
    ],
    reason:
      "Car dealers are on SCUML’s list of businesses that must register before banks will open a business account.",
  },
  {
    slug: "precious-metals",
    name: "Dealers in precious stones and metals",
    requirement: "REQUIRED",
    keywords: [
      "jewellery",
      "jewelry",
      "gold",
      "diamond",
      "diamonds",
      "precious stones",
    ],
    reason:
      "Dealers in jewellery, gold and precious stones must register with SCUML.",
  },
  {
    slug: "hotels",
    name: "Hotels and short lets",
    requirement: "REQUIRED",
    keywords: [
      "hotel",
      "hotels",
      "guest house",
      "shortlet",
      "short let",
      "short-let",
      "lodge",
    ],
    reason: "Hotels and hospitality businesses must register with SCUML.",
  },
  {
    slug: "supermarkets",
    name: "Supermarkets",
    requirement: "REQUIRED",
    keywords: ["supermarket", "supermarkets", "hypermarket"],
    reason:
      "Supermarkets are on SCUML’s list of businesses that must register.",
  },
  {
    slug: "gaming",
    name: "Casinos, betting and lotteries",
    requirement: "REQUIRED",
    keywords: ["casino", "betting", "lottery", "pools"],
    reason: "Casinos, betting and lottery businesses must register with SCUML.",
  },
  {
    slug: "bureau-de-change",
    name: "Bureau de change",
    requirement: "REQUIRED",
    keywords: [
      "bureau de change",
      "currency exchange",
      "forex exchange",
      "fx exchange",
    ],
    reason: "Currency exchange businesses must register with SCUML.",
  },
  {
    slug: "clearing-forwarding",
    name: "Clearing and forwarding agents",
    requirement: "REQUIRED",
    keywords: [
      "clearing and forwarding",
      "freight forwarding",
      "clearing agent",
      "customs clearing",
    ],
    reason: "Clearing and forwarding agents must register with SCUML.",
  },
  {
    slug: "professional-services",
    name: "Accountants, auditors and law firms",
    requirement: "REQUIRED",
    keywords: [
      "accounting",
      "accountant",
      "accountants",
      "audit",
      "auditing",
      "law firm",
      "legal services",
      "solicitors",
    ],
    reason: "Accounting, audit and legal firms must register with SCUML.",
  },
  {
    slug: "non-profit",
    name: "Non-profit organisations",
    requirement: "REQUIRED",
    keywords: [
      "ngo",
      "charity",
      "foundation",
      "church",
      "mosque",
      "ministry",
      "non-profit",
      "nonprofit",
    ],
    reason:
      "Non-profit organisations, including churches and NGOs, must register with SCUML.",
  },
  {
    slug: "consultants",
    name: "Consultants",
    requirement: "MAY_BE_REQUIRED",
    keywords: ["consulting", "consultancy", "consultant", "consultants"],
    reason:
      "Some consulting firms must register with SCUML, depending on the services they offer. Our lawyer will confirm.",
  },
  {
    slug: "construction",
    name: "Construction companies",
    requirement: "REQUIRED",
    keywords: [
      "construction",
      "building contractor",
      "civil engineering",
      "contractors",
    ],
    reason:
      "Construction companies are on SCUML’s list of businesses that must register.",
  },
  {
    slug: "mechanised-farming",
    name: "Mechanised farming and farm equipment dealers",
    requirement: "REQUIRED",
    keywords: [
      "tractor",
      "tractors",
      "farm equipment",
      "farm machinery",
      "mechanised farming",
      "mechanized farming",
    ],
    reason:
      "Dealers in mechanised farming equipment and mechanised farming businesses must register with SCUML.",
  },
  {
    slug: "mortgage-brokers",
    name: "Mortgage brokers",
    requirement: "REQUIRED",
    keywords: ["mortgage", "mortgages", "mortgage broker"],
    reason: "Mortgage brokers must register with SCUML.",
  },
  {
    slug: "company-services",
    name: "Trust and company service providers",
    requirement: "REQUIRED",
    keywords: [
      "company registration",
      "company secretarial",
      "trust services",
      "business registration",
    ],
    reason:
      "Businesses that set up or manage companies and trusts for others must register with SCUML.",
  },
];
