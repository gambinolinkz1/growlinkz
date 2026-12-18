-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "analyticsProblem" TEXT,
ADD COLUMN     "analyticsProblemAt" TIMESTAMP(3),
ADD COLUMN     "analyticsSyncedAt" TIMESTAMP(3),
ADD COLUMN     "ga4PropertyId" TEXT,
ADD COLUMN     "searchConsoleSite" TEXT;

-- CreateTable
CREATE TABLE "SiteDaily" (
    "clientId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "sessions" INTEGER NOT NULL,
    "users" INTEGER NOT NULL,
    "leadEvents" INTEGER NOT NULL,
    "phoneClicks" INTEGER NOT NULL,
    "whatsappClicks" INTEGER NOT NULL,

    CONSTRAINT "SiteDaily_pkey" PRIMARY KEY ("clientId","day")
);

-- CreateTable
CREATE TABLE "SiteSourceDaily" (
    "clientId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "channel" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "sessions" INTEGER NOT NULL,

    CONSTRAINT "SiteSourceDaily_pkey" PRIMARY KEY ("clientId","day","channel","source")
);

-- CreateTable
CREATE TABLE "SitePageDaily" (
    "clientId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "path" TEXT NOT NULL,
    "views" INTEGER NOT NULL,

    CONSTRAINT "SitePageDaily_pkey" PRIMARY KEY ("clientId","day","path")
);

-- CreateTable
CREATE TABLE "SearchDaily" (
    "clientId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "clicks" INTEGER NOT NULL,
    "impressions" INTEGER NOT NULL,

    CONSTRAINT "SearchDaily_pkey" PRIMARY KEY ("clientId","day")
);

-- CreateTable
CREATE TABLE "SearchQueryDaily" (
    "clientId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "query" TEXT NOT NULL,
    "clicks" INTEGER NOT NULL,
    "impressions" INTEGER NOT NULL,
    "position" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "SearchQueryDaily_pkey" PRIMARY KEY ("clientId","day","query")
);

-- AddForeignKey
ALTER TABLE "SiteDaily" ADD CONSTRAINT "SiteDaily_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SiteSourceDaily" ADD CONSTRAINT "SiteSourceDaily_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SitePageDaily" ADD CONSTRAINT "SitePageDaily_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchDaily" ADD CONSTRAINT "SearchDaily_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SearchQueryDaily" ADD CONSTRAINT "SearchQueryDaily_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE CASCADE ON UPDATE CASCADE;

