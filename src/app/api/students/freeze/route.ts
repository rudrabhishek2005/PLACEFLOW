import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { processAutoUnfreeze } from "@/lib/auto-unfreeze";

export const dynamic = "force-dynamic";

/**
 * POST /api/students/freeze
 * Freezes or unfreezes one or multiple students from campus placement drives.
 * Body: {
 *   studentId?: string,
 *   studentIds?: string[],
 *   isFrozen: boolean,
 *   reason?: string,
 *   autoUnfreezeAt?: string | null,
 *   unfreezeHours?: number
 * }
 */
export async function POST(request: Request) {
  try {
    // 1. First trigger auto-unfreeze cycle to ensure state is fresh
    await processAutoUnfreeze();

    const body = await request.json();
    const { studentId, studentIds, isFrozen, reason, autoUnfreezeAt, unfreezeHours } = body;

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

    let computedAutoUnfreezeDate: Date | null = null;
    if (freezeStatus) {
      if (autoUnfreezeAt) {
        const parsed = new Date(autoUnfreezeAt);
        if (!isNaN(parsed.getTime())) {
          computedAutoUnfreezeDate = parsed;
        }
      } else if (unfreezeHours && unfreezeHours > 0) {
        computedAutoUnfreezeDate = new Date(Date.now() + unfreezeHours * 60 * 60 * 1000);
      }
    }

    // Update StudentProfiles in Prisma
    await prisma.studentProfile.updateMany({
      where: {
        userId: { in: targetStudentIds },
      },
      data: {
        isFrozen: freezeStatus,
        frozenReason: freezeReason,
        frozenAt: freezeDate,
        autoUnfreezeAt: computedAutoUnfreezeDate,
      },
    });

    // Notify affected students
    const users = await prisma.user.findMany({
      where: { id: { in: targetStudentIds } },
      select: { id: true, email: true, name: true, tenantId: true },
    });

    const portalUrl = process.env.NEXTAUTH_URL || "https://www.placeflow.in";

    for (const user of users) {
      try {
        const subject = freezeStatus
          ? "⚠️ Important: Your Placement Portal Account has been Frozen"
          : "✅ Placement Portal Account Unfrozen — Access Restored";

        let autoUnfreezeNote = "";
        if (freezeStatus && computedAutoUnfreezeDate) {
          autoUnfreezeNote = `\n\n⏰ Scheduled Auto-Unfreeze: Your account is scheduled to automatically unfreeze on ${computedAutoUnfreezeDate.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST.`;
        }

        const messageText = freezeStatus
          ? `Hello ${user.name},\n\nYour PlaceFlow placement drive access has been frozen by the Campus Placement Officer (TPO).\n\nReason: ${freezeReason}${autoUnfreezeNote}\n\nWhile your account is frozen, you will not be able to view or apply for ongoing and upcoming placement drives.\n\nPlease contact the Placement Cell immediately if you believe this is in error or to resolve any pending requirements.`
          : `Hello ${user.name},\n\nYour PlaceFlow placement portal access has been successfully unfrozen and fully restored by the Placement Office.\n\nYou can now view and apply for all eligible upcoming campus placement drives.\n\nSign in at: ${portalUrl}/student/drives`;

        // Create in-app notification
        await prisma.notification.create({
          data: {
            userId: user.id,
            tenantId: user.tenantId,
            title: freezeStatus ? "⚠️ Placement Account Frozen" : "✅ Placement Account Restored",
            message: freezeStatus
              ? `Account frozen by TPO: ${freezeReason}.${computedAutoUnfreezeDate ? ` Auto-unfreezes on ${computedAutoUnfreezeDate.toLocaleDateString()}.` : ""}`
              : "Your placement portal access has been restored. You can now view and apply for drives.",
            type: freezeStatus ? "WARNING" : "SUCCESS",
            link: "/student/drives",
          },
        }).catch(() => null);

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
        ? `Successfully frozen ${targetStudentIds.length} student account(s).${computedAutoUnfreezeDate ? ` Auto-unfreeze scheduled for ${computedAutoUnfreezeDate.toISOString()}.` : ""}`
        : `Successfully unfrozen ${targetStudentIds.length} student account(s). Drive visibility restored.`,
      count: targetStudentIds.length,
      isFrozen: freezeStatus,
      autoUnfreezeAt: computedAutoUnfreezeDate ? computedAutoUnfreezeDate.toISOString() : null,
    });
  } catch (error: any) {
    console.error("Student Freeze API error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update freeze status" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/students/freeze
 * Trigger/check auto-unfreeze processing
 */
export async function GET() {
  try {
    const unfrozenCount = await processAutoUnfreeze();
    return NextResponse.json({
      success: true,
      unfrozenCount,
      message: `Evaluated auto-unfreeze schedules. Unfrozen ${unfrozenCount} student(s).`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
