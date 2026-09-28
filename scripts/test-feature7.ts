import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { evaluateEligibility } from "../src/lib/eligibility";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 7");
  console.log("   Explore Drives - Combinable Filters");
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
        include: { users: { where: { role: "COLLEGE_ADMIN" } } },
      });
      if (tenant) break;
    } catch (e) {
      if (attempt === 3) throw e;
      console.log(`Database warming up, retrying in 2s (attempt ${attempt}/3)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  if (!tenant) throw new Error("No tenant found in database for testing.");

  const testTenantId = tenant.id;
  const suffix = Date.now();

  console.log("\n📦 Setting up test fixtures for Feature 7 filters...");

  // Create Student A (CSE, batch 2026, CGPA 9.0)
  const studentA = await prisma.user.create({
    data: {
      name: `Student A F7 ${suffix}`,
      email: `studentA.f7.${suffix}@test.edu`,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: testTenantId,
      studentProfile: {
        create: {
          rollNo: `F7-A-${suffix}`,
          branch: "CSE",
          batch: 2026,
          cgpa: 9.0,
          activeBacklogs: 0,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Create test drives with diverse attributes
  // Drive 1: Stripe (Active, Full-Time, Dream, 28 LPA, Bangalore, CSE, 2026, minCgpa 8.5)
  const driveStripe = await prisma.drive.create({
    data: {
      tenantId: testTenantId,
      companyName: `Stripe-F7-${suffix}`,
      roleTitle: "Full-Time Backend Engineer",
      jobDescription: "Distributed systems and payments backend infrastructure.",
      location: "Bangalore",
      ctcLpa: 28.0,
      offerTypes: ["FULL_TIME", "DREAM_OFFER"],
      isDreamOffer: true,
      eligibleBranches: ["CSE"],
      eligibleBatches: [2026],
      minCgpa: 8.5,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // +10 days (Active)
      status: "PUBLISHED",
    },
  });

  // Drive 2: Adobe (Active, Internship, 8 LPA, Noida, CSE & ECE, 2026, minCgpa 7.5)
  const driveAdobe = await prisma.drive.create({
    data: {
      tenantId: testTenantId,
      companyName: `Adobe-F7-${suffix}`,
      roleTitle: "Product Intern",
      jobDescription: "Front-end and creative cloud tooling.",
      location: "Noida",
      ctcLpa: 8.0,
      offerTypes: ["INTERNSHIP"],
      isDreamOffer: false,
      eligibleBranches: ["CSE", "ECE"],
      eligibleBatches: [2026],
      minCgpa: 7.5,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // +5 days (Active)
      status: "PUBLISHED",
    },
  });

  // Drive 3: Tata Motors (Expired, Full-Time, 5.5 LPA, Pune, MECH, 2025, minCgpa 6.5)
  const driveTata = await prisma.drive.create({
    data: {
      tenantId: testTenantId,
      companyName: `TataMotors-F7-${suffix}`,
      roleTitle: "Graduate Engineer Trainee",
      jobDescription: "Powertrain and vehicle mechanical engineering.",
      location: "Pune",
      ctcLpa: 5.5,
      offerTypes: ["FULL_TIME"],
      isDreamOffer: false,
      eligibleBranches: ["MECH"],
      eligibleBatches: [2025],
      minCgpa: 6.5,
      maxBacklogs: 1,
      deadline: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // -3 days (Expired)
      status: "CLOSED",
    },
  });

  // Drive 4: McKinsey (Active, Full-Time, 16 LPA, Gurgaon, All Branches, 2025 & 2026, minCgpa 7.0)
  const driveMcKinsey = await prisma.drive.create({
    data: {
      tenantId: testTenantId,
      companyName: `McKinsey-F7-${suffix}`,
      roleTitle: "Associate Analyst",
      jobDescription: "Strategic consulting and business intelligence.",
      location: "Gurgaon",
      ctcLpa: 16.0,
      offerTypes: ["FULL_TIME"],
      isDreamOffer: false,
      eligibleBranches: ["CSE", "ECE", "MECH", "CIVIL"],
      eligibleBatches: [2025, 2026],
      minCgpa: 7.0,
      maxBacklogs: 0,
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // +14 days (Active)
      status: "PUBLISHED",
    },
  });

  // Create an application for Student A on Drive 2 (Adobe)
  const appAdobe = await prisma.application.create({
    data: {
      studentId: studentA.id,
      driveId: driveAdobe.id,
      status: "APPLIED",
      currentRound: 1,
    },
  });

  console.log("\n--- SECTION 1: API Server-Side Query Parameter Filtering ---");

  // 1. All drives for tenant
  const resAll = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}`);
  const dataAll = await resAll.json();
  assert(dataAll.success === true, "GET /api/drives returns success");
  const ourDrives = dataAll.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(ourDrives.length === 4, `All 4 test drives retrieved without filter (found ${ourDrives.length})`);

  // 2. Company filter
  const resComp = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&company=Stripe-F7-${suffix}`);
  const dataComp = await resComp.json();
  assert(
    dataComp.data.length === 1 && dataComp.data[0].id === driveStripe.id,
    "API Filter by Company returns exactly Stripe drive"
  );

  // 3. Job Type filter - DREAM
  const resDream = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&jobType=DREAM`);
  const dataDream = await resDream.json();
  const dreamMatch = dataDream.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    dreamMatch.length === 1 && dreamMatch[0].id === driveStripe.id,
    "API Filter by jobType=DREAM returns Stripe"
  );

  // 4. Job Type filter - INTERNSHIP
  const resIntern = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&jobType=INTERNSHIP`);
  const dataIntern = await resIntern.json();
  const internMatch = dataIntern.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    internMatch.length === 1 && internMatch[0].id === driveAdobe.id,
    "API Filter by jobType=INTERNSHIP returns Adobe"
  );

  // 5. Min CTC filter - minCtc=15
  const resMinCtc = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&minCtc=15`);
  const dataMinCtc = await resMinCtc.json();
  const ctcMatch = dataMinCtc.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    ctcMatch.length === 2 &&
      ctcMatch.some((d: any) => d.id === driveStripe.id) &&
      ctcMatch.some((d: any) => d.id === driveMcKinsey.id),
    `API Filter minCtc=15 returns Stripe (28 LPA) & McKinsey (16 LPA) (found ${ctcMatch.length})`
  );

  // 6. Max CTC filter - maxCtc=10
  const resMaxCtc = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&maxCtc=10`);
  const dataMaxCtc = await resMaxCtc.json();
  const maxCtcMatch = dataMaxCtc.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    maxCtcMatch.length === 2 &&
      maxCtcMatch.some((d: any) => d.id === driveAdobe.id) &&
      maxCtcMatch.some((d: any) => d.id === driveTata.id),
    `API Filter maxCtc=10 returns Adobe (8 LPA) & Tata Motors (5.5 LPA) (found ${maxCtcMatch.length})`
  );

  // 7. Deadline filter - active vs expired
  const resActive = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&deadline=active`);
  const dataActive = await resActive.json();
  const activeMatch = dataActive.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    activeMatch.length === 3 && !activeMatch.some((d: any) => d.id === driveTata.id),
    `API Filter deadline=active returns only 3 active drives, excludes expired Tata Motors (found ${activeMatch.length})`
  );

  const resExpired = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&deadline=expired`);
  const dataExpired = await resExpired.json();
  const expiredMatch = dataExpired.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    expiredMatch.length === 1 && expiredMatch[0].id === driveTata.id,
    `API Filter deadline=expired returns exactly 1 expired Tata Motors drive`
  );

  // 8. Branch filter - MECH
  const resBranch = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&branch=MECH`);
  const dataBranch = await resBranch.json();
  const branchMatch = dataBranch.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    branchMatch.length === 2 &&
      branchMatch.some((d: any) => d.id === driveTata.id) &&
      branchMatch.some((d: any) => d.id === driveMcKinsey.id),
    `API Filter branch=MECH returns Tata Motors & McKinsey (found ${branchMatch.length})`
  );

  // 9. Batch filter - 2025
  const resBatch = await fetch(`${BASE_URL}/api/drives?tenantId=${testTenantId}&batch=2025`);
  const dataBatch = await resBatch.json();
  const batchMatch = dataBatch.data.filter((d: any) =>
    [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id].includes(d.id)
  );
  assert(
    batchMatch.length === 2 &&
      batchMatch.some((d: any) => d.id === driveTata.id) &&
      batchMatch.some((d: any) => d.id === driveMcKinsey.id),
    `API Filter batch=2025 returns Tata Motors & McKinsey (found ${batchMatch.length})`
  );

  // 10. Combinable API filters: company + jobType + minCtc + deadline=active
  const resCombined = await fetch(
    `${BASE_URL}/api/drives?tenantId=${testTenantId}&company=Stripe-F7-${suffix}&jobType=DREAM&minCtc=20&deadline=active`
  );
  const dataCombined = await resCombined.json();
  assert(
    dataCombined.data.length === 1 && dataCombined.data[0].id === driveStripe.id,
    "API Combined filter (Company + JobType + MinCTC + Active Deadline) returns exactly Stripe"
  );

  console.log("\n--- SECTION 2: Client-Side Combinable Filtering Logic ---");

  // Represent drives in the format used by store-context & student page
  const allDrivesList = [
    {
      ...driveStripe,
      deadline: driveStripe.deadline.toISOString(),
      createdAt: driveStripe.createdAt.toISOString(),
    },
    {
      ...driveAdobe,
      deadline: driveAdobe.deadline.toISOString(),
      createdAt: driveAdobe.createdAt.toISOString(),
    },
    {
      ...driveTata,
      deadline: driveTata.deadline.toISOString(),
      createdAt: driveTata.createdAt.toISOString(),
    },
    {
      ...driveMcKinsey,
      deadline: driveMcKinsey.deadline.toISOString(),
      createdAt: driveMcKinsey.createdAt.toISOString(),
    },
  ] as any[];

  const studentProfileData: any = {
    id: studentA.id,
    tenantId: testTenantId,
    name: studentA.name,
    email: studentA.email,
    rollNo: studentA.studentProfile!.rollNo,
    branch: studentA.studentProfile!.branch,
    batch: studentA.studentProfile!.batch,
    cgpa: studentA.studentProfile!.cgpa,
    activeBacklogs: studentA.studentProfile!.activeBacklogs,
    skills: [],
    isPlaced: false,
  };

  const studentAppliedIds = [driveAdobe.id];

  // Helper evaluator replicating the page filter logic
  function filterPageDrives(filters: {
    searchTerm?: string;
    company?: string;
    jobType?: string;
    location?: string;
    salaryRange?: string;
    deadline?: string;
    appStatus?: string;
    branch?: string;
    batch?: string;
    eligibility?: string;
    sector?: string;
  }) {
    const {
      searchTerm = "",
      company = "ALL",
      jobType = "ALL",
      location = "ALL",
      salaryRange = "ALL",
      deadline = "ACTIVE",
      appStatus = "ALL",
      branch = "ALL",
      batch = "ALL",
      eligibility = "ALL",
      sector = "ALL",
    } = filters;

    return allDrivesList.filter((drive) => {
      // 1. Search keyword
      const matchesSearch =
        !searchTerm.trim() ||
        drive.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        drive.roleTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        drive.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (drive.jobDescription && drive.jobDescription.toLowerCase().includes(searchTerm.toLowerCase()));

      // 2. Company
      const matchesCompany = company === "ALL" || drive.companyName === company;

      // 3. Job Type
      const matchesJobType =
        jobType === "ALL" ||
        (jobType === "FULL_TIME" && (drive.offerTypes?.includes("FULL_TIME") || drive.offerTypes?.includes("INTERNSHIP_PLUS_PPO"))) ||
        (jobType === "INTERNSHIP" && (drive.offerTypes?.includes("INTERNSHIP") || drive.offerTypes?.includes("INTERNSHIP_PLUS_PPO"))) ||
        (jobType === "DREAM" && (drive.isDreamOffer || drive.offerTypes?.includes("DREAM_OFFER")));

      // 4. Location
      const matchesLocation =
        location === "ALL" || drive.location.toLowerCase() === location.toLowerCase();

      // 5. Salary Range
      const ctc = drive.ctcLpa || 0;
      const matchesSalary =
        salaryRange === "ALL" ||
        (salaryRange === "LT_6" && ctc < 6) ||
        (salaryRange === "6_TO_12" && ctc >= 6 && ctc <= 12) ||
        (salaryRange === "12_TO_20" && ctc >= 12 && ctc <= 20) ||
        (salaryRange === "GT_20" && ctc > 20);

      // 6. Application deadline
      const isExpired = drive.deadline ? new Date(drive.deadline).getTime() < Date.now() : false;
      const matchesDeadline =
        deadline === "ALL" ||
        (deadline === "ACTIVE" && !isExpired) ||
        (deadline === "EXPIRED" && isExpired);

      // 7. Application status
      const hasApplied = studentAppliedIds.includes(drive.id);
      const matchesAppStatus =
        appStatus === "ALL" ||
        (appStatus === "APPLIED" && hasApplied) ||
        (appStatus === "NOT_APPLIED" && !hasApplied);

      // 8. Branch
      const matchesBranch =
        branch === "ALL" ||
        !drive.eligibleBranches ||
        drive.eligibleBranches.length === 0 ||
        drive.eligibleBranches.includes(branch);

      // 9. Batch
      const matchesBatch =
        batch === "ALL" ||
        !drive.eligibleBatches ||
        drive.eligibleBatches.length === 0 ||
        drive.eligibleBatches.includes(Number(batch));

      // 10. Eligibility
      const { isEligible } = evaluateEligibility(studentProfileData, drive);
      const matchesEligibility =
        eligibility === "ALL" ||
        (eligibility === "ELIGIBLE" && isEligible) ||
        (eligibility === "INELIGIBLE" && !isEligible);

      // 11. Sector
      const matchesSector = sector === "ALL" || drive.sector === sector;

      return (
        matchesSearch &&
        matchesCompany &&
        matchesJobType &&
        matchesLocation &&
        matchesSalary &&
        matchesDeadline &&
        matchesAppStatus &&
        matchesBranch &&
        matchesBatch &&
        matchesEligibility &&
        matchesSector
      );
    });
  }

  // 12. Default view: Deadline="ACTIVE", all other defaults
  const defaultView = filterPageDrives({});
  assert(
    defaultView.length === 3 &&
      defaultView.some((d) => d.id === driveStripe.id) &&
      defaultView.some((d) => d.id === driveAdobe.id) &&
      defaultView.some((d) => d.id === driveMcKinsey.id) &&
      !defaultView.some((d) => d.id === driveTata.id),
    "Client Default view displays all 3 active drives and excludes expired drive"
  );

  // 13. Company filter
  const companyView = filterPageDrives({ company: driveStripe.companyName });
  assert(
    companyView.length === 1 && companyView[0].id === driveStripe.id,
    "Client Company filter returns single target drive"
  );

  // 14. Job Type: DREAM
  const dreamView = filterPageDrives({ jobType: "DREAM" });
  assert(
    dreamView.length === 1 && dreamView[0].id === driveStripe.id,
    "Client Job Type filter DREAM returns Stripe"
  );

  // 15. Job Type: INTERNSHIP
  const internView = filterPageDrives({ jobType: "INTERNSHIP" });
  assert(
    internView.length === 1 && internView[0].id === driveAdobe.id,
    "Client Job Type filter INTERNSHIP returns Adobe"
  );

  // 16. Location filter: "Noida"
  const noidaView = filterPageDrives({ location: "Noida" });
  assert(
    noidaView.length === 1 && noidaView[0].id === driveAdobe.id,
    "Client Location filter 'Noida' returns Adobe"
  );

  // 17. Salary Range: "12_TO_20"
  const midCtcView = filterPageDrives({ salaryRange: "12_TO_20" });
  assert(
    midCtcView.length === 1 && midCtcView[0].id === driveMcKinsey.id,
    "Client Salary Range 12-20 LPA returns McKinsey"
  );

  // 18. Salary Range: "GT_20"
  const highCtcView = filterPageDrives({ salaryRange: "GT_20" });
  assert(
    highCtcView.length === 1 && highCtcView[0].id === driveStripe.id,
    "Client Salary Range >20 LPA returns Stripe"
  );

  // 19. Salary Range: "LT_6" + Deadline="ALL"
  const lowCtcView = filterPageDrives({ salaryRange: "LT_6", deadline: "ALL" });
  assert(
    lowCtcView.length === 1 && lowCtcView[0].id === driveTata.id,
    "Client Salary Range <6 LPA (with Deadline=ALL) returns Tata Motors"
  );

  // 20. Application Status: "APPLIED"
  const appliedView = filterPageDrives({ appStatus: "APPLIED" });
  assert(
    appliedView.length === 1 && appliedView[0].id === driveAdobe.id,
    "Client Status 'APPLIED' returns exactly Adobe drive applied by student"
  );

  // 21. Application Status: "NOT_APPLIED"
  const notAppliedView = filterPageDrives({ appStatus: "NOT_APPLIED" });
  assert(
    notAppliedView.length === 2 &&
      notAppliedView.some((d) => d.id === driveStripe.id) &&
      notAppliedView.some((d) => d.id === driveMcKinsey.id),
    "Client Status 'NOT_APPLIED' returns active unapplied drives (Stripe & McKinsey)"
  );

  // 22. Branch Filter: "CSE"
  const cseView = filterPageDrives({ branch: "CSE" });
  assert(
    cseView.length === 3 && !cseView.some((d) => d.id === driveTata.id),
    "Client Branch 'CSE' matches Stripe, Adobe, and McKinsey"
  );

  // 23. Batch Filter: "2025" + Deadline="ALL"
  const batchView = filterPageDrives({ batch: "2025", deadline: "ALL" });
  assert(
    batchView.length === 2 &&
      batchView.some((d) => d.id === driveTata.id) &&
      batchView.some((d) => d.id === driveMcKinsey.id),
    "Client Batch '2025' matches Tata Motors & McKinsey"
  );

  // 24. Eligibility Filter: "ELIGIBLE"
  const eligibleView = filterPageDrives({ eligibility: "ELIGIBLE" });
  assert(
    eligibleView.length === 3 &&
      eligibleView.some((d) => d.id === driveStripe.id) &&
      eligibleView.some((d) => d.id === driveAdobe.id) &&
      eligibleView.some((d) => d.id === driveMcKinsey.id),
    "Client Eligibility filter 'ELIGIBLE' returns all drives Student A qualifies for"
  );

  // 25. Eligibility Filter: "INELIGIBLE" (with deadline="ALL")
  const ineligibleView = filterPageDrives({ eligibility: "INELIGIBLE", deadline: "ALL" });
  assert(
    ineligibleView.length === 1 && ineligibleView[0].id === driveTata.id,
    "Client Eligibility filter 'INELIGIBLE' identifies Tata Motors (Branch MECH required vs CSE student)"
  );

  // 26. Combinable Multi-filter 1: Location="Bangalore" + JobType="DREAM" + Salary="GT_20"
  const combo1 = filterPageDrives({
    location: "Bangalore",
    jobType: "DREAM",
    salaryRange: "GT_20",
  });
  assert(
    combo1.length === 1 && combo1[0].id === driveStripe.id,
    "Client Combined Filter 1 (Bangalore + Dream + >20 LPA) returns Stripe"
  );

  // 27. Combinable Multi-filter 2: Branch="CSE" + AppStatus="APPLIED" + JobType="INTERNSHIP"
  const combo2 = filterPageDrives({
    branch: "CSE",
    appStatus: "APPLIED",
    jobType: "INTERNSHIP",
  });
  assert(
    combo2.length === 1 && combo2[0].id === driveAdobe.id,
    "Client Combined Filter 2 (CSE + Applied + Internship) returns Adobe"
  );

  // 28. Combinable Multi-filter 3: Conflicting filters yielding 0 results (triggers Empty State)
  const comboEmpty = filterPageDrives({
    company: driveStripe.companyName,
    salaryRange: "LT_6",
  });
  assert(
    comboEmpty.length === 0,
    "Client Conflicting filters yield 0 results (activates Empty State UI)"
  );

  // 29. Free-text Search: "distributed"
  const search1 = filterPageDrives({ searchTerm: "distributed" });
  assert(
    search1.length === 1 && search1[0].id === driveStripe.id,
    "Client Free-text search 'distributed' in JD finds Stripe"
  );

  // 30. Free-text Search: "Gurgaon"
  const search2 = filterPageDrives({ searchTerm: "Gurgaon" });
  assert(
    search2.length === 1 && search2[0].id === driveMcKinsey.id,
    "Client Free-text search 'Gurgaon' in Location finds McKinsey"
  );

  // Cleanup test artifacts
  console.log("\n🧹 Cleaning up Feature 7 test records...");
  await prisma.application.deleteMany({ where: { id: appAdobe.id } });
  await prisma.drive.deleteMany({
    where: { id: { in: [driveStripe.id, driveAdobe.id, driveTata.id, driveMcKinsey.id] } },
  });
  await prisma.user.delete({ where: { id: studentA.id } });

  console.log("\n=================================================");
  console.log(`📊 FEATURE 7 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error("Test execution failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
