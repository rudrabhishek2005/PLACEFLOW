import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { rotateRefreshToken } from "@/lib/jwt";
import { setAuthCookies, clearAuthCookies, AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { generateCsrfToken } from "@/lib/csrf";
import { sanitizeUser } from "@/lib/security";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/refresh
 *
 * Refresh Token Rotation (RTR) & Reuse Detection Endpoint:
 *
 * Security Architecture & Flow:
 * 1. Scoped Cookie Ingestion:
 *    - Refresh token is exclusively extracted from the `placeflow_refresh_token` httpOnly cookie.
 *    - Because this cookie's path is strictly scoped to `/api/auth/refresh`, it is NEVER sent with regular API calls.
 * 2. Signature & Expiry Verification:
 *    - Verified using the isolated `JWT_REFRESH_SECRET`.
 * 3. Single-Use Invalidation & Rotation:
 *    - Every valid refresh request immediately invalidates the presented refresh token in PostgreSQL.
 *    - A brand new refresh token with a new JTI is issued and persisted.
 * 4. Token Reuse Detection (Replay / Theft Mitigation):
 *    - If an already-rotated/revoked refresh token is sent again, the system treats it as token theft.
 *    - ALL active sessions for that user are immediately revoked server-side by incrementing `tokenVersion`.
 *    - All auth cookies are cleared on the client.
 * 5. Secure Cookie Refresh:
 *    - Sets the new short-lived access token (15 min) and new long-lived refresh token (7 days).
 *    - Issues a fresh cryptographically signed CSRF token.
 */
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN)?.value;

    if (!refreshToken) {
      return NextResponse.json(
        { success: false, error: "Refresh token is missing from request." },
        { status: 401 }
      );
    }

    // Perform atomic rotation with reuse detection
    const rotationResult = await rotateRefreshToken(refreshToken);

    // If reuse of an old/revoked token was detected, clear all client cookies and return 401
    if (!rotationResult.success) {
      const errorResponse = NextResponse.json(
        {
          success: false,
          reuseDetected: rotationResult.reuseDetected ?? false,
          error: rotationResult.error || "Failed to refresh authentication session.",
        },
        { status: 401 }
      );

      if (rotationResult.reuseDetected) {
        clearAuthCookies(errorResponse);
      }

      return errorResponse;
    }

    const { user, accessToken, refreshToken: newRefreshToken } = rotationResult;
    const csrfToken = generateCsrfToken();
    const sanitizedUserData = sanitizeUser(user);

    const response = NextResponse.json({
      success: true,
      user: sanitizedUserData,
      csrfToken,
    });

    // Set rotated access and refresh cookies
    setAuthCookies(
      response,
      {
        accessToken: accessToken!,
        refreshToken: newRefreshToken!,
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

    return response;
  } catch (error: any) {
    console.error("Refresh Token Endpoint Error:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred while refreshing session." },
      { status: 500 }
    );
  }
}
