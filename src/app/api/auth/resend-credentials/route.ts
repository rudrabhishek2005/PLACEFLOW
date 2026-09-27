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

// POST /api/auth/resend-credentials - Resend account access credentials & welcome email (Single or Bulk)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { userId, userIds, email, emails, tenantId, role } = body;

    // Determine target users
    let targetUsers: any[] = [];

    if (userIds && Array.isArray(userIds) && userIds.length > 0) {
      targetUsers = await prisma.user.findMany({
        where: { id: { in: userIds } },
        include: { tenant: true, studentProfile: true },
      });
    } else if (emails && Array.isArray(emails) && emails.length > 0) {
      const cleanEmails = emails.map((e) => String(e).toLowerCase().trim());
      targetUsers = await prisma.user.findMany({
        where: { email: { in: cleanEmails } },
        include: { tenant: true, studentProfile: true },
      });
    } else if (tenantId && role) {
      targetUsers = await prisma.user.findMany({
        where: { tenantId, role: role as any },
        include: { tenant: true, studentProfile: true },
      });
    } else if (userId) {
      const single = await prisma.user.findUnique({
        where: { id: userId },
        include: { tenant: true, studentProfile: true },
      });
      if (single) targetUsers = [single];
    } else if (email) {
      const single = await prisma.user.findFirst({
        where: { email: String(email).toLowerCase().trim() },
        include: { tenant: true, studentProfile: true },
      });
      if (single) targetUsers = [single];
    }

    if (targetUsers.length === 0) {
      return NextResponse.json(
        { success: false, error: "No matching user account(s) found." },
        { status: 404 }
      );
    }

    const portalBaseUrl = process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com";
    const loginUrl = `${portalBaseUrl}/login`;

    let deliveredCount = 0;
    const failedEmails: string[] = [];

    // Process in parallel batches of 5
    const batchSize = 5;
    for (let i = 0; i < targetUsers.length; i += batchSize) {
      const batch = targetUsers.slice(i, i + batchSize);
      await Promise.allSettled(
        batch.map(async (user) => {
          try {
            const tempPassword = generateTempPassword();
            const passwordHash = await bcrypt.hash(tempPassword, BCRYPT_SALT_ROUNDS);

            await prisma.user.update({
              where: { id: user.id },
              data: {
                passwordHash,
                mustChangePassword: true,
              },
            });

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

              const res = await sendEmail({
                to: user.email,
                userId: user.id,
                tenantId: user.tenantId,
                subject,
                text,
                html,
                link: loginUrl,
                notificationType: "INFO",
              });

              if (res.success) {
                deliveredCount++;
              } else {
                failedEmails.push(user.email);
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

              const res = await sendEmail({
                to: user.email,
                userId: user.id,
                tenantId: user.tenantId,
                subject,
                text,
                html,
                link: loginUrl,
                notificationType: "INFO",
              });

              if (res.success) {
                deliveredCount++;
              } else {
                failedEmails.push(user.email);
              }
            } else {
              // SUPER_ADMIN
              const subject = `PlaceFlow — Super Administrator Credentials`;
              const text = `Hello ${user.name},\n\nHere are your Super Administrator credentials on PlaceFlow.\n\nLogin Credentials:\n• Email: ${user.email}\n• Temporary Password: ${tempPassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}`;

              const res = await sendEmail({
                to: user.email,
                userId: user.id,
                subject,
                text,
                link: loginUrl,
                notificationType: "INFO",
              });

              if (res.success) {
                deliveredCount++;
              } else {
                failedEmails.push(user.email);
              }
            }
          } catch (err: any) {
            console.error(`Error processing credentials for ${user.email}:`, err);
            failedEmails.push(user.email);
          }
        })
      );
    }

    if (targetUsers.length === 1 && failedEmails.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Failed to deliver credentials email to ${targetUsers[0].email}. Please check SMTP configuration.`,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      deliveredCount,
      totalRequested: targetUsers.length,
      failedEmails: failedEmails.length > 0 ? failedEmails : undefined,
      message:
        targetUsers.length === 1
          ? `Account credentials successfully generated and emailed to ${targetUsers[0].email}!`
          : `Dispatched fresh credentials to ${deliveredCount} of ${targetUsers.length} user account(s)!`,
    });
  } catch (error: any) {
    console.error("Resend Credentials Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to resend credentials." },
      { status: 500 }
    );
  }
}
