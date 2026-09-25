import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyJwt, issueAuthTokens, revokeToken } from "@/lib/jwt";
import { sanitizeUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("placeflow_access_token")?.value;
    const refreshToken = cookieStore.get("placeflow_refresh_token")?.value;
    const legacyUserCookie = cookieStore.get("placeflow_user")?.value;

    let targetUserId: string | null = null;
    let shouldRotateTokens = false;

    // 1. Verify primary JWT access token
    if (accessToken) {
      const check = verifyJwt(accessToken);
      if (check.valid && check.payload) {
        targetUserId = check.payload.sub;
      }
    }

    // 2. If access token expired but valid refresh token exists, rotate seamlessly
    if (!targetUserId && refreshToken) {
      const refreshCheck = verifyJwt(refreshToken);
      if (refreshCheck.valid && refreshCheck.payload && refreshCheck.payload.type === "refresh") {
        targetUserId = refreshCheck.payload.sub;
        shouldRotateTokens = true;
      }
    }

    // 3. Fallback to legacy cookie if transitioning
    if (!targetUserId && legacyUserCookie) {
      try {
        const u = JSON.parse(legacyUserCookie);
        targetUserId = u.id;
        shouldRotateTokens = true;
      } catch {}
    }

    if (!targetUserId) {
      return NextResponse.json({ success: false, user: null }, { status: 401 });
    }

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

    // If we rotated or established fresh tokens
    if (shouldRotateTokens) {
      if (refreshToken) revokeToken(refreshToken);

      const tokens = issueAuthTokens({
        id: user.id,
        email: user.email,
        role: user.role,
        tenantId: user.tenantId,
      });

      const isProduction = process.env.NODE_ENV === "production";

      response.cookies.set("placeflow_access_token", tokens.accessToken, {
        path: "/",
        maxAge: 15 * 60,
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
      });

      response.cookies.set("placeflow_refresh_token", tokens.refreshToken, {
        path: "/",
        maxAge: 7 * 24 * 60 * 60,
        httpOnly: true,
        secure: isProduction,
        sameSite: "strict",
      });
    }

    return response;
  } catch (error: any) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json({ success: false, user: null }, { status: 500 });
  }
}
