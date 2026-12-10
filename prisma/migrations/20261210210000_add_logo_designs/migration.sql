-- CreateEnum
CREATE TYPE "LogoDesignStatus" AS ENUM ('DRAFT', 'PAID', 'DELIVERED');

-- AlterEnum
ALTER TYPE "AiDraftKind" ADD VALUE 'LOGO_BRIEF';

-- AlterTable
ALTER TABLE "Payment" ADD COLUMN     "addOn" JSONB;

-- CreateTable
CREATE TABLE "LogoDesign" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "customerEmail" TEXT,
    "config" JSONB NOT NULL,
    "status" "LogoDesignStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "files" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LogoDesign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogoBriefCache" (
    "key" TEXT NOT NULL,
    "brief" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogoBriefCache_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "LogoDesign_orderId_key" ON "LogoDesign"("orderId");

-- CreateIndex
CREATE INDEX "LogoDesign_status_createdAt_idx" ON "LogoDesign"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "LogoDesign" ADD CONSTRAINT "LogoDesign_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

