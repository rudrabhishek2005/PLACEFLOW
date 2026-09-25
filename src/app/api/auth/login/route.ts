import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter your email and password." },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: {
        tenant: true,
        studentProfile: true,
      },
    });

    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password." },
        { status: 401 }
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

    // Determine redirect path by role
    let redirectUrl = "/student";
    if (user.role === "SUPER_ADMIN") redirectUrl = "/superadmin";
    if (user.role === "COLLEGE_ADMIN") redirectUrl = "/admin";
    if (user.role === "STUDENT" && user.mustChangePassword) {
      redirectUrl = "/student/reset-password";
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        mustChangePassword: user.mustChangePassword,
        tenantId: user.tenantId,
        tenant: user.tenant,
        studentProfile: user.studentProfile,
      },
      redirectUrl,
    });

    // Set a session cookie for role-based route protection
    response.cookies.set("placeflow_user", JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      status: user.status,
      mustChangePassword: user.mustChangePassword,
      tenantId: user.tenantId,
    }), {
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      httpOnly: false, // Accessible to client context
    });

    return response;
  } catch (error: any) {
    console.error("Login API Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to log in." },
      { status: 500 }
    );
  }
}
