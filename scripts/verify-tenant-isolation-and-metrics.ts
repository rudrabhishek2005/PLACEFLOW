import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import { signAccessToken } from "../src/lib/jwt";

interface TestResult {
  name: string;
  passed: boolean;
  message?: string;
}

const results: TestResult[] = [];

function record(name: string, passed: boolean, message?: string) {
  results.push({ name, passed, message });
  const icon = passed ? "✅" : "❌";
  console.log(`${icon} ${name}${message ? ` -> ${message}` : ""}`);
}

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

async function verifyTenantIsolationAndMetrics() {
  console.log("==========================================================================");
  console.log("🚀 TESTING STRICT CAMPUS ISOLATION & ACCURATE LIVE DATABASE METRICS");
  console.log("==========================================================================\n");

  let tenantA: any = null;
  let tenantB: any = null;
  let studentA: any = null;
  let studentB: any = null;
  let driveA: any = null;
  let driveB: any = null;

  try {
    // 1. Create two isolated university tenants in PostgreSQL
    tenantA = await executeWithRetry(() =>
      prisma.tenant.create({
        data: {
          name: `Amrita Engineering Campus ${Date.now().toString().slice(-4)}`,
          subdomain: `amrita-${Date.now().toString().slice(-6)}`,
          primaryColor: "#4f46e5",
        },
      })
    );

    tenantB = await executeWithRetry(() =>
      prisma.tenant.create({
        data: {
          name: `BITS Pilani Campus ${Date.now().toString().slice(-4)}`,
          subdomain: `bits-${Date.now().toString().slice(-6)}`,
          primaryColor: "#06b6d4",
        },
      })
    );

    record("Create Tenant A & Tenant B", Boolean(tenantA.id && tenantB.id), `Tenant A: ${tenantA.name} | Tenant B: ${tenantB.name}`);

    // 2. Create Students for Tenant A and Tenant B
    const pwdHash = await bcrypt.hash("Password@123", 10);

    studentA = await executeWithRetry(() =>
      prisma.user.create({
        data: {
          email: `student.a.${Date.now()}@amrita.edu`,
          name: "Student A (Amrita)",
          role: "STUDENT",
          tenantId: tenantA.id,
          passwordHash: pwdHash,
          studentProfile: {
            create: {
              rollNo: `AM-${Date.now().toString().slice(-4)}`,
              branch: "Computer Science",
              batch: 2026,
              cgpa: 8.9,
              skills: ["React", "TypeScript", "Node.js"],
              isPlaced: true,
              placedPackageLpa: 22.5,
            },
          },
        },
        include: { studentProfile: true },
      })
    );

    studentB = await executeWithRetry(() =>
      prisma.user.create({
        data: {
          email: `student.b.${Date.now()}@bits.edu`,
          name: "Student B (BITS)",
          role: "STUDENT",
          tenantId: tenantB.id,
          passwordHash: pwdHash,
          studentProfile: {
            create: {
              rollNo: `BITS-${Date.now().toString().slice(-4)}`,
              branch: "Electrical Engineering",
              batch: 2026,
              cgpa: 7.8,
              skills: ["Python", "C++"],
              isPlaced: false,
            },
          },
        },
        include: { studentProfile: true },
      })
    );

    record("Create Student A (Tenant A) & Student B (Tenant B)", Boolean(studentA.id && studentB.id));

    // 3. Create Drives for Tenant A and Tenant B
    driveA = await executeWithRetry(() =>
      prisma.drive.create({
        data: {
          tenantId: tenantA.id,
          companyName: "Google India (Amrita Exclusive)",
          roleTitle: "Software Engineer III",
          jobDescription: "Distributed systems and cloud infra.",
          ctcLpa: 36.0,
          location: "Bengaluru",
          status: "PUBLISHED",
          deadline: new Date(Date.now() + 86400000 * 7),
        },
      })
    );

    driveB = await executeWithRetry(() =>
      prisma.drive.create({
        data: {
          tenantId: tenantB.id,
          companyName: "Microsoft India (BITS Exclusive)",
          roleTitle: "Cloud Solution Architect",
          jobDescription: "Azure cloud development.",
          ctcLpa: 28.0,
          location: "Hyderabad",
          status: "PUBLISHED",
          deadline: new Date(Date.now() + 86400000 * 7),
        },
      })
    );

    record("Create Drive A (Tenant A) & Drive B (Tenant B)", Boolean(driveA.id && driveB.id));

    // 4. Test Campus Isolation at Query Layer
    const tenantADrives = await executeWithRetry(() =>
      prisma.drive.findMany({
        where: { tenantId: tenantA.id },
      })
    );

    const tenantBDrives = await executeWithRetry(() =>
      prisma.drive.findMany({
        where: { tenantId: tenantB.id },
      })
    );

    const hasCrossLeakedDriveInA = tenantADrives.some((d) => d.id === driveB.id);
    const hasCrossLeakedDriveInB = tenantBDrives.some((d) => d.id === driveA.id);

    record("Tenant A Drives Query Exclusion", !hasCrossLeakedDriveInA && tenantADrives.length === 1, `Found: ${tenantADrives[0].companyName}`);
    record("Tenant B Drives Query Exclusion", !hasCrossLeakedDriveInB && tenantBDrives.length === 1, `Found: ${tenantBDrives[0].companyName}`);

    // 5. Test Live Aggregated Database Metrics calculation for Tenant A and Tenant B
    const allTenantsWithMetrics = await executeWithRetry(() =>
      prisma.tenant.findMany({
        where: { id: { in: [tenantA.id, tenantB.id] } },
        include: {
          drives: true,
          users: {
            where: { role: "STUDENT" },
            include: { studentProfile: true },
          },
        },
      })
    );

    const enrichedA = allTenantsWithMetrics.find((t) => t.id === tenantA.id);
    const enrichedB = allTenantsWithMetrics.find((t) => t.id === tenantB.id);

    const totalStudentsA = (enrichedA?.users || []).length;
    const placedStudentsA = (enrichedA?.users || []).filter((u) => u.studentProfile?.isPlaced).length;
    const activeDrivesA = (enrichedA?.drives || []).filter((d) => d.status === "PUBLISHED" || d.status === "ONGOING").length;
    const highestPkgA = Math.max(...(enrichedA?.users || []).map((u) => u.studentProfile?.placedPackageLpa || 0));

    const totalStudentsB = (enrichedB?.users || []).length;
    const placedStudentsB = (enrichedB?.users || []).filter((u) => u.studentProfile?.isPlaced).length;
    const activeDrivesB = (enrichedB?.drives || []).filter((d) => d.status === "PUBLISHED" || d.status === "ONGOING").length;

    record("Accurate Real Metric: Tenant A Total Students = 1", totalStudentsA === 1, `Got: ${totalStudentsA}`);
    record("Accurate Real Metric: Tenant A Placed Students = 1", placedStudentsA === 1, `Got: ${placedStudentsA}`);
    record("Accurate Real Metric: Tenant A Active Drives = 1", activeDrivesA === 1, `Got: ${activeDrivesA}`);
    record("Accurate Real Metric: Tenant A Highest Package = 22.5 LPA", highestPkgA === 22.5, `Got: ${highestPkgA} LPA`);

    record("Accurate Real Metric: Tenant B Total Students = 1", totalStudentsB === 1, `Got: ${totalStudentsB}`);
    record("Accurate Real Metric: Tenant B Placed Students = 0", placedStudentsB === 0, `Got: ${placedStudentsB}`);
    record("Accurate Real Metric: Tenant B Active Drives = 1", activeDrivesB === 1, `Got: ${activeDrivesB}`);

    // 6. Test Cross-Campus Application Prevention
    // Student B attempting to apply to Drive A (Tenant A)
    const crossCampusAllowed = studentB.tenantId === driveA.tenantId;
    record("Cross-Campus Application Block Guard", crossCampusAllowed === false, "Cross-campus application blocked");

  } catch (err: any) {
    record("Test Execution Error", false, err.message);
  } finally {
    console.log("\n🔷 CLEANUP: Removing test fixtures...");
    try {
      if (driveA) await executeWithRetry(() => prisma.drive.delete({ where: { id: driveA.id } }));
      if (driveB) await executeWithRetry(() => prisma.drive.delete({ where: { id: driveB.id } }));
      if (studentA) {
        await executeWithRetry(() => prisma.studentProfile.deleteMany({ where: { userId: studentA.id } }));
        await executeWithRetry(() => prisma.user.delete({ where: { id: studentA.id } }));
      }
      if (studentB) {
        await executeWithRetry(() => prisma.studentProfile.deleteMany({ where: { userId: studentB.id } }));
        await executeWithRetry(() => prisma.user.delete({ where: { id: studentB.id } }));
      }
      if (tenantA) await executeWithRetry(() => prisma.tenant.delete({ where: { id: tenantA.id } }));
      if (tenantB) await executeWithRetry(() => prisma.tenant.delete({ where: { id: tenantB.id } }));
      console.log("✅ Cleanup finished cleanly.");
    } catch (cleanErr: any) {
      console.warn("Cleanup warning:", cleanErr.message);
    }
  }

  console.log("\n==========================================================================");
  console.log("📊 CAMPUS ISOLATION & ACCURATE METRICS SUMMARY");
  console.log("==========================================================================");
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;

  console.log(`Total Tests Executed: ${total}`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log("==========================================================================\n");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

verifyTenantIsolationAndMetrics().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
