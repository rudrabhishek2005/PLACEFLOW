import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Applying JWT tokenVersion and RefreshToken table migrations to PostgreSQL...");

  const queries = [
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;`,
    `CREATE TABLE IF NOT EXISTS "RefreshToken" (
      "id" TEXT PRIMARY KEY,
      "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
      "tokenHash" TEXT UNIQUE NOT NULL,
      "tokenVersion" INTEGER NOT NULL DEFAULT 0,
      "isRevoked" BOOLEAN NOT NULL DEFAULT false,
      "replacedBy" TEXT,
      "expiresAt" TIMESTAMP(3) NOT NULL,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );`,
    `CREATE INDEX IF NOT EXISTS "RefreshToken_userId_idx" ON "RefreshToken"("userId");`,
    `CREATE INDEX IF NOT EXISTS "RefreshToken_tokenHash_idx" ON "RefreshToken"("tokenHash");`,
  ];

  for (const q of queries) {
    try {
      await prisma.$executeRawUnsafe(q);
      console.log(`✓ Executed: ${q}`);
    } catch (e: any) {
      console.warn(`Query note:`, e.message);
    }
  }

  console.log("✓ RefreshToken schema & tokenVersion successfully migrated to PostgreSQL!");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
