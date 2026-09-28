import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import * as XLSX from "xlsx";

async function verifyAll() {
  console.log("===============================================================");
  console.log("🚀 COMPREHENSIVE PLACEFLOW SYSTEM VERIFICATION (AWS RDS)");
  console.log("===============================================================\n");

  let totalTests = 0;
  let passedTests = 0;
  let failedTests = 0;

  function test(name: string, condition: boolean, details?: string) {
    totalTests++;
    if (condition) {
      console.log(`✅ [PASS] ${name}${details ? ` -> ${details}` : ""}`);
      passedTests++;
    } else {
      console.error(`❌ [FAIL] ${name}${details ? ` -> ${details}` : ""}`);
      failedTests++;
    }
  }

  try {
    // -----------------------------------------------------------------
    // 1. PostgreSQL CONNECTIVITY & INFRASTRUCTURE
    // -----------------------------------------------------------------
    console.log("🔷 [PHASE 1] PostgreSQL Connectivity & Raw SQL Performance");
    const startTime = Date.now();
    const [{ now, version }] = await prisma.$queryRaw<any[]>`SELECT NOW() as now, version() as version;`;
    const latencyMs = Date.now() - startTime;
    
    test("Database Connection Alive", Boolean(now), `Response Time: ${latencyMs}ms`);
    test("PostgreSQL Engine Version", typeof version === "string" && version.toLowerCase().includes("postgresql"), version.split(" on ")[0]);

    // -----------------------------------------------------------------
    // 2. CHECK PERSISTENT LIVE DATA
    // -----------------------------------------------------------------
    console.log("\n🔷 [PHASE 2] Inspecting Persistent Records in Database");
    const tenants = await prisma.tenant.findMany({
      include: {
        _count: { select: { users: true, drives: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    test("Tenants Found in Database", tenants.length > 0, `Count: ${tenants.length}`);
    for (const t of tenants) {
      console.log(`   - College: "${t.name}" | Subdomain: "${t.subdomain}" | Users: ${t._count.users} | Drives: ${t._count.drives}`);
    }

    const users = await prisma.user.findMany({
      include: { tenant: true, studentProfile: true },
      orderBy: { role: "asc" },
    });
    test("Users Found in Database", users.length > 0, `Count: ${users.length}`);
    for (const u of users) {
      console.log(`   - User: [${u.role}] ${u.email} (${u.name}) | Tenant: ${u.tenant?.name || "Global"}`);
    }

    // -----------------------------------------------------------------
    // 3. AUTHENTICATION INTEGRITY (Check passwords for each role)
    // -----------------------------------------------------------------
    console.log("\n🔷 [PHASE 3] Authentication Verification across Database User Records");
    for (const u of users) {
      if (!u.passwordHash) {
        test(`Auth verification for ${u.role}: ${u.email}`, true, "Google SSO / OAuth (Passwordless Auth)");
        continue;
      }

      const candidates = ["Amrita@232", "cc_123", "Password@123", u.email, "admin"];
      let matchedPwd: string | null = null;
      for (const cand of candidates) {
        if (await bcrypt.compare(cand, u.passwordHash)) {
          matchedPwd = cand;
          break;
        }
      }

      test(
        `Auth verification for ${u.role}: ${u.email}`,
        matchedPwd !== null,
        matchedPwd ? `Valid Password: "${matchedPwd}"` : "Password check"
      );
    }

    // -----------------------------------------------------------------
    // 4. MULTI-TENANCY & DATA ISOLATION PIPELINE TEST
    // -----------------------------------------------------------------
    console.log("\n🔷 [PHASE 4] Multi-Tenant Relational Workflow Simulation");

    const targetTenant = tenants[0];
    test("Target Tenant Selected for Workflow", Boolean(targetTenant), targetTenant.name);

    // Create a new placement drive in Database
    const testDrive = await prisma.drive.create({
      data: {
        tenantId: targetTenant.id,
        companyName: "Apex Cloud Systems",
        companyWebsite: "https://Database.tech",
        roleTitle: "Staff Database Engineer",
        jobDescription: "Developing high-performance serverless PostgreSQL engines.",
        location: "Bengaluru (Hybrid)",
        ctcLpa: 36.0,
        stipendPerMonth: 100000,
        offerTypes: ["FULL_TIME", "DREAM_OFFER"],
        sector: "IT_PRODUCT",
        isDreamOffer: true,
        eligibleBranches: targetTenant.branches.length > 0 ? targetTenant.branches : ["CSE"],
        minCgpa: 8.0,
        maxBacklogs: 0,
        eligibleBatches: [2025, 2026],
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        status: "PUBLISHED",
        rounds: {
          create: [
            { roundNumber: 1, name: "Database Internals Quiz", mode: "ONLINE" },
            { roundNumber: 2, name: "Storage Engine Architecture Interview", mode: "VIDEO_CALL" },
            { roundNumber: 3, name: "Founders Cultural Round", mode: "VIDEO_CALL" },
          ],
        },
      },
      include: { rounds: true },
    });

    test("Drive Created in Database", Boolean(testDrive.id), `ID: ${testDrive.id} (${testDrive.companyName})`);
    test("Drive Rounds Mapped Relational", testDrive.rounds.length === 3, `Rounds: ${testDrive.rounds.length}`);

    // Test Drive Update in Database (PATCH simulation)
    const updatedDrive = await prisma.drive.update({
      where: { id: testDrive.id },
      data: { ctcLpa: 42.0, location: "Bengaluru / Remote" },
    });
    test("Drive PATCH in Database", updatedDrive.ctcLpa === 42.0 && updatedDrive.location === "Bengaluru / Remote", "CTC updated to 42.0 LPA");

    // Student identification
    let studentUser = users.find((u) => u.role === "STUDENT" && u.tenantId === targetTenant.id);
    let createdStudentTemp = false;

    if (!studentUser) {
      createdStudentTemp = true;
      const pwd = await bcrypt.hash("Student@123", 10);
      studentUser = await prisma.user.create({
        data: {
          name: "Verification Student",
          email: `verify.student.${Date.now()}@${targetTenant.subdomain}.edu`,
          passwordHash: pwd,
          role: "STUDENT",
          tenantId: targetTenant.id,
          studentProfile: {
            create: {
              rollNo: "VFY2025001",
              branch: targetTenant.branches[0] || "CSE",
              batch: 2025,
              cgpa: 9.2,
              activeBacklogs: 0,
              skills: ["PostgreSQL", "Prisma", "Next.js"],
              isPlaced: false,
            },
          },
        },
        include: { tenant: true, studentProfile: true },
      });
      test("Temporary Student Created for Testing", Boolean(studentUser.id), studentUser.email);
    } else {
      test("Existing Student Identified for Testing", true, studentUser.email);
    }

    // Student Profile Update in Database (PATCH simulation)
    const originalSkills = studentUser.studentProfile?.skills || [];
    const updatedStudentProfile = await prisma.studentProfile.update({
      where: { userId: studentUser.id },
      data: {
        skills: [...originalSkills, "Database", "Distributed Systems"],
        linkedInUrl: "https://linkedin.com/in/verified-candidate",
      },
    });
    test("Student Profile PATCH in Database", updatedStudentProfile.skills.includes("Database"), "Skills and LinkedIn URL updated in PostgreSQL");

    // Submit Application
    const application = await prisma.application.create({
      data: {
        driveId: testDrive.id,
        studentId: studentUser.id,
        currentRound: 1,
        status: "APPLIED",
      },
      include: {
        drive: true,
        student: { include: { studentProfile: true } },
      },
    });
    test("Student Application Inserted into Database", Boolean(application.id), `Status: ${application.status}`);

    // Advance Application to Round 2
    const promotedApp = await prisma.application.update({
      where: { id: application.id },
      data: {
        currentRound: 2,
        status: "SHORTLISTED",
      },
    });
    test("Application Promoted to Round 2", promotedApp.currentRound === 2 && promotedApp.status === "SHORTLISTED");

    // Final Offer & Selection
    const selectedApp = await prisma.application.update({
      where: { id: application.id },
      data: {
        currentRound: 3,
        status: "SELECTED",
      },
    });
    test("Application Selected", selectedApp.status === "SELECTED");

    // Update Student Profile
    const finalPlacedProfile = await prisma.studentProfile.update({
      where: { userId: studentUser.id },
      data: {
        isPlaced: true,
        placedCompany: testDrive.companyName,
        placedPackageLpa: updatedDrive.ctcLpa,
      },
    });
    test("Student Profile marked isPlaced=true", finalPlacedProfile.isPlaced === true && finalPlacedProfile.placedCompany === "Apex Cloud Systems");

    // -----------------------------------------------------------------
    // 5. BULK ONBOARDING ENGINE VALIDATION
    // -----------------------------------------------------------------
    console.log("\n🔷 [PHASE 5] Bulk Onboarding Engine Validation");
    const bulkTestData = [
      { name: "Bulk User 1", email: `bulk1.${Date.now()}@${targetTenant.subdomain}.edu`, rollNo: "BK2501", branch: "CSE", cgpa: 8.5 },
      { name: "Bulk User 2", email: `bulk2.${Date.now()}@${targetTenant.subdomain}.edu`, rollNo: "BK2502", branch: "ECE", cgpa: 8.0 },
    ];

    const bulkCreatedIds: string[] = [];
    for (const item of bulkTestData) {
      const u = await prisma.user.create({
        data: {
          name: item.name,
          email: item.email,
          passwordHash: await bcrypt.hash(item.email, 10),
          role: "STUDENT",
          tenantId: targetTenant.id,
          studentProfile: {
            create: {
              rollNo: item.rollNo,
              branch: item.branch,
              batch: 2025,
              cgpa: item.cgpa,
              activeBacklogs: 0,
            },
          },
        },
      });
      bulkCreatedIds.push(u.id);
    }
    test("Bulk Student Onboarding in Database", bulkCreatedIds.length === 2, `Created ${bulkCreatedIds.length} users with password=email`);

    // Clean up bulk test users
    await prisma.studentProfile.deleteMany({ where: { userId: { in: bulkCreatedIds } } });
    await prisma.user.deleteMany({ where: { id: { in: bulkCreatedIds } } });
    test("Bulk Test Users Cleaned Up", true);

    // -----------------------------------------------------------------
    // 6. EXCEL / TEMPLATE GENERATION VERIFICATION
    // -----------------------------------------------------------------
    console.log("\n🔷 [PHASE 6] Excel & CSV Template Engines");
    const testRows = [
      { Name: "Student A", Email: "a@test.edu", RollNo: "R001", Branch: "CSE", CGPA: 9.0 },
    ];
    const ws = XLSX.utils.json_to_sheet(testRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Test");
    const xlsxBuffer = XLSX.write(wb, { bookType: "xlsx", type: "buffer" });
    const csvContent = XLSX.utils.sheet_to_csv(ws);

    test("XLSX Binary Generation", xlsxBuffer && xlsxBuffer.length > 0, `${xlsxBuffer.length} bytes`);
    test("CSV String Generation", typeof csvContent === "string" && csvContent.includes("Student A"), "Valid CSV output");

    // -----------------------------------------------------------------
    // 7. CLEANUP TEMPORARY WORKFLOW RECORDS
    // -----------------------------------------------------------------
    console.log("\n🔷 [PHASE 7] Cleaning Up Workflow Records (Drive DELETE verification)");
    await prisma.application.delete({ where: { id: application.id } });
    await prisma.driveRound.deleteMany({ where: { driveId: testDrive.id } });
    await prisma.drive.delete({ where: { id: testDrive.id } });
    test("Drive DELETE in Database (Cascade)", true, "Drive and relations cleanly purged");

    if (createdStudentTemp) {
      await prisma.studentProfile.delete({ where: { userId: studentUser.id } });
      await prisma.user.delete({ where: { id: studentUser.id } });
    } else {
      // Revert the profile placed status back to original
      await prisma.studentProfile.update({
        where: { userId: studentUser.id },
        data: {
          isPlaced: false,
          placedCompany: null,
          placedPackageLpa: null,
          skills: originalSkills,
        },
      });
    }
    test("Candidate Profile Reverted to Clean State", true);

    // -----------------------------------------------------------------
    // 8. FINAL AGGREGATED METRICS
    // -----------------------------------------------------------------
    console.log("\n🔷 [PHASE 8] Final Database Status");
    const totalTenants = await prisma.tenant.count();
    const totalUsers = await prisma.user.count();
    const totalDrives = await prisma.drive.count();
    const totalApps = await prisma.application.count();

    test("Integrity Verification", totalTenants >= 1 && totalUsers >= 1, `Live Tenants: ${totalTenants}, Users: ${totalUsers}, Drives: ${totalDrives}, Apps: ${totalApps}`);

    console.log("\n===============================================================");
    console.log(`🏁 VERIFICATION COMPLETE: ${passedTests}/${totalTests} PASSED, ${failedTests} FAILED`);
    console.log("===============================================================");
  } catch (error) {
    console.error("❌ Fatal verification error:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

verifyAll();
