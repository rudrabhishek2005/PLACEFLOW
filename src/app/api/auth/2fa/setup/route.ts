import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { generateTotpSecret, generateOtpAuthUri, generateBackupCodes } from "@/lib/totp";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const accessToken = cookieStore.get("placeflow_access_token")?.value;
    const userCookie = cookieStore.get("placeflow_user")?.value;

    let userId: string | null = null;
    let userEmail: string | null = null;

    if (accessToken) {
      const verifyRes = verifyAccessToken(accessToken);
      if (verifyRes.valid && verifyRes.payload) {
        userId = verifyRes.payload.sub;
        userEmail = verifyRes.payload.email;
      }
    }

    if (!userId && userCookie) {
      try {
        const u = JSON.parse(userCookie);
        userId = u.id;
        userEmail = u.email;
      } catch {}
    }

    if (!userId || !userEmail) {
      return NextResponse.json({ success: false, error: "Authentication required." }, { status: 401 });
    }

    const secret = generateTotpSecret();
    const otpAuthUri = generateOtpAuthUri(userEmail, secret, "PlaceFlow");
    const { plainCodes, hashedCodes } = generateBackupCodes();

    // Temporarily save secret and backup codes on user pending verification
    await prisma.user.update({
      where: { id: userId },
      data: {
        twoFactorSecret: secret,
        twoFactorBackupCodes: hashedCodes,
      },
    });

    return NextResponse.json({
      success: true,
      secret,
      otpAuthUri,
      backupCodes: plainCodes,
      message: "Scan the QR code with your authenticator app and enter the 6-digit code to activate.",
    });
  } catch (error: any) {
    console.error("2FA Setup Error:", error);
    return NextResponse.json({ success: false, error: "Failed to initialize 2FA setup." }, { status: 500 });
  }
}
