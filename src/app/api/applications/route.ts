import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES, getCallerSession } from "@/lib/auth-cookies";

export const dynamic = "force-dynamic";

// GET /api/applications?studentId=... or ?driveId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const paramStudentId = searchParams.get("studentId");
    const paramDriveId = searchParams.get("driveId");
    const paramTenantId = searchParams.get("tenantId");

    const session = await getCallerSession(request);
    const whereClause: any = {};

    if (session?.role === "STUDENT") {
      whereClause.studentId = session.userId;
    } else if (session?.role === "COLLEGE_ADMIN") {
      if (session.tenantId) {
        whereClause.drive = { tenantId: session.tenantId };
      }
    } else if (paramTenantId && paramTenantId !== "ALL") {
      whereClause.drive = { tenantId: paramTenantId };
    }

    if (paramStudentId && session?.role !== "STUDENT") {
      whereClause.studentId = paramStudentId;
    }
    if (paramDriveId) {
      whereClause.driveId = paramDriveId;
    }

    const applications = await prisma.application.findMany({
      where: whereClause,
      include: {
        drive: {
          include: { rounds: { orderBy: { roundNumber: "asc" } } },
        },
        student: {
          include: { studentProfile: true },
        },
      },
      orderBy: { appliedAt: "desc" },
    });

    return NextResponse.json({ success: true, data: applications });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/applications - Submit an application
export async function POST(request: Request) {
  try {
    const session = await getCallerSession(request);
    const body = await request.json();
    let { driveId, studentId, customAnswers } = body;

    if (session?.role === "STUDENT") {
      studentId = session.userId;
    }

    const existing = await prisma.application.findUnique({
      where: {
        driveId_studentId: { driveId, studentId },
      },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "Already applied to this drive" },
        { status: 400 }
      );
    }

    // Backend Eligibility Engine Validation & Placement Policy
    const drive = await prisma.drive.findUnique({
      where: { id: driveId },
      include: { tenant: true },
    });
    if (!drive) {
      return NextResponse.json({ success: false, error: "Drive not found." }, { status: 404 });
    }

    const student = await prisma.user.findUnique({
      where: { id: studentId },
      include: { studentProfile: true },
    });
    if (!student || !student.studentProfile) {
      return NextResponse.json({ success: false, error: "Student profile not found." }, { status: 404 });
    }

    // Strict Campus Isolation Check: Student can only apply to drives created for their campus
    if (drive.tenantId && student.tenantId && drive.tenantId !== student.tenantId) {
      return NextResponse.json(
        {
          success: false,
          error: "Campus Isolation Violation: You can only apply to placement drives posted for your college campus.",
        },
        { status: 403 }
      );
    }

    // Deadline Check: Block applications if deadline timestamp has passed
    if (drive.deadline && new Date(drive.deadline).getTime() < Date.now()) {
      const formattedDeadline = new Date(drive.deadline).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      return NextResponse.json(
        {
          success: false,
          error: `Applications for this placement drive have closed. The deadline was ${formattedDeadline}.`,
        },
        { status: 400 }
      );
    }

    // Policy Check: Check if candidate reached maximum campus offers
    const existingOffersCount = await prisma.application.count({
      where: {
        studentId: student.id,
        status: "SELECTED",
      },
    });
    const maxAllowed = drive.tenant?.maxOffersAllowed ?? 2;
    if (existingOffersCount >= maxAllowed && !drive.isDreamOffer) {
      return NextResponse.json(
        {
          success: false,
          error: `Placement Policy Restriction: You have reached the campus offer limit (${existingOffersCount}/${maxAllowed}). You are only permitted to apply for designated Dream Offers.`,
        },
        { status: 403 }
      );
    }

    const { evaluateEligibility } = await import("@/lib/eligibility");
    const evaluation = evaluateEligibility(
      {
        ...student.studentProfile,
        name: student.name,
        email: student.email,
      },
      drive
    );

    if (!evaluation.isEligible) {
      return NextResponse.json(
        {
          success: false,
          error: `Ineligible to apply: ${evaluation.reasons.join("; ")}`,
        },
        { status: 403 }
      );
    }

    // Validate required custom application questions
    const driveQuestions = Array.isArray(drive.customQuestions) ? (drive.customQuestions as any[]) : [];
    if (driveQuestions.length > 0) {
      const answersObj = customAnswers && typeof customAnswers === "object" ? customAnswers : {};
      const missingRequired = driveQuestions.filter(
        (q) => q.required && (!answersObj[q.id] || !String(answersObj[q.id]).trim())
      );
      if (missingRequired.length > 0) {
        return NextResponse.json(
          {
            success: false,
            error: `Please answer all required application questions (${missingRequired[0].question}).`,
          },
          { status: 400 }
        );
      }
    }

    const application = await prisma.application.create({
      data: {
        driveId,
        studentId,
        currentRound: 1,
        status: "APPLIED",
        customAnswers: customAnswers && typeof customAnswers === "object" ? customAnswers : undefined,
      },
      include: { drive: true },
    });

    // 1. Immediately create in-app notification for student
    try {
      await prisma.notification.create({
        data: {
          userId: student.id,
          tenantId: drive.tenantId,
          title: `✅ Application Submitted: ${drive.companyName}`,
          message: `You successfully applied for ${drive.companyName} (${drive.roleTitle}) at ₹${drive.ctcLpa || "Competitive"} LPA. Status: Applied (Round 1).`,
          type: "SUCCESS",
          link: "/student/applications",
        },
      });

      // 2. Immediately create in-app notification for campus TPO admins
      const campusAdmins = await prisma.user.findMany({
        where: { tenantId: drive.tenantId, role: "COLLEGE_ADMIN", status: "ACTIVE" },
        select: { id: true },
      });
      if (campusAdmins.length > 0) {
        await prisma.notification.createMany({
          data: campusAdmins.map((admin) => ({
            userId: admin.id,
            tenantId: drive.tenantId,
            title: `📥 New Applicant: ${student.name}`,
            message: `${student.name} (${student.studentProfile?.rollNo || student.email}, ${student.studentProfile?.branch || ""}) applied for ${drive.companyName} - ${drive.roleTitle}.`,
            type: "INFO",
            link: `/admin/drives?driveId=${drive.id}`,
          })),
        });
      }
    } catch (notifErr) {
      console.error("Failed to persist application notification:", notifErr);
    }

    // 3. Notify student via email of successful application submission
    const { sendEmail } = await import("@/lib/email");
    sendEmail({
      to: student.email,
      userId: student.id,
      tenantId: drive.tenantId,
      subject: `Application Submitted: ${drive.companyName} (${drive.roleTitle})`,
      text: `Hello ${student.name},\n\nYou have successfully submitted your application for ${drive.companyName} - ${drive.roleTitle}.\n\nPackage: ₹${drive.ctcLpa || "Competitive"} LPA\nCurrent Status: Applied (Round 1: Screening)\n\nYou will be notified via email whenever there is an update to your hiring status.`,
      notificationType: "DRIVE",
    }).catch(() => null);

    return NextResponse.json({ success: true, data: application }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/applications - Update round status (Promote candidate, select, reject)
export async function PATCH(request: Request) {
  try {
    const session = await getCallerSession(request);
    const body = await request.json();
    const { applicationId, status, currentRound, notes } = body;

    const previousApp = await prisma.application.findUnique({
      where: { id: applicationId },
      select: { currentRound: true, status: true },
    });

    const updated = await prisma.application.update({
      where: { id: applicationId },
      data: {
        status: status || undefined,
        currentRound: currentRound !== undefined ? currentRound : undefined,
        notes: notes || undefined,
      },
      include: {
        drive: { include: { tenant: true } },
        student: { include: { studentProfile: true } },
      },
    });

    const { sendEmail } = await import("@/lib/email");

    // 1. Immediately create in-app notification in DB for student
    try {
      let studentNotifTitle = `Application Update: ${updated.drive.companyName}`;
      let studentNotifMsg = `Your application for ${updated.drive.companyName} (${updated.drive.roleTitle}) was updated.`;
      let studentNotifType = "STATUS";

      if (status === "SELECTED") {
        studentNotifTitle = `🎉 Congratulations! Selected at ${updated.drive.companyName}`;
        studentNotifMsg = `You have been selected for the role of ${updated.drive.roleTitle} at ₹${updated.drive.ctcLpa || "Competitive"} LPA!`;
        studentNotifType = "SUCCESS";
      } else if (status === "REJECTED") {
        studentNotifTitle = `Application Update: ${updated.drive.companyName}`;
        studentNotifMsg = `Your application process for ${updated.drive.companyName} (${updated.drive.roleTitle}) has concluded.`;
        studentNotifType = "WARNING";
      } else if (status === "SHORTLISTED") {
        studentNotifTitle = `⭐ Shortlisted: ${updated.drive.companyName}`;
        studentNotifMsg = `You have been shortlisted for ${updated.drive.companyName} (${updated.drive.roleTitle})! Check round details.`;
        studentNotifType = "STATUS";
      } else if (currentRound !== undefined && currentRound !== previousApp?.currentRound) {
        studentNotifTitle = `🎯 Advanced to Round ${updated.currentRound}: ${updated.drive.companyName}`;
        studentNotifMsg = `You have been advanced to Round ${updated.currentRound} for ${updated.drive.companyName} (${updated.drive.roleTitle}). Review schedule and venue details in your dashboard.`;
        studentNotifType = "STATUS";
      }

      await prisma.notification.create({
        data: {
          userId: updated.studentId,
          tenantId: updated.drive.tenantId,
          title: studentNotifTitle,
          message: studentNotifMsg,
          type: studentNotifType,
          link: "/student/applications",
        },
      });

      // Notification for admin caller confirming change
      if (session?.userId) {
        await prisma.notification.create({
          data: {
            userId: session.userId,
            tenantId: updated.drive.tenantId,
            title: `Candidate Status Updated: ${updated.student.name}`,
            message: `${updated.student.name}'s status for ${updated.drive.companyName} is now ${status || `Round ${updated.currentRound}`}.`,
            type: "INFO",
            link: `/admin/drives?driveId=${updated.driveId}`,
          },
        });
      }
    } catch (notifErr) {
      console.error("Failed to create application update notification:", notifErr);
    }

    // 2. If candidate selected, mark student profile as placed in PostgreSQL & check policy limit
    if (status === "SELECTED") {
      await prisma.studentProfile.updateMany({
        where: { userId: updated.studentId },
        data: {
          isPlaced: true,
          placedCompany: updated.drive.companyName,
          placedPackageLpa: updated.drive.ctcLpa || undefined,
        },
      });

      // Notify student of offer selection via email
      sendEmail({
        to: updated.student.email,
        userId: updated.student.id,
        tenantId: updated.drive.tenantId,
        subject: `Offer Received: Selected at ${updated.drive.companyName}!`,
        text: `Congratulations ${updated.student.name}!\n\nYou have been selected for the role of ${updated.drive.roleTitle} at ${updated.drive.companyName}!\nPackage: ₹${updated.drive.ctcLpa || "Competitive"} LPA.`,
        notificationType: "STATUS",
      }).catch(() => null);

      // Check if student hit the campus placement offer limit
      const totalSelectedOffers = await prisma.application.count({
        where: {
          studentId: updated.studentId,
          status: "SELECTED",
        },
      });
      const maxAllowed = updated.drive.tenant?.maxOffersAllowed ?? 2;

      if (totalSelectedOffers >= maxAllowed) {
        sendEmail({
          to: updated.student.email,
          userId: updated.student.id,
          tenantId: updated.drive.tenantId,
          subject: `Placement Policy Notice: Offer Limit Reached (${totalSelectedOffers}/${maxAllowed})`,
          text: `Hello ${updated.student.name},\n\nWith your selection at ${updated.drive.companyName}, you have secured ${totalSelectedOffers} offer(s) and reached your campus placement quota (${maxAllowed} max offers).\n\nPer campus placement policy, your profile is now locked from further regular placement drives. You remain eligible only for designated Dream Offers.`,
          notificationType: "STATUS",
        }).catch(() => null);
      }
    } else if (status) {
      // General status update email notification
      sendEmail({
        to: updated.student.email,
        userId: updated.student.id,
        tenantId: updated.drive.tenantId,
        subject: `Application Update: ${updated.drive.companyName} (${status})`,
        text: `Hello ${updated.student.name},\n\nYour application status for ${updated.drive.companyName} (${updated.drive.roleTitle}) has been updated to: ${status}.\n\nPlease check your student dashboard for next steps.`,
        notificationType: "STATUS",
      }).catch(() => null);
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
