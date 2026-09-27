import dotenv from "dotenv";
dotenv.config();

import { prisma } from "../src/lib/prisma";
import { signAccessToken } from "../src/lib/jwt";
import { evaluateEligibility } from "../src/lib/eligibility";

async function testBatchIsolation() {
  console.log("==============================================================");
  console.log("🔒 TESTING STRICT BATCH ISOLATION & VISIBILITY GUARANTEES");
  console.log("==============================================================");

  let tenant = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      tenant = await prisma.tenant.findFirst();
      if (tenant) break;
    } catch (err) {
      console.log(`Retrying DB connection (${attempt}/3)...`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  if (!tenant) {
    console.error("No tenant found.");
    process.exit(1);
  }

  const timestamp = Date.now();

  // Create two test students with different graduation batches
  const student2025User = await prisma.user.create({
    data: {
      email: `student2025_${timestamp}@test.edu`,
      name: "Batch 2025 Student",
      role: "STUDENT",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `2025_${timestamp}`,
          branch: "CSE",
          batch: 2025,
          cgpa: 8.5,
          activeBacklogs: 0,
        },
      },
    },
    include: { studentProfile: true },
  });

  const student2027User = await prisma.user.create({
    data: {
      email: `student2027_${timestamp}@test.edu`,
      name: "Batch 2027 Student",
      role: "STUDENT",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `2027_${timestamp}`,
          branch: "CSE",
          batch: 2027,
          cgpa: 9.0,
          activeBacklogs: 0,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Create Drive targeted strictly for Batch 2027
  const drive2027 = await prisma.drive.create({
    data: {
      tenantId: tenant.id,
      companyName: `Batch2027_Only_Corp_${timestamp}`,
      roleTitle: "Junior Software Intern (2027 Batch)",
      jobDescription: "Exclusive 2027 batch campus placement drive.",
      location: "Bangalore",
      ctcLpa: 15.0,
      eligibleBranches: ["CSE"],
      eligibleBatches: [2027], // 2027 ONLY
      minCgpa: 7.0,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 86400000),
      status: "PUBLISHED",
    },
  });

  // Create Drive targeted strictly for Batch 2025
  const drive2025 = await prisma.drive.create({
    data: {
      tenantId: tenant.id,
      companyName: `Batch2025_Only_Corp_${timestamp}`,
      roleTitle: "Full Time SWE (2025 Batch)",
      jobDescription: "Exclusive 2025 batch graduating hire.",
      location: "Hyderabad",
      ctcLpa: 20.0,
      eligibleBranches: ["CSE"],
      eligibleBatches: [2025], // 2025 ONLY
      minCgpa: 7.0,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 86400000),
      status: "PUBLISHED",
    },
  });

  console.log("\n📦 Test Data Created:");
  console.log(`  - Student 2025 ID: ${student2025User.id} (Batch: ${student2025User.studentProfile?.batch})`);
  console.log(`  - Student 2027 ID: ${student2027User.id} (Batch: ${student2027User.studentProfile?.batch})`);
  console.log(`  - Drive 2027 ID: ${drive2027.id} (Eligible Batches: [${drive2027.eligibleBatches.join(", ")}])`);
  console.log(`  - Drive 2025 ID: ${drive2025.id} (Eligible Batches: [${drive2025.eligibleBatches.join(", ")}])`);

  let passes = 0;
  let tests = 0;

  // TEST 1: Visibility check for 2025 student (Should see 2025 drive, NOT 2027 drive)
  tests++;
  const student2025Drives = await prisma.drive.findMany({
    where: {
      tenantId: tenant.id,
      status: { in: ["PUBLISHED", "ONGOING"] },
      OR: [
        { eligibleBatches: { isEmpty: true } },
        { eligibleBatches: { has: student2025User.studentProfile!.batch } },
      ],
    },
  });

  const can2025See2027 = student2025Drives.some((d) => d.id === drive2027.id);
  const can2025See2025 = student2025Drives.some((d) => d.id === drive2025.id);

  if (!can2025See2027 && can2025See2025) {
    console.log("  ✅ [PASS] 2025 Student cannot see 2027 drive, but can see 2025 drive.");
    passes++;
  } else {
    console.error("  ❌ [FAIL] 2025 Student visibility check failed.", { can2025See2027, can2025See2025 });
  }

  // TEST 2: Visibility check for 2027 student (Should see 2027 drive, NOT 2025 drive)
  tests++;
  const student2027Drives = await prisma.drive.findMany({
    where: {
      tenantId: tenant.id,
      status: { in: ["PUBLISHED", "ONGOING"] },
      OR: [
        { eligibleBatches: { isEmpty: true } },
        { eligibleBatches: { has: student2027User.studentProfile!.batch } },
      ],
    },
  });

  const can2027See2027 = student2027Drives.some((d) => d.id === drive2027.id);
  const can2027See2025 = student2027Drives.some((d) => d.id === drive2025.id);

  if (can2027See2027 && !can2027See2025) {
    console.log("  ✅ [PASS] 2027 Student can see 2027 drive, and CANNOT see 2025 drive.");
    passes++;
  } else {
    console.error("  ❌ [FAIL] 2027 Student visibility check failed.", { can2027See2027, can2027See2025 });
  }

  // TEST 3: Eligibility engine evaluation for 2025 student applying to 2027 drive (Should fail with Batch mismatch)
  tests++;
  const eval2025on2027 = evaluateEligibility(
    {
      ...student2025User.studentProfile!,
      name: student2025User.name,
      email: student2025User.email,
    },
    drive2027
  );

  if (!eval2025on2027.isEligible && eval2025on2027.reasons.some((r) => r.includes("Batch: Class of 2025 not in [2027]"))) {
    console.log("  ✅ [PASS] Eligibility Engine correctly rejects 2025 student for 2027 drive:", eval2025on2027.reasons[0]);
    passes++;
  } else {
    console.error("  ❌ [FAIL] Eligibility engine failed to reject 2025 student on 2027 drive:", eval2025on2027);
  }

  // TEST 4: Eligibility engine evaluation for 2027 student applying to 2027 drive (Should succeed)
  tests++;
  const eval2027on2027 = evaluateEligibility(
    {
      ...student2027User.studentProfile!,
      name: student2027User.name,
      email: student2027User.email,
    },
    drive2027
  );

  if (eval2027on2027.isEligible) {
    console.log("  ✅ [PASS] Eligibility Engine correctly approves 2027 student for 2027 drive.");
    passes++;
  } else {
    console.error("  ❌ [FAIL] Eligibility engine failed to approve 2027 student on 2027 drive:", eval2027on2027);
  }

  // Cleanup test data
  console.log("\n🧹 Cleaning up test batch isolation data...");
  await prisma.drive.deleteMany({
    where: { id: { in: [drive2027.id, drive2025.id] } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: [student2025User.id, student2027User.id] } },
  });
  console.log("✨ Test cleanup finished.");

  console.log("\n==============================================================");
  console.log(`📊 BATCH ISOLATION TEST SUMMARY: ${passes}/${tests} PASSED (${Math.round((passes / tests) * 100)}%)`);
  console.log("==============================================================");

  if (passes === tests) {
    console.log("🎉 ALL BATCH ISOLATION AND VISIBILITY GUARANTEES VERIFIED!");
    process.exit(0);
  } else {
    process.exit(1);
  }
}

testBatchIsolation().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
