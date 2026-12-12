CREATE TABLE IF NOT EXISTS "BusinessAd" (
    "id" SERIAL NOT NULL,
    "businessName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "targetUrl" TEXT,
    "contactPhone" TEXT,
    "contactEmail" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "publishedAt" TIMESTAMP(3),
    "createdById" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessAd_pkey" PRIMARY KEY ("id"),

    CONSTRAINT "BusinessAd_createdById_fkey"
        FOREIGN KEY ("createdById")
        REFERENCES "User"("id")
        ON DELETE SET NULL
        ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "BusinessAd_status_sortOrder_idx"
ON "BusinessAd" ("status", "sortOrder");

CREATE INDEX IF NOT EXISTS "BusinessAd_createdById_idx"
ON "BusinessAd" ("createdById");