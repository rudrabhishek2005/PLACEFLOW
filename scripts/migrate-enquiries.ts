import dotenv from "dotenv";
dotenv.config();
import { Pool } from "pg";

async function migrate() {
  console.log("Connecting to PostgreSQL to create Enquiry table...");
  const rawUrl = process.env.DATABASE_URL || "";
  const cleanUrl = rawUrl
    .replace("&channel_binding=require", "")
    .replace("?channel_binding=require", "")
    .replace("&sslmode=require", "")
    .replace("?sslmode=require", "");

  const pool = new Pool({
    connectionString: cleanUrl,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });

  const client = await pool.connect();
  console.log("✅ Connected to Postgres!");

  try {
    await client.query(`
      DO $$ BEGIN
        CREATE TYPE "EnquiryStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS "Enquiry" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "tenantId" TEXT NOT NULL,
        "studentId" TEXT NOT NULL,
        "subject" TEXT NOT NULL,
        "category" TEXT NOT NULL DEFAULT 'GENERAL',
        "question" TEXT NOT NULL,
        "priority" TEXT NOT NULL DEFAULT 'NORMAL',
        "driveId" TEXT,
        "status" "EnquiryStatus" NOT NULL DEFAULT 'OPEN',
        "answer" TEXT,
        "answeredBy" TEXT,
        "answeredAt" TIMESTAMP(3),
        "isPublic" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "Enquiry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "Enquiry_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
        CONSTRAINT "Enquiry_driveId_fkey" FOREIGN KEY ("driveId") REFERENCES "Drive"("id") ON DELETE SET NULL ON UPDATE CASCADE
      );
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS "Enquiry_tenantId_idx" ON "Enquiry"("tenantId");
      CREATE INDEX IF NOT EXISTS "Enquiry_studentId_idx" ON "Enquiry"("studentId");
    `);

    console.log("🎉 Enquiry table and indexes successfully provisioned in PostgreSQL!");
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
