const { loadEnvConfig } = require("@next/env");
const { Client } = require("pg");

loadEnvConfig(process.cwd());

const parentTables = [
  "Department",
  "Course",
  "AcademicLevel",
  "User",
];

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing from the project environment.");
  }

  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 15000,
    application_name: "team-keh-devine-academic-migration",
  });

  await client.connect();

  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    await client.query("SET LOCAL lock_timeout = '10s'");
    await client.query("SET LOCAL statement_timeout = '30s'");

    // Prevent two copies of this migration from running simultaneously.
    await client.query(`
      SELECT pg_advisory_xact_lock(
        hashtext('team-keh-devine:academic-resource-migration')
      )
    `);

    // Never silently accept an existing or incomplete table.
    const existing = await client.query(`
      SELECT to_regclass('public."AcademicResource"') IS NOT NULL AS exists
    `);

    if (existing.rows[0].exists) {
      throw new Error(
        'AcademicResource already exists. Migration stopped without changing it.'
      );
    }

    // Verify every referenced table and ID column before creating foreign keys.
    for (const tableName of parentTables) {
      const result = await client.query(
        `
          SELECT data_type, is_nullable
          FROM information_schema.columns
          WHERE table_schema = 'public'
            AND table_name = $1
            AND column_name = 'id'
        `,
        [tableName]
      );

      if (
        result.rows.length !== 1 ||
        result.rows[0].data_type !== "integer" ||
        result.rows[0].is_nullable !== "NO"
      ) {
        throw new Error(
          `Preflight failed: public."${tableName}".id must exist, be integer, and be NOT NULL.`
        );
      }
    }

    console.log("Preflight passed. Creating AcademicResource...");

    await client.query(`
      CREATE TABLE "AcademicResource" (
        "id" SERIAL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "slug" TEXT NOT NULL UNIQUE,
        "description" TEXT,
        "category" TEXT NOT NULL,
        "fileUrl" TEXT NOT NULL,
        "fileName" TEXT,
        "mimeType" TEXT,
        "fileSizeBytes" INTEGER,
        "accessLevel" TEXT NOT NULL DEFAULT 'FREE',
        "status" TEXT NOT NULL DEFAULT 'DRAFT',
        "departmentId" INTEGER,
        "courseId" INTEGER,
        "academicLevelId" INTEGER,
        "semester" INTEGER,
        "sortOrder" INTEGER NOT NULL DEFAULT 0,
        "publishedAt" TIMESTAMPTZ(3),
        "createdById" INTEGER,
        "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),

        CONSTRAINT "AcademicResource_accessLevel_check"
          CHECK ("accessLevel" IN ('FREE', 'PREMIUM')),

        CONSTRAINT "AcademicResource_status_check"
          CHECK ("status" IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),

        CONSTRAINT "AcademicResource_semester_check"
          CHECK ("semester" IS NULL OR "semester" BETWEEN 1 AND 3),

        CONSTRAINT "AcademicResource_fileSizeBytes_check"
          CHECK ("fileSizeBytes" IS NULL OR "fileSizeBytes" >= 0),

        CONSTRAINT "AcademicResource_sortOrder_check"
          CHECK ("sortOrder" >= 0),

        CONSTRAINT "AcademicResource_departmentId_fkey"
          FOREIGN KEY ("departmentId")
          REFERENCES "Department"("id")
          ON DELETE SET NULL
            ON UPDATE CASCADE,

        CONSTRAINT "AcademicResource_courseId_fkey"
          FOREIGN KEY ("courseId")
          REFERENCES "Course"("id")
          ON DELETE SET NULL
            ON UPDATE CASCADE,

        CONSTRAINT "AcademicResource_academicLevelId_fkey"
          FOREIGN KEY ("academicLevelId")
          REFERENCES "AcademicLevel"("id")
          ON DELETE SET NULL
            ON UPDATE CASCADE,

        CONSTRAINT "AcademicResource_createdById_fkey"
          FOREIGN KEY ("createdById")
          REFERENCES "User"("id")
          ON DELETE SET NULL
          ON UPDATE CASCADE
      )
    `);

    await client.query(`
      CREATE INDEX "AcademicResource_status_accessLevel_sortOrder_idx"
      ON "AcademicResource" ("status", "accessLevel", "sortOrder")
    `);

    await client.query(`
      CREATE INDEX "AcademicResource_departmentId_idx"
      ON "AcademicResource" ("departmentId")
    `);

    await client.query(`
      CREATE INDEX "AcademicResource_courseId_idx"
      ON "AcademicResource" ("courseId")
    `);

    await client.query(`
      CREATE INDEX "AcademicResource_academicLevelId_idx"
      ON "AcademicResource" ("academicLevelId")
    `);

    await client.query("COMMIT");
    transactionStarted = false;

    console.log("Academic Phase 1 migration completed successfully.");
    console.log("Created one table and four indexes.");
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    throw error;
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error("Academic migration stopped:", error.message);
  process.exitCode = 1;
});
