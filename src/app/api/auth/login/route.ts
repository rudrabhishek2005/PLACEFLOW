import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { issueAuthTokens, signJwt } from "@/lib/jwt";
import { checkRateLimit, recordFailedAttempt, recordSuccessfulAttempt, getClientIp } from "@/lib/rate-limit";
import { generateCaptchaChallenge, verifyCaptchaResponse } from "@/lib/auth-protection";
import { logSecurityEvent } from "@/lib/security-logger";
import { sanitizeUser } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const body = await request.json();
    const { email, password, captchaToken, captchaAnswer } = body;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter your email and password." },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).toLowerCase().trim();

    // 1. Rate Limiting & Account Lockout Check
    const rateCheck = checkRateLimit(clientIp, cleanEmail);

    if (!rateCheck.allowed) {
      logSecurityEvent({
        event: rateCheck.locked ? "AUTH_ACCOUNT_LOCKED" : "AUTH_RATE_LIMIT_EXCEEDED",
        email: cleanEmail,
        ip: clientIp,
        userAgent,
        status: "WARNING",
        details: { retryAfterSeconds: rateCheck.retryAfterSeconds },
      });

      return NextResponse.json(
        {
          success: false,
          locked: rateCheck.locked,
          error: rateCheck.locked
            ? `Account temporarily locked due to repeated failed login attempts. Please try again in ${Math.ceil((rateCheck.retryAfterSeconds || 900) / 60)} minutes.`
            : `Too many login attempts. Please wait ${rateCheck.retryAfterSeconds} seconds before retrying.`,
          retryAfterSeconds: rateCheck.retryAfterSeconds,
        },
        { status: 429 }
      );
    }

    // 2. CAPTCHA / Anti-Automation Verification if threshold reached
    if (rateCheck.requiresCaptcha) {
      const isCaptchaValid = captchaToken && captchaAnswer && verifyCaptchaResponse(captchaToken, captchaAnswer);
      if (!isCaptchaValid) {
        const newChallenge = generateCaptchaChallenge();
        return NextResponse.json(
          {
            success: false,
            requiresCaptcha: true,
            captchaChallenge: newChallenge,
            error: "Security verification required. Please answer the math challenge below.",
          },
          { status: 403 }
        );
      }
    }

    // 3. User Lookup
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: {
        tenant: true,
        studentProfile: true,
      },
    });

    // 4. Constant-time credential check (mitigate user enumeration)
    const dummyHash = "$2a$12$e8k8WnN8qY5C2B1D3F4G5H6J7K8L9M0N1P2Q3R4S5T6U7V8W9X0Y.";
    const hashToCompare = user?.passwordHash || dummyHash;
    const isMatch = await bcrypt.compare(password, hashToCompare);

    if (!user || !user.passwordHash || !isMatch) {
      recordFailedAttempt(clientIp, cleanEmail);
      logSecurityEvent({
        event: "AUTH_LOGIN_FAILED",
        email: cleanEmail,
        ip: clientIp,
        userAgent,
        status: "FAILURE",
      });

      const updatedCheck = checkRateLimit(clientIp, cleanEmail);
      const resPayload: any = {
        success: false,
        error: "Invalid email or password.",
      };

      if (updatedCheck.requiresCaptcha) {
        resPayload.requiresCaptcha = true;
        resPayload.captchaChallenge = generateCaptchaChallenge();
      }

      return NextResponse.json(resPayload, { status: 401 });
    }

    // 5. Account status checks
    if (user.status === "SUSPENDED") {
      logSecurityEvent({
        event: "AUTH_LOGIN_FAILED",
        userId: user.id,
        email: cleanEmail,
        ip: clientIp,
        userAgent,
        status: "WARNING",
        details: { reason: "account_suspended" },
      });
      return NextResponse.json(
        { success: false, error: "Your account has been suspended. Please contact your Campus Placement Administrator." },
        { status: 403 }
      );
    }

    if (user.role === "COLLEGE_ADMIN" && user.status === "PENDING") {
      return NextResponse.json(
        {
          success: false,
          error: "Your Campus Admin account is pending Gmail registration. Please sign in with your official Google / Gmail account to activate.",
        },
        { status: 403 }
      );
    }

    // 6. Multi-Factor Authentication (2FA / MFA) Check
    if (user.twoFactorEnabled && user.twoFactorSecret) {
      logSecurityEvent({
        event: "AUTH_2FA_CHALLENGE",
        userId: user.id,
        email: cleanEmail,
        ip: clientIp,
        userAgent,
        status: "SUCCESS",
      });

      // Issue temporary 5-minute 2FA pending challenge token
      const tempToken = signJwt(
        {
          sub: user.id,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
          type: "access",
        },
        5 * 60 // 5 minutes
      );

      return NextResponse.json({
        success: true,
        requires2FA: true,
        tempToken,
        message: "Two-Factor Authentication required. Enter the 6-digit code from your authenticator app.",
      });
    }

    // 7. Successful Authentication
    recordSuccessfulAttempt(clientIp, cleanEmail);

    logSecurityEvent({
      event: "AUTH_LOGIN_SUCCESS",
      userId: user.id,
      email: cleanEmail,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
    });

    // Determine redirect path by role
    let redirectUrl = "/student";
    if (user.role === "SUPER_ADMIN") redirectUrl = "/superadmin";
    if (user.role === "COLLEGE_ADMIN") redirectUrl = "/admin";
    if (user.role === "STUDENT" && user.mustChangePassword) {
      redirectUrl = "/student/reset-password";
    }

    const { accessToken, refreshToken } = issueAuthTokens({
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    });

    const isProduction = process.env.NODE_ENV === "production";
    const sanitizedUserData = sanitizeUser(user);

    const response = NextResponse.json({
      success: true,
      user: sanitizedUserData,
      redirectUrl,
    });

    // 8. Set short-lived Access Token cookie (httpOnly, Secure, SameSite=Strict)
    response.cookies.set("placeflow_access_token", accessToken, {
      path: "/",
      maxAge: 15 * 60, // 15 minutes
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
    });

    // 9. Set long-lived Refresh Token cookie (httpOnly, Secure, SameSite=Strict)
    response.cookies.set("placeflow_refresh_token", refreshToken, {
      path: "/",
      maxAge: 7 * 24 * 60 * 60, // 7 days
      httpOnly: true,
      secure: isProduction,
      sameSite: "strict",
    });

    // 10. Set sanitized user cookie for UI state
    response.cookies.set("placeflow_user", JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
      tenantId: user.tenantId,
      twoFactorEnabled: user.twoFactorEnabled,
    }), {
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
      httpOnly: false,
      secure: isProduction,
      sameSite: "strict",
    });

    return response;
  } catch (error: any) {
    console.error("Login API Error:", error);
    return NextResponse.json(
      { success: false, error: "An unexpected error occurred during login. Please try again." },
      { status: 500 }
    );
  }
}
