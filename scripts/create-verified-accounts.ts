import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function createAndVerifyAccounts() {
  console.log("=================================================");
  console.log("👤 CREATING & VERIFYING ACCOUNTS FOR ALL 3 ROLES");
  console.log("=================================================");

  try {
    const defaultPassword = "Password@123";
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    // 1. Ensure College Tenant exists
    let amritaTenant = await prisma.tenant.findUnique({
      where: { subdomain: "amrita" },
    });

    if (!amritaTenant) {
      amritaTenant = await prisma.tenant.create({
        data: {
          name: "Amrita Vishwa Vidyapeetham",
          subdomain: "amrita",
          primaryColor: "#dc2626",
          accentColor: "#f59e0b",
          allowedDomains: ["amrita.edu", "cb.amrita.edu"],
          branches: ["CSE", "AIE", "ECE", "EEE", "MECH", "CIVIL", "CYS"],
          maxOffersAllowed: 2,
        },
      });
    }
    console.log(`🏫 Verified College Tenant: ${amritaTenant.name} (${amritaTenant.id})`);

    // 2. Create Super Admin Account
    const superAdmin = await prisma.user.upsert({
      where: { email: "superadmin@placeflow.in" },
      update: { passwordHash },
      create: {
        name: "Platform Super Administrator",
        email: "superadmin@placeflow.in",
        passwordHash,
        role: "SUPER_ADMIN",
      },
    });
    console.log(`🛡️ 1. Super Admin Account Created: ${superAdmin.email} (Role: ${superAdmin.role})`);

    // 3. Create College Placement Officer Account
    const collegeAdmin = await prisma.user.upsert({
      where: { email: "placement.officer@amrita.edu" },
      update: { passwordHash, tenantId: amritaTenant.id },
      create: {
        name: "Dr. Ramesh Kumar (Placement Officer)",
        email: "placement.officer@amrita.edu",
        passwordHash,
        role: "COLLEGE_ADMIN",
        tenantId: amritaTenant.id,
      },
    });
    console.log(`🏢 2. College Admin Account Created: ${collegeAdmin.email} (Tenant: ${amritaTenant.name})`);

    // 4. Create Student Account
    const studentUser = await prisma.user.upsert({
      where: { email: "student.cse@amrita.edu" },
      update: { passwordHash, tenantId: amritaTenant.id },
      create: {
        name: "Aditya Nair",
        email: "student.cse@amrita.edu",
        passwordHash,
        role: "STUDENT",
        tenantId: amritaTenant.id,
      },
    });

    const studentProfile = await prisma.studentProfile.upsert({
      where: { userId: studentUser.id },
      update: {
        rollNo: "CB.EN.U4CSE21099",
        branch: "CSE",
        batch: 2025,
        cgpa: 8.75,
        activeBacklogs: 0,
        skills: ["React", "Node.js", "Python", "Data Structures", "Docker"],
        resumeName: "Aditya_Nair_CSE_Resume.pdf",
        isPlaced: false,
      },
      create: {
        userId: studentUser.id,
        rollNo: "CB.EN.U4CSE21099",
        branch: "CSE",
        batch: 2025,
        gender: "Male",
        cgpa: 8.75,
        activeBacklogs: 0,
        skills: ["React", "Node.js", "Python", "Data Structures", "Docker"],
        resumeName: "Aditya_Nair_CSE_Resume.pdf",
        isPlaced: false,
      },
    });
    console.log(`🎓 3. Student Account Created: ${studentUser.email} (Roll: ${studentProfile.rollNo}, CGPA: ${studentProfile.cgpa})`);

    // ==========================================
    // 🧪 VERIFYING AUTHENTICATION & REDIRECTS
    // ==========================================
    console.log("\n=================================================");
    console.log("🔐 TESTING AUTHENTICATION & ROLE-BASED ACCESS");
    console.log("=================================================");

    const accountsToTest = [
      { email: "superadmin@placeflow.in", expectedRole: "SUPER_ADMIN", expectedPath: "/superadmin" },
      { email: "placement.officer@amrita.edu", expectedRole: "COLLEGE_ADMIN", expectedPath: "/admin" },
      { email: "student.cse@amrita.edu", expectedRole: "STUDENT", expectedPath: "/student" },
    ];

    for (const acc of accountsToTest) {
      const user = await prisma.user.findUnique({
        where: { email: acc.email },
        include: { tenant: true, studentProfile: true },
      });

      if (!user || !user.passwordHash) {
        throw new Error(`User not found: ${acc.email}`);
      }

      const isPasswordValid = await bcrypt.compare(defaultPassword, user.passwordHash);
      if (!isPasswordValid) {
        throw new Error(`Password verification failed for: ${acc.email}`);
      }

      let redirectUrl = "/student";
      if (user.role === "SUPER_ADMIN") redirectUrl = "/superadmin";
      if (user.role === "COLLEGE_ADMIN") redirectUrl = "/admin";

      if (user.role !== acc.expectedRole) {
        throw new Error(`Role mismatch for ${acc.email}: expected ${acc.expectedRole}, got ${user.role}`);
      }

      if (redirectUrl !== acc.expectedPath) {
        throw new Error(`Redirect mismatch for ${acc.email}: expected ${acc.expectedPath}, got ${redirectUrl}`);
      }

      console.log(`✅ VERIFIED: ${acc.email}`);
      console.log(`   - Password: Valid (bcrypt check passed)`);
      console.log(`   - Role: ${user.role}`);
      console.log(`   - Tenant: ${user.tenant?.name || "Global Platform"}`);
      console.log(`   - Destination Route: ${redirectUrl}`);
    }

    console.log("\n=================================================");
    console.log("🎉 ALL 3 ACCOUNTS CREATED & VERIFIED SUCCESSFULLY!");
    console.log("=================================================");
  } catch (err) {
    console.error("❌ Account Creation / Verification Error:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

createAndVerifyAccounts();
