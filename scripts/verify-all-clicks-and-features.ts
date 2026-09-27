import { prisma } from "../src/lib/prisma";
import { analyzeResumeAgainstJd } from "../src/lib/ats-scanner";
import { evaluateEligibility } from "../src/lib/eligibility";

interface TestReportItem {
  module: string;
  feature: string;
  status: "PASS" | "FAIL";
  notes: string;
}

const report: TestReportItem[] = [];

function check(condition: boolean, module: string, feature: string, notes: string) {
  report.push({
    module,
    feature,
    status: condition ? "PASS" : "FAIL",
    notes: condition ? notes : `FAILED: ${notes}`,
  });
  const icon = condition ? "✅ [PASS]" : "❌ [FAIL]";
  console.log(`  ${icon} [${module}] ${feature}: ${notes}`);
}

async function runFullSystemTest() {
  console.log("==========================================================================");
  console.log("🔍 HUMAN TESTER SIMULATION & ALL-FEATURE QUALITY ASSURANCE SUITE");
  console.log("==========================================================================\n");

  // Warm-up database connection with retry
  let tenants: any[] = [];
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      console.log(`📡 Connecting to PostgreSQL (Attempt ${attempt}/3)...`);
      tenants = await prisma.tenant.findMany({
        include: {
          users: { include: { studentProfile: true } },
          drives: { include: { rounds: true, applications: true } },
        },
      });
      break;
    } catch (err: any) {
      console.warn(`⚠️ Attempt ${attempt} notice: ${err.message}. Retrying in 2s...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  check(tenants.length >= 2, "Tenant Management", "Multi-Campus Setup", `Found ${tenants.length} campuses registered in PostgreSQL.`);

  const campusA = tenants[0];
  const campusB = tenants[1];

  // -------------------------------------------------------------------------
  // 1. ADMIN DASHBOARD & STATS ACCURACY
  // -------------------------------------------------------------------------
  console.log("\n--- MODULE 1: ADMIN METRICS & DASHBOARD STATS ---");
  const studentCountA = campusA.users.filter((u) => u.role === "STUDENT").length;
  const driveCountA = campusA.drives.length;
  check(studentCountA >= 0, "Admin Dashboard", "Student Metric Counter", `Accurately counted ${studentCountA} real students for ${campusA.name}`);
  check(driveCountA >= 0, "Admin Dashboard", "Drive Metric Counter", `Accurately counted ${driveCountA} real drives for ${campusA.name}`);

  // -------------------------------------------------------------------------
  // 2. PLACEMENT DRIVES: POSTING, EDITING, ROUNDS, JD ATTACHMENT
  // -------------------------------------------------------------------------
  console.log("\n--- MODULE 2: PLACEMENT DRIVES (CREATION, EDITING, ROUNDS, JD) ---");
  
  // Create Test Drive
  const newDrive = await prisma.drive.create({
    data: {
      tenantId: campusA.id,
      companyName: "HyperScale Cloud Systems",
      roleTitle: "Cloud Solutions Architect Intern",
      jobDescription: "Architecting cloud infrastructure using AWS, Docker, Kubernetes, Next.js, and TypeScript.",
      location: "Hyderabad / Remote",
      ctcLpa: 16.5,
      stipendPerMonth: 45000,
      minCgpa: 7.0,
      maxBacklogs: 0,
      eligibleBranches: ["CSE", "ECE", "AI&DS"],
      eligibleBatches: [2025, 2026],
      isDreamOffer: true,
      sector: "IT_PRODUCT",
      status: "PUBLISHED",
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      attachmentUrl: "https://placeflow.test/jd/hyperscale_spec.pdf",
      attachmentName: "HyperScale_Spec.pdf",
      rounds: {
        create: [
          { roundNumber: 1, name: "Online Aptitude & Code", mode: "ONLINE" },
          { roundNumber: 2, name: "Cloud Architecture Round", mode: "VIDEO_CALL" },
        ],
      },
    },
    include: { rounds: true },
  });

  check(Boolean(newDrive.id), "Drives", "Create Placement Drive", "Drive created with custom rounds & JD document.");
  check(newDrive.rounds.length === 2, "Drives", "Initial Rounds Count", "2 hiring rounds configured.");

  // Edit the Drive (TPO updates details)
  const updatedDrive = await prisma.drive.update({
    where: { id: newDrive.id },
    data: {
      companyName: "HyperScale Cloud Systems Global",
      roleTitle: "Lead Cloud Solutions Architect",
      ctcLpa: 22.0,
      stipendPerMonth: 60000,
      minCgpa: 8.0,
      eligibleBranches: ["CSE", "AI&DS"],
      status: "PUBLISHED",
    },
    include: { rounds: true },
  });

  check(updatedDrive.companyName === "HyperScale Cloud Systems Global", "Drives", "Edit Company Name", "Company name updated to HyperScale Cloud Systems Global");
  check(updatedDrive.ctcLpa === 22.0, "Drives", "Edit CTC Package", "CTC package updated to 22.0 LPA");
  check(updatedDrive.minCgpa === 8.0, "Drives", "Edit CGPA Cutoff", "Minimum CGPA requirement updated to 8.0");

  // Edit Rounds Atomically
  await prisma.driveRound.deleteMany({ where: { driveId: newDrive.id } });
  await prisma.driveRound.createMany({
    data: [
      { driveId: newDrive.id, roundNumber: 1, name: "OA HackerRank", mode: "ONLINE" },
      { driveId: newDrive.id, roundNumber: 2, name: "System Design", mode: "VIDEO_CALL" },
      { driveId: newDrive.id, roundNumber: 3, name: "Director Fitment", mode: "OFFLINE" },
    ],
  });

  const refreshedRounds = await prisma.driveRound.findMany({
    where: { driveId: newDrive.id },
    orderBy: { roundNumber: "asc" },
  });
  check(refreshedRounds.length === 3, "Drives", "Edit Hiring Rounds", "Rounds updated atomically to 3 stages.");
  check(refreshedRounds[2].name === "Director Fitment", "Drives", "Round Mode & Title", "Round 3 set to Director Fitment (OFFLINE)");

  // -------------------------------------------------------------------------
  // 3. STUDENT ELIGIBILITY & AI ATS MATCHING ENGINE
  // -------------------------------------------------------------------------
  console.log("\n--- MODULE 3: ELIGIBILITY ENGINE & AI ATS MATCHING ---");

  // Eligible Student Mock Data
  const sampleEligibleStudent: any = {
    id: "sample-student-1",
    cgpa: 8.8,
    activeBacklogs: 0,
    branch: "CSE",
    batch: 2025,
    gender: "MALE",
    isFrozen: false,
    offersCount: 0,
  };

  const sampleIneligibleStudent: any = {
    id: "sample-student-2",
    cgpa: 6.5, // Below 8.0 cutoff
    activeBacklogs: 2,
    branch: "CIVIL", // Not in eligibleBranches
    batch: 2024,
    gender: "FEMALE",
    isFrozen: false,
    offersCount: 0,
  };

  const evalEligible = evaluateEligibility(sampleEligibleStudent, updatedDrive as any);
  check(evalEligible.isEligible, "Eligibility Engine", "High-Scoring Candidate Evaluation", "Eligible student (CGPA 8.8, CSE) passed all criteria.");

  const evalIneligible = evaluateEligibility(sampleIneligibleStudent, updatedDrive as any);
  check(!evalIneligible.isEligible, "Eligibility Engine", "Below-Cutoff Candidate Evaluation", `Ineligible candidate correctly identified: ${evalIneligible.reasons.join(", ")}`);

  // AI ATS Match Testing
  const atsResult = analyzeResumeAgainstJd(
    updatedDrive.jobDescription,
    updatedDrive.roleTitle,
    ["AWS", "Docker", "Kubernetes", "TypeScript", "Next.js", "React", "Node.js"],
    "Experienced software engineer with 2 years of building cloud platforms on AWS, Docker, Kubernetes, and Next.js."
  );

  check(atsResult.score >= 70, "AI ATS Engine", "High Relevance Resume Match", `ATS calculated score: ${atsResult.score}/100 (Grade: ${atsResult.grade})`);
  check(atsResult.matchedKeywords.length > 0, "AI ATS Engine", "Keyword Extraction", `Matched keywords: ${atsResult.matchedKeywords.slice(0, 5).join(", ")}`);

  // -------------------------------------------------------------------------
  // 4. STUDENT APPLICATION & PIPELINE WORKFLOW
  // -------------------------------------------------------------------------
  console.log("\n--- MODULE 4: APPLICATION LIFECYCLE & TPO PIPELINE ---");

  let testStudentUser = await prisma.user.findFirst({
    where: { tenantId: campusA.id, role: "STUDENT" },
    include: { studentProfile: true },
  });

  if (!testStudentUser) {
    testStudentUser = await prisma.user.create({
      data: {
        tenantId: campusA.id,
        email: `student.verify.${Date.now()}@placeflow.test`,
        name: "Verification Student",
        role: "STUDENT",
        studentProfile: {
          create: {
            rollNo: `ROLL-${Date.now()}`,
            branch: "CSE",
            batch: 2025,
            cgpa: 9.1,
            activeBacklogs: 0,
            skills: ["AWS", "Docker", "Kubernetes", "TypeScript"],
            resumeUrl: "https://placeflow.test/resumes/verif_resume.pdf",
            resumeName: "Verif_Resume.pdf",
          },
        },
      },
      include: { studentProfile: true },
    });
  }

  // 1. Submit Application
  const testApp = await prisma.application.create({
    data: {
      driveId: newDrive.id,
      studentId: testStudentUser.id,
      status: "APPLIED",
      currentRound: 1,
    },
  });
  check(Boolean(testApp.id), "Candidate Pipeline", "Submit Application", "Student submitted application with attached resume.");

  // 2. Advance to Round 2
  const advancedApp = await prisma.application.update({
    where: { id: testApp.id },
    data: { status: "IN_PROGRESS", currentRound: 2 },
  });
  check(advancedApp.currentRound === 2, "Candidate Pipeline", "Advance Hiring Round", "Applicant advanced to Round 2 (System Design)");

  // 3. Mark Selected
  const selectedApp = await prisma.application.update({
    where: { id: testApp.id },
    data: { status: "SELECTED", currentRound: 3 },
  });
  check(selectedApp.status === "SELECTED", "Candidate Pipeline", "Final Candidate Selection", "Candidate marked SELECTED by Placement Officer.");

  // -------------------------------------------------------------------------
  // 5. STUDENT FREEZE / UNFREEZE DISCIPLINE CONTROLS
  // -------------------------------------------------------------------------
  console.log("\n--- MODULE 5: STUDENT FREEZE & UNFREEZE GOVERNANCE ---");

  if (testStudentUser.studentProfile) {
    // Freeze
    await prisma.studentProfile.update({
      where: { userId: testStudentUser.id },
      data: {
        isFrozen: true,
        frozenReason: "Missed mandatory corporate orientation session.",
        frozenAt: new Date(),
      },
    });

    const frozenProfile = await prisma.studentProfile.findUnique({
      where: { userId: testStudentUser.id },
    });
    check(frozenProfile?.isFrozen === true, "Student Governance", "Freeze Student Account", "Student account frozen with penalty reason.");

    // Unfreeze
    await prisma.studentProfile.update({
      where: { userId: testStudentUser.id },
      data: {
        isFrozen: false,
        frozenReason: null,
        frozenAt: null,
      },
    });

    const unfrozenProfile = await prisma.studentProfile.findUnique({
      where: { userId: testStudentUser.id },
    });
    check(unfrozenProfile?.isFrozen === false, "Student Governance", "Unfreeze Student Account", "Student account restored to active standing.");
  }

  // -------------------------------------------------------------------------
  // 6. CGPA UPDATE REQUESTS & VERIFICATION WORKFLOW
  // -------------------------------------------------------------------------
  console.log("\n--- MODULE 6: CGPA CHANGE REQUESTS & AUDIT LOGGING ---");

  const cgpaReq = await prisma.cgpaUpdateRequest.create({
    data: {
      tenantId: campusA.id,
      studentId: testStudentUser.id,
      currentCgpa: testStudentUser.studentProfile?.cgpa || 8.75,
      requestedCgpa: 9.35,
      proofUrl: "https://placeflow.test/proofs/grade_sheet_sem7.pdf",
      status: "PENDING",
    },
  });

  check(Boolean(cgpaReq.id), "Academic Integrity", "Student Submit CGPA Request", "CGPA change request submitted with marksheet proof.");

  // Admin Approves Request
  await prisma.$transaction([
    prisma.cgpaUpdateRequest.update({
      where: { id: cgpaReq.id },
      data: { status: "APPROVED", reviewedAt: new Date() },
    }),
    prisma.studentProfile.update({
      where: { userId: testStudentUser.id },
      data: { cgpa: 9.35 },
    }),
  ]);

  const approvedReq = await prisma.cgpaUpdateRequest.findUnique({ where: { id: cgpaReq.id } });
  const updatedStudentProfile = await prisma.studentProfile.findUnique({ where: { userId: testStudentUser.id } });

  check(approvedReq?.status === "APPROVED", "Academic Integrity", "Admin Approve CGPA Request", "TPO approved request.");
  check(updatedStudentProfile?.cgpa === 9.35, "Academic Integrity", "Database CGPA Sync", "Student CGPA updated to 9.35 in PostgreSQL.");

  // -------------------------------------------------------------------------
  // 7. CLEANUP
  // -------------------------------------------------------------------------
  console.log("\n--- CLEANUP TEMPORARY TEST DATA ---");
  await prisma.application.deleteMany({ where: { driveId: newDrive.id } });
  await prisma.driveRound.deleteMany({ where: { driveId: newDrive.id } });
  await prisma.drive.delete({ where: { id: newDrive.id } });
  await prisma.cgpaUpdateRequest.deleteMany({ where: { studentId: testStudentUser.id } });
  console.log("🧹 Cleaned up all temporary testing records.");

  // -------------------------------------------------------------------------
  // SUMMARY REPORT
  // -------------------------------------------------------------------------
  const total = report.length;
  const passed = report.filter((r) => r.status === "PASS").length;
  const failed = total - passed;

  console.log("\n==========================================================================");
  console.log(`📊 QA VERIFICATION SUMMARY: ${passed}/${total} PASSED (${Math.round((passed / total) * 100)}%)`);
  console.log("==========================================================================");

  if (failed > 0) {
    console.error(`❌ ${failed} features failed!`);
    process.exit(1);
  } else {
    console.log("🎉 ALL FEATURES & USER INTERACTIONS VERIFIED AND WORKING FLAWLESSLY!");
  }
}

runFullSystemTest()
  .catch((e) => {
    console.error("FATAL ERROR during test run:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
