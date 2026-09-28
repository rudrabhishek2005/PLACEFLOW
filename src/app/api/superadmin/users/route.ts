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

    // Check domain restriction if creating a student under a tenant
    if (role === "STUDENT" && tenantId) {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { name: true, allowedDomains: true },
      });
      if (tenant?.allowedDomains && Array.isArray(tenant.allowedDomains) && tenant.allowedDomains.length > 0) {
        const allowed = tenant.allowedDomains.map((d: string) => d.trim().toLowerCase().replace(/^@/, "")).filter(Boolean);
        const matches = allowed.some((d: string) => cleanEmail.endsWith(`@${d}`) || cleanEmail.endsWith(`.${d}`));
        if (!matches) {
          return NextResponse.json(
            {
              success: false,
              error: `Domain Restriction: Email '${cleanEmail}' is not allowed for ${tenant.name}. Allowed domains: [@${allowed.join(", @")}].`,
            },
            { status: 400 }
          );
        }
      }
    }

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
      // COLLEGE_ADMIN
      const { generateTempPassword } = await import("@/lib/passwords");
      effectivePassword = effectivePassword || generateTempPassword();
      mustChangePassword = true;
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
        status: "ACTIVE",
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

    const portalBaseUrl = process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com";
    const loginUrl = `${portalBaseUrl}/login`;
    const { sendEmail } = await import("@/lib/email");

    // Dispatch role-specific credential emails
    if (role === "COLLEGE_ADMIN") {
      const collegeName = user.tenant?.name || "Your University";
      const subject = `Welcome to PlaceFlow — Campus Placement Administrator Credentials (${collegeName})`;
      const text = `Hello ${user.name},\n\nYour Campus Placement Administrator account has been provisioned on PlaceFlow for ${collegeName}.\n\nYour Login Credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in to access your administrative command center, post placement drives, manage students, and track hiring analytics.\n\nSecurity Notice: You will be prompted to change your temporary password upon logging in.`;
      
      const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b;background:#f8fafc;padding:24px 12px">
          <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:28px 32px;border-radius:16px 16px 0 0;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px">PlaceFlow</h1>
            <p style="color:#e0e7ff;margin:6px 0 0;font-size:13px;font-weight:500">Official Campus Placement Management Platform</p>
          </div>
          <div style="background:#ffffff;padding:36px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05)">
            <h2 style="margin:0 0 12px;color:#0f172a;font-size:18px;font-weight:700">Campus Administrator Account Created</h2>
            <p style="color:#475569;font-size:14px;line-height:1.6;margin-bottom:20px">
              Hello <strong>${user.name}</strong>,<br/>
              You have been granted <strong>Campus Placement Officer (TPO)</strong> privileges for <strong>${collegeName}</strong>.
            </p>
            
            <div style="background:#f1f5f9;border-left:4px solid #4f46e5;padding:18px 20px;border-radius:8px;margin:20px 0">
              <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#64748b;margin-bottom:10px">Your Login Credentials</div>
              <div style="font-size:14px;color:#1e293b;margin-bottom:6px"><strong>Email:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px">${user.email}</span></div>
              <div style="font-size:14px;color:#1e293b"><strong>Temporary Password:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px;font-weight:bold">${effectivePassword}</span></div>
            </div>

            <div style="margin:28px 0;text-align:center">
              <a href="${loginUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 4px 6px -1px rgba(79,70,229,0.3)">
                Sign In to Admin Command Center →
              </a>
            </div>

            <div style="margin-top:24px;padding-top:18px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;line-height:1.6">
              <strong>Security Notice:</strong> For your security, you are required to change this temporary password upon your first sign in.
            </div>
          </div>
        </div>
      `;

      await sendEmail({
        to: user.email,
        userId: user.id,
        tenantId: user.tenantId,
        subject,
        text,
        html,
        link: loginUrl,
        notificationType: "INFO",
      });
    }

    if (role === "STUDENT") {
      const collegeName = user.tenant?.name || "Your University";
      const subject = `Welcome to PlaceFlow — Your Student Account Credentials (${collegeName})`;
      const text = `Hello ${user.name},\n\nYour student account has been created on PlaceFlow for ${collegeName}.\n\nAcademic Profile:\n• Roll Number: ${user.studentProfile?.rollNo || rollNo}\n• Branch: ${user.studentProfile?.branch || branch}\n• Graduation Batch: Class of ${user.studentProfile?.batch || studentBatch}\n\nYour Login Credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in to build your profile, apply for verified placement drives, and track job offers.\n\nSecurity Notice: For your account security, you are required to reset your password immediately upon your first login.`;
      
      const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b;background:#f8fafc;padding:24px 12px">
          <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:28px 32px;border-radius:16px 16px 0 0;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px">PlaceFlow</h1>
            <p style="color:#e0e7ff;margin:6px 0 0;font-size:13px;font-weight:500">Official Campus Placement Management Platform</p>
          </div>
          <div style="background:#ffffff;padding:36px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05)">
            <h2 style="margin:0 0 12px;color:#0f172a;font-size:18px;font-weight:700">Your Student Account is Ready</h2>
            <p style="color:#475569;font-size:14px;line-height:1.6;margin-bottom:16px">
              Hello <strong>${user.name}</strong>,<br/>
              Your campus placement portal account for <strong>${collegeName}</strong> has been provisioned.
            </p>

            <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px 16px;border-radius:8px;margin-bottom:16px;font-size:13px;color:#334155">
              <strong>Roll Number:</strong> ${user.studentProfile?.rollNo || rollNo} &nbsp;|&nbsp; <strong>Branch:</strong> ${user.studentProfile?.branch || branch} &nbsp;|&nbsp; <strong>Batch:</strong> ${user.studentProfile?.batch || studentBatch}
            </div>
            
            <div style="background:#f1f5f9;border-left:4px solid #4f46e5;padding:18px 20px;border-radius:8px;margin:20px 0">
              <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#64748b;margin-bottom:10px">Your Login Credentials</div>
              <div style="font-size:14px;color:#1e293b;margin-bottom:6px"><strong>Email:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px">${user.email}</span></div>
              <div style="font-size:14px;color:#1e293b"><strong>Temporary Password:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px;font-weight:bold">${effectivePassword}</span></div>
            </div>

            <div style="margin:28px 0;text-align:center">
              <a href="${loginUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 4px 6px -1px rgba(79,70,229,0.3)">
                Sign In to Student Portal →
              </a>
            </div>

            <div style="margin-top:24px;padding-top:18px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;line-height:1.6">
              <strong>Security Notice:</strong> You will be required to set a new password upon your first sign in.
            </div>
          </div>
        </div>
      `;

      await sendEmail({
        to: user.email,
        userId: user.id,
        tenantId: user.tenantId,
        subject,
        text,
        html,
        link: loginUrl,
        notificationType: "INFO",
      });
    }

    if (role === "SUPER_ADMIN") {
      const subject = `PlaceFlow — Super Administrator Access Granted`;
      const text = `Hello ${user.name},\n\nYou have been granted Super Administrator privileges on PlaceFlow.\n\nYour Login Credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}`;
      
      await sendEmail({
        to: user.email,
        userId: user.id,
        subject,
        text,
        link: loginUrl,
        notificationType: "INFO",
      });
    }

    return NextResponse.json(
      {
        success: true,
        message: `Account successfully created for ${user.name} (${user.role})! Welcome credentials email sent to ${user.email}.`,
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
