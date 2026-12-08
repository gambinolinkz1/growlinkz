-- AlterTable. "requirement" and "reason" are no longer used; they stay (now
-- optional) so the previous release keeps working while this one deploys.
ALTER TABLE "ScumlCategory"
  ADD COLUMN "source" TEXT NOT NULL DEFAULT 'Placeholder',
  ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT true,
  ALTER COLUMN "requirement" DROP NOT NULL,
  ALTER COLUMN "reason" DROP NOT NULL;
ALTER TABLE "ScumlCategory" ALTER COLUMN "source" DROP DEFAULT;

-- Replace the placeholder list. Old rows are switched off, not deleted, as
-- saved NameChecks point at them. Rows the lawyer approved are left alone.
UPDATE "ScumlCategory" SET "active" = false, "updatedAt" = CURRENT_TIMESTAMP
WHERE "status" <> 'APPROVED';

-- PENDING LAWYER REVIEW. Here rather than in db:seed because production is
-- never seeded, and re-seeding would undo edits made in admin.
INSERT INTO "ScumlCategory" ("id", "slug", "name", "keywords", "source", "active", "status", "updatedAt")
SELECT gen_random_uuid()::text, r.slug, r.name,
  ARRAY(SELECT jsonb_array_elements_text(r.keywords)),
  r.source, true, 'PENDING_LAWYER_APPROVAL'::"ScumlCategoryStatus", CURRENT_TIMESTAMP
FROM jsonb_to_recordset($list$[
  {"slug": "jewellery", "name": "Jewellery dealers", "keywords": ["jewel", "jewelry", "gold", "diamond"], "source": "SCUML Regs 2013"},
  {"slug": "precious-metals", "name": "Dealers in precious stones and metals", "keywords": ["gold", "silver", "gemstone", "bullion"], "source": "SCUML Regs 2013"},
  {"slug": "car-dealers", "name": "Car and automobile dealers and importers", "keywords": ["car", "auto", "vehicle", "motors"], "source": "SCUML Regs 2013"},
  {"slug": "luxury-goods", "name": "Luxury and high-value goods dealers", "keywords": ["luxury", "designer", "high value"], "source": "SCUML Regs 2013"},
  {"slug": "accountants", "name": "Accountants, chartered accountants and audit firms", "keywords": ["accounting", "accountant", "audit", "bookkeeping"], "source": "SCUML Regs 2013"},
  {"slug": "tax-consultants", "name": "Tax consultants", "keywords": ["tax"], "source": "SCUML Regs 2013"},
  {"slug": "legal", "name": "Legal practitioners, law firms and notaries", "keywords": ["law", "legal", "solicitor", "notary"], "source": "SCUML Regs 2013"},
  {"slug": "company-services", "name": "Trust and company service providers", "keywords": ["company secretarial", "registration agent", "trust"], "source": "SCUML Regs 2013"},
  {"slug": "surveyors-valuers", "name": "Estate surveyors and valuers", "keywords": ["surveyor", "valuer", "valuation"], "source": "SCUML Regs 2013"},
  {"slug": "real-estate", "name": "Real estate dealers, developers, agents and brokers", "keywords": ["real estate", "property", "apartment", "land", "realtor", "estate agent", "rent", "renting", "lease"], "source": "SCUML Regs 2013"},
  {"slug": "hotels", "name": "Hospitality and hotels", "keywords": ["hotel", "shortlet", "short let", "guest house", "lodge", "resort"], "source": "SCUML Regs 2013"},
  {"slug": "casinos", "name": "Casinos", "keywords": ["casino"], "source": "SCUML Regs 2013"},
  {"slug": "supermarkets", "name": "Supermarkets", "keywords": ["supermarket", "mall"], "source": "SCUML Regs 2013"},
  {"slug": "clearing-forwarding", "name": "Clearing and settlement, clearing and forwarding", "keywords": ["clearing", "forwarding", "customs agent"], "source": "SCUML Regs 2013"},
  {"slug": "consultants", "name": "Consultants and consulting companies", "keywords": ["consult", "consulting", "advisory"], "source": "SCUML Regs 2013"},
  {"slug": "construction", "name": "Construction companies", "keywords": ["construction", "contractor", "building", "civil works"], "source": "SCUML Regs 2013"},
  {"slug": "mechanised-farming", "name": "Mechanized farming and farm machinery dealers", "keywords": ["tractor", "mechanized", "farm equipment"], "source": "SCUML Regs 2013"},
  {"slug": "mortgage-brokers", "name": "Mortgage brokers", "keywords": ["mortgage"], "source": "SCUML Regs 2013"},
  {"slug": "non-profit", "name": "NGOs", "keywords": ["ngo", "foundation", "charity", "non-profit"], "source": "SCUML Regs 2013"},
  {"slug": "travel-agencies", "name": "Travel agencies", "keywords": ["travel", "tour", "visa agent"], "source": "Kuda"},
  {"slug": "betting-lottery", "name": "Pool betting and lottery", "keywords": ["betting", "lottery", "sports bet"], "source": "Kuda"}
]$list$::jsonb) AS r(slug text, name text, keywords jsonb, source text)
ON CONFLICT ("slug") DO UPDATE SET
  "name" = EXCLUDED."name", "keywords" = EXCLUDED."keywords",
  "source" = EXCLUDED."source", "active" = true,
  "requirement" = NULL, "reason" = NULL, "updatedAt" = CURRENT_TIMESTAMP
WHERE "ScumlCategory"."status" <> 'APPROVED';
