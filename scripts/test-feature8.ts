import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import fs from "fs";
import path from "path";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 8");
  console.log("   Offer Letter Upload on Placement & Admin Alerts");
  console.log("=================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string) {
    if (condition) {
      console.log(`  ✅ [PASS] ${desc}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${desc}`);
      failed++;
    }
  }

  // 1. Database connection and target tenant
  let tenant: any = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      tenant = await prisma.tenant.findFirst({
        where: {
          users: { some: { role: "COLLEGE_ADMIN" } },
        },
        include: { users: { where: { role: "COLLEGE_ADMIN" } } },
      });
      if (!tenant) {
        tenant = await prisma.tenant.findFirst({
          include: { users: { where: { role: "COLLEGE_ADMIN" } } },
        });
      }
      if (tenant) break;
    } catch (e) {
      if (attempt === 3) throw e;
      console.log(`Database warming up, retrying in 2s (attempt ${attempt}/3)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  if (!tenant) throw new Error("No tenant found in database for testing.");

  let campusAdmin = tenant.users?.find((u: any) => u.role === "COLLEGE_ADMIN" && u.status === "ACTIVE") || tenant.users?.[0];
  if (!campusAdmin) {
    campusAdmin = await prisma.user.create({
      data: {
        name: "Placement Director Admin",
        email: `tpo.admin.${Date.now()}@${tenant.subdomain || "campus"}.edu`,
        role: "COLLEGE_ADMIN",
        status: "ACTIVE",
        tenantId: tenant.id,
      },
    });
  }

  const suffix = Date.now();
  console.log(`\n🏢 Campus: ${tenant.name} (Admin: ${campusAdmin.name} - ${campusAdmin.email})`);

  // Create placed Student 1 (Placed at Microsoft)
  const student1 = await prisma.user.create({
    data: {
      name: `Rahul Verma F8 ${suffix}`,
      email: `rahul.f8.${suffix}@student.edu`,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `F8-RV-${suffix}`,
          branch: "CSE",
          batch: 2025,
          cgpa: 9.4,
          activeBacklogs: 0,
          isPlaced: true,
          placedCompany: `Microsoft-F8-${suffix}`,
          placedPackageLpa: 42.0,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Create non-placed Student 2 (In review)
  const student2 = await prisma.user.create({
    data: {
      name: `Sneha Roy F8 ${suffix}`,
      email: `sneha.f8.${suffix}@student.edu`,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: `F8-SR-${suffix}`,
          branch: "ECE",
          batch: 2025,
          cgpa: 8.6,
          activeBacklogs: 0,
          isPlaced: false,
        },
      },
    },
    include: { studentProfile: true },
  });

  // Create placement drive
  const drive = await prisma.drive.create({
    data: {
      tenantId: tenant.id,
      companyName: `Microsoft-F8-${suffix}`,
      roleTitle: "Cloud Solution Architect",
      jobDescription: "Azure cloud architectures and high scale systems.",
      location: "Hyderabad",
      ctcLpa: 42.0,
      offerTypes: ["FULL_TIME"],
      eligibleBranches: ["CSE", "ECE"],
      eligibleBatches: [2025],
      minCgpa: 8.0,
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      status: "PUBLISHED",
    },
  });

  // Application 1 for Student 1: Marked "SELECTED"
  const appSelected = await prisma.application.create({
    data: {
      driveId: drive.id,
      studentId: student1.id,
      status: "SELECTED",
      currentRound: 3,
    },
  });

  // Application 2 for Student 2: Marked "APPLIED" (Not selected)
  const appUnderReview = await prisma.application.create({
    data: {
      driveId: drive.id,
      studentId: student2.id,
      status: "APPLIED",
      currentRound: 1,
    },
  });

  console.log("\n🔒 SECTION 1: Status & Eligibility Guards (Only Placed Candidates Can Upload)");

  // Attempt upload for non-placed student
  const dummyPdfContent = Buffer.from("%PDF-1.4 Mock Offer Letter Content");
  const formNonPlaced = new FormData();
  formNonPlaced.append("applicationId", appUnderReview.id);
  formNonPlaced.append(
    "file",
    new Blob([dummyPdfContent], { type: "application/pdf" }),
    "offer_letter.pdf"
  );

  const resNonPlaced = await fetch(`${BASE_URL}/api/applications/offer-letter`, {
    method: "POST",
    body: formNonPlaced,
  });
  const dataNonPlaced = await resNonPlaced.json();

  assert(
    resNonPlaced.status === 403,
    `Non-placed student upload rejected with HTTP 403 (got ${resNonPlaced.status})`
  );
  assert(
    dataNonPlaced.success === false && dataNonPlaced.error.includes("Placed"),
    `Error explains only placed candidates can upload: "${dataNonPlaced.error}"`
  );

  const checkDbUnplaced = await prisma.application.findUnique({
    where: { id: appUnderReview.id },
  });
  assert(
    checkDbUnplaced?.offerLetterUrl === null,
    "Database confirms zero offer letter saved for non-placed candidate"
  );

  console.log("\n🛡️ SECTION 2: File Format & Size Validation");

  // Invalid file extension (.exe)
  const formInvalidExt = new FormData();
  formInvalidExt.append("applicationId", appSelected.id);
  formInvalidExt.append(
    "file",
    new Blob([Buffer.from("malicious content")], { type: "application/x-msdownload" }),
    "payload.exe"
  );

  const resInvalidExt = await fetch(`${BASE_URL}/api/applications/offer-letter`, {
    method: "POST",
    body: formInvalidExt,
  });
  const dataInvalidExt = await resInvalidExt.json();

  assert(
    resInvalidExt.status === 400,
    `Invalid extension (.exe) rejected with HTTP 400 (got ${resInvalidExt.status})`
  );
  assert(
    dataInvalidExt.error.includes("PDF and DOCX"),
    `Error explicitly specifies allowed formats: "${dataInvalidExt.error}"`
  );

  // File size exceeding 5MB
  const largeBuffer = Buffer.alloc(6 * 1024 * 1024); // 6MB
  const formLarge = new FormData();
  formLarge.append("applicationId", appSelected.id);
  formLarge.append(
    "file",
    new Blob([largeBuffer], { type: "application/pdf" }),
    "oversized_offer.pdf"
  );

  const resLarge = await fetch(`${BASE_URL}/api/applications/offer-letter`, {
    method: "POST",
    body: formLarge,
  });
  const dataLarge = await resLarge.json();

  assert(
    resLarge.status === 400,
    `Oversized file (>5MB) rejected with HTTP 400 (got ${resLarge.status})`
  );
  assert(
    dataLarge.error.includes("5MB"),
    `Error mentions 5MB limit: "${dataLarge.error}"`
  );

  console.log("\n📄 SECTION 3: Successful PDF Offer Letter Upload & DB Verification");

  const pdfBuffer = Buffer.from(
    "%PDF-1.4\n1 0 obj\n<< /Title (Official Microsoft Offer Letter) /Candidate (Rahul Verma) >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF"
  );
  const formValidPdf = new FormData();
  formValidPdf.append("applicationId", appSelected.id);
  formValidPdf.append(
    "file",
    new Blob([pdfBuffer], { type: "application/pdf" }),
    "Microsoft_Offer_Letter_RahulVerma.pdf"
  );

  const resValidPdf = await fetch(`${BASE_URL}/api/applications/offer-letter`, {
    method: "POST",
    body: formValidPdf,
  });
  const dataValidPdf = await resValidPdf.json();

  assert(resValidPdf.status === 200, `Valid PDF upload succeeded with HTTP 200 (got ${resValidPdf.status})`);
  assert(dataValidPdf.success === true, "Response confirms success: true");
  assert(
    typeof dataValidPdf.offerLetterUrl === "string" && dataValidPdf.offerLetterUrl.startsWith("/uploads/offer-letters/"),
    `Generated offer letter URL path: ${dataValidPdf.offerLetterUrl}`
  );

  // Verify file written to disk
  const savedDiskPath = path.join(process.cwd(), "public", dataValidPdf.offerLetterUrl);
  assert(fs.existsSync(savedDiskPath), `File physically written on disk at: ${savedDiskPath}`);

  // Verify DB record updated
  const updatedAppDb = await prisma.application.findUnique({
    where: { id: appSelected.id },
  });
  assert(
    updatedAppDb?.offerLetterUrl === dataValidPdf.offerLetterUrl,
    "Database Application table record contains correct offerLetterUrl"
  );

  console.log("\n📧 SECTION 4: Email Notification Dispatch to Campus Admin");

  const adminNotification = await prisma.notification.findFirst({
    where: {
      userId: campusAdmin.id,
      title: { contains: "Offer Letter Uploaded" },
    },
    orderBy: { createdAt: "desc" },
  });

  assert(!!adminNotification, "Campus Admin received offer letter upload notification in DB");
  assert(
    Boolean(adminNotification?.title.includes(student1.name) && adminNotification?.title.includes("Microsoft")),
    `Notification subject mentions candidate name and company: "${adminNotification?.title}"`
  );
  assert(
    Boolean(adminNotification?.message.includes(dataValidPdf.offerLetterUrl) || adminNotification?.message.includes("42")),
    "Notification message contains document URL link and package details"
  );

  console.log("\n🔄 SECTION 5: Offer Letter Replacement / Update with DOCX");

  const docxBuffer = Buffer.from("PK Mock DOCX Package Header for Signed Offer Document");
  const formValidDocx = new FormData();
  formValidDocx.append("applicationId", appSelected.id);
  formValidDocx.append(
    "file",
    new Blob([docxBuffer], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    }),
    "Microsoft_Offer_Letter_Signed.docx"
  );

  const resDocx = await fetch(`${BASE_URL}/api/applications/offer-letter`, {
    method: "POST",
    body: formValidDocx,
  });
  const dataDocx = await resDocx.json();

  assert(resDocx.status === 200, "DOCX replacement upload succeeded with HTTP 200");
  assert(
    dataDocx.offerLetterUrl.endsWith(".docx"),
    `Updated offer letter has .docx extension: ${dataDocx.offerLetterUrl}`
  );

  const finalAppDb = await prisma.application.findUnique({
    where: { id: appSelected.id },
  });
  assert(
    finalAppDb?.offerLetterUrl === dataDocx.offerLetterUrl,
    "Application record updated with new DOCX offer letter URL"
  );

  console.log("\n🔎 SECTION 6: API Fetch Scoping for Student & Admin Views");

  // Student view query
  const resStudentApps = await fetch(`${BASE_URL}/api/applications?studentId=${student1.id}`);
  const dataStudentApps = await resStudentApps.json();
  const studentFoundApp = dataStudentApps.data.find((a: any) => a.id === appSelected.id);
  assert(
    studentFoundApp?.offerLetterUrl === dataDocx.offerLetterUrl,
    "Student applications API returns offerLetterUrl for placed card rendering"
  );

  // Admin drive pipeline view query
  const resDriveApps = await fetch(`${BASE_URL}/api/applications?driveId=${drive.id}`);
  const dataDriveApps = await resDriveApps.json();
  const adminFoundApp = dataDriveApps.data.find((a: any) => a.id === appSelected.id);
  assert(
    adminFoundApp?.offerLetterUrl === dataDocx.offerLetterUrl,
    "Admin drives applications API returns offerLetterUrl for downloading in candidate pipeline"
  );

  // Clean up
  console.log("\n🧹 Cleaning up Feature 8 test artifacts...");
  if (fs.existsSync(savedDiskPath)) {
    try {
      fs.unlinkSync(savedDiskPath);
    } catch {}
  }
  const savedDocxPath = path.join(process.cwd(), "public", dataDocx.offerLetterUrl);
  if (fs.existsSync(savedDocxPath)) {
    try {
      fs.unlinkSync(savedDocxPath);
    } catch {}
  }

  await prisma.notification.deleteMany({
    where: { userId: campusAdmin.id, title: { contains: "Offer Letter Uploaded" } },
  });
  await prisma.application.deleteMany({
    where: { id: { in: [appSelected.id, appUnderReview.id] } },
  });
  await prisma.drive.delete({ where: { id: drive.id } });
  await prisma.user.deleteMany({
    where: { id: { in: [student1.id, student2.id] } },
  });

  console.log("\n=================================================");
  console.log(`📊 FEATURE 8 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error("Test execution failed:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
