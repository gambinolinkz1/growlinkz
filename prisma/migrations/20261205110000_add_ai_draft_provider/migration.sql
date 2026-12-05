-- AlterTable
-- No rows exist yet (AiDraft was added today), so the default only fills
-- the column for this migration and is then dropped.
ALTER TABLE "AiDraft" ADD COLUMN "provider" TEXT NOT NULL DEFAULT 'anthropic';
ALTER TABLE "AiDraft" ALTER COLUMN "provider" DROP DEFAULT;
