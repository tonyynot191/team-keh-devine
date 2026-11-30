require("dotenv").config();
const { Client } = require("pg");

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    await client.connect();
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS "Announcement" (
        "id" SERIAL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "summary" TEXT NOT NULL,
        "content" TEXT NOT NULL,
        "category" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'DRAFT',
        "publishedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL
      );

      CREATE TABLE IF NOT EXISTS "Event" (
        "id" SERIAL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "description" TEXT NOT NULL,
        "category" TEXT NOT NULL,
        "venue" TEXT NOT NULL,
        "startDate" TIMESTAMPTZ NOT NULL,
        "endDate" TIMESTAMPTZ,
        "status" TEXT NOT NULL DEFAULT 'DRAFT',
        "publishedAt" TIMESTAMPTZ,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL
      );

      CREATE INDEX IF NOT EXISTS "Announcement_status_publishedAt_idx"
      ON "Announcement" ("status", "publishedAt");

      CREATE INDEX IF NOT EXISTS "Event_status_startDate_idx"
      ON "Event" ("status", "startDate");
    `);

    await client.query("COMMIT");
    console.log("SUCCESS: Announcement and Event tables created or already present.");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("DATABASE SETUP FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main();