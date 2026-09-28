import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function inspect() {
  try {
    const tenants = await prisma.tenant.findMany({
      include: {
        _count: {
          select: { users: true, drives: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        tenant: { select: { name: true, subdomain: true } },
        studentProfile: {
          select: { rollNo: true, branch: true, batch: true, cgpa: true, isPlaced: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const drives = await prisma.drive.findMany({
      include: {
        rounds: true,
        _count: { select: { applications: true } },
        tenant: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const applications = await prisma.application.findMany({
      include: {
        drive: { select: { companyName: true, roleTitle: true } },
        student: { select: { name: true, email: true } },
      },
      orderBy: { appliedAt: "desc" },
    });

    console.log("==========================================");
    console.log("📊 PostgreSQL DATABASE AUDIT REPORT");
    console.log("==========================================");

    console.log(`\n🏫 Colleges / Tenants (${tenants.length}):`);
    for (const t of tenants) {
      console.log(`  - [${t.subdomain}] ${t.name} (Users: ${t._count.users}, Drives: ${t._count.drives}, ID: ${t.id})`);
    }

    console.log(`\n👥 User Accounts (${users.length}):`);
    for (const u of users) {
      const tenantStr = u.tenant ? `${u.tenant.name} (${u.tenant.subdomain})` : "Global (Super Admin)";
      const profStr = u.studentProfile ? ` [Roll: ${u.studentProfile.rollNo}, CGPA: ${u.studentProfile.cgpa}, Placed: ${u.studentProfile.isPlaced}]` : "";
      console.log(`  - [${u.role}] ${u.name} <${u.email}> -> Tenant: ${tenantStr}${profStr}`);
    }

    console.log(`\n💼 Placement Drives (${drives.length}):`);
    for (const d of drives) {
      console.log(`  - ${d.companyName} - "${d.roleTitle}" (${d.rounds.length} rounds, ${d._count.applications} applicants) [College: ${d.tenant.name}]`);
    }

    console.log(`\n📝 Applications (${applications.length}):`);
    for (const a of applications) {
      console.log(`  - ${a.student.name} -> ${a.drive.companyName} (${a.drive.roleTitle}) | Status: ${a.status} (Round ${a.currentRound})`);
    }

    console.log("\n==========================================");
    console.log("✅ Database Audit Finished Successfully!");
    console.log("==========================================");
  } catch (error) {
    console.error("❌ Database Inspection Failed:", error);
  } finally {
    await prisma.$disconnect();
    process.exit(0);
  }
}

inspect();
