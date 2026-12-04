-- CreateTable
CREATE TABLE "AuditRequest" (
    "id" TEXT NOT NULL,
    "business" TEXT NOT NULL,
    "whatsapp" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "emailedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AuditRequest_ipHash_createdAt_idx" ON "AuditRequest"("ipHash", "createdAt");

-- CreateIndex
CREATE INDEX "AuditRequest_whatsapp_createdAt_idx" ON "AuditRequest"("whatsapp", "createdAt");
