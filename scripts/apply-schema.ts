import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function apply() {
  try {
    console.log("Applying schema update to Database...");
    
    // Check if type UserStatus exists
    await prisma.$executeRawUnsafe(`
      DO $$ BEGIN
        CREATE TYPE "UserStatus" AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Check if status column exists in User
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "User" 
      ADD COLUMN IF NOT EXISTS "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE';
    `);

    console.log("✅ Successfully added UserStatus enum and status column to User table in Database!");
  } catch (err) {
    console.error("❌ Error applying schema:", err);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

apply();
