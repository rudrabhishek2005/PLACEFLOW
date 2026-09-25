import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import fs from "fs";
import path from "path";

async function cleanupMockData() {
  console.log("=================================================");
  console.log("🧹 PLACEFLOW MOCK & TEST DATA PURGE UTILITY");
  console.log("=================================================\n");

  try {
    // 1. Remove mock/test applications
    const deletedApps = await prisma.application.deleteMany({
      where: {
        OR: [
          { drive: { companyName: { contains: "-F7-" } } },
          { drive: { companyName: { contains: "AutoSync Corp" } } },
          { drive: { companyName: { contains: "Eligibility Corp" } } },
          { drive: { companyName: { contains: "RegCorp" } } },
          { drive: { companyName: { contains: "Neon Cloud Systems" } } },
          { drive: { companyName: { contains: "Microsoft-F8" } } },
          { drive: { companyName: { contains: "-F9-" } } },
          { student: { email: { contains: ".f9." } } },
          { student: { email: { contains: ".f8." } } },
          { student: { email: { contains: ".f7." } } },
          { student: { email: { contains: ".f5." } } },
          { student: { email: { contains: ".f4." } } },
          { student: { email: { contains: ".f3." } } },
          { student: { email: { contains: ".f2." } } },
          { student: { email: { contains: "verify.student" } } },
        ],
      },
    });
    console.log(`✅ Purged ${deletedApps.count} mock application records`);

    // 2. Remove mock drive rounds
    const deletedRounds = await prisma.driveRound.deleteMany({
      where: {
        OR: [
          { drive: { companyName: { contains: "-F7-" } } },
          { drive: { companyName: { contains: "AutoSync Corp" } } },
          { drive: { companyName: { contains: "Eligibility Corp" } } },
          { drive: { companyName: { contains: "RegCorp" } } },
          { drive: { companyName: { contains: "Neon Cloud Systems" } } },
          { drive: { companyName: { contains: "Microsoft-F8" } } },
          { drive: { companyName: { contains: "-F9-" } } },
        ],
      },
    });
    console.log(`✅ Purged ${deletedRounds.count} mock drive round records`);

    // 3. Remove mock drives
    const deletedDrives = await prisma.drive.deleteMany({
      where: {
        OR: [
          { companyName: { contains: "-F7-" } },
          { companyName: { contains: "AutoSync Corp" } },
          { companyName: { contains: "Eligibility Corp" } },
          { companyName: { contains: "RegCorp" } },
          { companyName: { contains: "Neon Cloud Systems" } },
          { companyName: { contains: "Microsoft-F8" } },
          { companyName: { contains: "-F9-" } },
        ],
      },
    });
    console.log(`✅ Purged ${deletedDrives.count} mock drive records`);

    // 4. Remove mock companies
    const deletedCompanies = await prisma.company.deleteMany({
      where: {
        OR: [
          { name: { contains: "AutoSync Corp" } },
          { name: { contains: "Databricks Global" } },
          { name: { contains: "Stripe Global" } },
          { name: { contains: "RegCorp" } },
          { name: { contains: "Eligibility Corp" } },
        ],
      },
    });
    console.log(`✅ Purged ${deletedCompanies.count} mock company records`);

    // 5. Remove test CGPA update requests
    const deletedCgpa = await prisma.cgpaUpdateRequest.deleteMany();
    console.log(`✅ Purged ${deletedCgpa.count} CGPA update test requests`);

    // 6. Remove test notifications
    const deletedNotifs = await prisma.notification.deleteMany();
    console.log(`✅ Purged ${deletedNotifs.count} mock/test notifications`);

    // 7. Remove mock/test users
    const deletedProfiles = await prisma.studentProfile.deleteMany({
      where: {
        user: {
          OR: [
            { email: { contains: ".f9." } },
            { email: { contains: ".f8." } },
            { email: { contains: ".f7." } },
            { email: { contains: ".f5." } },
            { email: { contains: ".f4." } },
            { email: { contains: ".f3." } },
            { email: { contains: ".f2." } },
            { email: { contains: ".f1." } },
            { email: { contains: "verify.student" } },
            { email: { contains: "test.campus.admin" } },
            { email: { contains: "intruder" } },
            { email: { contains: "bulk1." } },
            { email: { contains: "bulk2." } },
          ],
        },
      },
    });
    console.log(`✅ Purged ${deletedProfiles.count} mock student profiles`);

    const deletedUsers = await prisma.user.deleteMany({
      where: {
        OR: [
          { email: { contains: ".f9." } },
          { email: { contains: ".f8." } },
          { email: { contains: ".f7." } },
          { email: { contains: ".f5." } },
          { email: { contains: ".f4." } },
          { email: { contains: ".f3." } },
          { email: { contains: ".f2." } },
          { email: { contains: ".f1." } },
          { email: { contains: "verify.student" } },
          { email: { contains: "test.campus.admin" } },
          { email: { contains: "intruder" } },
          { email: { contains: "bulk1." } },
          { email: { contains: "bulk2." } },
        ],
      },
    });
    console.log(`✅ Purged ${deletedUsers.count} mock user accounts`);

    // 8. Reset active student profile placement and CGPA to clean authentic state
    await prisma.studentProfile.updateMany({
      where: {
        user: { email: "student.cse@amrita.edu" },
      },
      data: {
        cgpa: 8.64,
        isPlaced: false,
        placedCompany: null,
        placedPackageLpa: null,
      },
    });
    await prisma.studentProfile.updateMany({
      where: {
        user: { email: "av.sc.u4cse23213@av.students.amrita.edu" },
      },
      data: {
        cgpa: 9.12,
        isPlaced: false,
        placedCompany: null,
        placedPackageLpa: null,
      },
    });
    console.log("✅ Reset verified student profiles to clean, authentic baseline");

    // 9. Clean up mock files on disk
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    const cgpaProofsDir = path.join(uploadsDir, "cgpa_proofs");
    const offerLettersDir = path.join(uploadsDir, "offer-letters");

    let deletedFilesCount = 0;
    if (fs.existsSync(cgpaProofsDir)) {
      const files = fs.readdirSync(cgpaProofsDir);
      for (const file of files) {
        fs.unlinkSync(path.join(cgpaProofsDir, file));
        deletedFilesCount++;
      }
    }
    if (fs.existsSync(offerLettersDir)) {
      const files = fs.readdirSync(offerLettersDir);
      for (const file of files) {
        fs.unlinkSync(path.join(offerLettersDir, file));
        deletedFilesCount++;
      }
    }
    console.log(`✅ Removed ${deletedFilesCount} temporary uploaded test documents from public/uploads/`);

    console.log("\n=================================================");
    console.log("✨ ALL MOCK AND TEST DATA CLEANED SUCCESSFULLY!");
    console.log("=================================================");
  } catch (error) {
    console.error("❌ Error cleaning up mock data:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

cleanupMockData();
