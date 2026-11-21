import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken, rotateRefreshToken } from "@/lib/jwt";
import { setAuthCookies, AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { generateCsrfToken } from "@/lib/csrf";
import { sanitizeUser } from "@/lib/security";
import { processAutoUnfreeze } from "@/lib/auto-unfreeze";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/me
 * Returns current authenticated user profile.
 * If access token is expired, attempts seamless rotation via refresh token.
 */
export async function GET(request: Request) {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
    const refreshToken = cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value;
    const legacyUserCookie = cookieStore.get(AUTH_COOKIE_NAMES.USER_SESSION)?.value;

    let targetUserId: string | null = null;
    let rotationData: any = null;

    // 1. Verify primary JWT access token
    if (accessToken) {
      const check = verifyAccessToken(accessToken);
      if (check.valid && check.payload) {
        targetUserId = check.payload.sub;
      }
    }

    // 2. If access token expired but valid refresh token exists, rotate seamlessly
    if (!targetUserId && refreshToken) {
      const rotateResult = await rotateRefreshToken(refreshToken);
      if (rotateResult.success && rotateResult.user) {
        targetUserId = rotateResult.user.id;
        rotationData = rotateResult;
      }
    }

    // 3. Fallback to user cookie if available during transition
    if (!targetUserId && legacyUserCookie) {
      try {
        let val = legacyUserCookie;
        if (val.startsWith("%") || val.includes("%22") || val.includes("%7B")) {
          try {
            val = decodeURIComponent(val);
          } catch {}
        }
        const u = JSON.parse(val);
        targetUserId = u.id;
      } catch {}
    }

    if (!targetUserId) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    // Automatically check and clear any expired student freeze periods
    await processAutoUnfreeze();

    const user = await prisma.user.findUnique({
      where: { id: targetUserId },
      include: {
        tenant: true,
        studentProfile: true,
      },
    });

    if (!user || user.status === "SUSPENDED") {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

    const sanitized = sanitizeUser(user);
    const response = NextResponse.json({
      success: true,
      user: sanitized,
    });

    // If tokens were rotated during this request, update the client cookies
    if (rotationData) {
      const csrfToken = generateCsrfToken();
      setAuthCookies(
        response,
        {
          accessToken: rotationData.accessToken,
          refreshToken: rotationData.refreshToken,
          csrfToken,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
            mustChangePassword: user.mustChangePassword,
            tenantId: user.tenantId,
            twoFactorEnabled: user.twoFactorEnabled,
          },
        },
        request
      );
    } else if (!accessToken) {
      // Re-issue active tokens so cookies are fresh
      const { issueAuthTokens } = await import("@/lib/jwt");
      const newTokens = await issueAuthTokens({
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
        tokenVersion: user.tokenVersion ?? 0,
      });
      const csrfToken = generateCsrfToken();
      setAuthCookies(
        response,
        {
          accessToken: newTokens.accessToken,
          refreshToken: newTokens.refreshToken,
          csrfToken,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            status: user.status,
            mustChangePassword: user.mustChangePassword,
            tenantId: user.tenantId,
            twoFactorEnabled: user.twoFactorEnabled,
          },
        },
        request
      );
    }

    return response;
  } catch (error: any) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json({ success: false, user: null }, { status: 500 });
  }
}
