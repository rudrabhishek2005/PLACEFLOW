import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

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

export async function POST(request: Request) {
  try {
    const session = await getCallerSession();
    if (session?.role !== "SUPER_ADMIN" && session?.role !== "COLLEGE_ADMIN") {
      return NextResponse.json({ success: false, error: "Unauthorized access" }, { status: 403 });
    }

    const body = await request.json();
    const { driveId, studentIds, selections, defaultCtcLpa, defaultRoleTitle } = body;

    if (!driveId) {
      return NextResponse.json({ success: false, error: "driveId is required" }, { status: 400 });
    }

    const drive = await prisma.drive.findUnique({
      where: { id: driveId },
      include: { tenant: true },
    });

    if (!drive) {
      return NextResponse.json({ success: false, error: "Drive not found" }, { status: 404 });
    }

    // Check college admin tenant match
    if (session.role === "COLLEGE_ADMIN" && session.tenantId && drive.tenantId !== session.tenantId) {
      return NextResponse.json({ success: false, error: "Unauthorized access to this drive" }, { status: 403 });
    }

    // Normalize incoming targets into an array of { studentId?: string, rollNo?: string, ctcLpa?: number | null, roleTitle?: string }
    const targets: Array<{ studentId?: string; rollNo?: string; ctcLpa?: number | null; roleTitle?: string }> = [];

    if (Array.isArray(selections) && selections.length > 0) {
      selections.forEach((s) => {
        if (s.studentId || s.rollNo) {
          targets.push({
            studentId: s.studentId,
            rollNo: s.rollNo ? String(s.rollNo).trim().toUpperCase() : undefined,
            ctcLpa: s.ctcLpa !== undefined ? Number(s.ctcLpa) : (defaultCtcLpa !== undefined ? Number(defaultCtcLpa) : (drive.ctcLpa ?? null)),
            roleTitle: s.roleTitle || defaultRoleTitle || drive.roleTitle,
          });
        }
      });
    } else if (Array.isArray(studentIds) && studentIds.length > 0) {
      studentIds.forEach((id) => {
        if (id) {
          targets.push({
            studentId: id,
            ctcLpa: defaultCtcLpa !== undefined ? Number(defaultCtcLpa) : (drive.ctcLpa ?? null),
            roleTitle: defaultRoleTitle || drive.roleTitle,
          });
        }
      });
    }

    if (targets.length === 0) {
      return NextResponse.json({ success: false, error: "No students or selections provided" }, { status: 400 });
    }

    // Collect all candidate students
    let successfulCount = 0;
    const unmatchedRolls: string[] = [];

    for (const target of targets) {
      let student = null;

      if (target.studentId) {
        student = await prisma.user.findUnique({
          where: { id: target.studentId },
          include: { studentProfile: true },
        });
      } else if (target.rollNo) {
        // Find by roll number in tenant
        student = await prisma.user.findFirst({
          where: {
            role: "STUDENT",
            tenantId: drive.tenantId,
            studentProfile: {
              rollNo: {
                equals: target.rollNo,
                mode: "insensitive",
              },
            },
          },
          include: { studentProfile: true },
        });
      }

      if (!student) {
        if (target.rollNo) unmatchedRolls.push(target.rollNo);
        continue;
      }

      const effectiveCtc = target.ctcLpa !== undefined ? target.ctcLpa : drive.ctcLpa;
      const effectiveRole = target.roleTitle || drive.roleTitle;

      // Upsert application to status: SELECTED, currentRound: 5
      await prisma.application.upsert({
        where: {
          driveId_studentId: {
            driveId: drive.id,
            studentId: student.id,
          },
        },
        create: {
          driveId: drive.id,
          studentId: student.id,
          status: "SELECTED",
          currentRound: 5,
          notes: `Selected via Company Bulk Offer Desk: ₹${effectiveCtc} LPA`,
        },
        update: {
          status: "SELECTED",
          currentRound: 5,
          notes: `Selected via Company Bulk Offer Desk: ₹${effectiveCtc} LPA`,
        },
      });

      // Update student profile as placed in PostgreSQL
      await prisma.studentProfile.updateMany({
        where: { userId: student.id },
        data: {
          isPlaced: true,
          placedCompany: drive.companyName,
          placedPackageLpa: effectiveCtc || undefined,
        },
      });

      // Create celebratory notification in database
      await prisma.notification.create({
        data: {
          userId: student.id,
          tenantId: drive.tenantId,
          title: `🎉 Congratulations! Selected at ${drive.companyName}`,
          message: `You have been selected for the role of ${effectiveRole} at ₹${effectiveCtc || "Competitive"} LPA!`,
          type: "SUCCESS",
          link: "/student/applications",
        },
      }).catch(() => null);

      // Dispatch congratulations email
      sendEmail({
        to: student.email,
        userId: student.id,
        tenantId: drive.tenantId,
        subject: `Offer Received: Selected at ${drive.companyName}!`,
        text: `Congratulations ${student.name}!\n\nYou have been selected for the position of ${effectiveRole} at ${drive.companyName}!\n\nOffered Package: ₹${effectiveCtc || "Competitive"} LPA\n\nPlease check your PlaceFlow dashboard to review your offer status and next onboarding steps.\n\nBest regards,\nTraining & Placement Cell`,
        notificationType: "SUCCESS",
      }).catch(() => null);

      successfulCount++;
    }

    return NextResponse.json({
      success: true,
      count: successfulCount,
      unmatchedRolls,
      message: `Successfully marked ${successfulCount} candidate(s) as Selected/Placed for ${drive.companyName} with ₹${defaultCtcLpa || drive.ctcLpa} LPA.`,
    });
  } catch (error: any) {
    console.error("Bulk select offer error:", error);
    return NextResponse.json({ success: false, error: error.message || "Failed to process bulk selection" }, { status: 500 });
  }
}
