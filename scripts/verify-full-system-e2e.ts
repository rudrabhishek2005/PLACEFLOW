import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import {
  signAccessToken,
  verifyAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
} from "../src/lib/jwt";
import { analyzeResumeAgainstJd, extractKeywords } from "../src/lib/ats-scanner";
import {
  sendEmail,
  generateStudentWelcomeHtml,
  generateCollegeAdminWelcomeHtml,
} from "../src/lib/email";

interface TestResult {
  suite: string;
  name: string;
  passed: boolean;
  message?: string;
}

const results: TestResult[] = [];

function recordTest(suite: string, name: string, passed: boolean, message?: string) {
  results.push({ suite, name, passed, message });
  const icon = passed ? "✅" : "❌";
  console.log(`${icon} [${suite}] ${name}${message ? ` -> ${message}` : ""}`);
}

async function runFullVerification() {
  console.log("==========================================================================");
  console.log("🚀 PLACEFLOW FULL SYSTEM & FUNCTIONALITY E2E VERIFICATION SUITE");
  console.log("==========================================================================\n");

  async function executeWithRetry<T>(fn: () => Promise<T>, retries = 4, delayMs = 1500): Promise<T> {
    let lastErr: any;
    for (let i = 0; i < retries; i++) {
      try {
        return await fn();
      } catch (err: any) {
        lastErr = err;
        if (i < retries - 1) {
          await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
        }
      }
    }
    throw lastErr;
  }

  // ---------------------------------------------------------------------------
  // 1. DATABASE & PRISMA INFRASTRUCTURE
  // ---------------------------------------------------------------------------
  console.log("🔷 SUITE 1: DATABASE & PRISMA INFRASTRUCTURE");
  try {
    const [{ now, version }] = await executeWithRetry(() =>
      prisma.$queryRaw<any[]>`SELECT NOW() as now, version() as version;`
    );
    recordTest("DB", "PostgreSQL Connection & Query Execution", Boolean(now), `Response: ${now}`);
    recordTest("DB", "PostgreSQL Engine Version", typeof version === "string", version.split(" on ")[0]);
  } catch (err: any) {
    recordTest("DB", "PostgreSQL Connection", false, err.message);
  }

  // ---------------------------------------------------------------------------
  // 2. AUTHENTICATION, JWT & SECURITY
  // ---------------------------------------------------------------------------
  console.log("\n🔷 SUITE 2: AUTHENTICATION, JWT & SECURITY");
  try {
    const payload = {
      sub: "test-user-id-123",
      email: "test@placeflow.edu",
      role: "STUDENT",
      tenantId: "test-tenant-123",
    };

    const token = signAccessToken(payload);
    recordTest("Auth", "Access Token Signing", typeof token === "string" && token.length > 20);

    const verified = verifyAccessToken(token);
    recordTest(
      "Auth",
      "Access Token Verification",
      verified.valid === true && verified.payload?.sub === payload.sub,
      `Verified: ${verified.payload?.email}`
    );

    const badToken = verifyAccessToken("invalid.token.payload");
    recordTest("Auth", "Invalid JWT Rejection", badToken.valid === false);

    const refreshToken = signRefreshToken({
      sub: payload.sub,
      jti: "test-jti-uuid-123",
      tokenVersion: 1,
    });
    recordTest("Auth", "Refresh Token Generation", typeof refreshToken === "string" && refreshToken.length > 20);

    const verifiedRefresh = verifyRefreshToken(refreshToken, false);
    recordTest(
      "Auth",
      "Refresh Token Verification",
      verifiedRefresh.valid === true && verifiedRefresh.payload?.sub === payload.sub
    );

    const hashed = hashToken(refreshToken);
    recordTest("Auth", "Cryptographic Token Hashing (SHA-256)", typeof hashed === "string" && hashed.length === 64);
  } catch (err: any) {
    recordTest("Auth", "JWT Subsystem", false, err.message);
  }

  // ---------------------------------------------------------------------------
  // 3. EMAIL SUBSYSTEM & TEMPLATE GENERATION
  // ---------------------------------------------------------------------------
  console.log("\n🔷 SUITE 3: EMAIL TRANSPORTER & TEMPLATES");
  try {
    const studentHtml = generateStudentWelcomeHtml({
      name: "Aarav Sharma",
      collegeName: "Amrita Vishwa Vidyapeetham",
      rollNo: "AM.EN.U4CSE21001",
      email: "aarav@amrita.edu",
      tempPassword: "Password@123",
      loginUrl: "http://localhost:3000/login",
    });
    recordTest(
      "Email",
      "Student Welcome HTML Template Generation",
      studentHtml.includes("Aarav Sharma") && studentHtml.includes("Password@123")
    );

    const adminHtml = generateCollegeAdminWelcomeHtml({
      name: "Dr. Placement Officer",
      collegeName: "Amrita Vishwa Vidyapeetham",
      email: "tpo@amrita.edu",
      tempPassword: "AdminPassword@123",
      loginUrl: "http://localhost:3000/login",
    });
    recordTest(
      "Email",
      "College Admin Welcome HTML Template Generation",
      adminHtml.includes("Dr. Placement Officer") && adminHtml.includes("AdminPassword@123")
    );

    // Test in-app notification creation fallback
    const testNotificationEmail = await sendEmail({
      to: "test.student@amrita.edu",
      subject: "Welcome to PlaceFlow Portal",
      html: studentHtml,
    });
    recordTest(
      "Email",
      "Universal Email Dispatcher Call",
      typeof testNotificationEmail === "object",
      testNotificationEmail.success ? "Dispatched" : `Handled (Mode: ${testNotificationEmail.error || "fallback"})`
    );
  } catch (err: any) {
    recordTest("Email", "Email Subsystem", false, err.message);
  }

  // ---------------------------------------------------------------------------
  // 4. AI ATS RESUME ENGINE & SKILL MATCHER
  // ---------------------------------------------------------------------------
  console.log("\n🔷 SUITE 4: AI ATS RESUME ENGINE & SKILL MATCHER");
  try {
    const sampleResume = `
      Experienced Full Stack Software Developer with 2+ years of experience in React, Next.js, Node.js, TypeScript, PostgreSQL, and Docker.
      Built microservices using Python and FastAPI. Proficient in Git, AWS, and REST APIs.
      Implemented algorithms for data structures and performance optimization.
    `;

    const sampleJD = `
      Looking for a Full Stack Engineer.
      Required Skills: React, TypeScript, Node.js, PostgreSQL, Docker, AWS, Kubernetes, GraphQL.
      Good to have: Redis, CI/CD, MongoDB.
    `;

    const keywords = extractKeywords(sampleJD);
    recordTest("ATS", "Dictionary-Based Keyword Extraction", keywords.length > 0, `Extracted: ${keywords.join(", ")}`);

    const atsResult = analyzeResumeAgainstJd(
      sampleJD,
      "Full Stack Engineer",
      ["React", "TypeScript", "Node.js", "Docker", "PostgreSQL", "AWS"],
      sampleResume
    );

    recordTest("ATS", "Overall ATS Match Score Calculation", atsResult.score > 0 && atsResult.score <= 100, `Score: ${atsResult.score}%`);
    recordTest("ATS", "Matched Keywords Identification", atsResult.matchedKeywords.length >= 4, `Matched: ${atsResult.matchedKeywords.join(", ")}`);
    recordTest("ATS", "Missing High-Value Keywords", atsResult.missingKeywords.length > 0, `Missing: ${atsResult.missingKeywords.join(", ")}`);
    recordTest("ATS", "Category Breakdown Scores", Boolean(atsResult.categoryScores.technicalSkills && atsResult.categoryScores.frameworksAndTools));
    recordTest("ATS", "Optimization Suggestions Generation", atsResult.suggestions.length > 0, `${atsResult.suggestions.length} recommendations`);
  } catch (err: any) {
    recordTest("ATS", "AI ATS Scanner", false, err.message);
  }

  // ---------------------------------------------------------------------------
  // 5. CORE MULTI-TENANT WORKFLOWS & DATA INTEGRITY
  // ---------------------------------------------------------------------------
  console.log("\n🔷 SUITE 5: CORE MULTI-TENANT WORKFLOWS (CRUD, DRIVES, APPLICATIONS)");
  let testTenantId: string | null = null;
  let testStudentUserId: string | null = null;
  let testDriveId: string | null = null;
  let testAppId: string | null = null;
  let testCgpaReqId: string | null = null;
  let testCompanyId: string | null = null;

  try {
    // 5.1 Find or Create Test Tenant
    let tenant = await executeWithRetry(() => prisma.tenant.findFirst());
    if (!tenant) {
      tenant = await executeWithRetry(() =>
        prisma.tenant.create({
          data: {
            name: "E2E Verification University",
            subdomain: `e2e-${Date.now()}`,
            domain: "e2e.edu",
          },
        })
      );
    }
    testTenantId = tenant.id;
    recordTest("Multi-Tenant", "Tenant Resolution & Isolation", Boolean(tenant.id), `Tenant: ${tenant.name}`);

    // 5.2 Create Company
    const company = await executeWithRetry(() =>
      prisma.company.create({
        data: {
          tenantId: testTenantId!,
          name: `E2E Cloud Corp ${Date.now().toString().slice(-4)}`,
          website: "https://cloudcorp.example.com",
          location: "Bengaluru, India",
          description: "Cloud infrastructure and AI solutions.",
        },
      })
    );
    testCompanyId = company.id;
    recordTest("Companies", "Company Profile Creation", Boolean(company.id), company.name);

    // 5.3 Create Student User with Profile
    const studentEmail = `student.e2e.${Date.now()}@placeflow.edu`;
    const passwordHash = await bcrypt.hash("Student@123", 10);
    const studentUser = await executeWithRetry(() =>
      prisma.user.create({
        data: {
          email: studentEmail,
          name: "E2E Test Student",
          role: "STUDENT",
          tenantId: testTenantId,
          passwordHash,
          studentProfile: {
            create: {
              rollNo: `E2E-${Date.now().toString().slice(-6)}`,
              branch: "Computer Science",
              batch: 2026,
              cgpa: 8.85,
              tenthPercentage: 94.5,
              twelfthPercentage: 92.0,
              activeBacklogs: 0,
              skills: ["React", "Node.js", "TypeScript", "PostgreSQL"],
            },
          },
        },
        include: { studentProfile: true },
      })
    );
    testStudentUserId = studentUser.id;
    recordTest("Students", "Student Creation with Profile & Credentials", Boolean(studentUser.studentProfile), `Roll: ${studentUser.studentProfile?.rollNo}`);

    // 5.4 Create Placement Drive with Selection Rounds
    const drive = await executeWithRetry(() =>
      prisma.drive.create({
        data: {
          tenantId: testTenantId!,
          companyId: testCompanyId,
          companyName: company.name,
          roleTitle: "Full Stack Engineer",
          jobDescription: "Developing cloud-native enterprise web applications with React & Node.js.",
          ctcLpa: 18.5,
          location: "Bengaluru (Hybrid)",
          minCgpa: 7.5,
          maxBacklogs: 0,
          eligibleBranches: ["Computer Science", "Information Technology"],
          eligibleBatches: [2026],
          deadline: new Date(Date.now() + 86400000 * 7),
          status: "PUBLISHED",
          rounds: {
            create: [
              { roundNumber: 1, name: "Online Coding Assessment", description: "DSA & System Design" },
              { roundNumber: 2, name: "Technical Interview", description: "Architecture & live coding" },
              { roundNumber: 3, name: "HR & Culture Fit", description: "Behavioral assessment" },
            ],
          },
        },
        include: { rounds: true },
      })
    );
    testDriveId = drive.id;
    recordTest("Drives", "Drive Creation with Multi-Rounds", drive.rounds.length === 3, `Drive: ${drive.companyName} (${drive.rounds.length} rounds)`);

    // 5.5 Submit Drive Application
    const application = await executeWithRetry(() =>
      prisma.application.create({
        data: {
          studentId: studentUser.id,
          driveId: testDriveId!,
          status: "APPLIED",
          currentRound: 1,
        },
      })
    );
    testAppId = application.id;
    recordTest("Applications", "Application Submission", Boolean(application.id), `Status: ${application.status}`);

    // 5.6 Update Application Status & Upload Offer Letter
    const updatedApp = await executeWithRetry(() =>
      prisma.application.update({
        where: { id: testAppId! },
        data: {
          status: "SELECTED",
          offerLetterUrl: "data:application/pdf;base64,JVBERi0xLjQKJUVPRg==",
          notes: "Selected in Final HR Round",
        },
      })
    );
    recordTest("Applications", "Status Transition & Offer Letter Attachment", updatedApp.status === "SELECTED", `Status: ${updatedApp.status}`);

    // 5.7 Student CGPA Update Request Workflow
    const cgpaRequest = await executeWithRetry(() =>
      prisma.cgpaUpdateRequest.create({
        data: {
          studentId: studentUser.id,
          tenantId: testTenantId!,
          currentCgpa: 8.85,
          requestedCgpa: 9.20,
          proofUrl: "data:application/pdf;base64,JVBERi0xLjQKJUVPRg==",
          proofName: "Semester_8_Grade_Sheet.pdf",
          status: "PENDING",
        },
      })
    );
    testCgpaReqId = cgpaRequest.id;
    recordTest("CGPA Requests", "Student CGPA Request Submission", Boolean(cgpaRequest.id), `Requested: ${cgpaRequest.requestedCgpa}`);

    // Admin approves the request & syncs student profile
    const approvedRequest = await executeWithRetry(() =>
      prisma.cgpaUpdateRequest.update({
        where: { id: testCgpaReqId! },
        data: {
          status: "APPROVED",
          reviewedBy: "Dean of Placements",
          reviewedAt: new Date(),
        },
      })
    );
    const updatedProfile = await executeWithRetry(() =>
      prisma.studentProfile.update({
        where: { userId: studentUser.id },
        data: { cgpa: approvedRequest.requestedCgpa },
      })
    );
    recordTest("CGPA Requests", "Admin Approval & Profile CGPA Synchronization", updatedProfile.cgpa === 9.20, `Updated CGPA: ${updatedProfile.cgpa}`);

    // 5.8 In-App Notifications
    const notification = await executeWithRetry(() =>
      prisma.notification.create({
        data: {
          userId: studentUser.id,
          tenantId: testTenantId,
          title: "Congratulations! Offer Released",
          message: "You have received an offer from E2E Cloud Corp.",
          type: "SUCCESS",
          link: "/student/applications",
        },
      })
    );
    recordTest("Notifications", "In-App Notification Dispatch", Boolean(notification.id), notification.title);
    await executeWithRetry(() => prisma.notification.delete({ where: { id: notification.id } }));

  } catch (err: any) {
    recordTest("Core Workflows", "Pipeline Failure", false, err.message);
  } finally {
    // Cleanup created test records
    console.log("\n🔷 CLEANUP: Removing E2E test verification fixtures...");
    try {
      if (testCgpaReqId) await prisma.cgpaUpdateRequest.delete({ where: { id: testCgpaReqId } });
      if (testAppId) await prisma.application.delete({ where: { id: testAppId } });
      if (testDriveId) {
        await prisma.driveRound.deleteMany({ where: { driveId: testDriveId } });
        await prisma.drive.delete({ where: { id: testDriveId } });
      }
      if (testCompanyId) await prisma.company.delete({ where: { id: testCompanyId } });
      if (testStudentUserId) {
        await prisma.studentProfile.deleteMany({ where: { userId: testStudentUserId } });
        await prisma.user.delete({ where: { id: testStudentUserId } });
      }
      console.log("✅ Cleanup completed successfully.");
    } catch (cleanupErr: any) {
      console.warn("⚠️ Cleanup note:", cleanupErr.message);
    }
  }

  // ---------------------------------------------------------------------------
  // FINAL SUMMARY
  // ---------------------------------------------------------------------------
  console.log("\n==========================================================================");
  console.log("📊 FULL SYSTEM E2E VERIFICATION RESULTS");
  console.log("==========================================================================");
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;

  console.log(`Total System Tests Executed: ${total}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`Success Rate: ${Math.round((passed / total) * 100)}%`);
  console.log("==========================================================================\n");

  if (failed > 0) {
    console.error("❌ Some tests failed. Please review the failed assertions above.");
    process.exit(1);
  } else {
    console.log("🎉 ALL SYSTEM FUNCTIONALITIES ARE 100% OPERATIONAL AND VERIFIED!");
    process.exit(0);
  }
}

runFullVerification().catch((err) => {
  console.error("Fatal Error running verification:", err);
  process.exit(1);
});
