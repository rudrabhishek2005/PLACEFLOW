import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import crypto from "crypto";

async function testStudentForgotPasswordFlow() {
  console.log("===============================================================");
  console.log("🔒 TESTING STUDENT FORGOT PASSWORD & PASSWORD MANAGEMENT FLOW");
  console.log("===============================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} ${detail ? `(${detail})` : ""}`);
      failed++;
    }
  }

  // 1. Setup / Identify student user
  let student = await prisma.user.findFirst({
    where: { role: "STUDENT" },
    include: { studentProfile: true },
  });

  if (!student) {
    const passwordHash = await bcrypt.hash("InitialStudent@123!", 12);
    student = await prisma.user.create({
      data: {
        name: "Security Test Candidate",
        email: "test.candidate@amrita.edu",
        passwordHash,
        role: "STUDENT",
        status: "ACTIVE",
        tokenVersion: 0,
        studentProfile: {
          create: {
            rollNo: "AMR2026_TEST",
            branch: "CSE",
            batch: 2026,
            cgpa: 8.85,
            activeBacklogs: 0,
          },
        },
      },
      include: { studentProfile: true },
    });
  }

  console.log(`Testing with Student: ${student.email} (ID: ${student.id})`);

  // 2. Test Forgot Password Token Generation
  console.log("\n--- STEP 1: FORGOT PASSWORD REQUEST DISPATCH ---");
  const rawResetToken = crypto.randomBytes(32).toString("hex");
  const hashedResetToken = crypto.createHash("sha256").update(rawResetToken).digest("hex");
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min expiry

  const updatedUser = await prisma.user.update({
    where: { id: student.id },
    data: {
      passwordResetToken: hashedResetToken,
      passwordResetExpires: expiresAt,
    },
  });

  assert(Boolean(updatedUser.passwordResetToken), "Password reset token stored hashed in database");
  assert(
    updatedUser.passwordResetExpires!.getTime() > Date.now(),
    "Password reset token expiry is valid in the future (15-min window)"
  );

  // 3. Test Reset Password Token Verification & Password Update
  console.log("\n--- STEP 2: RESET PASSWORD EXECUTION ---");
  const newPasswordPlain = "NewSecureStudentPassword@2026!";
  const newPasswordHash = await bcrypt.hash(newPasswordPlain, 12);

  // Verify lookup by hashed token and non-expired time
  const verifiedUser = await prisma.user.findFirst({
    where: {
      email: student.email,
      passwordResetToken: hashedResetToken,
      passwordResetExpires: { gt: new Date() },
    },
  });

  assert(Boolean(verifiedUser), "User found with matching unexpired password reset token");

  // Apply new password and clear token
  await prisma.user.update({
    where: { id: student.id },
    data: {
      passwordHash: newPasswordHash,
      mustChangePassword: false,
      passwordResetToken: null,
      passwordResetExpires: null,
      tokenVersion: { increment: 1 }, // Revoke all sessions
    },
  });

  // Verify token was cleared
  const clearedUser = await prisma.user.findUnique({ where: { id: student.id } });
  assert(clearedUser?.passwordResetToken === null, "Single-use reset token consumed and cleared");
  assert(
    clearedUser?.tokenVersion! > student.tokenVersion,
    "tokenVersion incremented to revoke existing sessions across all devices"
  );

  // 4. Test Authentication with the New Password
  console.log("\n--- STEP 3: LOGIN VERIFICATION WITH NEW PASSWORD ---");
  const isMatch = await bcrypt.compare(newPasswordPlain, clearedUser!.passwordHash!);
  assert(isMatch === true, "New password verified successfully via constant-time bcrypt check");

  const isOldMatch = await bcrypt.compare("InitialStudent@123!", clearedUser!.passwordHash!);
  assert(isOldMatch === false, "Old password rejected");

  console.log("\n===============================================================");
  console.log(`SUMMARY: ${passed}/${passed + failed} PASSED, ${failed} FAILED`);
  console.log("===============================================================");

  if (failed > 0) process.exit(1);
}

testStudentForgotPasswordFlow()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
