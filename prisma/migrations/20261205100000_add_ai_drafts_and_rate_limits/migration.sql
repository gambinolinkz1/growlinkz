-- CreateEnum
CREATE TYPE "AiDraftKind" AS ENUM ('REPLY', 'POST', 'REPORT', 'AD_NOTE', 'NAME_IDEAS', 'SCUML_CHECK');

-- CreateEnum
CREATE TYPE "AiDraftStatus" AS ENUM ('PENDING', 'APPROVED', 'SENT', 'REJECTED', 'FAILED');

-- CreateTable
CREATE TABLE "AiDraft" (
    "id" TEXT NOT NULL,
    "clientId" TEXT,
    "kind" "AiDraftKind" NOT NULL,
    "input" JSONB NOT NULL,
    "output" JSONB,
    "status" "AiDraftStatus" NOT NULL DEFAULT 'PENDING',
    "model" TEXT NOT NULL,
    "costMicros" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiDraft_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RateLimitEvent" (
    "id" TEXT NOT NULL,
    "bucket" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RateLimitEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiDraft_clientId_createdAt_idx" ON "AiDraft"("clientId", "createdAt");

-- CreateIndex
CREATE INDEX "AiDraft_kind_createdAt_idx" ON "AiDraft"("kind", "createdAt");

-- CreateIndex
CREATE INDEX "RateLimitEvent_bucket_ipHash_createdAt_idx" ON "RateLimitEvent"("bucket", "ipHash", "createdAt");

-- AddForeignKey
ALTER TABLE "AiDraft" ADD CONSTRAINT "AiDraft_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

