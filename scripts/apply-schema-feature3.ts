import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Applying Feature 3 DDL to Neon PostgreSQL...");

  // 1. Create RequestStatus ENUM if not exists
  await prisma.$executeRawUnsafe(`
    DO $$ BEGIN
      CREATE TYPE "RequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;
  `);
  console.log("Enum RequestStatus verified.");

  // 2. Create CgpaUpdateRequest table
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "CgpaUpdateRequest" (
      "id" TEXT NOT NULL,
      "studentId" TEXT NOT NULL,
      "tenantId" TEXT NOT NULL,
      "currentCgpa" DOUBLE PRECISION NOT NULL,
      "requestedCgpa" DOUBLE PRECISION NOT NULL,
      "proofUrl" TEXT NOT NULL,
      "proofName" TEXT,
      "status" "RequestStatus" NOT NULL DEFAULT 'PENDING',
      "rejectionReason" TEXT,
      "reviewedAt" TIMESTAMP(3),
      "reviewedBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

      CONSTRAINT "CgpaUpdateRequest_pkey" PRIMARY KEY ("id"),
      CONSTRAINT "CgpaUpdateRequest_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
      CONSTRAINT "CgpaUpdateRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE
    );
  `);
  console.log("Table CgpaUpdateRequest created/verified.");
}

main()
  .then(() => {
    console.log("Feature 3 DDL migration completed successfully!");
    process.exit(0);
  })
  .catch((err) => {
    console.error("DDL migration failed:", err);
    process.exit(1);
  });
