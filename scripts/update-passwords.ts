import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function updateAllPasswords() {
  console.log("==========================================");
  console.log("🔑 UPDATING ALL ACCOUNT PASSWORDS TO: Amrita@232");
  console.log("==========================================");

  try {
    const newPassword = "Amrita@232";
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    const updateResult = await prisma.user.updateMany({
      data: {
        passwordHash: newPasswordHash,
      },
    });

    console.log(`✅ Successfully updated ${updateResult.count} user accounts with password 'Amrita@232'!`);

    // Verify each account
    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true, name: true, passwordHash: true },
    });

    for (const u of users) {
      const isMatch = await bcrypt.compare(newPassword, u.passwordHash!);
      if (!isMatch) {
        throw new Error(`Password verification failed for ${u.email}`);
      }
      console.log(`Verified account: ${u.name} (${u.email}) [Role: ${u.role}] -> Password verified!`);
    }

    console.log("==========================================");
    console.log("🎉 ALL PASSWORDS SYNCHRONIZED TO: Amrita@232");
    console.log("==========================================");
  } catch (err) {
    console.error("❌ Error updating passwords:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

updateAllPasswords();
