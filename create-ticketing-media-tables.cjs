require("dotenv").config();

const { Client } = require("pg");

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing from your environment.");
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  await client.connect();

  try {
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS "MediaAsset" (
        "id" SERIAL PRIMARY KEY,
        "type" TEXT NOT NULL,
        "url" TEXT NOT NULL,
        "provider" TEXT NOT NULL DEFAULT 'EXTERNAL',
        "publicId" TEXT,
        "altText" TEXT,
        "caption" TEXT,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "isFeatured" BOOLEAN NOT NULL DEFAULT false,
        "announcementId" INTEGER REFERENCES "Announcement"("id"),
        "eventId" INTEGER REFERENCES "Event"("id"),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "MediaAsset_one_parent_check"
          CHECK (
            ("announcementId" IS NOT NULL AND "eventId" IS NULL)
            OR
            ("announcementId" IS NULL AND "eventId" IS NOT NULL)
          )
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS "TicketType" (
        "id" SERIAL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "description" TEXT,
        "priceKobo" INTEGER NOT NULL DEFAULT 0
          CHECK ("priceKobo" >= 0),
        "currency" TEXT NOT NULL DEFAULT 'NGN',
        "quantity" INTEGER NOT NULL
          CHECK ("quantity" >= 0),
        "salesStart" TIMESTAMPTZ,
        "salesEnd" TIMESTAMPTZ,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "eventId" INTEGER NOT NULL REFERENCES "Event"("id"),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT "TicketType_sales_dates_check"
          CHECK (
            "salesStart" IS NULL
            OR "salesEnd" IS NULL
            OR "salesEnd" >= "salesStart"
          )
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS "TicketOrder" (
        "id" SERIAL PRIMARY KEY,
        "orderNumber" TEXT NOT NULL UNIQUE,
        "totalAmountKobo" INTEGER NOT NULL DEFAULT 0
          CHECK ("totalAmountKobo" >= 0),
        "currency" TEXT NOT NULL DEFAULT 'NGN',
        "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
        "paymentStatus" TEXT NOT NULL DEFAULT 'PENDING',
        "paymentProvider" TEXT NOT NULL DEFAULT 'NONE',
        "paymentReference" TEXT UNIQUE,
        "purchaserName" TEXT NOT NULL,
        "purchaserEmail" TEXT NOT NULL,
        "eventId" INTEGER NOT NULL REFERENCES "Event"("id"),
        "userId" INTEGER NOT NULL REFERENCES "User"("id"),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS "EventTicket" (
        "id" SERIAL PRIMARY KEY,
        "ticketNumber" TEXT NOT NULL UNIQUE,
        "qrToken" TEXT NOT NULL UNIQUE,
        "status" TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
        "checkedInAt" TIMESTAMPTZ,
        "eventId" INTEGER NOT NULL REFERENCES "Event"("id"),
        "ticketTypeId" INTEGER NOT NULL REFERENCES "TicketType"("id"),
        "orderId" INTEGER NOT NULL REFERENCES "TicketOrder"("id"),
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "MediaAsset_announcementId_sortOrder_idx"
      ON "MediaAsset" ("announcementId", "sortOrder");
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "MediaAsset_eventId_sortOrder_idx"
      ON "MediaAsset" ("eventId", "sortOrder");
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "TicketType_eventId_isActive_idx"
      ON "TicketType" ("eventId", "isActive");
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "TicketOrder_userId_createdAt_idx"
      ON "TicketOrder" ("userId", "createdAt");
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "TicketOrder_eventId_status_idx"
      ON "TicketOrder" ("eventId", "status");
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "EventTicket_orderId_idx"
      ON "EventTicket" ("orderId");
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "EventTicket_eventId_status_idx"
      ON "EventTicket" ("eventId", "status");
    `);

    await client.query("COMMIT");

    console.log("Database extension completed successfully.");
    console.log("Created or verified:");
    console.log("- MediaAsset");
    console.log("- TicketType");
    console.log("- TicketOrder");
    console.log("- EventTicket");
    console.log("Indexes created or verified.");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Database extension failed. Changes rolled back.");
    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});