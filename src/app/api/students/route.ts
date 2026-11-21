import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { BCRYPT_SALT_ROUNDS } from "@/lib/security";
import { processAutoUnfreeze } from "@/lib/auto-unfreeze";

export const dynamic = "force-dynamic";

import { cookies } from "next/headers";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";

async function getCallerSession() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
    if (token) {
      const verified = verifyAccessToken(token);
      if (verified.valid && verified.payload) {
        return {
          userId: verified.payload.sub,
          role: verified.payload.role,
          tenantId: verified.payload.tenantId || null,
        };
      }
    }
    const legacyUserCookie = cookieStore.get(AUTH_COOKIE_NAMES.USER_SESSION)?.value;
    if (legacyUserCookie) {
      const u = JSON.parse(legacyUserCookie);
      return {
        userId: u.id,
        role: u.role,
        tenantId: u.tenantId || null,
      };
    }
  } catch {}
  return null;
}

// GET /api/students?tenantId=...
export async function GET(request: Request) {
  try {
    // Process any expired student freeze schedules automatically
    await processAutoUnfreeze();

    const { searchParams } = new URL(request.url);
    const paramTenantId = searchParams.get("tenantId");

    const session = await getCallerSession();
    const whereClause: any = { role: "STUDENT" };

    // Strict Tenant Isolation & Student Least Privilege:
    // 1. If a student is logged in, restrict query strictly to their OWN student profile.
    //    A student NEVER needs all 3,000 campus peers, saving 9,000,000 relation joins under surge.
    // 2. If a college admin is logged in, restrict to their campus tenant.
    if (session?.role === "STUDENT") {
      whereClause.id = session.userId;
    } else if (session?.role === "COLLEGE_ADMIN") {
      let userTenantId = session.tenantId;
      if (!userTenantId && session.userId) {
        const u = await prisma.user.findUnique({
          where: { id: session.userId },
          select: { tenantId: true },
        });
        userTenantId = u?.tenantId || null;
      }
      if (userTenantId) {
        whereClause.tenantId = userTenantId;
      } else {
        whereClause.tenantId = "__NO_TENANT_ACCESS__";
      }
    } else if (paramTenantId && paramTenantId !== "ALL") {
      whereClause.tenantId = paramTenantId;
    }

    const students = await prisma.user.findMany({
      where: whereClause,
      include: {
        studentProfile: true,
        applications: {
          include: {
            drive: { select: { companyName: true, roleTitle: true, ctcLpa: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: students });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/students - Bulk onboarding from CSV or single student create
export async function POST(request: Request) {
  try {
    const session = await getCallerSession();
    const body = await request.json();
    const { tenantId, students, singleStudent } = body;

    // Enforce Tenant ID: College Admins can ONLY onboard students to their own college campus
    let effectiveTenantId = tenantId;
    if (session?.role === "COLLEGE_ADMIN") {
      effectiveTenantId = session.tenantId;
      if (!effectiveTenantId && session.userId) {
        const u = await prisma.user.findUnique({
          where: { id: session.userId },
          select: { tenantId: true },
        });
        effectiveTenantId = u?.tenantId || null;
      }
    }

    if (!effectiveTenantId) {
      const defaultTenant = await prisma.tenant.findFirst();
      effectiveTenantId = defaultTenant?.id;
    }

    const { generateTempPassword } = await import("@/lib/passwords");
    const { sendEmail } = await import("@/lib/email");

    const currentYear = new Date().getFullYear();
    const portalUrl = process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com";
    const loginUrl = `${portalUrl}/login`;

    // Fetch tenant name for email branding
    // Fetch tenant details for email branding and domain security policy
    let collegeName = "Your University";
    let allowedDomains: string[] = [];
    if (effectiveTenantId) {
      const tenantRecord = await prisma.tenant.findUnique({
        where: { id: effectiveTenantId },
        select: { name: true, allowedDomains: true },
      });
      if (tenantRecord?.name) collegeName = tenantRecord.name;
      if (tenantRecord?.allowedDomains && Array.isArray(tenantRecord.allowedDomains)) {
        allowedDomains = tenantRecord.allowedDomains
          .map((d: string) => d.trim().toLowerCase().replace(/^@/, ""))
          .filter(Boolean);
      }
    }

    const isDomainAllowed = (emailStr: string) => {
      if (!allowedDomains || allowedDomains.length === 0) return true;
      const lower = emailStr.toLowerCase().trim();
      return allowedDomains.some((dom) => lower.endsWith(`@${dom}`) || lower.endsWith(`.${dom}`));
    };

    if (students && Array.isArray(students)) {
      // Domain restriction check on bulk students
      if (allowedDomains.length > 0) {
        const invalidStudents = students.filter((s: any) => !isDomainAllowed(s.email));
        if (invalidStudents.length > 0) {
          const sampleInvalid = invalidStudents.slice(0, 3).map((s: any) => s.email).join(", ");
          return NextResponse.json(
            {
              success: false,
              error: `Domain Restriction: ${invalidStudents.length} student email(s) are invalid (e.g. ${sampleInvalid}). Only institutional email addresses ending with [@${allowedDomains.join(", @")}] are permitted for ${collegeName}.`,
            },
            { status: 400 }
          );
        }
      }

      const { generateStudentWelcomeHtml } = await import("@/lib/email");
      const results = [];
      for (const item of students) {
        const studentEmail = item.email.toLowerCase().trim();
        const tempPassword = item.password?.trim() || generateTempPassword();
        const studentPasswordHash = await bcrypt.hash(tempPassword, BCRYPT_SALT_ROUNDS);
        const studentBatch = parseInt(item.batch) || currentYear;

        const user = await prisma.user.upsert({
          where: { email: studentEmail },
          update: {
            name: item.name,
            tenantId: effectiveTenantId,
          },
          create: {
            email: studentEmail,
            name: item.name,
            passwordHash: studentPasswordHash,
            role: "STUDENT",
            mustChangePassword: true,
            tenantId: effectiveTenantId,
          },
        });

        await prisma.studentProfile.upsert({
          where: { userId: user.id },
          update: {
            rollNo: item.rollNo,
            branch: item.branch,
            batch: studentBatch,
            cgpa: parseFloat(item.cgpa) || 0,
            activeBacklogs: parseInt(item.activeBacklogs) || 0,
          },
          create: {
            userId: user.id,
            rollNo: item.rollNo,
            branch: item.branch,
            batch: studentBatch,
            cgpa: parseFloat(item.cgpa) || 0,
            activeBacklogs: parseInt(item.activeBacklogs) || 0,
            tenthPercentage: parseFloat(item.tenthPercentage) || 0,
            twelfthPercentage: parseFloat(item.twelfthPercentage) || 0,
            skills: item.skills ? (Array.isArray(item.skills) ? item.skills : item.skills.split(",")) : [],
          },
        });

        const subject = `Welcome to PlaceFlow — Your Student Account Credentials (${collegeName})`;
        const text = `Hello ${user.name},\n\nYour student account has been created on PlaceFlow for ${collegeName}.\n\nAcademic Profile:\n• Roll Number: ${item.rollNo || "NOT_SET"}\n• Branch: ${item.branch || "CSE"}\n• Graduation Batch: Class of ${studentBatch}\n\nYour login credentials:\n• Email: ${user.email}\n• Temporary Password: ${tempPassword}\n\nPlease sign in at: ${loginUrl}\n\nSecurity Notice: For your account security, you are required to reset your password immediately upon your first login.`;
        const html = generateStudentWelcomeHtml({
          name: user.name,
          email: user.email,
          tempPassword,
          collegeName,
          rollNo: item.rollNo,
          branch: item.branch,
          batch: studentBatch,
          loginUrl,
        });

        try {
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
        } catch (emailErr) {
          console.error(`Error sending credentials email to ${user.email}:`, emailErr);
        }

        results.push(user);
      }

      return NextResponse.json({
        success: true,
        message: `Successfully onboarded ${results.length} students into PostgreSQL and dispatched welcome emails!`,
        count: results.length,
      });
    }

    if (singleStudent) {
      const studentEmail = singleStudent.email.toLowerCase().trim();

      // Enforce domain restriction policy on single student creation
      if (!isDomainAllowed(studentEmail)) {
        return NextResponse.json(
          {
            success: false,
            error: `Domain Restriction: Email '${studentEmail}' is not permitted for ${collegeName}. Only institutional addresses ending with [@${allowedDomains.join(", @")}] are accepted.`,
          },
          { status: 400 }
        );
      }

      const { generateStudentWelcomeHtml } = await import("@/lib/email");
      const tempPassword = singleStudent.password?.trim() || generateTempPassword();
      const studentPasswordHash = await bcrypt.hash(tempPassword, BCRYPT_SALT_ROUNDS);
      const studentBatch = parseInt(singleStudent.batch) || currentYear;

      const user = await prisma.user.create({
        data: {
          email: studentEmail,
          name: singleStudent.name,
          passwordHash: studentPasswordHash,
          role: "STUDENT",
          mustChangePassword: true,
          tenantId: effectiveTenantId,
          studentProfile: {
            create: {
              rollNo: singleStudent.rollNo,
              branch: singleStudent.branch,
              batch: studentBatch,
              cgpa: parseFloat(singleStudent.cgpa) || 0,
              activeBacklogs: parseInt(singleStudent.activeBacklogs) || 0,
            },
          },
        },
        include: { studentProfile: true, tenant: true },
      });

      const effectiveCollegeName = user.tenant?.name || collegeName;
      const subject = `Welcome to PlaceFlow — Your Student Account Credentials (${effectiveCollegeName})`;
      const text = `Hello ${user.name},\n\nYour student account has been created on PlaceFlow for ${effectiveCollegeName}.\n\nAcademic Profile:\n• Roll Number: ${user.studentProfile?.rollNo || singleStudent.rollNo}\n• Branch: ${user.studentProfile?.branch || singleStudent.branch}\n• Graduation Batch: Class of ${user.studentProfile?.batch || studentBatch}\n\nYour login credentials:\n• Email: ${user.email}\n• Temporary Password: ${tempPassword}\n\nPlease sign in at: ${loginUrl}\n\nSecurity Notice: For your account security, you are required to reset your password immediately upon your first login.`;
      const html = generateStudentWelcomeHtml({
        name: user.name,
        email: user.email,
        tempPassword,
        collegeName: effectiveCollegeName,
        rollNo: user.studentProfile?.rollNo || singleStudent.rollNo,
        branch: user.studentProfile?.branch || singleStudent.branch,
        batch: user.studentProfile?.batch || studentBatch,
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

      return NextResponse.json({ success: true, data: user }, { status: 201 });
    }

    return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/students - Update student user details & profile
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const {
      studentId,
      name,
      email,
      rollNo,
      phone,
      branch,
      batch,
      gender,
      cgpa,
      activeBacklogs,
      historyOfBacklogs,
      tenthPercentage,
      tenthSchool,
      tenthBoard,
      tenthPassingYear,
      twelfthPercentage,
      twelfthCollege,
      twelfthBoard,
      twelfthPassingYear,
      skills,
      resumeName,
      resumeUrl,
      linkedInUrl,
      githubUrl,
      portfolioUrl,
      isPlaced,
      placedCompany,
      placedPackageLpa,
    } = body;

    if (!studentId) {
      return NextResponse.json(
        { success: false, error: "studentId is required" },
        { status: 400 }
      );
    }

    // Percentage validations
    if (tenthPercentage !== undefined && tenthPercentage !== null && tenthPercentage !== "") {
      const parsed10 = parseFloat(tenthPercentage);
      if (isNaN(parsed10) || parsed10 < 0 || parsed10 > 100) {
        return NextResponse.json(
          { success: false, error: "10th Percentage must be a valid number between 0 and 100." },
          { status: 400 }
        );
      }
    }

    if (twelfthPercentage !== undefined && twelfthPercentage !== null && twelfthPercentage !== "") {
      const parsed12 = parseFloat(twelfthPercentage);
      if (isNaN(parsed12) || parsed12 < 0 || parsed12 > 100) {
        return NextResponse.json(
          { success: false, error: "12th / Intermediate Percentage must be a valid number between 0 and 100." },
          { status: 400 }
        );
      }
    }

    // Role-based security: Students cannot directly edit their CGPA
    const { cookies } = await import("next/headers");
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get("placeflow_user");
    if (sessionCookie?.value) {
      try {
        const sessionUser = JSON.parse(sessionCookie.value);
        if (sessionUser.role === "STUDENT" && cgpa !== undefined) {
          const currentProfile = await prisma.studentProfile.findUnique({
            where: { userId: studentId },
          });
          if (currentProfile && Math.abs(currentProfile.cgpa - parseFloat(cgpa)) > 0.001) {
            return NextResponse.json(
              {
                success: false,
                error: "Students cannot directly edit their CGPA. Please submit a CGPA Update Request with proof.",
              },
              { status: 403 }
            );
          }
        }
      } catch {
        // session parsing fallback
      }
    }

    // Check email uniqueness if email is changed
    if (email && email.trim() !== "") {
      const trimmedEmail = email.toLowerCase().trim();
      const existingUser = await prisma.user.findFirst({
        where: { email: trimmedEmail, NOT: { id: studentId } },
      });
      if (existingUser) {
        return NextResponse.json(
          { success: false, error: `Email ${trimmedEmail} is already registered to another user.` },
          { status: 400 }
        );
      }
    }

    if (name || email) {
      const userDataToUpdate: any = {};
      if (name) userDataToUpdate.name = name.trim();
      if (email && email.trim() !== "") userDataToUpdate.email = email.toLowerCase().trim();
      await prisma.user.update({
        where: { id: studentId },
        data: userDataToUpdate,
      });
    }

    const parseNumOrNull = (val: any) => {
      if (val === undefined) return undefined;
      if (val === null || val === "") return null;
      const num = parseFloat(val);
      return isNaN(num) ? null : num;
    };

    const parseIntOrNull = (val: any) => {
      if (val === undefined) return undefined;
      if (val === null || val === "") return null;
      const num = parseInt(val, 10);
      return isNaN(num) ? null : num;
    };

    const updatedProfile = await prisma.studentProfile.upsert({
      where: { userId: studentId },
      update: {
        rollNo: rollNo !== undefined ? rollNo : undefined,
        phone: phone !== undefined ? (phone ? String(phone).trim() : null) : undefined,
        branch: branch !== undefined ? branch : undefined,
        batch: batch !== undefined ? parseInt(batch) : undefined,
        gender: gender !== undefined ? gender : undefined,
        cgpa: cgpa !== undefined ? parseFloat(cgpa) : undefined,
        activeBacklogs: activeBacklogs !== undefined ? parseInt(activeBacklogs) : undefined,
        historyOfBacklogs: historyOfBacklogs !== undefined ? parseInt(historyOfBacklogs) : undefined,
        tenthPercentage: parseNumOrNull(tenthPercentage),
        tenthSchool: tenthSchool !== undefined ? (tenthSchool ? String(tenthSchool).trim() : null) : undefined,
        tenthBoard: tenthBoard !== undefined ? (tenthBoard ? String(tenthBoard).trim() : null) : undefined,
        tenthPassingYear: parseIntOrNull(tenthPassingYear),
        twelfthPercentage: parseNumOrNull(twelfthPercentage),
        twelfthCollege: twelfthCollege !== undefined ? (twelfthCollege ? String(twelfthCollege).trim() : null) : undefined,
        twelfthBoard: twelfthBoard !== undefined ? (twelfthBoard ? String(twelfthBoard).trim() : null) : undefined,
        twelfthPassingYear: parseIntOrNull(twelfthPassingYear),
        skills: skills !== undefined ? (Array.isArray(skills) ? skills : [skills]) : undefined,
        resumeName: resumeName !== undefined ? resumeName : undefined,
        resumeUrl: resumeUrl !== undefined ? resumeUrl : undefined,
        linkedInUrl: linkedInUrl !== undefined ? linkedInUrl : undefined,
        githubUrl: githubUrl !== undefined ? githubUrl : undefined,
        portfolioUrl: portfolioUrl !== undefined ? portfolioUrl : undefined,
        isPlaced: isPlaced !== undefined ? Boolean(isPlaced) : undefined,
        placedCompany: placedCompany !== undefined ? (placedCompany ? String(placedCompany).trim() : null) : undefined,
        placedPackageLpa: parseNumOrNull(placedPackageLpa),
      },
      create: {
        userId: studentId,
        rollNo: rollNo || "NOT_SET",
        phone: phone ? String(phone).trim() : null,
        branch: branch || "GENERAL",
        batch: batch ? parseInt(batch) : 2025,
        gender: gender || "Any",
        cgpa: cgpa ? parseFloat(cgpa) : 0.0,
        activeBacklogs: activeBacklogs ? parseInt(activeBacklogs) : 0,
        tenthPercentage: parseNumOrNull(tenthPercentage),
        tenthSchool: tenthSchool ? String(tenthSchool).trim() : null,
        tenthBoard: tenthBoard ? String(tenthBoard).trim() : null,
        tenthPassingYear: parseIntOrNull(tenthPassingYear),
        twelfthPercentage: parseNumOrNull(twelfthPercentage),
        twelfthCollege: twelfthCollege ? String(twelfthCollege).trim() : null,
        twelfthBoard: twelfthBoard ? String(twelfthBoard).trim() : null,
        twelfthPassingYear: parseIntOrNull(twelfthPassingYear),
        skills: skills ? (Array.isArray(skills) ? skills : [skills]) : [],
        resumeName,
        resumeUrl,
        linkedInUrl,
        githubUrl,
        portfolioUrl,
        isPlaced: isPlaced !== undefined ? Boolean(isPlaced) : false,
        placedCompany: placedCompany ? String(placedCompany).trim() : null,
        placedPackageLpa: parseNumOrNull(placedPackageLpa),
      },
    });

    const updatedUser = await prisma.user.findUnique({
      where: { id: studentId },
      select: { id: true, name: true, email: true, role: true },
    });

    return NextResponse.json({ success: true, profile: updatedProfile, user: updatedUser });
  } catch (error: any) {
    console.error("Update Student Profile Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

