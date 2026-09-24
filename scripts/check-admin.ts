import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  const users = await prisma.user.findMany({
    where: { role: "SUPER_ADMIN" },
    select: { email: true, name: true, role: true, passwordHash: true },
  });

  console.log(`Found ${users.length} SUPER_ADMIN users:`);
  for (const u of users) {
    console.log(`- Name: ${u.name}, Email: ${u.email}`);
    for (const testPwd of [
      "cc_123",
      "Password@123",
      "admin",
      "superadmin",
      "admin@placeflow.in",
      "superadmin@placeflow.in",
    ]) {
      if (u.passwordHash && (await bcrypt.compare(testPwd, u.passwordHash))) {
        console.log(`  -> Password match: "${testPwd}"`);
      }
    }
  }

  // Also make sure cc@placeflow.in exists with cc_123 so the user has the master root admin ready:
  const ccHash = await bcrypt.hash("cc_123", 10);
  await prisma.user.upsert({
    where: { email: "cc@placeflow.in" },
    update: {
      passwordHash: ccHash,
      role: "SUPER_ADMIN",
      name: "Super Administrator (Root)",
    },
    create: {
      email: "cc@placeflow.in",
      name: "Super Administrator (Root)",
      passwordHash: ccHash,
      role: "SUPER_ADMIN",
    },
  });
  console.log("Verified cc@placeflow.in with password 'cc_123'");
}

main()
  .catch(console.error)
  .finally(() => process.exit(0));
