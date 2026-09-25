import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function apply() {
  try {
    console.log("Applying Feature 2 schema update to Neon...");
    
    // Add mustChangePassword column to User table if not present
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "User" 
      ADD COLUMN IF NOT EXISTS "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;
    `);

    console.log("✅ Successfully added mustChangePassword column to User table in Neon!");
  } catch (err) {
    console.error("❌ Error applying schema:", err);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

apply();
