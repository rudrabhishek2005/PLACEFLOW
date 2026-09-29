import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const connectionString = (process.env.DATABASE_URL || "")
  .replace("&channel_binding=require", "")
  .replace("?channel_binding=require", "")
  .replace("&sslmode=require", "")
  .replace("?sslmode=require", "");

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function check() {
  console.log("Checking database users...");
  const users = await prisma.user.findMany({
    select: { id: true, email: true, role: true, status: true, passwordHash: true },
  });
  console.log("Found users in RDS:", users.map(u => ({ email: u.email, role: u.role, status: u.status, hasHash: !!u.passwordHash })));

  const admin = users.find(u => u.email === "admin@placeflow.in");
  if (admin && admin.passwordHash) {
    const match = await bcrypt.compare("Password@123", admin.passwordHash);
    console.log("Password@123 match check for admin@placeflow.in:", match);
  }

  // Ensure cc@placeflow.in exists with known password
  const ccHash = await bcrypt.hash("cc_123", 10);
  await prisma.user.upsert({
    where: { email: "cc@placeflow.in" },
    update: { passwordHash: ccHash, role: "SUPER_ADMIN", status: "ACTIVE" },
    create: {
      email: "cc@placeflow.in",
      name: "Super Admin",
      passwordHash: ccHash,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });
  console.log("cc@placeflow.in successfully synced in RDS!");

  // Ensure admin@placeflow.in has fresh hash
  const adminHash = await bcrypt.hash("Password@123", 10);
  await prisma.user.upsert({
    where: { email: "admin@placeflow.in" },
    update: { passwordHash: adminHash, role: "SUPER_ADMIN", status: "ACTIVE" },
    create: {
      email: "admin@placeflow.in",
      name: "PlaceFlow Platform Admin",
      passwordHash: adminHash,
      role: "SUPER_ADMIN",
      status: "ACTIVE",
    },
  });
  console.log("admin@placeflow.in successfully updated with Password@123 in RDS!");
}

check()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
