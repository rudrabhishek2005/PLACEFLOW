import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    // 1. Create Default College Tenants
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

    const defaultPassword = await bcrypt.hash("Password@123", BCRYPT_SALT_ROUNDS);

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

    // 4. Create Students with Profiles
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
        historyOfBacklogs: 0,
        tenthPercentage: 96.4,
        twelfthPercentage: 94.8,
        skills: ["React", "Next.js", "TypeScript", "Python", "Data Structures", "PostgreSQL", "Docker"],
        resumeName: "Rahul_Sharma_SDE_Resume.pdf",
        resumeUrl: "/resumes/sample_resume.pdf",
        linkedInUrl: "https://linkedin.com/in/rahulsharma-dev",
        githubUrl: "https://github.com/rahul-codes",
        isPlaced: false,
      },
    });

    const student2User = await prisma.user.upsert({
      where: { email: "ananya.aie25@amrita.edu" },
      update: {},
      create: {
        email: "ananya.aie25@amrita.edu",
        name: "Ananya Iyer",
        passwordHash: defaultPassword,
        role: "STUDENT",
        tenantId: amrita.id,
      },
    });

    await prisma.studentProfile.upsert({
      where: { userId: student2User.id },
      update: {},
      create: {
        userId: student2User.id,
        rollNo: "CB.EN.U4AIE21012",
        branch: "AIE",
        batch: 2025,
        gender: "Female",
        cgpa: 9.42,
        activeBacklogs: 0,
        skills: ["PyTorch", "NLP", "Machine Learning", "FastAPI", "C++", "AWS"],
        isPlaced: true,
        placedCompany: "Google",
        placedPackageLpa: 38.5,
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
        jobDescription: "Build world-scale distributed systems, cloud infrastructure, and AI systems at Google.",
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

    const msftDrive = await prisma.drive.create({
      data: {
        tenantId: amrita.id,
        companyName: "Microsoft",
        companyLogo: "https://upload.wikimedia.org/wikipedia/commons/9/96/Microsoft_logo_%282012%29.svg",
        companyWebsite: "https://careers.microsoft.com",
        roleTitle: "Cloud & AI Solution Engineer Intern + PPO",
        jobDescription: "Azure cloud engineering and GenAI Copilot ecosystem developments.",
        location: "Hyderabad / Noida (Hybrid)",
        ctcLpa: 44.0,
        stipendPerMonth: 125000,
        offerTypes: ["INTERNSHIP_PLUS_PPO", "DREAM_OFFER"],
        sector: "IT_PRODUCT",
        isDreamOffer: true,
        eligibleBranches: ["CSE", "AIE", "ECE", "EEE", "CYS"],
        minCgpa: 8.0,
        maxBacklogs: 0,
        eligibleBatches: [2025, 2026],
        deadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000),
        status: "PUBLISHED",
        rounds: {
          create: [
            { roundNumber: 1, name: "Codility Online Assessment", mode: "ONLINE" },
            { roundNumber: 2, name: "Live Coding & Problem Solving", mode: "VIDEO_CALL" },
            { roundNumber: 3, name: "System Architecture & Behavioral", mode: "VIDEO_CALL" },
          ],
        },
      },
    });

    // 6. Create Initial Applications
    await prisma.application.create({
      data: {
        driveId: googleDrive.id,
        studentId: student1User.id,
        currentRound: 2,
        status: "SHORTLISTED",
      },
    });

    return NextResponse.json({
      success: true,
      message: "PostgreSQL Database successfully seeded with real PlaceFlow records!",
      data: {
        tenants: [amrita.name, vit.name],
        superAdmin: "admin@placeflow.in",
        collegeAdmin: "placement.dean@amrita.edu",
        student: "rahul.cse25@amrita.edu",
        drives: ["Google", "Microsoft"],
      },
    });
  } catch (error: any) {
    console.error("Prisma Seed Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to seed database" },
      { status: 500 }
    );
  }
}
