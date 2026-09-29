import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";

const connectionString = (process.env.DATABASE_URL || "")
  .replace("&channel_binding=require", "")
  .replace("?channel_binding=require", "")
  .replace("&sslmode=require", "")
  .replace("?sslmode=require", "");

const pool = new Pool({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Connecting to PostgreSQL Database...");

  // 1. Create Default Tenants
  const amrita = await prisma.tenant.upsert({
    where: { subdomain: "amrita" },
    update: {},
    create: {
      name: "Amrita Vishwa Vidyapeetham",
      subdomain: "amrita",
      primaryColor: "#dc2626",
      accentColor: "#f59e0b",
      allowedDomains: ["amrita.edu", "cb.amrita.edu"],
      branches: ["CSE", "AIE", "ECE", "EEE", "MECH", "CIVIL", "CYS"],
      maxOffersAllowed: 2,
    },
  });

  const vit = await prisma.tenant.upsert({
    where: { subdomain: "vit" },
    update: {},
    create: {
      name: "Vellore Institute of Technology",
      subdomain: "vit",
      primaryColor: "#2563eb",
      accentColor: "#06b6d4",
      allowedDomains: ["vit.ac.in", "vitstudent.ac.in"],
      branches: ["CSE", "IT", "ECE", "EEE", "MECH"],
      maxOffersAllowed: 2,
    },
  });

  const defaultPassword = await bcrypt.hash("Password@123", 10);

  // 2. Create Super Admin User
  await prisma.user.upsert({
    where: { email: "admin@placeflow.in" },
    update: {},
    create: {
      email: "admin@placeflow.in",
      name: "PlaceFlow Platform Admin",
      passwordHash: defaultPassword,
      role: "SUPER_ADMIN",
    },
  });

  // 3. Create College Placement Officer
  await prisma.user.upsert({
    where: { email: "placement.dean@amrita.edu" },
    update: {},
    create: {
      email: "placement.dean@amrita.edu",
      name: "Dr. S. Venkat (Placement Dean)",
      passwordHash: defaultPassword,
      role: "COLLEGE_ADMIN",
      tenantId: amrita.id,
    },
  });

  // 4. Create Students
  const student1User = await prisma.user.upsert({
    where: { email: "rahul.cse25@amrita.edu" },
    update: {},
    create: {
      email: "rahul.cse25@amrita.edu",
      name: "Rahul Sharma",
      passwordHash: defaultPassword,
      role: "STUDENT",
      tenantId: amrita.id,
    },
  });

  await prisma.studentProfile.upsert({
    where: { userId: student1User.id },
    update: {},
    create: {
      userId: student1User.id,
      rollNo: "CB.EN.U4CSE21045",
      branch: "CSE",
      batch: 2025,
      gender: "Male",
      cgpa: 8.84,
      activeBacklogs: 0,
      skills: ["React", "TypeScript", "Python", "Data Structures", "PostgreSQL", "Docker"],
      resumeName: "Rahul_Sharma_SDE_Resume.pdf",
      isPlaced: false,
    },
  });

  // 5. Create Placement Drives
  const googleDrive = await prisma.drive.create({
    data: {
      tenantId: amrita.id,
      companyName: "Google",
      companyLogo: "https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg",
      companyWebsite: "https://careers.google.com",
      roleTitle: "Software Engineer (University Graduate)",
      jobDescription: "Build world-scale distributed systems and developer infrastructure at Google.",
      location: "Bangalore / Hyderabad (Hybrid)",
      ctcLpa: 38.5,
      stipendPerMonth: 120000,
      offerTypes: ["FULL_TIME", "DREAM_OFFER"],
      sector: "IT_PRODUCT",
      isDreamOffer: true,
      eligibleBranches: ["CSE", "AIE", "ECE", "CYS"],
      minCgpa: 8.5,
      maxBacklogs: 0,
      eligibleBatches: [2025],
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
      rounds: {
        create: [
          { roundNumber: 1, name: "Online Coding Challenge", mode: "ONLINE" },
          { roundNumber: 2, name: "Technical Interview 1 (DSA)", mode: "VIDEO_CALL" },
          { roundNumber: 3, name: "Technical Interview 2 (System Design)", mode: "VIDEO_CALL" },
          { roundNumber: 4, name: "Googliness & Leadership Fit", mode: "VIDEO_CALL" },
        ],
      },
    },
  });

  console.log("✅ Seed completed successfully in PostgreSQL Database!");
}

main()
  .catch((e) => {
    console.error("❌ Seed Error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
