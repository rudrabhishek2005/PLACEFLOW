import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS } from "@/lib/security";

export const dynamic = "force-dynamic";

// GET /api/superadmin/users - List all users across the platform
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role");
    const tenantId = searchParams.get("tenantId");

    const whereClause: any = {};
    if (role) whereClause.role = role;
    if (tenantId) whereClause.tenantId = tenantId;

    const users = await prisma.user.findMany({
      where: whereClause,
      include: {
        tenant: { select: { id: true, name: true, subdomain: true } },
        studentProfile: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: users.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        status: u.status,
        tenantId: u.tenantId,
        tenantName: u.tenant?.name || "Global Platform",
        studentProfile: u.studentProfile,
        createdAt: u.createdAt,
      })),
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/superadmin/users - Super Admin creates an account for ANY role
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      name,
      email,
      password,
      role, // "SUPER_ADMIN" | "COLLEGE_ADMIN" | "STUDENT"
      tenantId,
      rollNo,
      branch,
      batch,
      cgpa,
      activeBacklogs,
      skills,
    } = body;

    if (!name || !email || !role) {
      return NextResponse.json(
        { success: false, error: "Name, email, and role are required." },
        { status: 400 }
      );
    }

    if ((role === "COLLEGE_ADMIN" || role === "STUDENT") && !tenantId) {
      return NextResponse.json(
        { success: false, error: "College/Tenant must be selected for this user." },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // Check existing
    const existing = await prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: "An account with this email already exists." },
        { status: 400 }
      );
    }

    let effectivePassword = password?.trim();
    let mustChangePassword = false;
    if (role === "STUDENT") {
      const { generateTempPassword } = await import("@/lib/passwords");
      effectivePassword = effectivePassword || generateTempPassword();
      mustChangePassword = true;
    } else if (role === "SUPER_ADMIN") {
      effectivePassword = effectivePassword || "cc_123";
    } else {
      effectivePassword = effectivePassword || cleanEmail;
    }

    const passwordHash = await bcrypt.hash(effectivePassword, BCRYPT_SALT_ROUNDS);

    const currentYear = new Date().getFullYear();
    const studentBatch = parseInt(batch) || currentYear;

    const user = await prisma.user.create({
      data: {
        name,
        email: cleanEmail,
        passwordHash,
        role,
        status: role === "COLLEGE_ADMIN" ? "PENDING" : "ACTIVE",
        mustChangePassword,
        tenantId: role === "SUPER_ADMIN" ? null : tenantId,
        studentProfile:
          role === "STUDENT"
            ? {
                create: {
                  rollNo: (rollNo || "NOT_SET").toUpperCase().trim(),
                  branch: branch || "GENERAL",
                  batch: studentBatch,
                  cgpa: parseFloat(cgpa) || 0.0,
                  activeBacklogs: parseInt(activeBacklogs) || 0,
                  skills: skills
                    ? Array.isArray(skills)
                      ? skills
                      : skills.split(",").map((s: string) => s.trim())
                    : [],
                  isPlaced: false,
                },
              }
            : undefined,
      },
      include: {
        tenant: true,
        studentProfile: true,
      },
    });

    // If Campus Admin is created, trigger onboarding email notification
    if (role === "COLLEGE_ADMIN") {
      const { sendEmail } = await import("@/lib/email");
      await sendEmail({
        to: user.email,
        userId: user.id,
        tenantId: user.tenantId,
        subject: `Invitation: Complete your Campus Admin Registration for ${user.tenant?.name || "College"}`,
        text: `Hello ${user.name},\n\nYou have been invited as Campus Placement Administrator for ${user.tenant?.name || "your college"} on PlaceFlow.\n\nTo activate your account, please complete registration by signing in with your Google (Gmail) account (${user.email}) at: ${process.env.NEXTAUTH_URL || "http://localhost:3000"}/login\n\nYour account will be activated automatically once you sign in.`,
        link: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/login`,
        notificationType: "INFO",
      });
    }

    // If Student is created, trigger credentials onboarding email notification
    if (role === "STUDENT") {
      const { sendEmail } = await import("@/lib/email");
      await sendEmail({
        to: user.email,
        userId: user.id,
        tenantId: user.tenantId,
        subject: `Welcome to PlaceFlow — Your Student Account Credentials`,
        text: `Hello ${user.name},\n\nYour student account has been created on PlaceFlow for ${user.tenant?.name || "your college"}.\n\nAcademic Profile:\n• Roll Number: ${user.studentProfile?.rollNo || rollNo}\n• Branch: ${user.studentProfile?.branch || branch}\n• Graduation Batch: Class of ${user.studentProfile?.batch || studentBatch}\n\nYour login credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n\nPlease sign in at: ${process.env.NEXTAUTH_URL || "http://localhost:3000"}/login\n\nSecurity Notice: For your account security, you are required to reset your password immediately upon your first login.`,
        link: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/login`,
        notificationType: "INFO",
      });
    }

    // If Super Admin is created, trigger credentials email
    if (role === "SUPER_ADMIN") {
      const { sendEmail } = await import("@/lib/email");
      await sendEmail({
        to: user.email,
        userId: user.id,
        subject: `PlaceFlow — Super Administrator Access Granted`,
        text: `Hello ${user.name},\n\nYou have been granted Super Administrator privileges on PlaceFlow.\n\nYour login credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n\nPlease sign in at: ${process.env.NEXTAUTH_URL || "http://localhost:3000"}/login`,
        link: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/login`,
        notificationType: "INFO",
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: role === "COLLEGE_ADMIN"
          ? `Campus Admin created with PENDING status! Invitation email sent to ${user.email} to complete registration via Gmail.`
          : `Account successfully created for ${user.name} (${user.role})!`,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
          tenantName: user.tenant?.name,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Super Admin User Creation Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create user account." },
      { status: 500 }
    );
  }
}

// DELETE /api/superadmin/users?id=... or body { ids: [...] } - Super Admin deletes user account(s)
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryId = searchParams.get("id");
    const queryIds = searchParams.get("ids");
    let ids: string[] = [];

    if (queryId) {
      ids.push(queryId);
    }
    if (queryIds) {
      ids.push(...queryIds.split(",").map((s) => s.trim()).filter(Boolean));
    }

    try {
      const body = await request.json();
      if (body.ids && Array.isArray(body.ids)) {
        ids.push(...body.ids);
      } else if (body.id) {
        ids.push(body.id);
      }
    } catch {
      // No JSON body provided
    }

    // Deduplicate
    ids = Array.from(new Set(ids.filter(Boolean)));

    if (ids.length === 0) {
      return NextResponse.json({ success: false, error: "User ID(s) are required." }, { status: 400 });
    }

    // Protect primary super admin account from accidental deletion
    const usersToDelete = await prisma.user.findMany({
      where: { id: { in: ids } },
      select: { id: true, email: true, name: true, role: true },
    });

    const safeIdsToDelete = usersToDelete
      .filter((u) => u.email.toLowerCase() !== "cc@placeflow.in")
      .map((u) => u.id);

    if (safeIdsToDelete.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Cannot delete the primary Super Admin account (cc@placeflow.in).",
        },
        { status: 400 }
      );
    }

    // Cascade delete on relations ensures student profiles and applications are removed
    const deleteResult = await prisma.user.deleteMany({
      where: { id: { in: safeIdsToDelete } },
    });

    return NextResponse.json({
      success: true,
      message: `Successfully deleted ${deleteResult.count} user account(s).`,
      count: deleteResult.count,
    });
  } catch (error: any) {
    console.error("Super Admin Delete User Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
