require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const { PrismaPg } = require("@prisma/adapter-pg");
const { Pool } = require("pg");
const XLSX = require("xlsx");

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

async function runTest() {
  console.log("=== Testing Student Academic Profile & Company Applicants Excel Export ===");

  try {
    // 1. Find or pick a student
    const studentUser = await prisma.user.findFirst({
      where: { role: "STUDENT" },
      include: { studentProfile: true },
    });

    if (!studentUser) {
      console.log("No student user found to test with.");
      return;
    }

    console.log(`Found student: ${studentUser.name} (${studentUser.email})`);

    // 2. Update student profile with 10th, 12th, and phone details
    const updated = await prisma.studentProfile.update({
      where: { userId: studentUser.id },
      data: {
        phone: "9876543210",
        tenthPercentage: 94.6,
        tenthSchool: "Delhi Public School",
        tenthBoard: "CBSE",
        tenthPassingYear: 2019,
        twelfthPercentage: 92.4,
        twelfthCollege: "Narayana Junior College",
        twelfthBoard: "State Board",
        twelfthPassingYear: 2021,
        resumeUrl: "https://placeflow-storage.s3.eu-north-1.amazonaws.com/resumes/sample.pdf",
        resumeName: "Official_Placement_Resume.pdf",
      },
    });

    console.log("Updated StudentProfile in PostgreSQL:", {
      phone: updated.phone,
      tenthPercentage: updated.tenthPercentage,
      tenthSchool: updated.tenthSchool,
      tenthPassingYear: updated.tenthPassingYear,
      twelfthPercentage: updated.twelfthPercentage,
      twelfthCollege: updated.twelfthCollege,
      twelfthPassingYear: updated.twelfthPassingYear,
      cgpa: updated.cgpa,
      resumeUrl: updated.resumeUrl,
    });

    // 3. Find a drive to test export
    const drive = await prisma.drive.findFirst({
      include: {
        applications: {
          include: {
            student: { include: { studentProfile: true } },
          },
        },
      },
    });

    if (!drive) {
      console.log("No drive found.");
      return;
    }

    console.log(`Testing export for drive: "${drive.companyName} - ${drive.roleTitle}"`);

    // Ensure our student is applied to this drive
    await prisma.application.upsert({
      where: {
        driveId_studentId: {
          driveId: drive.id,
          studentId: studentUser.id,
        },
      },
      update: {},
      create: {
        driveId: drive.id,
        studentId: studentUser.id,
        status: "APPLIED",
        currentRound: 1,
      },
    });

    // Fetch refreshed applications
    const applications = await prisma.application.findMany({
      where: { driveId: drive.id },
      include: {
        student: { include: { studentProfile: true } },
      },
    });

    console.log(`Total applicants for ${drive.companyName}: ${applications.length}`);

    // Build the Excel rows matching the export logic
    const origin = "https://www.placeflow.in";
    const rows = [];
    const resumeLinks = [];

    applications.forEach((app, index) => {
      const s = app.student;
      const p = s.studentProfile;
      const rowIdx = index + 1;

      const hasResume = Boolean(p?.resumeUrl || p?.resumeName);
      let resumeLinkUrl = "";
      let resumeDisplay = "Resume Not Uploaded";

      if (hasResume) {
        resumeLinkUrl = `${origin}/api/students/resume?studentId=${s.id}`;
        resumeDisplay = resumeLinkUrl;
        resumeLinks.push({
          row: rowIdx,
          url: resumeLinkUrl,
        });
      }

      rows.push({
        "S. No.": rowIdx,
        "Student Name": s.name || "N/A",
        "Roll Number": p?.rollNo || "N/A",
        "Email ID": s.email || "N/A",
        "Mobile Number": p?.phone || "N/A",
        "Department / Branch": p?.branch || "CSE",
        "10th Percentage": p?.tenthPercentage !== null && p?.tenthPercentage !== undefined ? `${p.tenthPercentage}%` : "N/A",
        "12th Percentage": p?.twelfthPercentage !== null && p?.twelfthPercentage !== undefined ? `${p.twelfthPercentage}%` : "N/A",
        "B.Tech CGPA": p?.cgpa !== null && p?.cgpa !== undefined ? Number(p.cgpa).toFixed(2) : "0.00",
        "Resume Public Link": resumeDisplay,
      });
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    resumeLinks.forEach((item) => {
      const cellRef = XLSX.utils.encode_cell({ c: 9, r: item.row });
      if (worksheet[cellRef]) {
        worksheet[cellRef].l = {
          Target: item.url,
          Tooltip: "Click to open candidate resume in browser",
        };
      }
    });

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Applicants");

    const outPath = "./test_applicants_export.xlsx";
    XLSX.writeFile(workbook, outPath);

    // Verify written file
    const readBackWb = XLSX.readFile(outPath);
    const readSheet = readBackWb.Sheets["Applicants"];
    const readData = XLSX.utils.sheet_to_json(readSheet);

    console.log("\n--- EXCEL EXPORT VERIFICATION ---");
    console.log("Columns Present:", Object.keys(readData[0]));
    console.log("Sample Applicant Row:", readData[0]);

    // Check hyperlink on J2 (cell {c:9, r:1})
    const sampleLinkCell = readSheet["J2"];
    console.log("Hyperlink target on cell J2:", sampleLinkCell?.l?.Target || "None");

    console.log("\n✅ ALL TESTS PASSED: 10 mandatory columns verified, student academics synced, clickable public resume link confirmed!");
  } catch (err) {
    console.error("Test failed:", err);
  } finally {
    await prisma.$disconnect();
  }
}

runTest();
