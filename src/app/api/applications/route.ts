import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/applications?studentId=... or ?driveId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId");
    const driveId = searchParams.get("driveId");

    const whereClause: any = {};
    if (studentId) whereClause.studentId = studentId;
    if (driveId) whereClause.driveId = driveId;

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
    const body = await request.json();
    const { driveId, studentId } = body;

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

    // Backend Eligibility Engine Validation
    const drive = await prisma.drive.findUnique({ where: { id: driveId } });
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

    const application = await prisma.application.create({
      data: {
        driveId,
        studentId,
        currentRound: 1,
        status: "APPLIED",
      },
      include: { drive: true },
    });

    // Notify student via email of successful application submission
    const { sendEmail } = await import("@/lib/email");
    await sendEmail({
      to: student.email,
      userId: student.id,
      tenantId: drive.tenantId,
      subject: `Application Submitted: ${drive.companyName} (${drive.roleTitle})`,
      text: `Hello ${student.name},\n\nYou have successfully submitted your application for ${drive.companyName} - ${drive.roleTitle}.\n\nPackage: ₹${drive.ctcLpa || "Competitive"} LPA\nCurrent Status: Applied (Round 1: Screening)\n\nYou will be notified via email whenever there is an update to your hiring status.`,
      notificationType: "DRIVE",
    });

    return NextResponse.json({ success: true, data: application }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/applications - Update round status (Promote candidate, select, reject)
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { applicationId, status, currentRound, notes } = body;

    const updated = await prisma.application.update({
      where: { id: applicationId },
      data: {
        status: status || undefined,
        currentRound: currentRound !== undefined ? currentRound : undefined,
        notes: notes || undefined,
      },
      include: { drive: true, student: { include: { studentProfile: true } } },
    });

    // If candidate selected, mark student profile as placed in PostgreSQL
    if (status === "SELECTED") {
      await prisma.studentProfile.updateMany({
        where: { userId: updated.studentId },
        data: {
          isPlaced: true,
          placedCompany: updated.drive.companyName,
          placedPackageLpa: updated.drive.ctcLpa || undefined,
        },
      });
    }

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
