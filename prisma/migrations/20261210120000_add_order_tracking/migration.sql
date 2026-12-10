-- CreateEnum
CREATE TYPE "NameDecision" AS ENUM ('APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "OrderDocumentKind" AS ENUM ('GOVERNMENT_ID', 'PASSPORT_PHOTO', 'SIGNATURE', 'PROOF_OF_ADDRESS');

-- CreateEnum
CREATE TYPE "OrderDocumentStatus" AS ENUM ('PENDING', 'UPLOADED');

-- CreateEnum
CREATE TYPE "OrderUpdateKind" AS ENUM ('STATUS', 'NOTE', 'NAME_DECISION', 'ASSIGNED', 'SCUML_OVERRIDE');

-- AlterEnum: rename the two values whose meaning is kept, so any existing
-- rows move with them, then add the new tracker steps in order.
ALTER TYPE "OrderStatus" RENAME VALUE 'IN_PROGRESS' TO 'LAWYER_REVIEWING';
ALTER TYPE "OrderStatus" RENAME VALUE 'FILED' TO 'REGISTRATION_FILED';
ALTER TYPE "OrderStatus" ADD VALUE 'DOCUMENTS_NEEDED' BEFORE 'LAWYER_REVIEWING';
ALTER TYPE "OrderStatus" ADD VALUE 'NAME_FILED' BEFORE 'NAME_APPROVED';
ALTER TYPE "OrderStatus" ADD VALUE 'CERTIFICATE_READY' BEFORE 'COMPLETED';

-- AlterTable: existing orders each get their own random tracking token.
ALTER TABLE "Order" ADD COLUMN     "assignedLawyerId" TEXT,
ADD COLUMN     "backupNameDecision" "NameDecision",
ADD COLUMN     "firstNameDecision" "NameDecision",
ADD COLUMN     "trackingToken" TEXT NOT NULL DEFAULT replace(((gen_random_uuid())::text || (gen_random_uuid())::text), '-'::text, ''::text);

-- CreateTable
CREATE TABLE "OrderDocument" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "kind" "OrderDocumentKind" NOT NULL,
    "fileKey" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "uploadedBy" TEXT NOT NULL,
    "status" "OrderDocumentStatus" NOT NULL DEFAULT 'PENDING',
    "uploadedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderUpdate" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "kind" "OrderUpdateKind" NOT NULL,
    "status" "OrderStatus",
    "message" TEXT,
    "public" BOOLEAN NOT NULL DEFAULT false,
    "authorUserId" TEXT,
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "OrderDocument_fileKey_key" ON "OrderDocument"("fileKey");

-- CreateIndex
CREATE INDEX "OrderDocument_orderId_kind_idx" ON "OrderDocument"("orderId", "kind");

-- CreateIndex
CREATE INDEX "OrderUpdate_orderId_createdAt_idx" ON "OrderUpdate"("orderId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Order_trackingToken_key" ON "Order"("trackingToken");

-- CreateIndex
CREATE INDEX "Order_assignedLawyerId_createdAt_idx" ON "Order"("assignedLawyerId", "createdAt");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_assignedLawyerId_fkey" FOREIGN KEY ("assignedLawyerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderDocument" ADD CONSTRAINT "OrderDocument_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderUpdate" ADD CONSTRAINT "OrderUpdate_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderUpdate" ADD CONSTRAINT "OrderUpdate_authorUserId_fkey" FOREIGN KEY ("authorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

