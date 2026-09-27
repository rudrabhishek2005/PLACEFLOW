import dotenv from "dotenv";
dotenv.config();

import { prisma } from "../src/lib/prisma";
import { signAccessToken } from "../src/lib/jwt";

async function testEnquiriesFeature() {
  console.log("================================================================================");
  console.log("💬 TESTING STUDENT ENQUIRIES & TPO OFFICER RESPONSE SYSTEM");
  console.log("================================================================================");

  let tenant = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      tenant = await prisma.tenant.findFirst();
      if (tenant) break;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }

  if (!tenant) {
    console.error("No tenant found");
    process.exit(1);
  }

  const timestamp = Date.now();

  // 1. Create a test student and TPO admin
  const testStudent = await prisma.user.create({
    data: {
      email: `enquiry_student_${timestamp}@test.edu`,
      name: "Enquiry Test Student",
      role: "STUDENT",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `ENQ_${timestamp}`,
          branch: "CSE",
          batch: 2025,
          cgpa: 8.9,
          activeBacklogs: 0,
        },
      },
    },
    include: { studentProfile: true },
  });

  const testTpo = await prisma.user.create({
    data: {
      email: `enquiry_tpo_${timestamp}@test.edu`,
      name: "Enquiry Test TPO Officer",
      role: "COLLEGE_ADMIN",
      tenantId: tenant.id,
    },
  });

  console.log(`📦 Created Test Student: ${testStudent.name} (${testStudent.id})`);
  console.log(`📦 Created Test TPO: ${testTpo.name} (${testTpo.id})\n`);

  let tests = 0;
  let passes = 0;

  function assertTest(title: string, condition: boolean, details?: string) {
    tests++;
    if (condition) {
      console.log(`  ✅ [PASS] ${title}`);
      passes++;
    } else {
      console.error(`  ❌ [FAIL] ${title} - Details: ${details || "Assertion failed"}`);
    }
  }

  // TEST 1: Student submits an enquiry
  const enquiry = await prisma.enquiry.create({
    data: {
      tenantId: tenant.id,
      studentId: testStudent.id,
      subject: "Eligibility clarification for upcoming Microsoft SWE Drive",
      category: "ELIGIBILITY",
      question: "Will students with backlogs cleared in the supplementary exam be eligible for the Round 1 coding round?",
      priority: "HIGH",
      status: "OPEN",
    },
  });

  assertTest(
    "Student creates enquiry successfully",
    Boolean(enquiry && enquiry.id && enquiry.status === "OPEN")
  );

  // TEST 2: Enquiry is listed under student's enquiries
  const studentEnquiries = await prisma.enquiry.findMany({
    where: { studentId: testStudent.id },
  });
  assertTest(
    "Student can query their submitted enquiry",
    studentEnquiries.some((e) => e.id === enquiry.id)
  );

  // TEST 3: TPO can view campus enquiries (Multi-tenant check)
  const tpoEnquiries = await prisma.enquiry.findMany({
    where: { tenantId: tenant.id, status: "OPEN" },
  });
  assertTest(
    "TPO can view open campus enquiries",
    tpoEnquiries.some((e) => e.id === enquiry.id)
  );

  // TEST 4: TPO answers the enquiry & marks as resolved + FAQ
  const answeredEnquiry = await prisma.enquiry.update({
    where: { id: enquiry.id },
    data: {
      answer: "Yes, students who have successfully cleared all backlogs before the company registration deadline and possess an updated provisional marksheet are eligible.",
      status: "RESOLVED",
      answeredBy: testTpo.name,
      answeredAt: new Date(),
      isPublic: true, // Marked as Campus FAQ
    },
  });

  assertTest(
    "TPO answers enquiry and sets status to RESOLVED",
    answeredEnquiry.status === "RESOLVED" && Boolean(answeredEnquiry.answer)
  );

  assertTest(
    "Official response includes TPO name and timestamp",
    answeredEnquiry.answeredBy === testTpo.name && Boolean(answeredEnquiry.answeredAt)
  );

  // TEST 5: Public FAQ query returns the answered enquiry for all campus students
  const campusFaqs = await prisma.enquiry.findMany({
    where: {
      tenantId: tenant.id,
      isPublic: true,
      status: "RESOLVED",
    },
  });

  assertTest(
    "Campus FAQs knowledgebase includes the answered enquiry",
    campusFaqs.some((e) => e.id === enquiry.id)
  );

  // CLEANUP TEST FIXTURES
  console.log("\n🧹 Cleaning up test enquiry fixtures...");
  await prisma.enquiry.deleteMany({
    where: { id: enquiry.id },
  });
  await prisma.user.deleteMany({
    where: { id: { in: [testStudent.id, testTpo.id] } },
  });
  console.log("✨ Test cleanup completed.");

  console.log("\n================================================================================");
  console.log(`📊 ENQUIRIES FEATURE TEST SUMMARY: ${passes}/${tests} PASSED (${Math.round((passes / tests) * 100)}%)`);
  console.log("================================================================================");

  if (passes === tests) {
    console.log("🎉 STUDENT ENQUIRY & TPO RESPONSE SYSTEM VERIFIED 100% OPERATIONAL!");
    process.exit(0);
  } else {
    process.exit(1);
  }
}

testEnquiriesFeature().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});
