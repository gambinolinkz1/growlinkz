-- Logo-only (and later cards-only) orders have no registration, so no backup
-- name and no business type. Existing orders keep theirs.
ALTER TABLE "Order" ALTER COLUMN "backupName" DROP NOT NULL,
ALTER COLUMN "businessType" DROP NOT NULL;
