import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS, validateStrongPassword } from "@/lib/security";
import { revokeAllUserSessions } from "@/lib/jwt";
import { logSecurityEvent } from "@/lib/security-logger";
import { getClientIp } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const { token, email, newPassword, confirmPassword } = await request.json();

    if (!token || !email || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { success: false, error: "Token, email, and new passwords are required." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: "New password and confirmation do not match." },
        { status: 400 }
      );
    }

    // 1. Enforce 12+ character password policy with HaveIBeenPwned breach check
    const strengthCheck = await validateStrongPassword(newPassword);
    if (!strengthCheck.valid) {
      return NextResponse.json(
        { success: false, error: strengthCheck.error },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).toLowerCase().trim();
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    // 2. Lookup user and verify token + expiration
    const user = await prisma.user.findFirst({
      where: {
        email: cleanEmail,
        passwordResetToken: tokenHash,
        passwordResetExpires: { gt: new Date() },
      },
      include: { tenant: true },
    });

    if (!user) {
      logSecurityEvent({
        event: "AUTH_PASSWORD_RESET_REQ",
        email: cleanEmail,
        ip: clientIp,
        userAgent,
        status: "FAILURE",
        details: { reason: "invalid_or_expired_token" },
      });

      return NextResponse.json(
        {
          success: false,
          error: "Invalid or expired password reset link. Please request a new link.",
        },
        { status: 400 }
      );
    }

    // 3. Hash with cost factor 12
    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

    // 4. Update password and invalidate single-use token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        mustChangePassword: false,
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });

    // 5. Invalidate all active sessions across all devices
    revokeAllUserSessions(user.id);

    // 6. Security Notification Email
    await sendEmail({
      to: user.email,
      userId: user.id,
      tenantId: user.tenantId,
      subject: "Security Alert: Your PlaceFlow Password Has Been Reset",
      text: `Hello ${user.name},\n\nYour PlaceFlow account password was successfully reset on ${new Date().toUTCString()}.\n\nIf you did not perform this action, please notify your Campus Administrator immediately.`,
      notificationType: "SUCCESS",
    });

    logSecurityEvent({
      event: "AUTH_PASSWORD_RESET_SUCCESS",
      userId: user.id,
      email: cleanEmail,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
    });

    return NextResponse.json({
      success: true,
      message: "Your password has been successfully reset. You may now sign in with your new password.",
      redirectUrl: "/login",
    });
  } catch (error: any) {
    console.error("Reset Password Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to reset password. Please try again." },
      { status: 500 }
    );
  }
}
