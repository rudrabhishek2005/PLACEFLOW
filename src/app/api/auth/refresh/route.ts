import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyJwt, issueAuthTokens, revokeToken } from "@/lib/jwt";
import { sanitizeUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get("placeflow_refresh_token")?.value;

    if (!refreshToken) {
      return NextResponse.json({ success: false, error: "Refresh token missing." }, { status: 401 });
    }

    const check = verifyJwt(refreshToken);
    if (!check.valid || !check.payload || check.payload.type !== "refresh") {
      return NextResponse.json({ success: false, error: "Invalid or expired refresh token." }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: check.payload.sub },
      include: { tenant: true, studentProfile: true },
    });

    if (!user || user.status === "SUSPENDED") {
      return NextResponse.json({ success: false, error: "User account inactive." }, { status: 401 });
    }

    // Revoke old refresh token (Token Rotation!)
    revokeToken(refreshToken);

    // Issue fresh token pair
    const tokens = issueAuthTokens({
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    });

    const isProduction = process.env.NODE_ENV === "production";
    const response = NextResponse.json({
      success: true,
      user: sanitizeUser(user),
    });

    response.cookies.set("placeflow_access_token", tokens.accessToken, {
      path: "/",
      maxAge: 15 * 60, // 15 mins
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
    });

    response.cookies.set("placeflow_refresh_token", tokens.refreshToken, {
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
    });

    return response;
  } catch (error: any) {
    console.error("Token Refresh Error:", error);
    return NextResponse.json({ success: false, error: "Failed to refresh token." }, { status: 500 });
  }
}
