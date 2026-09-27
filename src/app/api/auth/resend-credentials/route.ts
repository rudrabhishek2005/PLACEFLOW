import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS } from "@/lib/security";
import { generateTempPassword } from "@/lib/passwords";
import {
  sendEmail,
  generateStudentWelcomeHtml,
  generateCollegeAdminWelcomeHtml,
} from "@/lib/email";

export const dynamic = "force-dynamic";

// POST /api/auth/resend-credentials - Resend account access credentials & welcome email
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, email } = body;

    if (!userId && !email) {
      return NextResponse.json(
        { success: false, error: "User ID or Email is required." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findFirst({
      where: userId ? { id: userId } : { email: email.toLowerCase().trim() },
      include: {
        tenant: true,
        studentProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: "User account not found." },
        { status: 404 }
      );
    }

    // Generate fresh temporary password
    const tempPassword = generateTempPassword();
    const passwordHash = await bcrypt.hash(tempPassword, BCRYPT_SALT_ROUNDS);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        mustChangePassword: true,
      },
    });

    const portalBaseUrl = process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com";
    const loginUrl = `${portalBaseUrl}/login`;
    const collegeName = user.tenant?.name || "Your University";

    if (user.role === "STUDENT") {
      const subject = `PlaceFlow Access Credentials — ${collegeName}`;
      const text = `Hello ${user.name},\n\nHere are your updated PlaceFlow login credentials for ${collegeName}.\n\nLogin Credentials:\n• Email: ${user.email}\n• Temporary Password: ${tempPassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}\n\nSecurity Notice: For your account security, you will be prompted to set a new password upon login.`;
      const html = generateStudentWelcomeHtml({
        name: user.name,
        email: user.email,
        tempPassword,
        collegeName,
        rollNo: user.studentProfile?.rollNo,
        branch: user.studentProfile?.branch,
        batch: user.studentProfile?.batch,
        loginUrl,
      });

      const emailResult = await sendEmail({
        to: user.email,
        userId: user.id,
        tenantId: user.tenantId,
        subject,
        text,
        html,
        link: loginUrl,
        notificationType: "INFO",
      });

      if (!emailResult.success) {
        return NextResponse.json({
          success: false,
          error: emailResult.error || "Failed to deliver email via SMTP.",
        }, { status: 500 });
      }
    } else if (user.role === "COLLEGE_ADMIN") {
      const subject = `PlaceFlow Administrator Credentials — ${collegeName}`;
      const text = `Hello ${user.name},\n\nHere are your Campus Placement Administrator login credentials for ${collegeName}.\n\nLogin Credentials:\n• Email: ${user.email}\n• Temporary Password: ${tempPassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}`;
      const html = generateCollegeAdminWelcomeHtml({
        name: user.name,
        email: user.email,
        tempPassword,
        collegeName,
        loginUrl,
      });

      const emailResult = await sendEmail({
        to: user.email,
        userId: user.id,
        tenantId: user.tenantId,
        subject,
        text,
        html,
        link: loginUrl,
        notificationType: "INFO",
      });

      if (!emailResult.success) {
        return NextResponse.json({
          success: false,
          error: emailResult.error || "Failed to deliver email via SMTP.",
        }, { status: 500 });
      }
    } else {
      // SUPER_ADMIN
      const subject = `PlaceFlow — Super Administrator Credentials`;
      const text = `Hello ${user.name},\n\nHere are your Super Administrator credentials on PlaceFlow.\n\nLogin Credentials:\n• Email: ${user.email}\n• Temporary Password: ${tempPassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}`;
      
      const emailResult = await sendEmail({
        to: user.email,
        userId: user.id,
        subject,
        text,
        link: loginUrl,
        notificationType: "INFO",
      });

      if (!emailResult.success) {
        return NextResponse.json({
          success: false,
          error: emailResult.error || "Failed to deliver email via SMTP.",
        }, { status: 500 });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Account credentials successfully generated and emailed to ${user.email}!`,
    });
  } catch (error: any) {
    console.error("Resend Credentials Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to resend credentials." },
      { status: 500 }
    );
  }
}
