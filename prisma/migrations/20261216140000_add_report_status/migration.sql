-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('DRAFT', 'PUBLISHED');

-- Clients can already see every report saved so far, so those stay visible.
ALTER TABLE "Report" ADD COLUMN "status" "ReportStatus" NOT NULL DEFAULT 'PUBLISHED';

-- New reports start as drafts.
ALTER TABLE "Report" ALTER COLUMN "status" SET DEFAULT 'DRAFT';
