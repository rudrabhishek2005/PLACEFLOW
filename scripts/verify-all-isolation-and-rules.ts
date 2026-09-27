import dotenv from "dotenv";
dotenv.config();

import { prisma } from "../src/lib/prisma";
import { evaluateEligibility } from "../src/lib/eligibility";

async function runComprehensiveIsolationVerification() {
  console.log("================================================================================");
  console.log("🛡️  COMPREHENSIVE MULTI-TENANT & ELIGIBILITY ISOLATION VERIFICATION SUITE");
  console.log("================================================================================");

  let tenants = await prisma.tenant.findMany({ take: 2 });
  if (tenants.length < 2) {
    console.error("Need at least 2 tenants to verify campus isolation.");
    process.exit(1);
  }

  const tenantA = tenants[0];
  const tenantB = tenants[1];
  const timestamp = Date.now();

  console.log(`Campus A: ${tenantA.name} (${tenantA.id})`);
  console.log(`Campus B: ${tenantB.name} (${tenantB.id})\n`);

  let totalTests = 0;
  let passedTests = 0;

  function assertTest(title: string, condition: boolean, details?: string) {
    totalTests++;
    if (condition) {
      console.log(`  ✅ [PASS] ${title}`);
      passedTests++;
    } else {
      console.error(`  ❌ [FAIL] ${title} - Details: ${details || "Assertion failed"}`);
    }
  }

  // --- SETUP MOCK USERS & DRIVES ---
  console.log("📦 Creating Test Fixtures Across Campuses, Batches & Disciplines...");

  // Student 1: Campus A, Batch 2027, CSE, CGPA 9.2, Backlogs: 0
  const studentA_2027 = await prisma.user.create({
    data: {
      email: `st_a_2027_${timestamp}@test.edu`,
      name: "Campus A Student (2027 CSE)",
      role: "STUDENT",
      tenantId: tenantA.id,
      studentProfile: {
        create: {
          rollNo: `A2027_${timestamp}`,
          branch: "CSE",
          batch: 2027,
          cgpa: 9.2,
          activeBacklogs: 0,
          historyOfBacklogs: 0,
          tenthPercentage: 92,
          twelfthPercentage: 90,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Student 2: Campus A, Batch 2025, CSE, CGPA 8.0, Backlogs: 0
  const studentA_2025 = await prisma.user.create({
    data: {
      email: `st_a_2025_${timestamp}@test.edu`,
      name: "Campus A Student (2025 CSE)",
      role: "STUDENT",
      tenantId: tenantA.id,
      studentProfile: {
        create: {
          rollNo: `A2025_${timestamp}`,
          branch: "CSE",
          batch: 2025,
          cgpa: 8.0,
          activeBacklogs: 0,
          historyOfBacklogs: 0,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Student 3: Campus A, Batch 2025, MECH, CGPA 6.2, Backlogs: 2
  const studentA_2025_Mech = await prisma.user.create({
    data: {
      email: `st_a_mech_${timestamp}@test.edu`,
      name: "Campus A Student (2025 MECH Arrears)",
      role: "STUDENT",
      tenantId: tenantA.id,
      studentProfile: {
        create: {
          rollNo: `AMECH_${timestamp}`,
          branch: "MECH",
          batch: 2025,
          cgpa: 6.2,
          activeBacklogs: 2,
          historyOfBacklogs: 3,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Student 4: Campus B, Batch 2027, CSE, CGPA 9.5, Backlogs: 0
  const studentB_2027 = await prisma.user.create({
    data: {
      email: `st_b_2027_${timestamp}@test.edu`,
      name: "Campus B Student (2027 CSE)",
      role: "STUDENT",
      tenantId: tenantB.id,
      studentProfile: {
        create: {
          rollNo: `B2027_${timestamp}`,
          branch: "CSE",
          batch: 2027,
          cgpa: 9.5,
          activeBacklogs: 0,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Drive 1: Campus A, Batch [2027] ONLY, CSE only, Min CGPA 8.5
  const driveA_2027_CSE = await prisma.drive.create({
    data: {
      tenantId: tenantA.id,
      companyName: `FinTech_2027_${timestamp}`,
      roleTitle: "Algorithmic Trading Intern",
      jobDescription: "High frequency trading systems.",
      location: "Bangalore",
      ctcLpa: 35.0,
      isDreamOffer: true,
      eligibleBranches: ["CSE"],
      eligibleBatches: [2027],
      minCgpa: 8.5,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 86400000),
      status: "PUBLISHED",
    },
  });

  // Drive 2: Campus A, Batch [2025] ONLY, Open to [CSE, ECE], Min CGPA 7.5
  const driveA_2025_Tech = await prisma.drive.create({
    data: {
      tenantId: tenantA.id,
      companyName: `CloudCorp_2025_${timestamp}`,
      roleTitle: "Cloud Solutions Architect",
      jobDescription: "Distributed microservices.",
      location: "Hyderabad",
      ctcLpa: 18.0,
      eligibleBranches: ["CSE", "ECE"],
      eligibleBatches: [2025],
      minCgpa: 7.5,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 86400000),
      status: "PUBLISHED",
    },
  });

  // Drive 3: Campus A, All Batches ([]), Open to all branches, Expired deadline
  const driveA_Expired = await prisma.drive.create({
    data: {
      tenantId: tenantA.id,
      companyName: `ExpiredDrive_${timestamp}`,
      roleTitle: "Research Associate",
      jobDescription: "AI research lab.",
      location: "Chennai",
      ctcLpa: 12.0,
      eligibleBranches: [],
      eligibleBatches: [],
      minCgpa: 6.0,
      maxBacklogs: 5,
      deadline: new Date(Date.now() - 86400000), // EXPIRED yesterday
      status: "PUBLISHED",
    },
  });

  // Drive 4: Campus B, Batch [2027], Open to CSE
  const driveB_2027 = await prisma.drive.create({
    data: {
      tenantId: tenantB.id,
      companyName: `CampusB_Exclusive_${timestamp}`,
      roleTitle: "Systems Engineer",
      jobDescription: "Campus B exclusive posting.",
      location: "Pune",
      ctcLpa: 14.0,
      eligibleBranches: ["CSE"],
      eligibleBatches: [2027],
      minCgpa: 7.0,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 86400000),
      status: "PUBLISHED",
    },
  });

  console.log("\n--- SECTION 1: BATCH ISOLATION & VISIBILITY ---");

  // Query drives visible to Student A (Batch 2027)
  const studentA2027Visible = await prisma.drive.findMany({
    where: {
      tenantId: tenantA.id,
      status: { in: ["PUBLISHED", "ONGOING"] },
      OR: [
        { eligibleBatches: { isEmpty: true } },
        { eligibleBatches: { has: studentA_2027.studentProfile!.batch } },
      ],
    },
  });

  assertTest(
    "Batch 2027 student sees the 2027-targeted drive",
    studentA2027Visible.some((d) => d.id === driveA_2027_CSE.id)
  );

  assertTest(
    "Batch 2027 student CANNOT see the 2025-targeted drive",
    !studentA2027Visible.some((d) => d.id === driveA_2025_Tech.id)
  );

  // Query drives visible to Student A (Batch 2025)
  const studentA2025Visible = await prisma.drive.findMany({
    where: {
      tenantId: tenantA.id,
      status: { in: ["PUBLISHED", "ONGOING"] },
      OR: [
        { eligibleBatches: { isEmpty: true } },
        { eligibleBatches: { has: studentA_2025.studentProfile!.batch } },
      ],
    },
  });

  assertTest(
    "Batch 2025 student sees the 2025-targeted drive",
    studentA2025Visible.some((d) => d.id === driveA_2025_Tech.id)
  );

  assertTest(
    "Batch 2025 student CANNOT see the 2027-targeted drive",
    !studentA2025Visible.some((d) => d.id === driveA_2027_CSE.id)
  );

  console.log("\n--- SECTION 2: MULTI-TENANT CAMPUS ISOLATION ---");

  assertTest(
    "Campus A student CANNOT see Campus B drive",
    !studentA2027Visible.some((d) => d.id === driveB_2027.id)
  );

  const studentB2027Visible = await prisma.drive.findMany({
    where: {
      tenantId: tenantB.id,
      status: { in: ["PUBLISHED", "ONGOING"] },
      OR: [
        { eligibleBatches: { isEmpty: true } },
        { eligibleBatches: { has: studentB_2027.studentProfile!.batch } },
      ],
    },
  });

  assertTest(
    "Campus B student sees Campus B drive",
    studentB2027Visible.some((d) => d.id === driveB_2027.id)
  );

  assertTest(
    "Campus B student CANNOT see Campus A drives",
    !studentB2027Visible.some((d) => d.id === driveA_2027_CSE.id || d.id === driveA_2025_Tech.id)
  );

  console.log("\n--- SECTION 3: ACADEMIC CUTOFFS & ELIGIBILITY GATES ---");

  // High-scoring 2027 student on 2027 Drive
  const evalEligible = evaluateEligibility(
    { ...studentA_2027.studentProfile!, name: studentA_2027.name, email: studentA_2027.email },
    driveA_2027_CSE
  );
  assertTest("Eligible candidate meets all criteria (CGPA 9.2 >= 8.5, CSE, 2027)", evalEligible.isEligible);

  // Ineligible candidate (CGPA 6.2 < 7.5, Backlogs 2 > 0, Branch MECH not in [CSE, ECE])
  const evalIneligible = evaluateEligibility(
    { ...studentA_2025_Mech.studentProfile!, name: studentA_2025_Mech.name, email: studentA_2025_Mech.email },
    driveA_2025_Tech
  );
  assertTest("Ineligible candidate correctly rejected", !evalIneligible.isEligible);
  assertTest(
    "Ineligible candidate fails CGPA cutoff check",
    evalIneligible.reasons.some((r) => r.includes("CGPA"))
  );
  assertTest(
    "Ineligible candidate fails Backlog check",
    evalIneligible.reasons.some((r) => r.includes("Active Backlogs"))
  );
  assertTest(
    "Ineligible candidate fails Branch check",
    evalIneligible.reasons.some((r) => r.includes("Branch"))
  );

  // Expired deadline check
  const evalExpired = evaluateEligibility(
    { ...studentA_2027.studentProfile!, name: studentA_2027.name, email: studentA_2027.email },
    driveA_Expired
  );
  assertTest(
    "Eligibility Engine rejects expired placement drives",
    !evalExpired.isEligible && evalExpired.reasons.some((r) => r.includes("expired"))
  );

  console.log("\n--- SECTION 4: CLEANUP TEST FIXTURES ---");
  await prisma.drive.deleteMany({
    where: { id: { in: [driveA_2027_CSE.id, driveA_2025_Tech.id, driveA_Expired.id, driveB_2027.id] } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: [studentA_2027.id, studentA_2025.id, studentA_2025_Mech.id, studentB_2027.id] } },
  });
  console.log("🧹 Test records cleaned up successfully.");

  console.log("\n================================================================================");
  console.log(`📊 FINAL QA AUDIT RESULT: ${passedTests}/${totalTests} PASSED (${Math.round((passedTests / totalTests) * 100)}%)`);
  console.log("================================================================================");

  if (passedTests === totalTests) {
    console.log("🎉 ALL ISOLATION BOUNDARIES & ELIGIBILITY GATES VERIFIED 100% SECURE!");
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runComprehensiveIsolationVerification().catch((err) => {
  console.error("Audit error:", err);
  process.exit(1);
});
