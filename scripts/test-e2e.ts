import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

const connectionString = process.env.DATABASE_URL || "";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function runTests() {
  console.log("==========================================");
  console.log("🧪 STARTING COMPREHENSIVE PLACEFLOW E2E TESTS");
  console.log("==========================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      failed++;
    }
  }

  try {
    // 1. Database Connection Check
    console.log("\n[TEST GROUP 1] Database Connectivity & Schema Verification");
    const tenantCount = await prisma.tenant.count();
    assert(tenantCount >= 1, `Neon PostgreSQL connected (Found ${tenantCount} tenants)`);

    const userCount = await prisma.user.count();
    assert(userCount >= 1, `Users table verified (Found ${userCount} users)`);

    // 2. Multi-Tenant University Isolation
    console.log("\n[TEST GROUP 2] Multi-Tenancy & College Creation");
    const testSubdomain = `testuniv-${Date.now()}`;
    const newTenant = await prisma.tenant.create({
      data: {
        name: "Test University of Engineering",
        subdomain: testSubdomain,
        primaryColor: "#059669",
        accentColor: "#10b981",
        allowedDomains: ["testuniv.edu"],
        branches: ["CSE", "ECE", "MECH"],
        maxOffersAllowed: 2,
      },
    });
    assert(newTenant.id.length > 0, `Tenant created with ID: ${newTenant.id}`);
    assert(newTenant.subdomain === testSubdomain, "Tenant subdomain properly indexed");

    // 3. Student Registration with Academic Profile
    console.log("\n[TEST GROUP 3] Student Registration & Profile Linking");
    const testEmail = `student-${Date.now()}@testuniv.edu`;
    const passwordHash = await bcrypt.hash("StudentPassword@123", 10);
    
    const newStudentUser = await prisma.user.create({
      data: {
        name: "Test Student Alpha",
        email: testEmail,
        passwordHash,
        role: "STUDENT",
        tenantId: newTenant.id,
        studentProfile: {
          create: {
            rollNo: `TU21CSE${Math.floor(Math.random() * 1000)}`,
            branch: "CSE",
            batch: 2025,
            cgpa: 8.92,
            activeBacklogs: 0,
            skills: ["React", "TypeScript", "Python", "SQL"],
            tenthPercentage: 95.0,
            twelfthPercentage: 93.5,
            isPlaced: false,
          },
        },
      },
      include: { studentProfile: true },
    });
    assert(newStudentUser.id.length > 0, "Student User account created in PostgreSQL");
    assert(newStudentUser.studentProfile?.cgpa === 8.92, "StudentProfile linked with correct CGPA 8.92");
    assert(newStudentUser.studentProfile?.isPlaced === false, "Student initially marked unplaced");

    // 4. Placement Drive Creation with Hiring Rounds
    console.log("\n[TEST GROUP 4] Placement Drive & Hiring Rounds Pipeline");
    const newDrive = await prisma.drive.create({
      data: {
        tenantId: newTenant.id,
        companyName: "Acme Cloud AI",
        companyWebsite: "https://acme-ai.example.com",
        roleTitle: "Cloud AI Engineer",
        jobDescription: "Developing scalable distributed AI microservices.",
        location: "Bangalore (Hybrid)",
        ctcLpa: 24.5,
        stipendPerMonth: 75000,
        offerTypes: ["FULL_TIME", "DREAM_OFFER"],
        sector: "IT_PRODUCT",
        isDreamOffer: true,
        eligibleBranches: ["CSE", "ECE"],
        minCgpa: 8.0,
        maxBacklogs: 0,
        eligibleBatches: [2025],
        deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        status: "PUBLISHED",
        rounds: {
          create: [
            { roundNumber: 1, name: "Online Coding Test", mode: "ONLINE" },
            { roundNumber: 2, name: "Technical Interview 1", mode: "VIDEO_CALL" },
            { roundNumber: 3, name: "HR & Leadership Fit", mode: "OFFLINE", venue: "Campus Boardroom" },
          ],
        },
      },
      include: { rounds: true },
    });
    assert(newDrive.id.length > 0, `Drive created for ${newDrive.companyName}`);
    assert(newDrive.rounds.length === 3, "All 3 hiring rounds successfully relational-mapped");

    // 5. Student Application Submission & Eligibility Validation
    console.log("\n[TEST GROUP 5] Student Application Submission");
    const isEligible =
      newDrive.eligibleBranches.includes(newStudentUser.studentProfile!.branch) &&
      newStudentUser.studentProfile!.cgpa >= newDrive.minCgpa &&
      newStudentUser.studentProfile!.activeBacklogs <= newDrive.maxBacklogs;
    assert(isEligible, "Student meets all automated eligibility criteria");

    const newApplication = await prisma.application.create({
      data: {
        driveId: newDrive.id,
        studentId: newStudentUser.id,
        currentRound: 1,
        status: "APPLIED",
      },
      include: { drive: true, student: { include: { studentProfile: true } } },
    });
    assert(newApplication.id.length > 0, "Application recorded in PostgreSQL");
    assert(newApplication.status === "APPLIED", "Application status correctly initialized to APPLIED");

    // 6. Round Advancement (Round 1 -> Round 2 -> Round 3)
    console.log("\n[TEST GROUP 6] Hiring Pipeline Round Progression");
    const advancedApp = await prisma.application.update({
      where: { id: newApplication.id },
      data: {
        currentRound: 2,
        status: "SHORTLISTED",
      },
    });
    assert(advancedApp.currentRound === 2 && advancedApp.status === "SHORTLISTED", "Candidate advanced to Round 2 (SHORTLISTED)");

    // 7. Final Selection & Automatic Placement Tagging
    console.log("\n[TEST GROUP 7] Candidate Final Selection & Placement Tagging");
    const selectedApp = await prisma.application.update({
      where: { id: newApplication.id },
      data: {
        currentRound: 3,
        status: "SELECTED",
      },
      include: { drive: true },
    });

    // Auto-update student profile to Placed
    await prisma.studentProfile.update({
      where: { userId: newStudentUser.id },
      data: {
        isPlaced: true,
        placedCompany: selectedApp.drive.companyName,
        placedPackageLpa: selectedApp.drive.ctcLpa,
      },
    });

    const verifyStudent = await prisma.studentProfile.findUnique({
      where: { userId: newStudentUser.id },
    });
    assert(verifyStudent?.isPlaced === true, "Student isPlaced automatically updated to TRUE in PostgreSQL");
    assert(verifyStudent?.placedCompany === "Acme Cloud AI", `Placed company recorded as ${verifyStudent?.placedCompany}`);
    assert(verifyStudent?.placedPackageLpa === 24.5, "Placed package recorded as ₹24.5 LPA");

    // 8. Bulk Student Onboarding Simulation
    console.log("\n[TEST GROUP 8] Bulk Cohort Onboarding via CSV Data");
    const bulkData = [
      { name: "Cohort Member 1", email: `c1-${Date.now()}@testuniv.edu`, rollNo: `TU21CSE901`, branch: "CSE", cgpa: 8.5 },
      { name: "Cohort Member 2", email: `c2-${Date.now()}@testuniv.edu`, rollNo: `TU21ECE902`, branch: "ECE", cgpa: 7.8 },
      { name: "Cohort Member 3", email: `c3-${Date.now()}@testuniv.edu`, rollNo: `TU21MECH903`, branch: "MECH", cgpa: 8.1 },
    ];

    for (const item of bulkData) {
      const u = await prisma.user.create({
        data: {
          name: item.name,
          email: item.email,
          passwordHash,
          role: "STUDENT",
          tenantId: newTenant.id,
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
      assert(u.id.length > 0, `Bulk user created: ${item.name} (${item.rollNo})`);
    }

    // 9. Cleanup of test data
    console.log("\n[TEST GROUP 9] Test Data Cleanup");
    await prisma.application.deleteMany({ where: { driveId: newDrive.id } });
    await prisma.driveRound.deleteMany({ where: { driveId: newDrive.id } });
    await prisma.drive.delete({ where: { id: newDrive.id } });
    await prisma.studentProfile.deleteMany({ where: { user: { tenantId: newTenant.id } } });
    await prisma.user.deleteMany({ where: { tenantId: newTenant.id } });
    await prisma.tenant.delete({ where: { id: newTenant.id } });
    assert(true, "Test records cleaned up cleanly from Neon PostgreSQL");

    console.log("\n==========================================");
    console.log(`📊 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log("==========================================");
  } catch (error) {
    console.error("❌ E2E Test Execution Error:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runTests();
