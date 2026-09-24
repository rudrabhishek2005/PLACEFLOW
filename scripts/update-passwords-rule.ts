import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function applyNewPasswordRule() {
  console.log("=================================================");
  console.log("🔑 APPLYING NEW PASSWORD RULES:");
  console.log("   - Super Admin Password: cc_123");
  console.log("   - All Other Users Password: Their Email / Username");
  console.log("=================================================");

  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, role: true, name: true },
    });

    for (const u of users) {
      let passwordToSet = "";
      if (u.role === "SUPER_ADMIN") {
        passwordToSet = "cc_123";
      } else {
        passwordToSet = u.email; // For all remaining, username/email is the password
      }

      const passwordHash = await bcrypt.hash(passwordToSet, 10);

      await prisma.user.update({
        where: { id: u.id },
        data: { passwordHash },
      });

      console.log(`✅ Updated ${u.name} (${u.email}) [Role: ${u.role}] -> Password: ${passwordToSet}`);
    }

    // Verify authentication
    console.log("\n🧪 VERIFYING AUTHENTICATION:");
    for (const u of users) {
      const user = await prisma.user.findUnique({ where: { id: u.id } });
      const expectedPassword = u.role === "SUPER_ADMIN" ? "cc_123" : u.email;
      const isMatch = await bcrypt.compare(expectedPassword, user!.passwordHash!);
      if (!isMatch) throw new Error(`Password check failed for ${u.email}`);
      console.log(`   - ${u.email}: Authenticated with password '${expectedPassword}'`);
    }

    console.log("=================================================");
    console.log("🎉 ALL PASSWORDS SUCCESSFULLY CONFIGURED!");
    console.log("=================================================");
  } catch (err) {
    console.error("❌ Error applying password rule:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

applyNewPasswordRule();
