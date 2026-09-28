import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import { validatePasswordStrength } from "../src/lib/passwords";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 2");
  console.log("   Student Onboarding & Forced Password Reset");
  console.log("=================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string) {
    if (condition) {
      console.log(`  ✅ [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${desc}`);
      failed++;
    }
  }

  // 0. Ensure a test tenant exists with retry for Database serverless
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
  if (!tenant) {
    throw new Error("No tenant found in Database to run tests with.");
  }

  const testStudentEmail = `f2_test_${Date.now()}@student.edu`;
  let tempPassword = "";

  // TEST 1: Password Strength Validator Unit Checks
  console.log("\n--- TEST GROUP 1: Password Strength Validation ---");
  const check1 = validatePasswordStrength("short");
  assert(!check1.valid && Boolean(check1.error?.includes("8 characters")), "Rejects passwords shorter than 8 chars");

  const check2 = validatePasswordStrength("alllowercase123!");
  assert(!check2.valid && Boolean(check2.error?.includes("uppercase")), "Rejects passwords with no uppercase letter");

  const check3 = validatePasswordStrength("ALLUPPERCASE123!");
  assert(!check3.valid && Boolean(check3.error?.includes("lowercase")), "Rejects passwords with no lowercase letter");

  const check4 = validatePasswordStrength("NoNumberSpecial!");
  assert(!check4.valid && Boolean(check4.error?.includes("number")), "Rejects passwords with no numbers");

  const check5 = validatePasswordStrength("NoSpecialChar123");
  assert(!check5.valid && Boolean(check5.error?.includes("special character")), "Rejects passwords with no special character");

  const check6 = validatePasswordStrength("StrongPassword#2026");
  assert(check6.valid, "Accepts strong password meeting all criteria");

  // TEST 2: Create Student via API
  console.log("\n--- TEST GROUP 2: Student Creation & Credentials Email ---");
  const createRes = await fetch(`${BASE_URL}/api/superadmin/users`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Feature Two Student",
      email: testStudentEmail,
      role: "STUDENT",
      tenantId: tenant.id,
      rollNo: "CS2026-F2",
      branch: "CSE",
      batch: 2026,
      cgpa: 8.9,
    }),
  });
  const createData = await createRes.json();
  assert(createRes.status === 201 && createData.success, "Student created successfully via API");

  // Verify in Database
  const dbStudent = await prisma.user.findUnique({
    where: { email: testStudentEmail },
  });
  assert(dbStudent !== null, "Student record found in PostgreSQL");
  assert(dbStudent?.mustChangePassword === true, "Student has mustChangePassword = true initially");

  // Check credentials email in Notification table
  const credNotification = await prisma.notification.findFirst({
    where: {
      userId: dbStudent?.id,
      title: "Welcome to PlaceFlow — Your Student Account Credentials",
    },
    orderBy: { createdAt: "desc" },
  });
  assert(credNotification !== null, "Credentials onboarding email was logged in DB Notification table");

  // Extract the temporary password from the email notification
  const tempPasswordMatch = credNotification?.message.match(/Temporary Password: (PF#[^\s\n]+)/);
  if (tempPasswordMatch) {
    tempPassword = tempPasswordMatch[1];
    console.log(`     (Extracted generated temp password: ${tempPassword})`);
  }
  assert(!!tempPassword, "Temporary password was generated and extracted from email");

  // TEST 3: Login with Temporary Password
  console.log("\n--- TEST GROUP 3: Login with Temp Password ---");
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      password: tempPassword,
    }),
  });
  const loginData = await loginRes.json();
  assert(loginRes.status === 200 && loginData.success, "Login with temp password succeeded");
  assert(
    loginData.redirectUrl === "/student/reset-password",
    "Login redirectUrl points strictly to '/student/reset-password'"
  );
  assert(loginData.user?.mustChangePassword === true, "Returned user payload has mustChangePassword = true");

  // Check cookie header
  const setCookieHeader = loginRes.headers.get("set-cookie") || "";
  assert(
    setCookieHeader.includes("placeflow_user") && setCookieHeader.includes("%22mustChangePassword%22%3Atrue"),
    "Session cookie contains mustChangePassword = true"
  );

  // TEST 4: Attempt Invalid Resets
  console.log("\n--- TEST GROUP 4: Password Reset Validation Enforcement ---");
  // 4a: Wrong current password
  const failCurrent = await fetch(`${BASE_URL}/api/auth/change-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      currentPassword: "WrongPassword123!",
      newPassword: "NewValidPassword#2026",
      confirmPassword: "NewValidPassword#2026",
    }),
  });
  const failCurrentData = await failCurrent.json();
  assert(
    failCurrent.status === 400 && failCurrentData.error?.includes("Current temporary password is incorrect"),
    "Rejects reset when current password is wrong"
  );

  // 4b: Mismatched confirm password
  const failMismatch = await fetch(`${BASE_URL}/api/auth/change-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      currentPassword: tempPassword,
      newPassword: "NewValidPassword#2026",
      confirmPassword: "DifferentPassword#2026",
    }),
  });
  const failMismatchData = await failMismatch.json();
  assert(
    failMismatch.status === 400 && failMismatchData.error?.includes("do not match"),
    "Rejects reset when new password and confirm password do not match"
  );

  // 4c: Weak new password
  const failWeak = await fetch(`${BASE_URL}/api/auth/change-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      currentPassword: tempPassword,
      newPassword: "weakpassword",
      confirmPassword: "weakpassword",
    }),
  });
  const failWeakData = await failWeak.json();
  assert(failWeak.status === 400 && !!failWeakData.error, "Rejects reset when new password is weak");

  // 4d: Same as current password
  const failSame = await fetch(`${BASE_URL}/api/auth/change-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      currentPassword: tempPassword,
      newPassword: tempPassword,
      confirmPassword: tempPassword,
    }),
  });
  const failSameData = await failSame.json();
  assert(
    failSame.status === 400 && failSameData.error?.includes("cannot be the same"),
    "Rejects reset when new password is same as temporary password"
  );

  // TEST 5: Successful Password Reset
  console.log("\n--- TEST GROUP 5: Successful Password Reset ---");
  const newPermanentPassword = "PermanentPassword#2026!";
  const resetRes = await fetch(`${BASE_URL}/api/auth/change-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      currentPassword: tempPassword,
      newPassword: newPermanentPassword,
      confirmPassword: newPermanentPassword,
    }),
  });
  const resetData = await resetRes.json();
  assert(resetRes.status === 200 && resetData.success, "Password reset API returns success");
  assert(resetData.redirectUrl === "/student", "Password reset API returns redirectUrl: '/student'");
  assert(resetData.user?.mustChangePassword === false, "Returned user has mustChangePassword = false");

  // Verify in Database
  const updatedDbStudent = await prisma.user.findUnique({
    where: { email: testStudentEmail },
  });
  assert(
    updatedDbStudent?.mustChangePassword === false,
    "Database user record updated with mustChangePassword = false"
  );

  // Check confirmation email in Notification table
  const confirmNotification = await prisma.notification.findFirst({
    where: {
      userId: dbStudent?.id,
      title: "Your PlaceFlow Password Has Been Changed Successfully",
    },
    orderBy: { createdAt: "desc" },
  });
  assert(confirmNotification !== null, "Confirmation email sent and logged in DB Notification table");

  // TEST 6: Login with New Password vs Old Password
  console.log("\n--- TEST GROUP 6: Subsequent Login Behavior ---");
  // 6a: Old temp password should fail
  const oldLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      password: tempPassword,
    }),
  });
  assert(oldLoginRes.status === 401, "Old temporary password is now invalid (HTTP 401)");

  // 6b: New permanent password succeeds and goes straight to /student
  const newLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testStudentEmail,
      password: newPermanentPassword,
    }),
  });
  const newLoginData = await newLoginRes.json();
  assert(newLoginRes.status === 200 && newLoginData.success, "Login with new password succeeds");
  assert(
    newLoginData.redirectUrl === "/student",
    "Login redirectUrl is now '/student' (not forced to reset)"
  );
  assert(newLoginData.user?.mustChangePassword === false, "Logged-in user has mustChangePassword = false");

  // TEST 7: Single Student via /api/students endpoint
  console.log("\n--- TEST GROUP 7: Single Student Onboarding via /api/students ---");
  const testStudent2Email = `f2_single_${Date.now()}@student.edu`;
  const singleStudentRes = await fetch(`${BASE_URL}/api/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tenantId: tenant.id,
      singleStudent: {
        name: "Single Onboard Student",
        email: testStudent2Email,
        rollNo: "CS2026-F2-S",
        branch: "ECE",
        batch: 2026,
        cgpa: 8.5,
      },
    }),
  });
  const singleStudentData = await singleStudentRes.json();
  assert(singleStudentRes.status === 201 && singleStudentData.success, "Student created via /api/students");
  assert(
    singleStudentData.data?.mustChangePassword === true,
    "/api/students sets mustChangePassword = true"
  );

  const credNotification2 = await prisma.notification.findFirst({
    where: {
      userId: singleStudentData.data?.id,
      title: "Welcome to PlaceFlow — Your Student Account Credentials",
    },
  });
  assert(credNotification2 !== null, "Credentials email logged for student onboarded via /api/students");

  // Clean up test users
  console.log("\n--- CLEANUP ---");
  await prisma.user.deleteMany({
    where: {
      email: { in: [testStudentEmail, testStudent2Email] },
    },
  });
  console.log("  🧹 Test student accounts cleaned up.");

  console.log("\n=================================================");
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
