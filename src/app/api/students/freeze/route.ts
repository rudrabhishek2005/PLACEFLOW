import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

/**
 * POST /api/students/freeze
 * Freezes or unfreezes one or multiple students from campus placement drives.
 * Body: { studentId?: string, studentIds?: string[], isFrozen: boolean, reason?: string }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { studentId, studentIds, isFrozen, reason } = body;

    const targetStudentIds: string[] = [];
    if (studentId) targetStudentIds.push(studentId);
    if (Array.isArray(studentIds)) {
      studentIds.forEach((id) => {
        if (id && !targetStudentIds.includes(id)) targetStudentIds.push(id);
      });
    }

    if (targetStudentIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please provide studentId or studentIds" },
        { status: 400 }
      );
    }

    const freezeStatus = Boolean(isFrozen);
    const freezeReason = freezeStatus ? (reason || "Administrative / Placement Cell Action") : null;
    const freezeDate = freezeStatus ? new Date() : null;

    // Update StudentProfiles in Prisma
    await prisma.studentProfile.updateMany({
      where: {
        userId: { in: targetStudentIds },
      },
      data: {
        isFrozen: freezeStatus,
        frozenReason: freezeReason,
        frozenAt: freezeDate,
      },
    });

    // Notify affected students
    const users = await prisma.user.findMany({
      where: { id: { in: targetStudentIds } },
      select: { id: true, email: true, name: true, tenantId: true },
    });

    for (const user of users) {
      try {
        const subject = freezeStatus
          ? "⚠️ Important: Your Placement Portal Account has been Frozen"
          : "✅ Placement Portal Account Unfrozen — Access Restored";

        const messageText = freezeStatus
          ? `Hello ${user.name},\n\nYour PlaceFlow placement drive access has been frozen by the Campus Placement Officer (TPO).\n\nReason: ${freezeReason}\n\nWhile your account is frozen, you will not be able to view or apply for ongoing and upcoming placement drives.\n\nPlease contact the Placement Cell immediately if you believe this is in error or to resolve any pending requirements.`
          : `Hello ${user.name},\n\nYour PlaceFlow placement portal access has been successfully unfrozen and fully restored by the Placement Office.\n\nYou can now view and apply for all eligible upcoming campus placement drives.\n\nSign in at: ${process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com"}/student/drives`;

        await sendEmail({
          to: user.email,
          userId: user.id,
          tenantId: user.tenantId,
          subject,
          text: messageText,
          link: "/student/drives",
          notificationType: freezeStatus ? "WARNING" : "SUCCESS",
        });
      } catch (emailErr) {
        console.warn("Failed to dispatch freeze notification email:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      message: freezeStatus
        ? `Successfully frozen ${targetStudentIds.length} student account(s). Drives are now hidden from their view.`
        : `Successfully unfrozen ${targetStudentIds.length} student account(s). Drive visibility restored.`,
      count: targetStudentIds.length,
      isFrozen: freezeStatus,
    });
  } catch (error: any) {
    console.error("Student Freeze API error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update freeze status" },
      { status: 500 }
    );
  }
}
