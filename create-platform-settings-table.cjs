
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
      CREATE TABLE IF NOT EXISTS "PlatformSetting" (
        "id" SERIAL PRIMARY KEY,
        "category" TEXT NOT NULL UNIQUE,
        "value" TEXT NOT NULL DEFAULT '{}',
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await client.query("COMMIT");

    console.log("PlatformSetting table created or already exists.");
    console.log("Existing database records were not modified.");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Platform Settings database setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
