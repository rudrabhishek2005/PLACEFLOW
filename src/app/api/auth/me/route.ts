import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken, rotateRefreshToken } from "@/lib/jwt";
import { setAuthCookies, AUTH_COOKIE_NAMES, getRoleCookieSuffix } from "@/lib/auth-cookies";
import { generateCsrfToken } from "@/lib/csrf";
import { sanitizeUser } from "@/lib/security";
import { processAutoUnfreeze } from "@/lib/auto-unfreeze";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/me
 * Returns current authenticated user profile.
 * Supports role-scoped session resolution to maintain independent simultaneous
 * logins for Super Admin, College Admin (TPO), and Student across tabs.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedRole = searchParams.get("role");
    const referer = request.headers.get("referer") || "";

    // Determine role preference based on explicit query param or incoming request referer
    let roleHint: string | null = requestedRole;
    if (!roleHint) {
      if (referer.includes("/superadmin")) roleHint = "SUPER_ADMIN";
      else if (referer.includes("/admin")) roleHint = "COLLEGE_ADMIN";
      else if (referer.includes("/student")) roleHint = "STUDENT";
    }

    const roleSuffix = getRoleCookieSuffix(roleHint);
    const cookieStore = await cookies();

    // 1. Resolve role-scoped cookies if hint is provided
    let accessToken = roleSuffix ? cookieStore.get(`placeflow_access_token_${roleSuffix}`)?.value : undefined;
    let refreshToken = roleSuffix ? cookieStore.get(`placeflow_refresh_token_${roleSuffix}`)?.value : undefined;
    let userCookie = roleSuffix ? cookieStore.get(`placeflow_user_${roleSuffix}`)?.value : undefined;

    // 2. Fall back to global cookies if role-specific cookie was not found
    if (!accessToken && !refreshToken && !userCookie) {
      accessToken = cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
      refreshToken = cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value;
      userCookie = cookieStore.get(AUTH_COOKIE_NAMES.USER_SESSION)?.value;
    }

    let targetUserId: string | null = null;
    let rotationData: any = null;

    // 3. Verify primary JWT access token
    if (accessToken) {
      const check = verifyAccessToken(accessToken);
      if (check.valid && check.payload) {
        targetUserId = check.payload.sub;
      }
    }

    // 4. If access token expired but valid refresh token exists, rotate seamlessly
    if (!targetUserId && refreshToken) {
      const rotateResult = await rotateRefreshToken(refreshToken);
      if (rotateResult.success && rotateResult.user) {
        targetUserId = rotateResult.user.id;
        rotationData = rotateResult;
      }
    }

    // 5. Fallback to user cookie if available during transition
    if (!targetUserId && userCookie) {
      try {
        let val = userCookie;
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

    // If tokens were rotated during this request, update client cookies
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
            tenant: user.tenant,
            twoFactorEnabled: user.twoFactorEnabled,
            studentProfile: user.studentProfile,
          },
        },
        request
      );
    }

    return response;
  } catch (error: any) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
