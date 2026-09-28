import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { evaluateEligibility } from "../src/lib/eligibility";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 4");
  console.log("   Eligibility Engine & Reminder Notifications");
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

  // --------------------------------------------------------------------------
  // SECTION 1: UNIT EVALUATION OF 5 ELIGIBILITY CRITERIA
  // --------------------------------------------------------------------------
  console.log("\n📋 Section 1: Pure Engine Evaluation of 5 Academic Criteria");

  // Base drive criteria
  const baseDrive = {
    minCgpa: 8.0,
    maxBacklogs: 0,
    eligibleBranches: ["CSE", "IT"],
    eligibleBatches: [2026],
    genderPreference: "Any",
  };

  // Test 1: Ideal eligible student
  const idealStudent = {
    name: "Alex Stark",
    cgpa: 8.75,
    activeBacklogs: 0,
    branch: "CSE",
    batch: 2026,
    gender: "Male",
  };
  const eval1 = evaluateEligibility(idealStudent, baseDrive);
  assert(eval1.isEligible === true && eval1.reasons.length === 0, "Criteria 1-5: Eligible candidate meets all criteria");

  // Test 2: CGPA failure
  const lowCgpaStudent = { ...idealStudent, cgpa: 7.4 };
  const eval2 = evaluateEligibility(lowCgpaStudent, baseDrive);
  assert(eval2.isEligible === false, "Criteria 1: CGPA below threshold (7.4 < 8.0) fails eligibility");
  assert(Boolean(eval2.reasons[0]?.includes("CGPA")), "Criteria 1: Reason explicitly states CGPA deficit");

  // Test 3: Active backlogs failure
  const backlogsStudent = { ...idealStudent, activeBacklogs: 2 };
  const eval3 = evaluateEligibility(backlogsStudent, baseDrive);
  assert(eval3.isEligible === false, "Criteria 2: Backlogs (2 > 0) fails eligibility");
  assert(Boolean(eval3.reasons[0]?.includes("Backlogs")), "Criteria 2: Reason explicitly states backlogs violation");

  // Test 4: Branch mismatch
  const mechStudent = { ...idealStudent, branch: "MECH" };
  const eval4 = evaluateEligibility(mechStudent, baseDrive);
  assert(eval4.isEligible === false, "Criteria 3: Non-eligible branch (MECH) fails eligibility");
  assert(Boolean(eval4.reasons[0]?.includes("Branch")), "Criteria 3: Reason explicitly states branch mismatch");

  // Test 5: Batch mismatch
  const pastBatchStudent = { ...idealStudent, batch: 2025 };
  const eval5 = evaluateEligibility(pastBatchStudent, baseDrive);
  assert(eval5.isEligible === false, "Criteria 4: Non-eligible batch (2025) fails eligibility");
  assert(Boolean(eval5.reasons[0]?.includes("Batch")), "Criteria 4: Reason explicitly states batch mismatch");

  // Test 6: Gender preference failure
  const femaleOnlyDrive = { ...baseDrive, genderPreference: "Female" };
  const eval6 = evaluateEligibility(idealStudent, femaleOnlyDrive);
  assert(eval6.isEligible === false, "Criteria 5: Male student applying to Female-only drive fails eligibility");
  assert(Boolean(eval6.reasons[0]?.includes("Gender")), "Criteria 5: Reason explicitly states gender mismatch");

  // Test 7: Gender preference match
  const femaleStudent = { ...idealStudent, gender: "Female" };
  const eval7 = evaluateEligibility(femaleStudent, femaleOnlyDrive);
  assert(eval7.isEligible === true, "Criteria 5: Female student applying to Female-only drive passes eligibility");

  // Test 8: Multiple criteria failing simultaneously
  const multiFailStudent = {
    name: "Multi Fail",
    cgpa: 6.5,
    activeBacklogs: 3,
    branch: "CIVIL",
    batch: 2024,
    gender: "Male",
  };
  const eval8 = evaluateEligibility(multiFailStudent, femaleOnlyDrive);
  assert(eval8.isEligible === false, "Multi-criteria: Candidate failing multiple criteria is flagged ineligible");
  assert(eval8.reasons.length === 5, `Multi-criteria: Returns breakdown of all 5 failures (got ${eval8.reasons.length})`);

  // --------------------------------------------------------------------------
  // SECTION 2: END-TO-END DATABASE & BACKEND API ENFORCEMENT
  // --------------------------------------------------------------------------
  console.log("\n🌐 Section 2: Live Database & API Endpoint Verification");

  // Warmup Database connection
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

  if (!tenant) throw new Error("No tenant found in database for testing.");

  // Create a dedicated test Drive
  const testDrive = await prisma.drive.create({
    data: {
      tenantId: tenant.id,
      companyName: `Eligibility Corp ${Date.now()}`,
      roleTitle: "Systems Engineer",
      jobDescription: "High-performance systems programming in Rust and C++.",
      ctcLpa: 18.5,
      minCgpa: 8.0,
      maxBacklogs: 0,
      eligibleBranches: ["CSE", "IT"],
      eligibleBatches: [2026],
      genderPreference: "Any",
      location: "Bengaluru, India",
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days in future
      status: "PUBLISHED",
    },
  });
  console.log(`  Created test drive: ${testDrive.companyName} (min CGPA: ${testDrive.minCgpa})`);

  // Create Student A: Ineligible (CGPA: 7.1, 1 Backlog, Branch: MECH)
  const studentAEmail = `ineligible.${Date.now()}@student.edu`;
  const studentA = await prisma.user.create({
    data: {
      name: "Ineligible Student A",
      email: studentAEmail,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `INE-${Date.now()}`,
          branch: "MECH",
          batch: 2026,
          cgpa: 7.1,
          activeBacklogs: 1,
          gender: "Male",
        },
      },
    },
    include: { studentProfile: true },
  });

  // Create Student B: Eligible (CGPA: 8.8, 0 Backlogs, Branch: CSE)
  const studentBEmail = `eligible.b.${Date.now()}@student.edu`;
  const studentB = await prisma.user.create({
    data: {
      name: "Eligible Student B",
      email: studentBEmail,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `ELIG-B-${Date.now()}`,
          branch: "CSE",
          batch: 2026,
          cgpa: 8.8,
          activeBacklogs: 0,
          gender: "Male",
        },
      },
    },
    include: { studentProfile: true },
  });

  // Create Student C: Eligible (CGPA: 9.2, 0 Backlogs, Branch: IT), will remain unapplied to receive reminder
  const studentCEmail = `eligible.c.${Date.now()}@student.edu`;
  const studentC = await prisma.user.create({
    data: {
      name: "Eligible Student C",
      email: studentCEmail,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `ELIG-C-${Date.now()}`,
          branch: "IT",
          batch: 2026,
          cgpa: 9.2,
          activeBacklogs: 0,
          gender: "Female",
        },
      },
    },
    include: { studentProfile: true },
  });

  try {
    // ------------------------------------------------------------------------
    // Test Case: Ineligible student attempting to apply via POST /api/applications
    // ------------------------------------------------------------------------
    console.log("\n  Attempting application for Ineligible Student A...");
    const ineligibleRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: testDrive.id,
        studentId: studentA.id,
      }),
    });

    const ineligibleJson = await ineligibleRes.json();
    assert(ineligibleRes.status === 403, `Backend blocks ineligible application with HTTP 403 (got ${ineligibleRes.status})`);
    assert(Boolean(ineligibleJson.error?.includes("Ineligible to apply")), "Error message clearly explains ineligibility reasons");
    assert(Boolean(ineligibleJson.error?.includes("CGPA")), "Ineligibility error notes CGPA requirement failure");
    assert(Boolean(ineligibleJson.error?.includes("Backlogs")), "Ineligibility error notes Backlogs requirement failure");
    assert(Boolean(ineligibleJson.error?.includes("Branch")), "Ineligibility error notes Branch requirement failure");

    // Verify DB: No application created for Student A
    const appACount = await prisma.application.count({
      where: { driveId: testDrive.id, studentId: studentA.id },
    });
    assert(appACount === 0, "Database confirms 0 applications recorded for ineligible candidate");

    // ------------------------------------------------------------------------
    // Test Case: Eligible student applying via POST /api/applications
    // ------------------------------------------------------------------------
    console.log("\n  Attempting application for Eligible Student B...");
    const eligibleRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: testDrive.id,
        studentId: studentB.id,
      }),
    });

    const eligibleJson = await eligibleRes.json();
    assert(eligibleRes.status === 201, `Backend accepts eligible application with HTTP 201 (got ${eligibleRes.status})`);
    assert(eligibleJson.success === true, "Response confirms success: true");

    // Verify DB: Application record exists
    const appB = await prisma.application.findUnique({
      where: {
        driveId_studentId: {
          driveId: testDrive.id,
          studentId: studentB.id,
        },
      },
    });
    assert(Boolean(appB && appB.status === "APPLIED"), "Database verifies application record created with status APPLIED");

    // Verify Email Notification in DB for Student B
    const bNotification = await prisma.notification.findFirst({
      where: {
        userId: studentB.id,
        type: "DRIVE",
      },
      orderBy: { createdAt: "desc" },
    });
    assert(
      Boolean(bNotification && bNotification.title.includes(testDrive.companyName)),
      `Email notification recorded in DB for Student B application: "${bNotification?.title}"`
    );

    // ------------------------------------------------------------------------
    // Test Case: Duplicate application blocked
    // ------------------------------------------------------------------------
    console.log("\n  Attempting duplicate application for Student B...");
    const dupRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: testDrive.id,
        studentId: studentB.id,
      }),
    });
    const dupJson = await dupRes.json();
    assert(dupRes.status === 400, `Duplicate application rejected with HTTP 400 (got ${dupRes.status})`);
    assert(Boolean(dupJson.error?.includes("Already applied")), "Duplicate error confirms candidate already applied");

    // ------------------------------------------------------------------------
    // Test Case: POST /api/drives/remind dispatches reminder email
    // ------------------------------------------------------------------------
    console.log("\n  Testing Drive Reminder Email Dispatch via POST /api/drives/remind...");
    const remindRes = await fetch(`${BASE_URL}/api/drives/remind`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: testDrive.id,
      }),
    });

    const remindJson = await remindRes.json();
    assert(remindRes.status === 200, `Reminder endpoint returns HTTP 200 (got ${remindRes.status})`);
    assert(remindJson.success === true, "Reminder response confirms success: true");
    assert(remindJson.count >= 1, `Dispatched reminders to eligible unapplied students (count: ${remindJson.count})`);

    // Verify DB: Student C received reminder email
    const cReminderNotification = await prisma.notification.findFirst({
      where: {
        userId: studentC.id,
        type: "DRIVE",
      },
      orderBy: { createdAt: "desc" },
    });
    assert(
      Boolean(cReminderNotification && cReminderNotification.title.includes("Reminder:") && cReminderNotification.title.includes(testDrive.companyName)),
      `Database verifies reminder email logged for Student C: "${cReminderNotification?.title}"`
    );

    // Verify Student A (ineligible) did NOT receive reminder
    const aReminderNotification = await prisma.notification.findFirst({
      where: {
        userId: studentA.id,
        type: "DRIVE",
      },
    });
    assert(aReminderNotification === null, "Ineligible student A was correctly excluded from receiving reminders");

  } finally {
    // Cleanup
    console.log("\n🧹 Cleaning up test artifacts from Database...");
    await prisma.notification.deleteMany({
      where: { userId: { in: [studentA.id, studentB.id, studentC.id] } },
    });
    await prisma.application.deleteMany({
      where: { driveId: testDrive.id },
    });
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: [studentA.id, studentB.id, studentC.id] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [studentA.id, studentB.id, studentC.id] } },
    });
    await prisma.drive.delete({
      where: { id: testDrive.id },
    });
    console.log("  Cleanup completed successfully.");
  }

  console.log("\n=================================================");
  console.log(`📊 FEATURE 4 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main()
  .catch((err) => {
    console.error("Feature 4 Test Suite Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
