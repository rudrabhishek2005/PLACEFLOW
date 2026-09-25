import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { revokeToken, verifyJwt } from "@/lib/jwt";
import { logSecurityEvent } from "@/lib/security-logger";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("placeflow_access_token")?.value;
    const refreshToken = cookieStore.get("placeflow_refresh_token")?.value;

    let userId: string | undefined;
    let email: string | undefined;

    if (accessToken) {
      const check = verifyJwt(accessToken);
      if (check.valid && check.payload) {
        userId = check.payload.sub;
        email = check.payload.email;
      }
      revokeToken(accessToken);
    }

    if (refreshToken) {
      revokeToken(refreshToken);
    }

    logSecurityEvent({
      event: "AUTH_LOGOUT",
      userId,
      email,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
    });

    const isProduction = process.env.NODE_ENV === "production";
    const response = NextResponse.json({ success: true, message: "Logged out successfully" });

    // Clear access token cookie
    response.cookies.set("placeflow_access_token", "", {
      path: "/",
      expires: new Date(0),
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
    });

    // Clear refresh token cookie
    response.cookies.set("placeflow_refresh_token", "", {
      path: "/",
      expires: new Date(0),
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
    });

    // Clear user cookie
    response.cookies.set("placeflow_user", "", {
      path: "/",
      expires: new Date(0),
      httpOnly: false,
      secure: isProduction,
      sameSite: "strict",
    });

    return response;
  } catch (error: any) {
    console.error("Logout API Error:", error);
    return NextResponse.json({ success: true, message: "Logged out" });
  }
}
