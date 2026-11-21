import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS, validateStrongPassword, sanitizeUser } from "@/lib/security";
import { issueAuthTokens, revokeAllUserSessions, verifyAccessToken } from "@/lib/jwt";
import { setAuthCookies, AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { generateCsrfToken } from "@/lib/csrf";
import { logSecurityEvent } from "@/lib/security-logger";
import { getClientIp } from "@/lib/rate-limit";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword, email, userId } = body;

    let targetUserId = userId;
    let targetEmail = email ? String(email).toLowerCase().trim() : undefined;

    // Check JWT access token or session cookie if userId / email not directly passed
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
    const sessionCookie = cookieStore.get(AUTH_COOKIE_NAMES.USER_SESSION)?.value;

    if (accessToken) {
      const check = verifyAccessToken(accessToken);
      if (check.valid && check.payload) {
        targetUserId = check.payload.sub;
        targetEmail = check.payload.email;
      }
    }

    if (!targetUserId && !targetEmail && sessionCookie) {
      try {
        const sessionData = JSON.parse(sessionCookie);
        targetUserId = sessionData.id;
        targetEmail = sessionData.email;
      } catch {}
    }

    if (!targetUserId && !targetEmail) {
      return NextResponse.json(
        { success: false, error: "Authentication required to reset password." },
        { status: 401 }
      );
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { success: false, error: "Current password, new password, and confirmation are required." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: "New password and confirm password do not match." },
        { status: 400 }
      );
    }

    // 1. Validate password complexity rules (12+ chars, HaveIBeenPwned API breach check)
    const strengthCheck = await validateStrongPassword(newPassword);
    if (!strengthCheck.valid) {
      return NextResponse.json(
        { success: false, error: strengthCheck.error },
        { status: 400 }
      );
    }

    // 2. Lookup user
    const user = await prisma.user.findFirst({
      where: targetUserId ? { id: targetUserId } : { email: targetEmail },
      include: { tenant: true },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { success: false, error: "User account not found." },
        { status: 404 }
      );
    }

    // 3. Verify current password
    const isCurrentMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentMatch) {
      logSecurityEvent({
        event: "AUTH_PASSWORD_CHANGE",
        userId: user.id,
        email: user.email,
        ip: clientIp,
        userAgent,
        status: "FAILURE",
        details: { reason: "incorrect_current_password" },
      });

      return NextResponse.json(
        { success: false, error: "Current password is incorrect." },
        { status: 400 }
      );
    }

    // 4. Disallow setting the exact same password
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { success: false, error: "New password cannot be the same as the current password." },
        { status: 400 }
      );
    }

    // 5. Hash with cost factor 12
    const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        mustChangePassword: false,
      },
      include: {
        tenant: true,
        studentProfile: true,
      },
    });

    // 6. Invalidate all previous JWT sessions across devices by incrementing tokenVersion
    await revokeAllUserSessions(user.id);

    // 7. Re-fetch user with updated tokenVersion
    const refreshedUser = await prisma.user.findUnique({
      where: { id: user.id },
    });

    // 8. Issue fresh JWT access and refresh token pair with new tokenVersion
    const tokens = await issueAuthTokens({
      id: updatedUser.id,
      email: updatedUser.email,
      role: updatedUser.role,
      tenantId: updatedUser.tenantId,
      tokenVersion: refreshedUser?.tokenVersion ?? 0,
    });

    // 9. Log security event
    logSecurityEvent({
      event: "AUTH_PASSWORD_CHANGE",
      userId: updatedUser.id,
      email: updatedUser.email,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
    });

    // 10. Send confirmation email
    await sendEmail({
      to: updatedUser.email,
      userId: updatedUser.id,
      tenantId: updatedUser.tenantId,
      subject: "Your PlaceFlow Password Has Been Changed Successfully",
      text: `Hello ${updatedUser.name},\n\nYour password has been changed successfully. You can now use your new password to sign in to PlaceFlow.\n\nAll existing sessions on other devices have been securely logged out.\n\nIf you did not initiate this change, please contact your Campus Placement Administrator immediately.\n\nPlacement Portal: ${process.env.NEXTAUTH_URL || "http://localhost:3000"}`,
      notificationType: "SUCCESS",
    });

    const csrfToken = generateCsrfToken();
    const response = NextResponse.json({
      success: true,
      message: "Your password has been changed successfully.",
      redirectUrl: updatedUser.role === "SUPER_ADMIN" ? "/superadmin" : updatedUser.role === "COLLEGE_ADMIN" ? "/admin" : "/student",
      user: sanitizeUser(updatedUser),
      csrfToken,
    });

    // Set updated cookies with strict security flags
    setAuthCookies(
      response,
      {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        csrfToken,
        user: {
          id: updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          role: updatedUser.role,
          status: updatedUser.status,
          mustChangePassword: false,
          tenantId: updatedUser.tenantId,
          twoFactorEnabled: updatedUser.twoFactorEnabled,
        },
      },
      request
    );

    return response;
  } catch (error: any) {
    console.error("Change Password API Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to update password. Please try again." },
      { status: 500 }
    );
  }
}
