import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revokeToken, verifyAccessToken } from "@/lib/jwt";
import { clearAuthCookies, AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { logSecurityEvent } from "@/lib/security-logger";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/logout
 *
 * Secure Logout & Server-Side Session Revocation:
 *
 * Security Architecture & Flow:
 * 1. Server-Side Token Revocation:
 *    - Revokes the refresh token in PostgreSQL (`isRevoked = true`) and memory cache.
 *    - This guarantees that even if a stolen copy of the refresh token exists elsewhere,
 *      it can no longer be exchanged for a new access token.
 * 2. Complete Client Cookie Invalidation:
 *    - Sets expiration dates in the past (`expires: 1970-01-01`) for:
 *      a) `placeflow_access_token` (path: `/`)
 *      b) `placeflow_refresh_token` (path: `/api/auth/refresh`)
 *      c) `placeflow_user` (path: `/`)
 *      d) `placeflow_csrf_token` (path: `/`)
 * 3. Audit Logging:
 *    - Logs security audit trail with user ID, IP address, and timestamp.
 */
export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const { searchParams } = new URL(request.url);
    const roleParam = searchParams.get("role") || request.headers.get("x-placeflow-role");

    const cookieStore = await cookies();
    const roleSuffix = roleParam?.toLowerCase().includes("super")
      ? "superadmin"
      : roleParam?.toLowerCase().includes("admin")
      ? "admin"
      : roleParam?.toLowerCase().includes("student")
      ? "student"
      : null;

    const accessToken = (roleSuffix ? cookieStore.get(`placeflow_access_token_${roleSuffix}`)?.value : undefined) ||
      cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
    const refreshToken = (roleSuffix ? cookieStore.get(`placeflow_refresh_token_${roleSuffix}`)?.value : undefined) ||
      cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value;

    let userId: string | undefined;
    let email: string | undefined;

    if (accessToken) {
      const check = verifyAccessToken(accessToken);
      if (check.valid && check.payload) {
        userId = check.payload.sub;
        email = check.payload.email;
      }
      // Revoke access token in-memory cache
      await revokeToken(accessToken);
    }

    // Revoke refresh token server-side in DB
    if (refreshToken) {
      await revokeToken(refreshToken);
    }

    logSecurityEvent({
      event: "AUTH_LOGOUT",
      userId,
      email,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
    });

    const response = NextResponse.json({
      success: true,
      message: "You have been logged out successfully.",
    });

    // Clear authentication cookies (role-specific or all)
    clearAuthCookies(response, roleParam);

    return response;
  } catch (error: any) {
    console.error("Logout API Error:", error);
    const response = NextResponse.json({ success: true, message: "Logged out." });
    clearAuthCookies(response);
    return response;
  }
}
