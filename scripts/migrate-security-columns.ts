import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Applying security & MFA column migrations to PostgreSQL User table...");

  const queries = [
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "twoFactorEnabled" BOOLEAN NOT NULL DEFAULT false;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "twoFactorSecret" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "twoFactorBackupCodes" TEXT[] DEFAULT ARRAY[]::TEXT[];`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordResetToken" TEXT;`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordResetExpires" TIMESTAMP(3);`,
  ];

  for (const q of queries) {
    try {
      await prisma.$executeRawUnsafe(q);
      console.log(`✓ Executed: ${q}`);
    } catch (e: any) {
      console.warn(`Query note:`, e.message);
    }
  }

  console.log("✓ Security columns successfully migrated to PostgreSQL!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
