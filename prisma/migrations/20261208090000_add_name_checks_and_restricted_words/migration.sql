-- CreateEnum
CREATE TYPE "RestrictedWordStatus" AS ENUM ('PENDING_LAWYER_APPROVAL', 'APPROVED');

-- CreateEnum
CREATE TYPE "BusinessType" AS ENUM ('BUSINESS_NAME', 'LTD', 'TRUSTEE');

-- CreateEnum
CREATE TYPE "ScumlDecision" AS ENUM ('REQUIRED', 'MAY_BE_REQUIRED', 'NOT_REQUIRED');

-- CreateTable
CREATE TABLE "RestrictedWord" (
    "id" TEXT NOT NULL,
    "word" TEXT NOT NULL,
    "status" "RestrictedWordStatus" NOT NULL DEFAULT 'PENDING_LAWYER_APPROVAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RestrictedWord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NameCheck" (
    "id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "businessType" "BusinessType" NOT NULL,
    "firstName" TEXT NOT NULL,
    "backupName" TEXT NOT NULL,
    "rulesResult" JSONB NOT NULL,
    "scumlCategoryId" TEXT,
    "scumlBasedOn" TEXT,
    "lawyerOverrideDecision" "ScumlDecision",
    "lawyerOverrideCategoryId" TEXT,
    "lawyerOverrideNote" TEXT,
    "lawyerOverrideByUserId" TEXT,
    "lawyerOverrideAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NameCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NameIdeasCache" (
    "key" TEXT NOT NULL,
    "ideas" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NameIdeasCache_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "RestrictedWord_word_key" ON "RestrictedWord"("word");

-- CreateIndex
CREATE INDEX "NameCheck_createdAt_idx" ON "NameCheck"("createdAt");

-- AddForeignKey
ALTER TABLE "NameCheck" ADD CONSTRAINT "NameCheck_scumlCategoryId_fkey" FOREIGN KEY ("scumlCategoryId") REFERENCES "ScumlCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NameCheck" ADD CONSTRAINT "NameCheck_lawyerOverrideCategoryId_fkey" FOREIGN KEY ("lawyerOverrideCategoryId") REFERENCES "ScumlCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NameCheck" ADD CONSTRAINT "NameCheck_lawyerOverrideByUserId_fkey" FOREIGN KEY ("lawyerOverrideByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- PLACEHOLDER LIST, PENDING LAWYER APPROVAL. Inserted here rather than by
-- db:seed because production is migrated but never seeded, and an empty
-- table would let every restricted word through.
INSERT INTO "RestrictedWord" ("id", "word", "status", "updatedAt")
SELECT gen_random_uuid()::text, w, 'PENDING_LAWYER_APPROVAL'::"RestrictedWordStatus", CURRENT_TIMESTAMP
FROM unnest(ARRAY[
  'federal', 'national', 'government', 'nigeria', 'nigerian', 'state', 'bank',
  'insurance', 'assurance', 'cooperative', 'university', 'chamber', 'trust'
]) AS w
ON CONFLICT ("word") DO NOTHING;
