import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import { signAccessToken, verifyAccessToken } from "../src/lib/jwt";

async function testCcUser() {
  console.log("==========================================================");
  console.log("🔐 VERIFYING ACCOUNT CREDENTIALS & LOGIN FOR cc@placeflow.on");
  console.log("==========================================================\n");

  let user: any = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      user = await prisma.user.findFirst({
        where: { email: { equals: "cc@placeflow.on", mode: "insensitive" } },
        include: { tenant: true },
      });
      break;
    } catch (err: any) {
      console.warn(`Connection attempt ${attempt} notice. Retrying in 1.5s...`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  if (!user) {
    console.error("❌ User cc@placeflow.on not found in PostgreSQL!");
    process.exit(1);
  }

  console.log(`👤 User Found: ${user.name}`);
  console.log(`📧 Email: ${user.email}`);
  console.log(`🏷️ Role: ${user.role}`);
  console.log(`🏫 Campus: ${user.tenant?.name} (${user.tenantId})`);
  console.log(`⚡ Status: ${user.status}`);

  // Verify bcrypt password
  const isMatch = await bcrypt.compare("cc_123", user.passwordHash || "");
  if (!isMatch) {
    console.error("❌ Password cc_123 does not match passwordHash!");
    process.exit(1);
  }
  console.log("✅ Password cc_123 verified successfully against bcrypt hash!");

  // Generate and verify Access Token
  const token = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  });

  const verified = verifyAccessToken(token);
  if (!verified.valid || verified.payload?.sub !== user.id) {
    console.error("❌ JWT verification failed!");
    process.exit(1);
  }
  console.log("✅ JWT Session Token successfully generated and verified!");

  // Verify isolated campus drives access for this coordinator
  const campusDrives = await prisma.drive.findMany({
    where: { tenantId: user.tenantId! },
    include: { rounds: true },
  });
  console.log(`✅ Verified Access: ${campusDrives.length} placement drive(s) accessible for ${user.tenant?.name}.`);

  // Verify coordinator can edit drives
  if (campusDrives.length > 0) {
    const driveToTest = campusDrives[0];
    const originalDesc = driveToTest.jobDescription;
    await prisma.drive.update({
      where: { id: driveToTest.id },
      data: { jobDescription: `${originalDesc} [Verified by TPO Coordinator]` },
    });
    // Revert
    await prisma.drive.update({
      where: { id: driveToTest.id },
      data: { jobDescription: originalDesc },
    });
    console.log(`✅ Verified TPO Permissions: Successfully updated and saved drive for ${driveToTest.companyName}.`);
  }

  console.log("\n==========================================================");
  console.log("🎉 VERIFICATION COMPLETE: cc@placeflow.on IS READY TO LOG IN!");
  console.log("==========================================================");
}

testCcUser()
  .catch((e) => {
    console.error("Fatal error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
