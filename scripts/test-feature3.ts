import "dotenv/config";
import { prisma } from "../src/lib/prisma";

const BASE_URL = process.env.BASE_URL || "http://localhost:3000";

async function main() {
  console.log("=================================================");
  console.log("🧪 RUNNING END-TO-END TESTS FOR FEATURE 3");
  console.log("   CGPA Update Request with Proof Upload & Approval");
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

  // 0. Ensure target college admin and tenant exist
  let admin: any = null;
  let tenant: any = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      admin = await prisma.user.findFirst({
        where: { role: "COLLEGE_ADMIN" },
        include: { tenant: true },
      });
      if (admin && admin.tenant) {
        tenant = admin.tenant;
        break;
      }
    } catch (e) {
      if (attempt === 3) throw e;
      console.log(`Database warming up, retrying in 2s (attempt ${attempt}/3)...`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }

  if (!admin || !tenant) throw new Error("No college admin or tenant found for testing.");

  // Create a dedicated test student
  const testStudentEmail = `f3.student.${Date.now()}@student.edu`;
  const student = await prisma.user.create({
    data: {
      name: "Rohan Varma",
      email: testStudentEmail,
      role: "STUDENT",
      status: "ACTIVE",
      tenantId: tenant.id,
      studentProfile: {
        create: {
          rollNo: "CS2026-F3",
          branch: "CSE",
          batch: 2026,
          cgpa: 7.50,
          activeBacklogs: 0,
        },
      },
    },
    include: { studentProfile: true },
  });

  const studentCookie = `placeflow_user=${encodeURIComponent(
    JSON.stringify({
      id: student.id,
      email: student.email,
      name: student.name,
      role: student.role,
      tenantId: student.tenantId,
    })
  )}`;

  const adminCookie = `placeflow_user=${encodeURIComponent(
    JSON.stringify({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      tenantId: admin.tenantId,
    })
  )}`;

  // -------------------------------------------------------------
  // TEST GROUP 1: Direct CGPA edit is blocked for students
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 1: Direct Student CGPA Modification Prevention ---");
  const directEditRes = await fetch(`${BASE_URL}/api/students`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: studentCookie,
    },
    body: JSON.stringify({
      studentId: student.id,
      cgpa: 9.50,
    }),
  });
  const directEditData = await directEditRes.json();
  assert(
    directEditRes.status === 403 && directEditData.error?.includes("cannot directly edit their CGPA"),
    "Direct student CGPA edit is blocked (HTTP 403 Forbidden)"
  );

  // Verify in Database that CGPA was NOT modified
  const dbProfileBefore = await prisma.studentProfile.findUnique({
    where: { userId: student.id },
  });
  assert(
    dbProfileBefore?.cgpa === 7.50,
    "Student CGPA in PostgreSQL remains untouched at 7.50"
  );

  // -------------------------------------------------------------
  // TEST GROUP 2: Student submits CGPA update request with proof
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 2: Student Submits CGPA Update Request ---");
  const submitRes = await fetch(`${BASE_URL}/api/students/cgpa-request`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: studentCookie,
    },
    body: JSON.stringify({
      requestedCgpa: 8.80,
      proofUrl: "/uploads/cgpa_proofs/semester_5_marksheet.pdf",
      proofName: "semester_5_marksheet.pdf",
    }),
  });
  const submitData = await submitRes.json();
  assert(submitRes.status === 201 && submitData.success, "CGPA update request submitted successfully (HTTP 201)");
  assert(submitData.data?.status === "PENDING", "Request initialized with status = PENDING");

  const requestId1 = submitData.data?.id;

  // Verify in Database
  const dbRequest1 = await prisma.cgpaUpdateRequest.findUnique({
    where: { id: requestId1 },
  });
  assert(dbRequest1 !== null, "Request record saved in Database CgpaUpdateRequest table");
  assert(
    dbRequest1?.currentCgpa === 7.50 && dbRequest1?.requestedCgpa === 8.80,
    "Correct current and requested CGPA recorded in DB"
  );

  // Verify Campus Admin received email notification in Notification table
  const adminNotification = await prisma.notification.findFirst({
    where: {
      tenantId: tenant.id,
      title: { contains: "New CGPA Update Request" },
    },
    orderBy: { createdAt: "desc" },
  });
  assert(adminNotification !== null, "Admin notification email logged in Database Notification table");
  assert(
    Boolean(adminNotification?.message.includes("8.80")),
    "Admin notification message contains requested CGPA (8.80)"
  );

  // -------------------------------------------------------------
  // TEST GROUP 3: Duplicate Request Prevention
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 3: Duplicate Request Prevention ---");
  const duplicateRes = await fetch(`${BASE_URL}/api/students/cgpa-request`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: studentCookie,
    },
    body: JSON.stringify({
      requestedCgpa: 9.00,
      proofUrl: "/uploads/cgpa_proofs/another_proof.pdf",
    }),
  });
  const duplicateData = await duplicateRes.json();
  assert(
    duplicateRes.status === 400 && duplicateData.error?.includes("already have a pending"),
    "Rejects second request while one is pending (HTTP 400)"
  );

  // -------------------------------------------------------------
  // TEST GROUP 4: Campus Admin Lists Requests
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 4: Campus Admin Lists Requests ---");
  const listRes = await fetch(`${BASE_URL}/api/students/cgpa-request?tenantId=${tenant.id}`, {
    headers: { Cookie: adminCookie },
  });
  const listData = await listRes.json();
  assert(listRes.status === 200 && Array.isArray(listData.data), "Admin successfully fetched request list");
  const foundReq = listData.data.find((r: any) => r.id === requestId1);
  assert(foundReq !== undefined, "Found newly submitted request in Admin listing");
  assert(
    foundReq?.studentName === "Rohan Varma" && foundReq?.rollNo === "CS2026-F3",
    "Request listing includes student name, roll number, and academic details"
  );
  assert(
    Boolean(foundReq?.proofUrl?.includes("semester_5_marksheet.pdf")),
    "Request listing includes link to uploaded proof document"
  );

  // -------------------------------------------------------------
  // TEST GROUP 5: Campus Admin Rejection Flow
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 5: Rejection Flow ---");
  const rejectRes = await fetch(`${BASE_URL}/api/students/cgpa-request`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      requestId: requestId1,
      action: "REJECT",
      rejectionReason: "Official seal missing from transcript document",
    }),
  });
  const rejectData = await rejectRes.json();
  assert(rejectRes.status === 200 && rejectData.success, "Request rejection processed successfully");
  assert(rejectData.data?.status === "REJECTED", "Request status updated to REJECTED");

  // Verify DB state
  const dbRejected = await prisma.cgpaUpdateRequest.findUnique({
    where: { id: requestId1 },
  });
  assert(
    dbRejected?.status === "REJECTED" && dbRejected?.rejectionReason === "Official seal missing from transcript document",
    "Database reflects REJECTED status with rejection reason"
  );

  // Verify Student's CGPA was NOT modified
  const studentProfileAfterReject = await prisma.studentProfile.findUnique({
    where: { userId: student.id },
  });
  assert(
    studentProfileAfterReject?.cgpa === 7.50,
    "Student CGPA remains unchanged at 7.50 after rejection"
  );

  // Verify rejection email sent to Student
  const rejectNotification = await prisma.notification.findFirst({
    where: {
      userId: student.id,
      title: "Your CGPA update request has been rejected",
    },
    orderBy: { createdAt: "desc" },
  });
  assert(rejectNotification !== null, "Rejection email sent and logged in Database Notification table");
  assert(
    Boolean(rejectNotification?.message.includes("Official seal missing")),
    "Rejection email contains the specified rejection reason"
  );

  // -------------------------------------------------------------
  // TEST GROUP 6: Student Submits New Request After Rejection
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 6: Resubmission After Rejection ---");
  const resubmitRes = await fetch(`${BASE_URL}/api/students/cgpa-request`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: studentCookie,
    },
    body: JSON.stringify({
      requestedCgpa: 8.95,
      proofUrl: "/uploads/cgpa_proofs/semester_5_marksheet_stamped.pdf",
      proofName: "semester_5_marksheet_stamped.pdf",
    }),
  });
  const resubmitData = await resubmitRes.json();
  assert(
    resubmitRes.status === 201 && resubmitData.success,
    "Student can submit a new request after previous was rejected"
  );
  const requestId2 = resubmitData.data?.id;

  // -------------------------------------------------------------
  // TEST GROUP 7: Campus Admin Approval Flow
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 7: Approval Flow & CGPA Update ---");
  const approveRes = await fetch(`${BASE_URL}/api/students/cgpa-request`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      requestId: requestId2,
      action: "APPROVE",
    }),
  });
  const approveData = await approveRes.json();
  assert(approveRes.status === 200 && approveData.success, "Request approved successfully (HTTP 200)");
  assert(approveData.data?.status === "APPROVED", "Request status updated to APPROVED");

  // Verify Student's CGPA in Database is updated!
  const updatedStudentProfile = await prisma.studentProfile.findUnique({
    where: { userId: student.id },
  });
  assert(
    updatedStudentProfile?.cgpa === 8.95,
    "Student CGPA successfully updated to 8.95 in PostgreSQL!"
  );

  // Verify approval email sent to Student
  const approveNotification = await prisma.notification.findFirst({
    where: {
      userId: student.id,
      title: "Your CGPA update request has been approved",
    },
    orderBy: { createdAt: "desc" },
  });
  assert(approveNotification !== null, "Approval email logged in Database Notification table");
  assert(
    Boolean(approveNotification?.message.includes("8.95")),
    "Approval email contains updated CGPA (8.95)"
  );

  // -------------------------------------------------------------
  // TEST GROUP 8: Re-processing Guard
  // -------------------------------------------------------------
  console.log("\n--- TEST GROUP 8: Re-processing Guard ---");
  const reprocessRes = await fetch(`${BASE_URL}/api/students/cgpa-request`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Cookie: adminCookie,
    },
    body: JSON.stringify({
      requestId: requestId2,
      action: "APPROVE",
    }),
  });
  const reprocessData = await reprocessRes.json();
  assert(
    reprocessRes.status === 400 && reprocessData.error?.includes("already been"),
    "Cannot re-process an already approved request (HTTP 400)"
  );

  // -------------------------------------------------------------
  // CLEANUP
  // -------------------------------------------------------------
  console.log("\n--- CLEANUP ---");
  await prisma.cgpaUpdateRequest.deleteMany({
    where: { studentId: student.id },
  });
  await prisma.user.delete({
    where: { id: student.id },
  });
  console.log("  🧹 Test student and CGPA requests cleaned up.");

  console.log("\n=================================================");
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
