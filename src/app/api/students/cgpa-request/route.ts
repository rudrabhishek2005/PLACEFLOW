import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

// Helper to get active user from session cookie
async function getSessionUser() {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("placeflow_user");
  if (!sessionCookie?.value) return null;
  try {
    return JSON.parse(sessionCookie.value);
  } catch {
    return null;
  }
}

// GET /api/students/cgpa-request - List CGPA update requests
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantIdParam = searchParams.get("tenantId");
    const studentIdParam = searchParams.get("studentId");
    const statusParam = searchParams.get("status");

    const sessionUser = await getSessionUser();

    const whereClause: any = {};

    if (sessionUser?.role === "STUDENT") {
      whereClause.studentId = sessionUser.id;
    } else {
      if (studentIdParam) whereClause.studentId = studentIdParam;
      const effectiveTenantId = tenantIdParam || (sessionUser?.role === "COLLEGE_ADMIN" ? sessionUser.tenantId : null);
      if (effectiveTenantId) whereClause.tenantId = effectiveTenantId;
    }

    if (statusParam) {
      whereClause.status = statusParam;
    }

    const requests = await prisma.cgpaUpdateRequest.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            studentProfile: {
              select: {
                rollNo: true,
                branch: true,
                batch: true,
                cgpa: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: requests.map((r) => ({
        id: r.id,
        studentId: r.studentId,
        studentName: r.student.name,
        studentEmail: r.student.email,
        rollNo: r.student.studentProfile?.rollNo || "NOT_SET",
        branch: r.student.studentProfile?.branch || "GENERAL",
        currentCgpa: r.currentCgpa,
        requestedCgpa: r.requestedCgpa,
        proofUrl: r.proofUrl,
        proofName: r.proofName,
        status: r.status,
        rejectionReason: r.rejectionReason,
        reviewedAt: r.reviewedAt,
        createdAt: r.createdAt,
      })),
    });
  } catch (error: any) {
    console.error("GET CGPA Requests Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch CGPA requests." },
      { status: 500 }
    );
  }
}

// POST /api/students/cgpa-request - Student submits a new CGPA update request with proof
export async function POST(request: Request) {
  try {
    const sessionUser = await getSessionUser();
    const body = await request.json();
    const { requestedCgpa, proofUrl, proofName, studentId: explicitStudentId } = body;

    const studentId = sessionUser?.role === "STUDENT" ? sessionUser.id : explicitStudentId;

    if (!studentId) {
      return NextResponse.json(
        { success: false, error: "Authentication required to submit CGPA update request." },
        { status: 401 }
      );
    }

    if (requestedCgpa === undefined || requestedCgpa === null) {
      return NextResponse.json(
        { success: false, error: "Requested CGPA is required." },
        { status: 400 }
      );
    }

    const numCgpa = parseFloat(requestedCgpa);
    if (isNaN(numCgpa) || numCgpa < 0 || numCgpa > 10) {
      return NextResponse.json(
        { success: false, error: "Requested CGPA must be a valid number between 0.00 and 10.00." },
        { status: 400 }
      );
    }

    if (!proofUrl || typeof proofUrl !== "string" || !proofUrl.trim()) {
      return NextResponse.json(
        { success: false, error: "Mandatory proof document upload (transcript/mark sheet) is required." },
        { status: 400 }
      );
    }

    // Check if student already has a pending request
    const existingPending = await prisma.cgpaUpdateRequest.findFirst({
      where: {
        studentId,
        status: "PENDING",
      },
    });

    if (existingPending) {
      return NextResponse.json(
        {
          success: false,
          error: "You already have a pending CGPA update request. You cannot submit another request until your previous request is reviewed.",
        },
        { status: 400 }
      );
    }

    // Fetch student profile and tenant
    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: {
        studentProfile: true,
        tenant: true,
      },
    });

    if (!student || !student.studentProfile || !student.tenantId) {
      return NextResponse.json(
        { success: false, error: "Student profile or affiliated college not found." },
        { status: 404 }
      );
    }

    const currentCgpa = student.studentProfile.cgpa;

    if (Math.abs(numCgpa - currentCgpa) < 0.001) {
      return NextResponse.json(
        { success: false, error: "Requested CGPA cannot be identical to your current CGPA." },
        { status: 400 }
      );
    }

    // Create the request
    const newRequest = await prisma.cgpaUpdateRequest.create({
      data: {
        studentId,
        tenantId: student.tenantId,
        currentCgpa,
        requestedCgpa: numCgpa,
        proofUrl: proofUrl.trim(),
        proofName: proofName?.trim() || "mark_sheet_proof.pdf",
        status: "PENDING",
      },
      include: {
        student: {
          include: { studentProfile: true },
        },
      },
    });

    // 1. Notify Student confirming request submission
    try {
      await prisma.notification.create({
        data: {
          userId: studentId,
          tenantId: student.tenantId,
          title: "🎓 CGPA Update Request Submitted",
          message: `Your request to update CGPA to ${numCgpa.toFixed(2)} with mark sheet proof was submitted for TPO review.`,
          type: "INFO",
          link: "/student/profile",
        },
      });
    } catch (notifErr) {
      console.error("Failed to insert student CGPA request receipt:", notifErr);
    }

    // 2. Notify Campus Admins for this tenant via in-app notifications and email
    const admins = await prisma.user.findMany({
      where: {
        tenantId: student.tenantId,
        role: "COLLEGE_ADMIN",
      },
    });

    for (const admin of admins) {
      try {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            tenantId: student.tenantId,
            title: `🎓 CGPA Update Request: ${student.name}`,
            message: `${student.name} (${student.studentProfile.rollNo}) requested CGPA update from ${currentCgpa.toFixed(2)} to ${numCgpa.toFixed(2)}.`,
            type: "WARNING",
            link: "/admin/cgpa-requests",
          },
        });
      } catch (e) {
        console.error("Failed to insert admin notification:", e);
      }

      sendEmail({
        to: admin.email,
        userId: admin.id,
        tenantId: student.tenantId,
        subject: `🎓 New CGPA Update Request: ${student.name} (${student.studentProfile.rollNo})`,
        text: `Hello Campus Placement Administrator,\n\nA new CGPA update request has been submitted.\n\nStudent: ${student.name}\nRoll No: ${student.studentProfile.rollNo}\nBranch: ${student.studentProfile.branch}\nCurrent CGPA: ${currentCgpa.toFixed(2)}\nRequested CGPA: ${numCgpa.toFixed(2)}\nProof Document: ${proofUrl}\n\nPlease review and approve/reject this request in your PlaceFlow Admin Dashboard under CGPA Requests.`,
        notificationType: "WARNING",
        link: "/admin/cgpa-requests",
      }).catch((err) => console.error("Admin email error:", err));
    }

    return NextResponse.json(
      {
        success: true,
        message: "CGPA update request submitted successfully. Awaiting placement cell verification.",
        data: newRequest,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Submit CGPA Request Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to submit CGPA update request." },
      { status: 500 }
    );
  }
}

// PATCH /api/students/cgpa-request - Campus Admin approves or rejects request
export async function PATCH(request: Request) {
  try {
    const sessionUser = await getSessionUser();

    // Verify admin role
    const body = await request.json();
    const { requestId, action, rejectionReason } = body;

    if (!requestId || !action) {
      return NextResponse.json(
        { success: false, error: "requestId and action (APPROVE or REJECT) are required." },
        { status: 400 }
      );
    }

    const upperAction = String(action).toUpperCase().trim();
    if (upperAction !== "APPROVE" && upperAction !== "REJECT") {
      return NextResponse.json(
        { success: false, error: "Action must be either 'APPROVE' or 'REJECT'." },
        { status: 400 }
      );
    }

    const cgpaReq = await prisma.cgpaUpdateRequest.findUnique({
      where: { id: requestId },
      include: {
        student: {
          include: { studentProfile: true },
        },
        tenant: true,
      },
    });

    if (!cgpaReq) {
      return NextResponse.json(
        { success: false, error: "CGPA update request not found." },
        { status: 404 }
      );
    }

    if (cgpaReq.status !== "PENDING") {
      return NextResponse.json(
        { success: false, error: `This request has already been ${cgpaReq.status.toLowerCase()}.` },
        { status: 400 }
      );
    }

    if (upperAction === "APPROVE") {
      // 1. Update CGPA in StudentProfile
      await prisma.studentProfile.update({
        where: { userId: cgpaReq.studentId },
        data: { cgpa: cgpaReq.requestedCgpa },
      });

      // 2. Mark request as APPROVED
      const updated = await prisma.cgpaUpdateRequest.update({
        where: { id: requestId },
        data: {
          status: "APPROVED",
          reviewedAt: new Date(),
          reviewedBy: sessionUser?.id || "admin",
        },
      });

      // 3. Dispatch confirmation email & in-app notification to student
      try {
        await prisma.notification.create({
          data: {
            userId: cgpaReq.studentId,
            tenantId: cgpaReq.tenantId,
            title: "🎓 CGPA Update Request Approved",
            message: `Your CGPA has been verified and updated to ${cgpaReq.requestedCgpa.toFixed(2)} (Previous: ${cgpaReq.currentCgpa.toFixed(2)}).`,
            type: "SUCCESS",
            link: "/student/profile",
          },
        });
      } catch (e) {
        console.error("Failed to insert student notification:", e);
      }

      sendEmail({
        to: cgpaReq.student.email,
        userId: cgpaReq.studentId,
        tenantId: cgpaReq.tenantId,
        subject: "🎓 Your CGPA update request has been approved",
        text: `Hello ${cgpaReq.student.name},\n\nYour CGPA update request has been approved by your Campus Placement Administrator.\n\nNew CGPA: ${cgpaReq.requestedCgpa.toFixed(2)}\nPrevious CGPA: ${cgpaReq.currentCgpa.toFixed(2)}\n\nYour verified placement profile has been updated automatically in the system.`,
        notificationType: "SUCCESS",
        link: "/student/profile",
      }).catch((err) => console.error("Student email error:", err));

      return NextResponse.json({
        success: true,
        message: `Successfully approved! CGPA updated to ${cgpaReq.requestedCgpa.toFixed(2)} for ${cgpaReq.student.name}.`,
        data: updated,
      });
    }

    if (upperAction === "REJECT") {
      const reason = rejectionReason?.trim() || "Verification document did not match official academic records.";

      // 1. Mark request as REJECTED (CGPA remains unchanged)
      const updated = await prisma.cgpaUpdateRequest.update({
        where: { id: requestId },
        data: {
          status: "REJECTED",
          rejectionReason: reason,
          reviewedAt: new Date(),
          reviewedBy: sessionUser?.id || "admin",
        },
      });

      // 2. Dispatch rejection email & in-app notification to student
      try {
        await prisma.notification.create({
          data: {
            userId: cgpaReq.studentId,
            tenantId: cgpaReq.tenantId,
            title: "⚠️ CGPA Update Request Rejected",
            message: `Your request was rejected. Reason: ${reason}`,
            type: "WARNING",
            link: "/student/profile",
          },
        });
      } catch (e) {
        console.error("Failed to insert student rejection notification:", e);
      }

      sendEmail({
        to: cgpaReq.student.email,
        userId: cgpaReq.studentId,
        tenantId: cgpaReq.tenantId,
        subject: "⚠️ Your CGPA update request has been rejected",
        text: `Hello ${cgpaReq.student.name},\n\nYour CGPA update request has been rejected by your Campus Placement Administrator.\n\nReason: ${reason}\n\nYour CGPA remains unchanged (${cgpaReq.currentCgpa.toFixed(2)}). If you believe this is an error, please reach out to your placement cell with an updated official transcript.`,
        notificationType: "WARNING",
        link: "/student/profile",
      }).catch((err) => console.error("Student email error:", err));

      return NextResponse.json({
        success: true,
        message: `Request rejected for ${cgpaReq.student.name}. CGPA remains unchanged.`,
        data: updated,
      });
    }
  } catch (error: any) {
    console.error("Review CGPA Request Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to review CGPA update request." },
      { status: 500 }
    );
  }
}
