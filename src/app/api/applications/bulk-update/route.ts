import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { sendEmail } from "@/lib/email";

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
    const legacyUserCookie = cookieStore.get(AUTH_COOKIE_NAMES.USER_SESSION)?.value;
    if (legacyUserCookie) {
      const u = JSON.parse(legacyUserCookie);
      return {
        userId: u.id,
        role: u.role,
        tenantId: u.tenantId || null,
      };
    }
  } catch {}
  return null;
}

export async function POST(request: Request) {
  try {
    const session = await getCallerSession();
    if (session?.role !== "SUPER_ADMIN" && session?.role !== "COLLEGE_ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized access" }, { status: 403 });
    }

    const body = await request.json();
    const { applicationIds, status, currentRound, notes } = body;

    if (!Array.isArray(applicationIds) || applicationIds.length === 0) {
      return NextResponse.json({ success: false, error: "applicationIds array is required" }, { status: 400 });
    }

    const applications = await prisma.application.findMany({
      where: { id: { in: applicationIds } },
      include: {
        drive: true,
        student: { include: { studentProfile: true } },
      },
    });

    if (applications.length === 0) {
      return NextResponse.json({ success: false, error: "No matching applications found" }, { status: 404 });
    }

    let updatedCount = 0;

    for (const app of applications) {
      const nextRound = currentRound !== undefined ? currentRound : (status === "SELECTED" ? 5 : app.currentRound);
      const nextStatus = status || app.status;

      await prisma.application.update({
        where: { id: app.id },
        data: {
          status: nextStatus,
          currentRound: nextRound,
          notes: notes || app.notes,
        },
      });

      // If status is SELECTED, mark profile placed
      if (nextStatus === "SELECTED") {
        await prisma.studentProfile.updateMany({
          where: { userId: app.studentId },
          data: {
            isPlaced: true,
            placedCompany: app.drive.companyName,
            placedPackageLpa: app.drive.ctcLpa || undefined,
          },
        });
      }

      // Create in-app notification
      let notifTitle = `Stage Update: ${app.drive.companyName}`;
      let notifMsg = `Your application for ${app.drive.companyName} (${app.drive.roleTitle}) was updated to ${nextStatus}.`;
      let notifType = "STATUS";

      if (nextStatus === "SELECTED") {
        notifTitle = `🎉 Selected at ${app.drive.companyName}!`;
        notifMsg = `Congratulations! You have been selected for ${app.drive.companyName} at ₹${app.drive.ctcLpa || "Competitive"} LPA.`;
        notifType = "SUCCESS";
      } else if (nextStatus === "REJECTED") {
        notifTitle = `Application Update: ${app.drive.companyName}`;
        notifMsg = `Your application process for ${app.drive.companyName} (${app.drive.roleTitle}) has concluded.`;
        notifType = "WARNING";
      } else if (currentRound !== undefined && currentRound > app.currentRound) {
        notifTitle = `🎯 Advanced to Round ${nextRound}: ${app.drive.companyName}`;
        notifMsg = `You have advanced to Round ${nextRound} for ${app.drive.companyName} (${app.drive.roleTitle}). Check schedule.`;
        notifType = "STATUS";
      }

      await prisma.notification.create({
        data: {
          userId: app.studentId,
          tenantId: app.drive.tenantId,
          title: notifTitle,
          message: notifMsg,
          type: notifType,
          link: "/student/applications",
        },
      }).catch(() => null);

      // Email notification
      sendEmail({
        to: app.student.email,
        userId: app.student.id,
        tenantId: app.drive.tenantId,
        subject: `${notifTitle}`,
        text: `Hello ${app.student.name},\n\n${notifMsg}\n\nSign in to view details: ${process.env.NEXTAUTH_URL || "https://www.placeflow.in"}/student/applications`,
        notificationType: nextStatus === "SELECTED" ? "SUCCESS" : "STATUS",
      }).catch(() => null);

      updatedCount++;
    }

    return NextResponse.json({
      success: true,
      count: updatedCount,
      message: `Successfully updated ${updatedCount} applicant(s).`,
    });
  } catch (error: any) {
    console.error("Bulk update applications error:", error);
    return NextResponse.json({ success: false, error: error.message || "Bulk update failed" }, { status: 500 });
  }
}
