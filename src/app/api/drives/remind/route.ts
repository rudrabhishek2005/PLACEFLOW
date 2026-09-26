import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { evaluateEligibility } from "@/lib/eligibility";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("placeflow_user");
    let sessionUser: any = null;
    if (sessionCookie?.value) {
      try {
        sessionUser = JSON.parse(sessionCookie.value);
      } catch {
        // ignore
      }
    }

    const body = await request.json();
    const { driveId, studentIds, studentId } = body;

    if (!driveId) {
      return NextResponse.json(
        { success: false, error: "driveId is required." },
        { status: 400 }
      );
    }

    const drive = await prisma.drive.findUnique({
      where: { id: driveId },
      include: {
        applications: { select: { studentId: true } },
      },
    });

    if (!drive) {
      return NextResponse.json(
        { success: false, error: "Drive not found." },
        { status: 404 }
      );
    }

    // Determine target students
    let targetIds: string[] = [];
    if (Array.isArray(studentIds) && studentIds.length > 0) {
      targetIds = studentIds;
    } else if (studentId) {
      targetIds = [studentId];
    }

    const appliedStudentIdSet = new Set(drive.applications.map((a) => a.studentId));

    // Fetch candidate students
    const candidateStudents = await prisma.user.findMany({
      where: {
        tenantId: drive.tenantId,
        role: "STUDENT",
        ...(targetIds.length > 0 ? { id: { in: targetIds } } : {}),
      },
      include: { studentProfile: true },
    });

    // Filter to eligible students who haven't applied
    const eligibleNotApplied = candidateStudents.filter((student) => {
      if (appliedStudentIdSet.has(student.id)) return false;
      const evaluation = evaluateEligibility(
        student.studentProfile
          ? {
              ...student.studentProfile,
              name: student.name,
              email: student.email,
            }
          : null,
        drive
      );
      return evaluation.isEligible;
    });

    const deadlineStr = new Date(drive.deadline).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    let sentCount = 0;
    for (const student of eligibleNotApplied) {
      await sendEmail({
        to: student.email,
        userId: student.id,
        tenantId: drive.tenantId,
        subject: `Reminder: Drive for ${drive.companyName} closes on ${deadlineStr}. You are eligible — apply now!`,
        text: `Hello ${student.name},\n\nReminder: Drive for ${drive.companyName} closes on ${deadlineStr}. You are eligible — apply now!\n\nRole: ${drive.roleTitle}\nPackage: ₹${drive.ctcLpa || "Competitive"} LPA\nLocation: ${drive.location}\n\nPlease visit the student placement portal to submit your 1-click application before the deadline: ${process.env.NEXTAUTH_URL || "http://localhost:3000"}/student/drives`,
        link: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/student/drives`,
        notificationType: "DRIVE",
      });
      sentCount++;
    }

    return NextResponse.json({
      success: true,
      count: sentCount,
      message: `Successfully dispatched reminder email(s) to ${sentCount} eligible candidate(s)!`,
    });
  } catch (error: any) {
    console.error("Drive Reminder Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to dispatch reminder emails." },
      { status: 500 }
    );
  }
}
