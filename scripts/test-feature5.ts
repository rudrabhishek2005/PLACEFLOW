import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 5");
  console.log("   Placement Policy & Offer Locking Workflow");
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

  // 1. Warm up Database and fetch target tenant
  let tenant: any = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      tenant = await prisma.tenant.findFirst({
        include: {
          users: { where: { role: "COLLEGE_ADMIN" } },
        },
      });
      if (tenant) break;
    } catch (e) {
      if (attempt === 3) throw e;
      console.log(`Database warming up, retrying in 2s (attempt ${attempt}/3)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  if (!tenant) throw new Error("No tenant found in database for testing.");
  console.log(`  Tenant: ${tenant.name} (${tenant.id})`);

  // Create a dedicated test student
  const studentEmail = `f5.student.${Date.now()}@student.edu`;
  const student = await prisma.user.create({
    data: {
      name: "Siddharth Menon",
      email: studentEmail,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `F5-${Date.now()}`,
          branch: "CSE",
          batch: 2026,
          cgpa: 9.1,
          activeBacklogs: 0,
          gender: "Male",
          isPlaced: false,
        },
      },
    },
    include: { studentProfile: true },
  });
  console.log(`  Created test student: ${student.name} (${student.email})`);

  // Create Regular Drive 1 (Non-Dream, e.g. 10 LPA)
  const regularDrive1 = await prisma.drive.create({
    data: {
      tenantId: tenant.id,
      companyName: `RegCorp Alpha ${Date.now()}`,
      roleTitle: "Associate Software Engineer",
      jobDescription: "Software development and engineering.",
      location: "Bengaluru",
      ctcLpa: 10.0,
      isDreamOffer: false,
      minCgpa: 7.0,
      maxBacklogs: 1,
      eligibleBatches: [2026],
      eligibleBranches: ["CSE", "IT"],
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
    },
  });

  // Create Regular Drive 2 (Non-Dream, e.g. 12 LPA)
  const regularDrive2 = await prisma.drive.create({
    data: {
      tenantId: tenant.id,
      companyName: `RegCorp Beta ${Date.now()}`,
      roleTitle: "Systems Engineer",
      jobDescription: "Backend API and systems design.",
      location: "Pune",
      ctcLpa: 12.0,
      isDreamOffer: false,
      minCgpa: 7.0,
      maxBacklogs: 1,
      eligibleBatches: [2026],
      eligibleBranches: ["CSE", "IT"],
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
    },
  });

  // Create Dream Drive (isDreamOffer: true, 28 LPA)
  const dreamDrive = await prisma.drive.create({
    data: {
      tenantId: tenant.id,
      companyName: `DreamCorp Unicorn ${Date.now()}`,
      roleTitle: "Staff Software Engineer",
      jobDescription: "Next-generation distributed architectures.",
      location: "Remote / Bengaluru",
      ctcLpa: 28.0,
      isDreamOffer: true,
      minCgpa: 8.0,
      maxBacklogs: 0,
      eligibleBatches: [2026],
      eligibleBranches: ["CSE", "IT"],
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
    },
  });

  const originalMaxOffers = tenant.maxOffersAllowed;

  try {
    // ------------------------------------------------------------------------
    // TEST GROUP 1: Campus Admin Sets Placement Policy via PATCH /api/tenants
    // ------------------------------------------------------------------------
    console.log("\n📋 Test Group 1: Define Campus Placement Policy (1-Offer Quota Rule)");

    const policyRes = await fetch(`${BASE_URL}/api/tenants`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: tenant.id,
        maxOffersAllowed: 1,
      }),
    });

    const policyJson = await policyRes.json();
    assert(policyRes.status === 200, `PATCH /api/tenants returned HTTP 200 (got ${policyRes.status})`);
    assert(policyJson.data.maxOffersAllowed === 1, "Tenant maxOffersAllowed successfully set to 1 in response");

    // Verify DB update
    const dbTenant = await prisma.tenant.findUnique({ where: { id: tenant.id } });
    assert(dbTenant?.maxOffersAllowed === 1, "Database confirms maxOffersAllowed = 1");

    // Verify student received policy update email notification in DB
    const policyEmail = await prisma.notification.findFirst({
      where: {
        userId: student.id,
        tenantId: tenant.id,
        type: "STATUS",
      },
      orderBy: { createdAt: "desc" },
    });
    assert(
      Boolean(policyEmail && policyEmail.title.includes("Placement Policy Updated")),
      `Student received policy update email in DB: "${policyEmail?.title}"`
    );

    // ------------------------------------------------------------------------
    // TEST GROUP 2: Student Applies to First Drive (Eligible & Policy Compliant)
    // ------------------------------------------------------------------------
    console.log("\n🚀 Test Group 2: Student Submits First Job Application");

    const app1Res = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: regularDrive1.id,
        studentId: student.id,
      }),
    });

    const app1Json = await app1Res.json();
    assert(app1Res.status === 201, `First application accepted with HTTP 201 (got ${app1Res.status})`);
    assert(app1Json.success === true, "First application created successfully");
    const app1Id = app1Json.data.id;

    // ------------------------------------------------------------------------
    // TEST GROUP 3: Campus Admin Selects Candidate (Offer 1 Received)
    // ------------------------------------------------------------------------
    console.log("\n🎉 Test Group 3: Candidate Selection & Offer Quota Reached Email Notice");

    const selectRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId: app1Id,
        status: "SELECTED",
      }),
    });

    const selectJson = await selectRes.json();
    assert(selectRes.status === 200, `Candidate selection returned HTTP 200 (got ${selectRes.status})`);
    assert(selectJson.data.status === "SELECTED", "Application status updated to SELECTED in response");

    // Verify student profile updated to isPlaced = true in DB
    const updatedProfile = await prisma.studentProfile.findUnique({
      where: { userId: student.id },
    });
    assert(updatedProfile?.isPlaced === true, "Student profile marked isPlaced = true in Database");
    assert(updatedProfile?.placedCompany === regularDrive1.companyName, "Student placedCompany correctly saved");

    // Verify Offer Received notification email
    const offerEmail = await prisma.notification.findFirst({
      where: {
        userId: student.id,
        type: "STATUS",
        title: { contains: "Offer Received" },
      },
    });
    assert(Boolean(offerEmail), `Candidate received Offer Selected email notification: "${offerEmail?.title}"`);

    // Verify Policy Limit Reached email notification
    const limitEmail = await prisma.notification.findFirst({
      where: {
        userId: student.id,
        type: "STATUS",
        title: { contains: "Offer Limit Reached" },
      },
    });
    assert(Boolean(limitEmail), `Candidate received Policy Quota Reached email notification: "${limitEmail?.title}"`);

    // ------------------------------------------------------------------------
    // TEST GROUP 4: Policy Enforcement - Non-Dream Drive Application Blocked
    // ------------------------------------------------------------------------
    console.log("\n🔒 Test Group 4: Policy Enforcement - Attempting Non-Dream Drive Application");

    const blockedAppRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: regularDrive2.id,
        studentId: student.id,
      }),
    });

    const blockedAppJson = await blockedAppRes.json();
    assert(blockedAppRes.status === 403, `Non-dream application blocked with HTTP 403 (got ${blockedAppRes.status})`);
    assert(Boolean(blockedAppJson.error?.includes("Placement Policy Restriction")), "Error message clearly cites Placement Policy Restriction");
    assert(Boolean(blockedAppJson.error?.includes("offer limit")), "Error message notes campus offer limit reached");

    // Verify no application was inserted into DB
    const appCount = await prisma.application.count({
      where: { driveId: regularDrive2.id, studentId: student.id },
    });
    assert(appCount === 0, "Database confirms zero application records created for blocked drive");

    // ------------------------------------------------------------------------
    // TEST GROUP 5: Dream Offer Exception Allowed
    // ------------------------------------------------------------------------
    console.log("\n✨ Test Group 5: Dream Offer Exception Permits Application");

    const dreamAppRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: dreamDrive.id,
        studentId: student.id,
      }),
    });

    const dreamAppJson = await dreamAppRes.json();
    assert(dreamAppRes.status === 201, `Dream offer application permitted with HTTP 201 (got ${dreamAppRes.status})`);
    assert(dreamAppJson.success === true, "Dream offer application submitted successfully");

    // Verify DB record
    const dreamApp = await prisma.application.findUnique({
      where: {
        driveId_studentId: {
          driveId: dreamDrive.id,
          studentId: student.id,
        },
      },
    });
    assert(Boolean(dreamApp && dreamApp.status === "APPLIED"), "Database verifies Dream Offer application saved with status APPLIED");

  } finally {
    // ------------------------------------------------------------------------
    // CLEANUP
    // ------------------------------------------------------------------------
    console.log("\n🧹 Cleaning up test artifacts from database...");
    // Restore tenant original policy
    await prisma.tenant.update({
      where: { id: tenant.id },
      data: { maxOffersAllowed: originalMaxOffers },
    }).catch(() => {});

    await prisma.notification.deleteMany({
      where: { userId: student.id },
    }).catch(() => {});

    await prisma.application.deleteMany({
      where: { studentId: student.id },
    }).catch(() => {});

    await prisma.studentProfile.deleteMany({
      where: { userId: student.id },
    }).catch(() => {});

    await prisma.user.delete({
      where: { id: student.id },
    }).catch(() => {});

    await prisma.drive.deleteMany({
      where: {
        id: { in: [regularDrive1.id, regularDrive2.id, dreamDrive.id] },
      },
    }).catch(() => {});

    console.log("  Cleanup finished.");
  }

  console.log("\n=================================================");
  console.log(`📊 FEATURE 5 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main()
  .catch((err) => {
    console.error("Feature 5 Test Suite Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
