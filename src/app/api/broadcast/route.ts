import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { dispatchBroadcast, BroadcastPayload } from "@/lib/broadcast";

export const dynamic = "force-dynamic";

/**
 * POST /api/broadcast
 * Broadcasts instant WhatsApp and Telegram notifications to candidates or campus batch channels
 */
export async function POST(request: Request) {
  try {
    const body: BroadcastPayload & { targetStudents?: string[]; tenantId?: string } = await request.json();

    const {
      channel = "BOTH",
      type = "DRIVE_POSTED",
      companyName,
      roleTitle,
      roundName,
      venue,
      dateTime,
      deadline,
      customMessage,
      actionUrl,
      recipientPhone,
      recipientName,
      telegramChatId,
      targetStudents,
      tenantId,
    } = body;

    if (!companyName || !roleTitle) {
      return NextResponse.json(
        { success: false, error: "Company name and role title are required for broadcast." },
        { status: 400 }
      );
    }

    // 1. If targeting multiple specific student IDs (e.g. shortlisted students for a round)
    if (targetStudents && Array.isArray(targetStudents) && targetStudents.length > 0) {
      const students = await prisma.user.findMany({
        where: { id: { in: targetStudents } },
        include: { studentProfile: true },
      });

      const results = [];
      for (const student of students) {
        const studentPayload: BroadcastPayload = {
          channel,
          type,
          recipientName: student.name,
          recipientPhone: student.studentProfile?.phone || recipientPhone || "+919876543210",
          companyName,
          roleTitle,
          roundName,
          venue,
          dateTime,
          deadline,
          customMessage,
          actionUrl,
        };

        const res = await dispatchBroadcast(studentPayload);
        results.push(res);
      }

      return NextResponse.json({
        success: true,
        message: `Successfully broadcasted alerts to ${results.length} student(s) via ${channel}!`,
        deliveredCount: results.length,
        channel,
      });
    }

    // 2. Broadcast single or batch channel message
    const result = await dispatchBroadcast({
      channel,
      type,
      recipientPhone,
      recipientName,
      telegramChatId,
      companyName,
      roleTitle,
      roundName,
      venue,
      dateTime,
      deadline,
      customMessage,
      actionUrl,
    });

    return NextResponse.json({
      success: true,
      message: `Broadcast message sent via ${channel}!`,
      data: result,
    });
  } catch (error: any) {
    console.error("Broadcast API error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to dispatch broadcast." },
      { status: 500 }
    );
  }
}
