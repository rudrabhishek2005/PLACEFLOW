import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 6");
  console.log("   Job Posting Full Detail Fields & Notifications");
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

  // 1. Warm up Neon and fetch target tenant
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
      console.log(`Neon warming up, retrying in 2s (attempt ${attempt}/3)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  if (!tenant) throw new Error("No tenant found in Neon database for testing.");

  // Create an eligible student (Student E)
  const eligibleEmail = `f6.eligible.${Date.now()}@student.edu`;
  const studentE = await prisma.user.create({
    data: {
      name: "Tanya Sharma",
      email: eligibleEmail,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `F6-E-${Date.now()}`,
          branch: "CSE",
          batch: 2026,
          cgpa: 9.3,
          activeBacklogs: 0,
          gender: "Female",
        },
      },
    },
    include: { studentProfile: true },
  });

  // Create an ineligible student (Student I) - CGPA 6.8 < 8.5
  const ineligibleEmail = `f6.ineligible.${Date.now()}@student.edu`;
  const studentI = await prisma.user.create({
    data: {
      name: "Ineligible Alex",
      email: ineligibleEmail,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `F6-I-${Date.now()}`,
          branch: "CIVIL",
          batch: 2025,
          cgpa: 6.8,
          activeBacklogs: 2,
          gender: "Male",
        },
      },
    },
    include: { studentProfile: true },
  });

  const testCompany = `Stripe Global ${Date.now()}`;
  let createdDriveId: string | null = null;
  let legacyDriveId: string | null = null;

  try {
    // ------------------------------------------------------------------------
    // TEST GROUP 1: Create Job Posting with Full Detail Fields
    // ------------------------------------------------------------------------
    console.log("\n📋 Test Group 1: Create Job Posting with All Feature 6 Fields");

    const futureDeadline = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
    const postRes = await fetch(`${BASE_URL}/api/drives`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenant.id,
        companyName: testCompany,
        roleTitle: "Distributed Systems Engineer",
        jobDescription: "Architect high-reliability payments infrastructure across global availability zones.",
        location: "Bengaluru (Hybrid)",
        attachmentUrl: "/uploads/job_descriptions/stripe-jd.pdf",
        attachmentName: "Stripe_Engineer_JD_2026.pdf",
        ctcLpa: 38.0,
        stipendPerMonth: 120000,
        isDreamOffer: true,
        sector: "FINANCE_FINTECH",
        minCgpa: 8.5,
        maxBacklogs: 0,
        eligibleBranches: ["CSE", "IT"],
        eligibleBatches: [2026],
        deadline: futureDeadline.toISOString(),
        rounds: [
          { name: "Online Coding Assessment", mode: "ONLINE" },
          { name: "Systems Design & Distributed Architecture", mode: "ONLINE" },
          { name: "Engineering Culture & Leadership", mode: "OFFLINE", venue: "Executive Boardroom" },
        ],
      }),
    });

    const postJson = await postRes.json();
    assert(postRes.status === 201, `POST /api/drives returned HTTP 201 (got ${postRes.status})`);
    assert(postJson.success === true, "Job posting creation succeeded");
    createdDriveId = postJson.data.id;

    // Verify fields stored in Neon DB
    const dbDrive = await prisma.drive.findUnique({
      where: { id: createdDriveId! },
      include: { rounds: { orderBy: { roundNumber: "asc" } }, company: true },
    });

    assert(Boolean(dbDrive), "Drive record found in Neon PostgreSQL");
    assert(dbDrive?.attachmentUrl === "/uploads/job_descriptions/stripe-jd.pdf", "JD Attachment URL stored correctly in DB");
    assert(dbDrive?.attachmentName === "Stripe_Engineer_JD_2026.pdf", "JD Attachment filename stored correctly in DB");
    assert(dbDrive?.ctcLpa === 38.0, "Salary / CTC stored correctly (38.0 LPA)");
    assert(Boolean(dbDrive?.createdAt), "Drive auto-timestamped with createdAt in DB");
    assert(dbDrive?.rounds.length === 3, `All 3 structured hiring rounds stored in DriveRound table (got ${dbDrive?.rounds.length})`);
    assert(dbDrive?.rounds[2].venue === "Executive Boardroom", "Round details (venue, mode) preserved accurately");
    assert(Boolean(dbDrive?.company), "Drive successfully linked to auto-synced Company model");

    // ------------------------------------------------------------------------
    // TEST GROUP 2: Email Notification to Eligible Students on New Job Posting
    // ------------------------------------------------------------------------
    console.log("\n📧 Test Group 2: Email Dispatch to Eligible Students");

    // Verify Eligible Student E received notification email
    const eligibleNotif = await prisma.notification.findFirst({
      where: {
        userId: studentE.id,
        type: "DRIVE",
        title: { contains: testCompany },
      },
    });
    assert(
      Boolean(eligibleNotif && eligibleNotif.title.includes("New Job Opportunity")),
      `Eligible student received new job posting email in DB: "${eligibleNotif?.title}"`
    );

    // Verify Ineligible Student I did NOT receive notification
    const ineligibleNotif = await prisma.notification.findFirst({
      where: {
        userId: studentI.id,
        type: "DRIVE",
        title: { contains: testCompany },
      },
    });
    assert(ineligibleNotif === null, "Ineligible student Alex did NOT receive the notification email");

    // ------------------------------------------------------------------------
    // TEST GROUP 3: Live Applicant Counter & Per-Student Status Tracking
    // ------------------------------------------------------------------------
    console.log("\n👥 Test Group 3: Live Applicant Counter & Application Workflow");

    // Check count before applying
    const preApplyRes = await fetch(`${BASE_URL}/api/drives?tenantId=${tenant.id}`);
    const preApplyJson = await preApplyRes.json();
    const driveBefore = preApplyJson.data.find((d: any) => d.id === createdDriveId);
    assert(driveBefore?._count?.applications === 0, "Live applicant counter starts at 0");

    // Student E applies
    const appRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        driveId: createdDriveId,
        studentId: studentE.id,
      }),
    });
    const appJson = await appRes.json();
    assert(appRes.status === 201, `Application submitted with HTTP 201 (got ${appRes.status})`);
    const appId = appJson.data.id;

    // Check count after applying (live auto-counted)
    const postApplyRes = await fetch(`${BASE_URL}/api/drives?tenantId=${tenant.id}`);
    const postApplyJson = await postApplyRes.json();
    const driveAfter = postApplyJson.data.find((d: any) => d.id === createdDriveId);
    assert(driveAfter?._count?.applications === 1, "Live applicant counter increments to 1");

    // Advance candidate status to SHORTLISTED
    const patchAppRes = await fetch(`${BASE_URL}/api/applications`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId: appId,
        status: "SHORTLISTED",
        currentRound: 2,
      }),
    });
    const patchAppJson = await patchAppRes.json();
    assert(patchAppRes.status === 200, `PATCH /api/applications returned HTTP 200 (got ${patchAppRes.status})`);
    assert(patchAppJson.data.status === "SHORTLISTED", "Application status updated to SHORTLISTED");

    // Verify student received status update email
    const statusNotif = await prisma.notification.findFirst({
      where: {
        userId: studentE.id,
        type: "STATUS",
        title: { contains: "SHORTLISTED" },
      },
    });
    assert(Boolean(statusNotif), `Student received email notification on application status change: "${statusNotif?.title}"`);

    // ------------------------------------------------------------------------
    // TEST GROUP 4: Graceful Handling of Old / Legacy Postings
    // ------------------------------------------------------------------------
    console.log("\n🛡️ Test Group 4: Graceful Handling of Old / Minimal Postings");

    // Create a legacy drive without attachments, rounds, or company relations
    const legacyDrive = await prisma.drive.create({
      data: {
        tenantId: tenant.id,
        companyName: `OldCorp Legacy ${Date.now()}`,
        roleTitle: "Junior Analyst",
        jobDescription: "General analytical responsibilities.",
        location: "Mumbai",
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
        status: "PUBLISHED",
      },
    });
    legacyDriveId = legacyDrive.id;

    const listRes = await fetch(`${BASE_URL}/api/drives?tenantId=${tenant.id}`);
    const listJson = await listRes.json();
    const legacyInList = listJson.data.find((d: any) => d.id === legacyDriveId);

    assert(Boolean(legacyInList), "Legacy drive successfully fetched in drives listing");
    assert(legacyInList.attachmentUrl === null, "Legacy drive handles null attachmentUrl gracefully");
    assert(Array.isArray(legacyInList.rounds) && legacyInList.rounds.length === 0, "Legacy drive handles empty rounds gracefully");

  } finally {
    // ------------------------------------------------------------------------
    // CLEANUP
    // ------------------------------------------------------------------------
    console.log("\n🧹 Cleaning up test artifacts from Neon database...");
    if (createdDriveId) {
      await prisma.application.deleteMany({ where: { driveId: createdDriveId } }).catch(() => {});
      await prisma.driveRound.deleteMany({ where: { driveId: createdDriveId } }).catch(() => {});
      await prisma.drive.delete({ where: { id: createdDriveId } }).catch(() => {});
    }
    if (legacyDriveId) {
      await prisma.drive.delete({ where: { id: legacyDriveId } }).catch(() => {});
    }
    await prisma.notification.deleteMany({
      where: { userId: { in: [studentE.id, studentI.id] } },
    }).catch(() => {});
    await prisma.studentProfile.deleteMany({
      where: { userId: { in: [studentE.id, studentI.id] } },
    }).catch(() => {});
    await prisma.user.deleteMany({
      where: { id: { in: [studentE.id, studentI.id] } },
    }).catch(() => {});
    await prisma.company.deleteMany({
      where: { name: { contains: "Stripe Global" } },
    }).catch(() => {});
    console.log("  Cleanup finished.");
  }

  console.log("\n=================================================");
  console.log(`📊 FEATURE 6 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main()
  .catch((err) => {
    console.error("Feature 6 Test Suite Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
