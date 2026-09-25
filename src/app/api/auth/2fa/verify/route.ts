import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyJwt, issueAuthTokens } from "@/lib/jwt";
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
    const { token, backupCode, tempToken, action } = body;

    // Mode A: Completing 2FA Login Challenge (tempToken provided)
    if (tempToken) {
      const jwtCheck = verifyJwt(tempToken);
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

      const { accessToken, refreshToken } = issueAuthTokens({
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      });

      let redirectUrl = "/student";
      if (user.role === "SUPER_ADMIN") redirectUrl = "/superadmin";
      if (user.role === "COLLEGE_ADMIN") redirectUrl = "/admin";
      if (user.role === "STUDENT" && user.mustChangePassword) {
        redirectUrl = "/student/reset-password";
      }

      const isProduction = process.env.NODE_ENV === "production";
      const response = NextResponse.json({
        success: true,
        user: sanitizeUser(user),
        redirectUrl,
      });

      response.cookies.set("placeflow_access_token", accessToken, {
        path: "/",
        maxAge: 15 * 60,
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
      });

      response.cookies.set("placeflow_refresh_token", refreshToken, {
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
      });

      response.cookies.set("placeflow_user", JSON.stringify({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        mustChangePassword: user.mustChangePassword,
        tenantId: user.tenantId,
        twoFactorEnabled: true,
      }), {
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
        httpOnly: false,
        secure: isProduction,
        sameSite: "strict",
      });

      return response;
    }

    // Mode B: Enabling 2FA on Authenticated Session
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("placeflow_access_token")?.value;
    const userCookie = cookieStore.get("placeflow_user")?.value;

    let userId: string | null = null;
    if (accessToken) {
      const check = verifyJwt(accessToken);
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
