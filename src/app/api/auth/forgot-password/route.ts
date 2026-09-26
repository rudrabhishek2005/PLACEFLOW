import { NextResponse } from "next/server";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";
import { getClientIp, checkRateLimit, recordFailedAttempt } from "@/lib/rate-limit";
import { logSecurityEvent } from "@/lib/security-logger";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const userAgent = request.headers.get("user-agent");

  try {
    const { email } = await request.json();

    if (!email || !String(email).includes("@")) {
      return NextResponse.json(
        { success: false, error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).toLowerCase().trim();

    // Rate limit password reset requests (prevent email bombing/enumeration)
    const rateCheck = checkRateLimit(clientIp, cleanEmail);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many password reset requests. Please wait before requesting another link.",
        },
        { status: 429 }
      );
    }

    // Uniform response to completely prevent user enumeration
    const UNIFORM_SUCCESS_RESPONSE = {
      success: true,
      message: "If an account matching that email address exists in PlaceFlow, a password reset link has been dispatched to your inbox.",
    };

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: { tenant: true },
    });

    if (!user) {
      // Record attempt and return identical response
      recordFailedAttempt(clientIp, cleanEmail);
      logSecurityEvent({
        event: "AUTH_PASSWORD_RESET_REQ",
        email: cleanEmail,
        ip: clientIp,
        userAgent,
        status: "WARNING",
        details: { result: "user_not_found" },
      });
      return NextResponse.json(UNIFORM_SUCCESS_RESPONSE);
    }

    // Generate single-use, 15-minute token
    const rawResetToken = crypto.randomBytes(32).toString("hex");
    const hashedResetToken = crypto.createHash("sha256").update(rawResetToken).digest("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: hashedResetToken,
        passwordResetExpires: expiresAt,
      },
    });

    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    const resetUrl = `${baseUrl}/reset-password?token=${rawResetToken}&email=${encodeURIComponent(cleanEmail)}`;

    await sendEmail({
      to: user.email,
      userId: user.id,
      tenantId: user.tenantId,
      subject: "PlaceFlow Account: Password Reset Request",
      text: `Hello ${user.name},\n\nWe received a request to reset your PlaceFlow password.\n\nClick the link below to set a new password. This link is single-use and will expire in 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, please disregard this email and your password will remain unchanged.\n\nPlacement Cell Security Team`,
      link: resetUrl,
      notificationType: "WARNING",
    });

    logSecurityEvent({
      event: "AUTH_PASSWORD_RESET_REQ",
      userId: user.id,
      email: cleanEmail,
      ip: clientIp,
      userAgent,
      status: "SUCCESS",
    });

    return NextResponse.json(UNIFORM_SUCCESS_RESPONSE);
  } catch (error: any) {
    console.error("Forgot Password Error:", error);
    return NextResponse.json(
      { success: false, error: "An error occurred while processing your request." },
      { status: 500 }
    );
  }
}
