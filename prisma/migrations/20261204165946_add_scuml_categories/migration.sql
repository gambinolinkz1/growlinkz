-- CreateEnum
CREATE TYPE "ScumlRequirement" AS ENUM ('REQUIRED', 'MAY_BE_REQUIRED');

-- CreateEnum
CREATE TYPE "ScumlCategoryStatus" AS ENUM ('PENDING_LAWYER_APPROVAL', 'APPROVED');

-- CreateTable
CREATE TABLE "ScumlCategory" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "requirement" "ScumlRequirement" NOT NULL,
    "keywords" TEXT[],
    "reason" TEXT NOT NULL,
    "status" "ScumlCategoryStatus" NOT NULL DEFAULT 'PENDING_LAWYER_APPROVAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScumlCategory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ScumlCategory_slug_key" ON "ScumlCategory"("slug");
