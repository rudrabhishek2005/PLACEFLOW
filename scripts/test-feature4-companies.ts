import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 4");
  console.log("   Company Management & Auto-sync to Companies Tab");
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

  // 1. Warm up Database and fetch 2 distinct tenants
  let tenants: any[] = [];
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      tenants = await prisma.tenant.findMany({
        take: 2,
        include: {
          users: { where: { role: "COLLEGE_ADMIN" } },
        },
      });
      if (tenants.length >= 2) break;
    } catch (e) {
      if (attempt === 3) throw e;
      console.log(`Database warming up, retrying in 2s (attempt ${attempt}/3)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  if (tenants.length < 2) {
    // If only 1 tenant exists, create a second temporary tenant for cross-campus isolation test
    const tempTenant = await prisma.tenant.create({
      data: {
        name: `Campus Beta ${Date.now()}`,
        subdomain: `beta-${Date.now()}`,
      },
    });
    tenants.push(tempTenant);
  }

  const tenantA = tenants[0];
  const tenantB = tenants[1];
  console.log(`  Tenant A: ${tenantA.name} (${tenantA.id})`);
  console.log(`  Tenant B: ${tenantB.name} (${tenantB.id})`);

  // Ensure Tenant A has an active College Admin for email notification check
  let adminA = tenantA.users && tenantA.users[0];
  let createdAdminA = false;
  if (!adminA) {
    adminA = await prisma.user.create({
      data: {
        name: "Admin Alpha",
        email: `admin.alpha.${Date.now()}@campus.edu`,
        role: "COLLEGE_ADMIN",
        status: "ACTIVE",
        tenantId: tenantA.id,
      },
    });
    createdAdminA = true;
  }

  const testCompanyName = `Databricks Global ${Date.now()}`;
  let createdCompanyA: any = null;
  let createdDriveA: any = null;

  try {
    // ------------------------------------------------------------------------
    // TEST GROUP 1: Campus Admin Adds Company via POST /api/companies
    // ------------------------------------------------------------------------
    console.log("\n📋 Test Group 1: Add Company to Tenant A via POST /api/companies");

    const addRes = await fetch(`${BASE_URL}/api/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenantA.id,
        name: testCompanyName,
        website: "https://databricks.com",
        sector: "IT_PRODUCT",
        tier: "DREAM",
        location: "Bengaluru, India",
        lastYearHires: 12,
        lastYearAvgCtc: 32.5,
        description: "Data Lakehouse and Unified Analytics platform.",
      }),
    });

    const addJson = await addRes.json();
    assert(addRes.status === 201, `POST /api/companies returned HTTP 201 (got ${addRes.status})`);
    assert(addJson.success === true, "Response confirms success: true");
    assert(addJson.data.name === testCompanyName, `Company record matches name: ${testCompanyName}`);
    createdCompanyA = addJson.data;

    // Verify DB
    const dbCompA = await prisma.company.findUnique({
      where: { id: createdCompanyA.id },
    });
    assert(Boolean(dbCompA && dbCompA.tenantId === tenantA.id), "Database confirms company record saved under Tenant A");

    // Verify Email Notification dispatched to Tenant A's Campus Admin
    const emailNotif = await prisma.notification.findFirst({
      where: {
        userId: adminA.id,
        tenantId: tenantA.id,
      },
      orderBy: { createdAt: "desc" },
    });
    assert(
      Boolean(emailNotif && emailNotif.title.includes(testCompanyName)),
      `Campus Admin received email notification in DB: "${emailNotif?.title}"`
    );

    // ------------------------------------------------------------------------
    // TEST GROUP 2: Cross-Campus Isolation & Zero Leakage
    // ------------------------------------------------------------------------
    console.log("\n🔒 Test Group 2: Cross-Campus Isolation & Scoping");

    const listARes = await fetch(`${BASE_URL}/api/companies?tenantId=${tenantA.id}`);
    const listAJson = await listARes.json();
    const foundInA = listAJson.data.some((c: any) => c.name === testCompanyName);
    assert(foundInA === true, "Company appears in Tenant A's Companies tab list");

    const listBRes = await fetch(`${BASE_URL}/api/companies?tenantId=${tenantB.id}`);
    const listBJson = await listBRes.json();
    const foundInB = listBJson.data.some((c: any) => c.name === testCompanyName);
    assert(foundInB === false, "ZERO cross-campus leakage: Company does NOT appear in Tenant B's list");

    // ------------------------------------------------------------------------
    // TEST GROUP 3: Duplicate Company Registration within Same Campus
    // ------------------------------------------------------------------------
    console.log("\n⚠️ Test Group 3: Duplicate Registration Guard");

    const dupRes = await fetch(`${BASE_URL}/api/companies`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenantA.id,
        name: testCompanyName,
      }),
    });
    const dupJson = await dupRes.json();
    assert(dupRes.status === 409, `Duplicate company in same campus rejected with HTTP 409 (got ${dupRes.status})`);
    assert(Boolean(dupJson.error?.includes("already registered")), "Error message explicitly flags duplicate registration");

    // ------------------------------------------------------------------------
    // TEST GROUP 4: Auto-Sync Company on Drive Creation
    // ------------------------------------------------------------------------
    console.log("\n⚡ Test Group 4: Auto-sync to Companies Tab from Placement Drive Creation");

    const driveCompanyName = `AutoSync Corp ${Date.now()}`;
    const driveRes = await fetch(`${BASE_URL}/api/drives`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenantA.id,
        companyName: driveCompanyName,
        roleTitle: "Staff Software Engineer",
        jobDescription: "Distributed systems and cloud infrastructure.",
        location: "Hyderabad, India",
        ctcLpa: 28.0,
        deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      }),
    });

    const driveJson = await driveRes.json();
    assert(driveRes.status === 201, `Drive creation returned HTTP 201 (got ${driveRes.status})`);
    createdDriveA = driveJson.data;

    // Verify company was automatically created in Company table without manual entry
    const autoSyncedCompany = await prisma.company.findFirst({
      where: {
        tenantId: tenantA.id,
        name: driveCompanyName,
      },
    });
    assert(Boolean(autoSyncedCompany), `Company record automatically created in Database for ${driveCompanyName}`);
    assert(Boolean(createdDriveA.companyId === autoSyncedCompany?.id), "Drive successfully linked to auto-synced company record");

    // Verify auto-synced company appears in Companies tab list
    const listAAfterDriveRes = await fetch(`${BASE_URL}/api/companies?tenantId=${tenantA.id}`);
    const listAAfterDriveJson = await listAAfterDriveRes.json();
    const autoSyncedFound = listAAfterDriveJson.data.some((c: any) => c.name === driveCompanyName);
    assert(autoSyncedFound === true, "Auto-synced company immediately appears in Tenant A's Companies tab");

  } finally {
    // ------------------------------------------------------------------------
    // CLEANUP
    // ------------------------------------------------------------------------
    console.log("\n🧹 Cleaning up test artifacts from database...");
    if (createdDriveA?.id) {
      await prisma.drive.delete({ where: { id: createdDriveA.id } }).catch(() => {});
    }
    await prisma.company.deleteMany({
      where: {
        name: { in: [testCompanyName, `AutoSync Corp`] },
      },
    }).catch(() => {});
    await prisma.notification.deleteMany({
      where: {
        title: { contains: testCompanyName },
      },
    }).catch(() => {});
    if (createdAdminA && adminA?.id) {
      await prisma.user.delete({ where: { id: adminA.id } }).catch(() => {});
    }
    console.log("  Cleanup finished.");
  }

  console.log("\n=================================================");
  console.log(`📊 FEATURE 4 COMPANIES TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main()
  .catch((err) => {
    console.error("Test Suite Error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
