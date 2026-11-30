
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
      CREATE TABLE IF NOT EXISTS "Department" (
        "id" SERIAL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "code" TEXT NOT NULL UNIQUE,
        "description" TEXT,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS "Course" (
        "id" SERIAL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "code" TEXT NOT NULL UNIQUE,
        "description" TEXT,
        "creditUnits" INTEGER NOT NULL DEFAULT 0,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "departmentId" INTEGER NOT NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),

        CONSTRAINT "Course_departmentId_fkey"
          FOREIGN KEY ("departmentId")
          REFERENCES "Department"("id")
          ON DELETE RESTRICT
          ON UPDATE CASCADE
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "Course_departmentId_idx"
      ON "Course"("departmentId");
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS "AcademicLevel" (
        "id" SERIAL PRIMARY KEY,
        "name" TEXT NOT NULL,
        "level" INTEGER NOT NULL UNIQUE,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `);

    await client.query("COMMIT");

    console.log("Academic database tables created or already exist.");
    console.log("Department table: ready.");
    console.log("Course table: ready.");
    console.log("AcademicLevel table: ready.");
    console.log("Existing database records were not modified.");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Academic database setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
