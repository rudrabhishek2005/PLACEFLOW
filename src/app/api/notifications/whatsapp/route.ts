import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { dispatchWhatsAppNotification, WhatsAppMessagePayload } from "@/lib/sms";

export const dynamic = "force-dynamic";

async function getCallerSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
    if (token) {
      const verified = verifyAccessToken(token);
      if (verified.valid && verified.payload) {
        return {
          userId: verified.payload.sub,
          role: verified.payload.role,
          tenantId: verified.payload.tenantId || null,
        };
      }
    }
  } catch {}
  return null;
}

// POST /api/notifications/whatsapp - Dispatch single or bulk WhatsApp broadcast
export async function POST(request: Request) {
  try {
    const session = await getCallerSession();
    if (!session || (session.role !== "COLLEGE_ADMIN" && session.role !== "SUPER_ADMIN")) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Only Placement Officers can trigger WhatsApp broadcasts." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { studentIds, type, companyName, roleTitle, roundName, venue, time, ctcLpa, customText } = body;

    if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "Please select at least one student recipient." },
        { status: 400 }
      );
    }

    const students = await prisma.user.findMany({
      where: {
        id: { in: studentIds },
      },
      include: {
        studentProfile: true,
      },
    });

    const results = [];
    for (const student of students) {
      const phone = student.studentProfile?.phone || "9999999999";
      const payload: WhatsAppMessagePayload = {
        toPhone: phone,
        studentName: student.name,
        userId: student.id,
        tenantId: student.tenantId || session.tenantId || undefined,
        type: type || "SHORTLIST_ROUND_ALERT",
        companyName,
        roleTitle,
        roundName,
        venue,
        time,
        ctcLpa,
        customText,
        portalUrl: `${process.env.NEXTAUTH_URL || "https://placeflow.in"}/student/drives`,
      };

      const res = await dispatchWhatsAppNotification(payload);
      results.push({
        studentId: student.id,
        studentName: student.name,
        phone,
        ...res,
      });
    }

    return NextResponse.json({
      success: true,
      data: results,
      message: `Dispatched ${results.length} WhatsApp notification(s) successfully!`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
