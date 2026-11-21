import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken, issueAuthTokens } from "@/lib/jwt";
import { setAuthCookies, AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { generateCsrfToken } from "@/lib/csrf";
import { verifyTotp, verifyBackupCode } from "@/lib/totp";
import { logSecurityEvent } from "@/lib/security-logger";
import { getClientIp } from "@/lib/rate-limit";
import { sanitizeUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const body = await request.json();
    const { token, backupCode, tempToken } = body;

    // Mode A: Completing 2FA Login Challenge (tempToken provided)
    if (tempToken) {
      const jwtCheck = verifyAccessToken(tempToken);
      if (!jwtCheck.valid || !jwtCheck.payload) {
        return NextResponse.json({ success: false, error: "2FA session expired. Please sign in again." }, { status: 401 });
      }

      const userId = jwtCheck.payload.sub;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { tenant: true, studentProfile: true },
      });

      if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
        return NextResponse.json({ success: false, error: "2FA is not active on this account." }, { status: 400 });
      }

      let isSuccess = false;

      // 1. Verify standard 6-digit TOTP code
      if (token && verifyTotp(token, user.twoFactorSecret)) {
        isSuccess = true;
      }

      // 2. Or verify emergency backup code
      if (!isSuccess && backupCode) {
        const backupResult = verifyBackupCode(backupCode, user.twoFactorBackupCodes);
        if (backupResult.valid) {
          isSuccess = true;
          // Consume backup code
          await prisma.user.update({
            where: { id: user.id },
            data: { twoFactorBackupCodes: backupResult.remainingHashedCodes },
          });
        }
      }

      if (!isSuccess) {
        logSecurityEvent({
          event: "AUTH_LOGIN_FAILED",
          userId: user.id,
          email: user.email,
          ip: clientIp,
          userAgent,
          status: "FAILURE",
          details: { reason: "invalid_2fa_code" },
        });

        return NextResponse.json({ success: false, error: "Invalid verification code or backup code." }, { status: 400 });
      }

      // 2FA Verified! Issue full session tokens
      logSecurityEvent({
        event: "AUTH_2FA_VERIFIED",
        userId: user.id,
        email: user.email,
        ip: clientIp,
        userAgent,
        status: "SUCCESS",
      });

      const { accessToken, refreshToken } = await issueAuthTokens({
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        tokenVersion: user.tokenVersion ?? 0,
      });

      let redirectUrl = "/student";
      if (user.role === "SUPER_ADMIN") redirectUrl = "/superadmin";
      if (user.role === "COLLEGE_ADMIN") redirectUrl = "/admin";
      if (user.role === "STUDENT" && user.mustChangePassword) {
        redirectUrl = "/student/reset-password";
      }

      const csrfToken = generateCsrfToken();
      const response = NextResponse.json({
        success: true,
        user: sanitizeUser(user),
        csrfToken,
        redirectUrl,
      });

      setAuthCookies(
        response,
        {
          accessToken,
          refreshToken,
          csrfToken,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
            mustChangePassword: user.mustChangePassword,
            tenantId: user.tenantId,
            twoFactorEnabled: true,
          },
        },
        request
      );

      return response;
    }

    // Mode B: Enabling 2FA on Authenticated Session
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
    const userCookie = cookieStore.get(AUTH_COOKIE_NAMES.USER_SESSION)?.value;

    let userId: string | null = null;
    if (accessToken) {
      const check = verifyAccessToken(accessToken);
      if (check.valid && check.payload) userId = check.payload.sub;
    }
    if (!userId && userCookie) {
      try {
        userId = JSON.parse(userCookie).id;
      } catch {}
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.twoFactorSecret) {
      return NextResponse.json({ success: false, error: "Please initialize 2FA setup first." }, { status: 400 });
    }

    if (!token || !verifyTotp(token, user.twoFactorSecret)) {
      return NextResponse.json({ success: false, error: "Invalid 6-digit code. Please check your authenticator app and try again." }, { status: 400 });
    }

    // Activate 2FA
    await prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabled: true },
    });

    logSecurityEvent({
      event: "AUTH_2FA_ENABLED",
      userId: user.id,
      email: user.email,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
    });

    return NextResponse.json({
      success: true,
      message: "Two-Factor Authentication has been successfully enabled on your account.",
    });
  } catch (error: any) {
    console.error("2FA Verify Error:", error);
    return NextResponse.json({ success: false, error: "Failed to verify 2FA code." }, { status: 500 });
  }
}
