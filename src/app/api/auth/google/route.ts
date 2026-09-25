import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { issueAuthTokens } from "@/lib/jwt";
import { logSecurityEvent } from "@/lib/security-logger";
import { sanitizeUser } from "@/lib/security";
import { getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// POST /api/auth/google - Authenticate & activate Campus Admin via Google / Gmail OAuth
export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { success: false, error: "Google email is required." },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).toLowerCase().trim();

    // 1. Check if user was pre-registered by Super Admin in Neon PostgreSQL
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: {
        tenant: true,
        studentProfile: true,
      },
    });

    // 2. Reject non-matching Gmail email
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: `Access Denied: No account found for Google email "${cleanEmail}". You must be pre-authorized as a Campus Admin by the Super Administrator first.`,
        },
        { status: 403 }
      );
    }

    // 3. Ensure role is COLLEGE_ADMIN
    if (user.role !== "COLLEGE_ADMIN") {
      return NextResponse.json(
        {
          success: false,
          error: `Access Denied: Google registration is reserved for Campus Administrators. Please use your standard credentials in the unified sign-in form.`,
        },
        { status: 403 }
      );
    }

    // 4. If account was PENDING, activate it and notify Super Admin
    const wasPending = user.status === "PENDING";
    let activeUser = user;

    if (wasPending) {
      activeUser = await prisma.user.update({
        where: { id: user.id },
        data: { status: "ACTIVE" },
        include: {
          tenant: true,
          studentProfile: true,
        },
      });

      // Find Super Admin(s) to send email confirmation
      const superAdmins = await prisma.user.findMany({
        where: { role: "SUPER_ADMIN" },
        select: { id: true, email: true, name: true },
      });

      for (const sa of superAdmins) {
        await sendEmail({
          to: sa.email,
          userId: sa.id,
          subject: `Campus Admin Registration Completed: ${activeUser.name}`,
          text: `Hello ${sa.name},\n\nCampus Administrator ${activeUser.name} (${activeUser.email}) has successfully completed their Gmail registration for ${activeUser.tenant?.name || "their campus"}.\n\nTheir account is now ACTIVE in PlaceFlow.`,
          notificationType: "SUCCESS",
          link: "/superadmin/users",
        });
      }
    }

    // 5. Issue secure JWT access and refresh token pair
    const { accessToken, refreshToken } = issueAuthTokens({
      id: activeUser.id,
      email: activeUser.email,
      role: activeUser.role,
      tenantId: activeUser.tenantId,
    });

    logSecurityEvent({
      event: "AUTH_LOGIN_SUCCESS",
      userId: activeUser.id,
      email: activeUser.email,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
      details: { provider: "google", wasPending },
    });

    const isProduction = process.env.NODE_ENV === "production";
    const response = NextResponse.json({
      success: true,
      message: wasPending
        ? "Registration completed successfully! Your Campus Admin account is now ACTIVE."
        : "Signed in successfully via Google.",
      user: sanitizeUser(activeUser),
      redirectUrl: "/admin",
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
      id: activeUser.id,
      name: activeUser.name,
      email: activeUser.email,
      role: activeUser.role,
      tenantId: activeUser.tenantId,
    }), {
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      httpOnly: false,
      secure: isProduction,
      sameSite: "strict",
    });

    return response;
  } catch (error: any) {
    console.error("Google Auth API Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process Google sign-in." },
      { status: 500 }
    );
  }
}
