import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS } from "@/lib/security";

export const dynamic = "force-dynamic";

// POST /api/superadmin/users/bulk - Super Admin bulk onboard users from Excel
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { users, defaultTenantId } = body;

    if (!users || !Array.isArray(users) || users.length === 0) {
      return NextResponse.json(
        { success: false, error: "An array of user records is required." },
        { status: 400 }
      );
    }

    // Fetch all existing tenants to map name/subdomain -> id
    const allTenants = await prisma.tenant.findMany({
      select: { id: true, name: true, subdomain: true },
    });

    const tenantMap = new Map<string, string>();
    for (const t of allTenants) {
      tenantMap.set(t.id.toLowerCase(), t.id);
      tenantMap.set(t.subdomain.toLowerCase(), t.id);
      tenantMap.set(t.name.toLowerCase(), t.id);
    }

    const createdUsers: any[] = [];
    const errors: string[] = [];

    for (let i = 0; i < users.length; i++) {
      const item = users[i];
      const cleanEmail = item.email ? String(item.email).toLowerCase().trim() : "";

      if (!cleanEmail || !cleanEmail.includes("@")) {
        errors.push(`Row ${i + 1}: Invalid email address.`);
        continue;
      }

      const role = (item.role || "STUDENT").toUpperCase().trim() as
        | "SUPER_ADMIN"
        | "COLLEGE_ADMIN"
        | "STUDENT";

      let tenantId: string | null = null;
      if (role !== "SUPER_ADMIN") {
        if (item.college) {
          const collegeKey = String(item.college).toLowerCase().trim();
          tenantId = tenantMap.get(collegeKey) || null;
        }

        if (!tenantId && defaultTenantId) {
          tenantId = defaultTenantId;
        }

        // If still no tenant and we have at least one tenant, use the first one as fallback
        if (!tenantId && allTenants.length > 0) {
          tenantId = allTenants[0].id;
        }

        if (!tenantId) {
          errors.push(`Row ${i + 1} (${cleanEmail}): No matching university tenant found.`);
          continue;
        }
      }

      let effectivePassword = item.password?.trim();
      let mustChangePassword = false;
      if (role === "STUDENT") {
        const { generateTempPassword } = await import("@/lib/passwords");
        effectivePassword = effectivePassword || generateTempPassword();
        mustChangePassword = true;
      } else if (role === "SUPER_ADMIN") {
        effectivePassword = effectivePassword || "cc_123";
      } else {
        const { generateTempPassword } = await import("@/lib/passwords");
        effectivePassword = effectivePassword || generateTempPassword();
        mustChangePassword = true;
      }

      const passwordHash = await bcrypt.hash(effectivePassword, BCRYPT_SALT_ROUNDS);

      const user = await prisma.user.upsert({
        where: { email: cleanEmail },
        update: {
          name: item.name || cleanEmail.split("@")[0],
          role,
          status: "ACTIVE",
          tenantId: role === "SUPER_ADMIN" ? null : tenantId,
        },
        create: {
          email: cleanEmail,
          name: item.name || cleanEmail.split("@")[0],
          passwordHash,
          role,
          status: "ACTIVE",
          mustChangePassword,
          tenantId: role === "SUPER_ADMIN" ? null : tenantId,
        },
      });

      const currentYear = new Date().getFullYear();
      const studentBatch = parseInt(item.batch) || currentYear;

      if (role === "STUDENT") {
        const skillsList = Array.isArray(item.skills)
          ? item.skills
          : typeof item.skills === "string" && item.skills.trim()
          ? item.skills.split(/[;,]/).map((s: string) => s.trim()).filter(Boolean)
          : ["General"];

        await prisma.studentProfile.upsert({
          where: { userId: user.id },
          update: {
            rollNo: (item.rollNo || "NOT_SET").toUpperCase().trim(),
            branch: (item.branch || "CSE").toUpperCase().trim(),
            batch: studentBatch,
            cgpa: parseFloat(item.cgpa) || 0.0,
            activeBacklogs: parseInt(item.activeBacklogs) || 0,
            tenthPercentage: parseFloat(item.tenthPercentage) || 90.0,
            twelfthPercentage: parseFloat(item.twelfthPercentage) || 90.0,
            skills: skillsList,
          },
          create: {
            userId: user.id,
            rollNo: (item.rollNo || "NOT_SET").toUpperCase().trim(),
            branch: (item.branch || "CSE").toUpperCase().trim(),
            batch: studentBatch,
            cgpa: parseFloat(item.cgpa) || 0.0,
            activeBacklogs: parseInt(item.activeBacklogs) || 0,
            tenthPercentage: parseFloat(item.tenthPercentage) || 90.0,
            twelfthPercentage: parseFloat(item.twelfthPercentage) || 90.0,
            skills: skillsList,
            isPlaced: false,
          },
        });
      }

      const portalBaseUrl = process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com";
      const loginUrl = `${portalBaseUrl}/login`;
      const { 
        sendEmail, 
        generateStudentWelcomeHtml, 
        generateCollegeAdminWelcomeHtml 
      } = await import("@/lib/email");

      // Find tenant name
      const collegeName = allTenants.find((t) => t.id === tenantId)?.name || "Your University";

      try {
        if (role === "STUDENT") {
          const subject = `Welcome to PlaceFlow — Your Student Account Credentials (${collegeName})`;
          const text = `Hello ${user.name},\n\nYour student account has been created on PlaceFlow for ${collegeName}.\n\nAcademic Profile:\n• Roll Number: ${item.rollNo || "NOT_SET"}\n• Branch: ${item.branch || "CSE"}\n• Graduation Batch: Class of ${studentBatch}\n\nYour Login Credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}\n\nSecurity Notice: For your account security, you are required to reset your password immediately upon your first login.`;
          const html = generateStudentWelcomeHtml({
            name: user.name,
            email: user.email,
            tempPassword: effectivePassword,
            collegeName,
            rollNo: item.rollNo,
            branch: item.branch,
            batch: studentBatch,
            loginUrl,
          });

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
        } else if (role === "COLLEGE_ADMIN") {
          const subject = `Welcome to PlaceFlow — Campus Administrator Credentials (${collegeName})`;
          const text = `Hello ${user.name},\n\nYour Campus Placement Administrator account has been provisioned on PlaceFlow for ${collegeName}.\n\nYour Login Credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}\n\nSecurity Notice: For your security, you are required to change this temporary password upon your first sign in.`;
          const html = generateCollegeAdminWelcomeHtml({
            name: user.name,
            email: user.email,
            tempPassword: effectivePassword,
            collegeName,
            loginUrl,
          });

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
        } else if (role === "SUPER_ADMIN") {
          await sendEmail({
            to: user.email,
            userId: user.id,
            subject: "PlaceFlow — Super Administrator Access Granted",
            text: `Hello ${user.name},\n\nYou have been granted Super Administrator privileges on PlaceFlow.\n\nYour Login Credentials:\n• Email: ${user.email}\n• Temporary Password: ${effectivePassword}\n• Portal URL: ${loginUrl}\n\nPlease sign in at: ${loginUrl}`,
            link: loginUrl,
            notificationType: "INFO",
          });
        }
      } catch (emailErr) {
        console.error(`Failed to send onboarding email to ${user.email}:`, emailErr);
      }

      createdUsers.push(user);
    }

    return NextResponse.json({
      success: true,
      count: createdUsers.length,
      errors: errors.length > 0 ? errors : undefined,
      message: `Successfully processed ${createdUsers.length} user account(s) into PostgreSQL!`,
    });
  } catch (error: any) {
    console.error("Bulk User Onboarding Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to bulk onboard users." },
      { status: 500 }
    );
  }
}
