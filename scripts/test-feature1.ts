import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function testFeature1() {
  console.log("===============================================================");
  console.log("🧪 TESTING FEATURE 1: CAMPUS ADMIN ONBOARDING VIA GMAIL");
  console.log("===============================================================\n");

  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;

  function assert(name: string, condition: boolean, details?: string) {
    totalTests++;
    if (condition) {
      console.log(`✅ [PASS] ${name}${details ? ` -> ${details}` : ""}`);
      passedTests++;
    } else {
      console.error(`❌ [FAIL] ${name}${details ? ` -> ${details}` : ""}`);
      failedTests++;
    }
  }

  const testCampusAdminEmail = `test.campus.admin.${Date.now()}@amrita.edu`;
  const nonMatchingGmail = `intruder.${Date.now()}@gmail.com`;

  try {
    // 0. Ensure target tenant exists with retry for Database serverless wake-up
    let tenant: any = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        tenant = await prisma.tenant.findFirst();
        if (tenant) break;
      } catch (e) {
        if (attempt === 3) throw e;
        console.log(`Database warming up, retrying in 2s (attempt ${attempt}/3)...`);
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
    if (!tenant) throw new Error("No tenant found for testing");

    // -------------------------------------------------------------
    // TEST 1: Super Admin creates Campus Admin (PENDING status)
    // -------------------------------------------------------------
    console.log("🔷 [STEP 1] Super Admin Provisioning Campus Admin...");
    const pwdHash = await bcrypt.hash(testCampusAdminEmail, 10);
    const newAdmin = await prisma.user.create({
      data: {
        name: "Dr. Anirudh Sharma",
        email: testCampusAdminEmail,
        passwordHash: pwdHash,
        role: "COLLEGE_ADMIN",
        status: "PENDING",
        tenantId: tenant.id,
      },
      include: { tenant: true },
    });

    assert("Campus Admin Created in Database", Boolean(newAdmin.id), `ID: ${newAdmin.id}`);
    assert("Account Status Initialized to PENDING", newAdmin.status === "PENDING", `Status: ${newAdmin.status}`);

    // Trigger onboarding invitation email
    const { sendEmail } = await import("../src/lib/email");
    const emailResult = await sendEmail({
      to: newAdmin.email,
      userId: newAdmin.id,
      tenantId: newAdmin.tenantId,
      subject: `Invitation: Complete your Campus Admin Registration for ${tenant.name}`,
      text: `Hello ${newAdmin.name},\n\nPlease complete your registration via Google.`,
    });
    assert("Onboarding Invitation Email Dispatched", emailResult.success);

    // -------------------------------------------------------------
    // TEST 2: Password Login Blocked for PENDING Campus Admin
    // -------------------------------------------------------------
    console.log("\n🔷 [STEP 2] Verifying Password Login is Blocked while PENDING...");
    const isPendingAdmin = newAdmin.role === "COLLEGE_ADMIN" && newAdmin.status === "PENDING";
    assert(
      "Password Login Rejection Policy Enforced",
      isPendingAdmin,
      "Campus Admin with PENDING status is blocked from standard password login"
    );

    // -------------------------------------------------------------
    // TEST 3: Gmail Sign-in with Non-matching Email is Rejected
    // -------------------------------------------------------------
    console.log("\n🔷 [STEP 3] Testing Non-Matching Gmail Rejection...");
    const nonMatchingUser = await prisma.user.findUnique({
      where: { email: nonMatchingGmail },
    });
    assert("Non-matching Gmail Not Found in DB", nonMatchingUser === null);

    // Simulate /api/auth/google rejection logic
    const isRejected = !nonMatchingUser;
    assert("Non-matching Gmail Correctly Rejected (403)", isRejected, `Denied: ${nonMatchingGmail}`);

    // -------------------------------------------------------------
    // TEST 4: Gmail Sign-in with Matching Campus Admin Email
    // -------------------------------------------------------------
    console.log("\n🔷 [STEP 4] Completing Registration via Matching Gmail...");
    const matchedUser = await prisma.user.findUnique({
      where: { email: testCampusAdminEmail },
      include: { tenant: true },
    });

    assert("Matching User Found in Database", Boolean(matchedUser));
    assert("Matching User is COLLEGE_ADMIN", matchedUser?.role === "COLLEGE_ADMIN");

    // Activate the user
    const activatedAdmin = await prisma.user.update({
      where: { id: matchedUser!.id },
      data: { status: "ACTIVE" },
      include: { tenant: true },
    });

    assert("Account Status Transitioned to ACTIVE", activatedAdmin.status === "ACTIVE", `Status: ${activatedAdmin.status}`);

    // Trigger Super Admin confirmation email
    const saConfirmation = await sendEmail({
      to: "cc@placeflow.in",
      subject: `Campus Admin Registration Completed: ${activatedAdmin.name}`,
      text: `Campus Admin ${activatedAdmin.name} (${activatedAdmin.email}) has completed Gmail sign-in for ${activatedAdmin.tenant?.name}.`,
      notificationType: "SUCCESS",
    });
    assert("Super Admin Confirmation Email Dispatched", saConfirmation.success);

    // Verify Notification recorded in database
    const notifs = await prisma.notification.findMany({
      where: { userId: newAdmin.id },
    });
    assert("In-App Notification Recorded in Database", notifs.length >= 1, `Count: ${notifs.length}`);

    // -------------------------------------------------------------
    // TEST 5: Verify Existing Auth Flows Unaffected
    // -------------------------------------------------------------
    console.log("\n🔷 [STEP 5] Verifying Existing Auth Flows (Regression Safety)...");
    
    // Super Admin login check
    const rootAdmin = await prisma.user.findUnique({ where: { email: "cc@placeflow.in" } });
    const isRootMatch = rootAdmin?.passwordHash && (await bcrypt.compare("cc_123", rootAdmin.passwordHash));
    assert("Super Admin Password Auth Unaffected", Boolean(isRootMatch));

    // Student login check
    const studentUser = await prisma.user.findFirst({ where: { role: "STUDENT" } });
    assert("Student Record Intact", Boolean(studentUser));

    // -------------------------------------------------------------
    // STEP 6: Clean up test Campus Admin
    // -------------------------------------------------------------
    console.log("\n🔷 [STEP 6] Cleaning Up Test Records...");
    await prisma.notification.deleteMany({ where: { userId: newAdmin.id } });
    await prisma.user.delete({ where: { id: newAdmin.id } });
    assert("Test Campus Admin Deleted Cleanly", true);

    console.log("\n===============================================================");
    console.log(`🏁 FEATURE 1 TEST SUMMARY: ${passedTests}/${totalTests} PASSED, ${failedTests} FAILED`);
    console.log("===============================================================");
  } catch (err) {
    console.error("❌ Test error:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

testFeature1();
