import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import * as XLSX from "xlsx";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 9");
  console.log("   Placement Report Download (CSV & Excel)");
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

  // 1. Fetch or initialize two campuses for cross-campus isolation tests
  let tenants = await prisma.tenant.findMany({
    include: { users: { where: { role: "COLLEGE_ADMIN" } } },
    take: 2,
  });

  if (tenants.length === 0) {
    throw new Error("No tenants found in Neon database for testing.");
  }

  let tenantA = tenants[0];
  let tenantB = tenants[1];

  if (!tenantB) {
    tenantB = await prisma.tenant.create({
      data: {
        name: `Test Campus B ${Date.now()}`,
        subdomain: `campusb${Date.now().toString().slice(-4)}`,
        allowedDomains: ["campusb.edu"],
        branches: ["MECH", "CIVIL"],
      },
      include: { users: { where: { role: "COLLEGE_ADMIN" } } },
    });
  }

  // Ensure active admins exist for Tenant A & Tenant B
  let adminA = tenantA.users?.find((u) => u.status === "ACTIVE") || tenantA.users?.[0];
  if (!adminA) {
    adminA = await prisma.user.create({
      data: {
        name: "Admin Campus A",
        email: `adminA.f9.${Date.now()}@${tenantA.subdomain || "campusa"}.edu`,
        role: "COLLEGE_ADMIN",
        status: "ACTIVE",
        tenantId: tenantA.id,
      },
    });
  }

  let adminB = tenantB.users?.find((u) => u.status === "ACTIVE") || tenantB.users?.[0];
  if (!adminB) {
    adminB = await prisma.user.create({
      data: {
        name: "Admin Campus B",
        email: `adminB.f9.${Date.now()}@${tenantB.subdomain || "campusb"}.edu`,
        role: "COLLEGE_ADMIN",
        status: "ACTIVE",
        tenantId: tenantB.id,
      },
    });
  }

  const suffix = Date.now();
  console.log(`\n🏢 Campus A: ${tenantA.name} (Admin: ${adminA.name})`);
  console.log(`🏢 Campus B: ${tenantB.name} (Admin: ${adminB.name})`);

  console.log("\n📦 Setting up test fixtures for Feature 9 reports...");

  // Drives
  const driveGoogle = await prisma.drive.create({
    data: {
      tenantId: tenantA.id,
      companyName: `Google-F9-${suffix}`,
      roleTitle: "Software Engineer",
      jobDescription: "Core search and infrastructure.",
      location: "Bangalore",
      ctcLpa: 35.0,
      offerTypes: ["FULL_TIME"],
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
    },
  });

  const driveAmazon = await prisma.drive.create({
    data: {
      tenantId: tenantA.id,
      companyName: `Amazon-F9-${suffix}`,
      roleTitle: "SDE Intern",
      jobDescription: "AWS Cloud services.",
      location: "Hyderabad",
      ctcLpa: 18.0,
      offerTypes: ["INTERNSHIP"],
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
    },
  });

  const driveTata = await prisma.drive.create({
    data: {
      tenantId: tenantB.id,
      companyName: `TataMotors-F9-${suffix}`,
      roleTitle: "Design Engineer",
      jobDescription: "EV mechanical design.",
      location: "Pune",
      ctcLpa: 7.5,
      offerTypes: ["FULL_TIME"],
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
    },
  });

  // Students on Campus A
  // Student 1: Placed at Google with offer letter
  const student1 = await prisma.user.create({
    data: {
      name: `Kavya Iyer F9 ${suffix}`,
      email: `kavya.f9.${suffix}@student.edu`,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenantA.id,
      studentProfile: {
        create: {
          rollNo: `F9-KI-${suffix}`,
          branch: "CSE",
          batch: 2025,
          cgpa: 9.2,
          activeBacklogs: 0,
          isPlaced: true,
          placedCompany: driveGoogle.companyName,
          placedPackageLpa: 35.0,
        },
      },
    },
    include: { studentProfile: true },
  });

  const app1 = await prisma.application.create({
    data: {
      driveId: driveGoogle.id,
      studentId: student1.id,
      status: "SELECTED",
      currentRound: 3,
      offerLetterUrl: `/uploads/offer-letters/${suffix}-Google_Offer_Kavya.pdf`,
    },
  });

  // Student 2: Placed at Amazon (no offer letter uploaded yet)
  const student2 = await prisma.user.create({
    data: {
      name: `Arjun Nair F9 ${suffix}`,
      email: `arjun.f9.${suffix}@student.edu`,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenantA.id,
      studentProfile: {
        create: {
          rollNo: `F9-AN-${suffix}`,
          branch: "ECE",
          batch: 2025,
          cgpa: 8.5,
          activeBacklogs: 0,
          isPlaced: true,
          placedCompany: driveAmazon.companyName,
          placedPackageLpa: 18.0,
        },
      },
    },
    include: { studentProfile: true },
  });

  const app2 = await prisma.application.create({
    data: {
      driveId: driveAmazon.id,
      studentId: student2.id,
      status: "SELECTED",
      currentRound: 2,
    },
  });

  // Student 3: Unplaced on Campus A
  const student3 = await prisma.user.create({
    data: {
      name: `Meera Das F9 ${suffix}`,
      email: `meera.f9.${suffix}@student.edu`,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenantA.id,
      studentProfile: {
        create: {
          rollNo: `F9-MD-${suffix}`,
          branch: "CSE",
          batch: 2026,
          cgpa: 7.8,
          activeBacklogs: 1,
          isPlaced: false,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Student 4 on Campus B: Placed at Tata Motors
  const student4 = await prisma.user.create({
    data: {
      name: `Rohan Patil F9 ${suffix}`,
      email: `rohan.f9.${suffix}@student.edu`,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenantB.id,
      studentProfile: {
        create: {
          rollNo: `F9-RP-${suffix}`,
          branch: "MECH",
          batch: 2025,
          cgpa: 8.0,
          activeBacklogs: 0,
          isPlaced: true,
          placedCompany: driveTata.companyName,
          placedPackageLpa: 7.5,
        },
      },
    },
    include: { studentProfile: true },
  });

  const app4 = await prisma.application.create({
    data: {
      driveId: driveTata.id,
      studentId: student4.id,
      status: "SELECTED",
      currentRound: 2,
      offerLetterUrl: `/uploads/offer-letters/${suffix}-Tata_Offer_Rohan.pdf`,
    },
  });

  console.log("\n🔒 SECTION 1: Campus Admin Scoping & Cross-Campus Security");

  // Campus Admin A requests Campus A report
  const resAdminA = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&requesterRole=COLLEGE_ADMIN&userTenantId=${tenantA.id}&format=csv`
  );
  assert(resAdminA.status === 200, `Campus Admin A successfully downloads Campus A report (HTTP ${resAdminA.status})`);

  const csvAdminA = await resAdminA.text();
  assert(csvAdminA.includes(student1.name), "Report contains Campus A placed student 1 (Kavya)");
  assert(csvAdminA.includes(student2.name), "Report contains Campus A placed student 2 (Arjun)");
  assert(csvAdminA.includes(student3.name), "Report contains Campus A unplaced student 3 (Meera)");
  assert(
    !csvAdminA.includes(student4.name),
    "ZERO cross-campus leakage: Campus B student 4 (Rohan) is NOT in Campus A report"
  );

  // Campus Admin A attempts to access Campus B's report
  const resCrossCampus = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantB.id}&requesterRole=COLLEGE_ADMIN&userTenantId=${tenantA.id}&format=csv`
  );
  assert(
    resCrossCampus.status === 403,
    `Cross-campus report access blocked with HTTP 403 Forbidden (got ${resCrossCampus.status})`
  );
  const dataCrossCampus = await resCrossCampus.json();
  assert(
    dataCrossCampus.error.includes("assigned campus"),
    `Error explains campus restriction: "${dataCrossCampus.error}"`
  );

  console.log("\n🌐 SECTION 2: Super Admin Multi-Campus & Combined Export");

  // Super Admin downloads all campuses combined
  const resSuperAll = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=ALL&requesterRole=SUPER_ADMIN&format=csv`
  );
  assert(resSuperAll.status === 200, `Super Admin downloads multi-campus report (HTTP ${resSuperAll.status})`);

  const csvSuperAll = await resSuperAll.text();
  assert(csvSuperAll.includes(student1.name), "Combined report includes Campus A candidate (Kavya)");
  assert(csvSuperAll.includes(student4.name), "Combined report includes Campus B candidate (Rohan)");
  assert(csvSuperAll.includes("Campus"), "Multi-campus report includes 'Campus' identification column");

  console.log("\n📄 SECTION 3: Format & Column Validation (CSV & Excel .xlsx)");

  // CSV format inspection
  const resCsv = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&format=csv`
  );
  const contentTypeCsv = resCsv.headers.get("content-type") || "";
  const dispositionCsv = resCsv.headers.get("content-disposition") || "";

  assert(contentTypeCsv.includes("text/csv"), `CSV Content-Type is correct (${contentTypeCsv})`);
  assert(dispositionCsv.includes(".csv"), `CSV Content-Disposition sets .csv filename (${dispositionCsv})`);

  const csvContent = await resCsv.text();
  const requiredHeaders = [
    "Student Name",
    "Roll No",
    "Email",
    "Branch",
    "CGPA",
    "Company",
    "Role",
    "Package (LPA)",
    "Offer Letter Link",
    "Placement Status",
  ];

  for (const header of requiredHeaders) {
    assert(csvContent.includes(header), `CSV contains required header: "${header}"`);
  }

  assert(
    csvContent.includes(app1.offerLetterUrl!),
    "CSV includes uploaded offer letter URL link for placed candidate"
  );

  // Excel (.xlsx) format inspection
  const resXlsx = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&format=xlsx`
  );
  const contentTypeXlsx = resXlsx.headers.get("content-type") || "";
  const dispositionXlsx = resXlsx.headers.get("content-disposition") || "";

  assert(
    contentTypeXlsx.includes("spreadsheetml") || contentTypeXlsx.includes("application/"),
    `Excel Content-Type is correct (${contentTypeXlsx})`
  );
  assert(dispositionXlsx.includes(".xlsx"), `Excel Content-Disposition sets .xlsx filename (${dispositionXlsx})`);

  const arrayBuffer = await resXlsx.arrayBuffer();
  const workbook = XLSX.read(Buffer.from(arrayBuffer), { type: "buffer" });
  assert(workbook.SheetNames.includes("Placement Report"), "Workbook contains 'Placement Report' worksheet");

  const worksheet = workbook.Sheets["Placement Report"];
  const parsedXlsxRows: any[] = XLSX.utils.sheet_to_json(worksheet);

  assert(parsedXlsxRows.length >= 3, `Excel sheet parsed into ${parsedXlsxRows.length} data rows`);

  const kavyaRow = parsedXlsxRows.find((r) => r["Student Name"]?.includes("Kavya"));
  assert(!!kavyaRow, "Excel report contains candidate Kavya Iyer");
  assert(kavyaRow["Placement Status"] === "Placed", "Kavya status is 'Placed'");
  assert(kavyaRow["Company"] === driveGoogle.companyName, `Kavya company is "${driveGoogle.companyName}"`);
  assert(kavyaRow["Role"] === "Software Engineer", "Kavya role is 'Software Engineer'");
  assert(kavyaRow["Offer Letter Link"] === app1.offerLetterUrl, "Kavya row contains offer letter URL");

  console.log("\n🎯 SECTION 4: Pre-Download Filtering Logic");

  // 1. Filter by Branch: branch=CSE
  const resBranchFilter = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&branch=CSE&format=csv`
  );
  const csvBranch = await resBranchFilter.text();
  assert(csvBranch.includes(student1.name), "Branch CSE filter includes Kavya (CSE)");
  assert(csvBranch.includes(student3.name), "Branch CSE filter includes Meera (CSE)");
  assert(!csvBranch.includes(student2.name), "Branch CSE filter excludes Arjun (ECE)");

  // 2. Filter by Batch: batch=2026
  const resBatchFilter = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&batch=2026&format=csv`
  );
  const csvBatch = await resBatchFilter.text();
  assert(csvBatch.includes(student3.name), "Batch 2026 filter includes Meera (2026)");
  assert(!csvBatch.includes(student1.name), "Batch 2026 filter excludes Kavya (2025)");

  // 3. Filter by Placement Status: status=PLACED
  const resPlacedOnly = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&status=PLACED&format=csv`
  );
  const csvPlaced = await resPlacedOnly.text();
  assert(csvPlaced.includes(student1.name), "Status PLACED includes Kavya (Placed)");
  assert(csvPlaced.includes(student2.name), "Status PLACED includes Arjun (Placed)");
  assert(!csvPlaced.includes(student3.name), "Status PLACED excludes Meera (Unplaced)");

  // 4. Filter by Placement Status: status=UNPLACED
  const resUnplacedOnly = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&status=UNPLACED&format=csv`
  );
  const csvUnplaced = await resUnplacedOnly.text();
  assert(csvUnplaced.includes(student3.name), "Status UNPLACED includes Meera (Unplaced)");
  assert(!csvUnplaced.includes(student1.name), "Status UNPLACED excludes Kavya (Placed)");

  // 5. Filter by Company: company=Google
  const resCompanyFilter = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&company=${encodeURIComponent(driveGoogle.companyName)}&format=csv`
  );
  const csvCompany = await resCompanyFilter.text();
  assert(csvCompany.includes(student1.name), "Company Google filter includes Kavya");
  assert(!csvCompany.includes(student2.name), "Company Google filter excludes Arjun (Amazon)");

  // 6. Combined Multi-Filter: branch=CSE + status=PLACED
  const resCombined = await fetch(
    `${BASE_URL}/api/reports/placement?tenantId=${tenantA.id}&branch=CSE&status=PLACED&format=csv`
  );
  const csvCombined = await resCombined.text();
  assert(csvCombined.includes(student1.name), "Combined CSE + PLACED includes Kavya");
  assert(!csvCombined.includes(student2.name), "Combined CSE + PLACED excludes Arjun (ECE)");
  assert(!csvCombined.includes(student3.name), "Combined CSE + PLACED excludes Meera (Unplaced)");

  // Cleanup test artifacts
  console.log("\n🧹 Cleaning up Feature 9 test records...");
  await prisma.application.deleteMany({
    where: { id: { in: [app1.id, app2.id, app4.id] } },
  });
  await prisma.drive.deleteMany({
    where: { id: { in: [driveGoogle.id, driveAmazon.id, driveTata.id] } },
  });
  await prisma.user.deleteMany({
    where: { id: { in: [student1.id, student2.id, student3.id, student4.id] } },
  });

  console.log("\n=================================================");
  console.log(`📊 FEATURE 9 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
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
