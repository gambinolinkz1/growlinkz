-- AlterTable
ALTER TABLE "Order" ALTER COLUMN "backupName" DROP NOT NULL,
ALTER COLUMN "businessType" DROP NOT NULL;

-- CreateTable
CREATE TABLE "BusinessCardDesign" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "customerEmail" TEXT,
    "config" JSONB NOT NULL,
    "status" "LogoDesignStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "files" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessCardDesign_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BusinessCardDesign_orderId_key" ON "BusinessCardDesign"("orderId");

-- CreateIndex
CREATE INDEX "BusinessCardDesign_status_createdAt_idx" ON "BusinessCardDesign"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "BusinessCardDesign" ADD CONSTRAINT "BusinessCardDesign_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Cards are now files to print, not printed cards. Only our original wording
-- changes; the OWNER's own label and every price stay.
UPDATE "ServicePrice"
SET "label" = 'Business card files',
    "description" = 'Front and back: print-ready PDF, PNGs and a contact card. Printing not included.',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'BUSINESS_CARD' AND "label" = 'Business cards (100)';

UPDATE "ServicePrice"
SET "description" = 'Business name registration, logo and business card files together',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "key" = 'STARTER'
  AND "description" = 'Business name registration, logo and business cards together';
