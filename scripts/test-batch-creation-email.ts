import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { evaluateEligibility } from "../src/lib/eligibility";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS } from "../src/lib/security";
import { sendEmail } from "../src/lib/email";

async function main() {
  console.log("🚀 [TEST] Running Batch Creation, Email Dispatch, & Eligibility Verification...\n");

  const testEmail = `test.batch.${Date.now()}@amrita.edu`;
  const testBatch = 2026;
  const testRollNo = `AM.EN.U4CSE${Date.now().toString().slice(-5)}`;
  const testPassword = "TempPassword123!";

  // 1. Ensure a tenant exists
  let tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    tenant = await prisma.tenant.create({
      data: {
        name: "Amrita Vishwa Vidyapeetham",
        subdomain: "amrita",
        allowedDomains: ["amrita.edu"],
        branches: ["CSE", "ECE", "AIE"],
        maxOffersAllowed: 2,
      },
    });
  }
  console.log(`✅ [1/5] Tenant verified: ${tenant.name} (${tenant.id})`);

  // 2. Create Student with Batch in PostgreSQL
  const passwordHash = await bcrypt.hash(testPassword, BCRYPT_SALT_ROUNDS);
  const studentUser = await prisma.user.create({
    data: {
      name: "Test Batch Candidate",
      email: testEmail,
      passwordHash,
      role: "STUDENT",
      status: "ACTIVE",
      mustChangePassword: true,
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: testRollNo,
          branch: "CSE",
          batch: testBatch,
          cgpa: 8.75,
          activeBacklogs: 0,
          skills: ["React", "TypeScript", "PostgreSQL"],
          isPlaced: false,
        },
      },
    },
    include: {
      studentProfile: true,
      tenant: true,
    },
  });

  console.log(`✅ [2/5] Student created successfully:`);
  console.log(`   - ID: ${studentUser.id}`);
  console.log(`   - Email: ${studentUser.email}`);
  console.log(`   - Roll Number: ${studentUser.studentProfile?.rollNo}`);
  console.log(`   - Branch: ${studentUser.studentProfile?.branch}`);
  console.log(`   - Batch: Class of ${studentUser.studentProfile?.batch}`);
  console.log(`   - CGPA: ${studentUser.studentProfile?.cgpa}`);

  if (studentUser.studentProfile?.batch !== testBatch) {
    throw new Error(`❌ Batch mismatch! Expected ${testBatch}, got ${studentUser.studentProfile?.batch}`);
  }

  // 3. Dispatch Account Creation Welcome Email
  const emailResult = await sendEmail({
    to: studentUser.email,
    userId: studentUser.id,
    tenantId: studentUser.tenantId,
    subject: `Welcome to PlaceFlow — Your Student Account Credentials`,
    text: `Hello ${studentUser.name},\n\nYour student account has been created on PlaceFlow for ${studentUser.tenant?.name || "your college"}.\n\nAcademic Profile:\n• Roll Number: ${studentUser.studentProfile?.rollNo}\n• Branch: ${studentUser.studentProfile?.branch}\n• Graduation Batch: Class of ${studentUser.studentProfile?.batch}\n\nYour login credentials:\n• Email: ${studentUser.email}\n• Temporary Password: ${testPassword}\n\nPlease sign in at: http://localhost:3000/login\n\nSecurity Notice: For your account security, you are required to reset your password immediately upon your first login.`,
    link: `http://localhost:3000/login`,
    notificationType: "INFO",
  });

  console.log(`✅ [3/5] Welcome email dispatched & notification recorded:`, emailResult);

  // Check notification in DB
  const notification = await prisma.notification.findFirst({
    where: { userId: studentUser.id },
    orderBy: { createdAt: "desc" },
  });
  console.log(`   - Notification in DB: "${notification?.title}" | Type: ${notification?.type}`);
  if (!notification) {
    throw new Error("❌ In-app notification was not recorded in Database!");
  }

  // 4. Test Drive Batch Eligibility Matching
  // Drive A matches 2026 batch
  const driveA = {
    minCgpa: 7.5,
    maxBacklogs: 0,
    eligibleBranches: ["CSE", "ECE"],
    eligibleBatches: [2026, 2027],
  };

  const evalA = evaluateEligibility(
    {
      cgpa: studentUser.studentProfile?.cgpa,
      activeBacklogs: studentUser.studentProfile?.activeBacklogs,
      branch: studentUser.studentProfile?.branch,
      batch: studentUser.studentProfile?.batch,
    },
    driveA
  );

  console.log(`✅ [4/5] Eligibility matching for Drive A (eligibleBatches: [2026, 2027]):`);
  console.log(`   - Eligible: ${evalA.isEligible} (Reasons: ${evalA.reasons.join(", ") || "None - Fully Eligible!"})`);
  if (!evalA.isEligible) {
    throw new Error("❌ Student should be eligible for Drive A!");
  }

  // Drive B requires only 2025 batch
  const driveB = {
    minCgpa: 7.5,
    maxBacklogs: 0,
    eligibleBranches: ["CSE"],
    eligibleBatches: [2025],
  };

  const evalB = evaluateEligibility(
    {
      cgpa: studentUser.studentProfile?.cgpa,
      activeBacklogs: studentUser.studentProfile?.activeBacklogs,
      branch: studentUser.studentProfile?.branch,
      batch: studentUser.studentProfile?.batch,
    },
    driveB
  );

  console.log(`✅ [5/5] Eligibility matching for Drive B (eligibleBatches: [2025]):`);
  console.log(`   - Eligible: ${evalB.isEligible} (Reasons: ${evalB.reasons.join(", ")})`);
  if (evalB.isEligible) {
    throw new Error("❌ Student should NOT be eligible for Drive B (requires 2025 batch)!");
  }

  // Clean up test student
  await prisma.notification.deleteMany({ where: { userId: studentUser.id } });
  await prisma.studentProfile.deleteMany({ where: { userId: studentUser.id } });
  await prisma.user.delete({ where: { id: studentUser.id } });
  console.log(`\n🧹 Cleaned up test student user.`);

  console.log("\n🎉 ALL TESTS PASSED SUCCESSFULLY! Batch mapping and Welcome Email flow are 100% working.\n");
}

main()
  .catch((e) => {
    console.error("Test execution failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
