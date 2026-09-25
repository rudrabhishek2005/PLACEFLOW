import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { validatePasswordStrength } from "@/lib/passwords";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { currentPassword, newPassword, confirmPassword, email, userId } = body;

    let targetUserId = userId;
    let targetEmail = email ? String(email).toLowerCase().trim() : undefined;

    // Check session cookie if userId / email not directly passed
    if (!targetUserId && !targetEmail) {
      const cookieStore = await cookies();
      const sessionCookie = cookieStore.get("placeflow_user");
      if (sessionCookie?.value) {
        try {
          const sessionData = JSON.parse(sessionCookie.value);
          targetUserId = sessionData.id;
          targetEmail = sessionData.email;
        } catch {
          // ignore parsing error
        }
      }
    }

    if (!targetUserId && !targetEmail) {
      return NextResponse.json(
        { success: false, error: "Authentication required to reset password." },
        { status: 401 }
      );
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      return NextResponse.json(
        { success: false, error: "Current password, new password, and confirmation are required." },
        { status: 400 }
      );
    }

    if (newPassword !== confirmPassword) {
      return NextResponse.json(
        { success: false, error: "New password and confirm password do not match." },
        { status: 400 }
      );
    }

    // Validate password complexity rules
    const strengthCheck = validatePasswordStrength(newPassword);
    if (!strengthCheck.valid) {
      return NextResponse.json(
        { success: false, error: strengthCheck.error },
        { status: 400 }
      );
    }

    // Lookup user
    const user = await prisma.user.findFirst({
      where: targetUserId ? { id: targetUserId } : { email: targetEmail },
      include: { tenant: true },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { success: false, error: "User account not found." },
        { status: 404 }
      );
    }

    // Verify current temporary password
    const isCurrentMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isCurrentMatch) {
      return NextResponse.json(
        { success: false, error: "Current temporary password is incorrect." },
        { status: 400 }
      );
    }

    // Disallow setting the exact same password
    if (currentPassword === newPassword) {
      return NextResponse.json(
        { success: false, error: "New password cannot be the same as the current temporary password." },
        { status: 400 }
      );
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: newPasswordHash,
        mustChangePassword: false,
      },
    });

    // Send confirmation email
    await sendEmail({
      to: updatedUser.email,
      userId: updatedUser.id,
      tenantId: updatedUser.tenantId,
      subject: "Your PlaceFlow Password Has Been Changed Successfully",
      text: `Hello ${updatedUser.name},\n\nYour password has been changed successfully. You can now use your new password to sign in to PlaceFlow.\n\nIf you did not initiate this change, please contact your Campus Placement Administrator immediately.\n\nPlacement Portal: ${process.env.NEXTAUTH_URL || "http://localhost:3000"}`,
      notificationType: "SUCCESS",
    });

    const response = NextResponse.json({
      success: true,
      message: "Your password has been changed successfully.",
      redirectUrl: "/student",
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        mustChangePassword: false,
      },
    });

    // Update session cookie with mustChangePassword = false
    response.cookies.set(
      "placeflow_user",
      JSON.stringify({
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        status: updatedUser.status,
        mustChangePassword: false,
        tenantId: updatedUser.tenantId,
      }),
      {
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
        httpOnly: false,
      }
    );

    return response;
  } catch (error: any) {
    console.error("Change Password API Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update password." },
      { status: 500 }
    );
  }
}
