import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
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

// GET /api/enquiries
export async function GET(request: Request) {
  try {
    const session = await getCallerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const driveId = searchParams.get("driveId");
    const scope = searchParams.get("scope"); // "my", "faqs", "all"

    let effectiveTenantId = session.tenantId;
    if (!effectiveTenantId && session.userId) {
      const user = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { tenantId: true },
      });
      effectiveTenantId = user?.tenantId || null;
    }

    const whereClause: any = {};

    if (session.role === "STUDENT") {
      if (scope === "faqs") {
        // Public campus knowledgebase / FAQs
        whereClause.tenantId = effectiveTenantId;
        whereClause.isPublic = true;
        whereClause.status = "RESOLVED";
      } else {
        // Student's own questions by default
        whereClause.studentId = session.userId;
      }
    } else if (session.role === "COLLEGE_ADMIN") {
      if (effectiveTenantId) {
        whereClause.tenantId = effectiveTenantId;
      }
    } else if (session.role === "SUPER_ADMIN") {
      const paramTenant = searchParams.get("tenantId");
      if (paramTenant && paramTenant !== "ALL") {
        whereClause.tenantId = paramTenant;
      }
    }

    if (status && status !== "ALL") {
      whereClause.status = status;
    }
    if (category && category !== "ALL") {
      whereClause.category = category;
    }
    if (driveId) {
      whereClause.driveId = driveId;
    }

    const enquiries = await prisma.enquiry.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
            studentProfile: {
              select: {
                rollNo: true,
                branch: true,
                batch: true,
                cgpa: true,
                phone: true,
              },
            },
          },
        },
        drive: {
          select: {
            id: true,
            companyName: true,
            roleTitle: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: enquiries });
  } catch (error: any) {
    console.error("Failed to fetch enquiries:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/enquiries - Student submits an enquiry
export async function POST(request: Request) {
  try {
    const session = await getCallerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { subject, category = "GENERAL", question, priority = "NORMAL", driveId } = body;

    if (!subject || !subject.trim() || !question || !question.trim()) {
      return NextResponse.json(
        { success: false, error: "Subject and question details are required." },
        { status: 400 }
      );
    }

    let tenantId = session.tenantId;
    let studentName = "Student";
    let studentRoll = "N/A";
    let studentEmail = "";

    const studentUser = await prisma.user.findUnique({
      where: { id: session.userId },
      include: { studentProfile: true, tenant: true },
    });

    if (studentUser) {
      tenantId = studentUser.tenantId || tenantId;
      studentName = studentUser.name;
      studentEmail = studentUser.email;
      studentRoll = studentUser.studentProfile?.rollNo || "N/A";
    }

    if (!tenantId) {
      return NextResponse.json(
        { success: false, error: "Could not associate enquiry with a campus tenant." },
        { status: 400 }
      );
    }

    const enquiry = await prisma.enquiry.create({
      data: {
        tenantId,
        studentId: session.userId,
        subject: subject.trim(),
        category: category || "GENERAL",
        question: question.trim(),
        priority: priority || "NORMAL",
        driveId: driveId || null,
        status: "OPEN",
      },
      include: {
        student: {
          include: { studentProfile: true },
        },
        drive: true,
      },
    });

    // 1. Immediately create in-app notification for the student
    try {
      await prisma.notification.create({
        data: {
          userId: session.userId,
          tenantId,
          title: `Enquiry Registered: "${subject.trim()}"`,
          message: `Your query under [${category}] has been received. TPO Placement Cell will review and respond.`,
          type: "INFO",
          link: "/student/enquiries",
        },
      });
    } catch (notifErr) {
      console.error("Failed to insert student enquiry receipt notification:", notifErr);
    }

    // 2. Notify Campus Placement Officers (TPO) via In-app Notification & Email
    (async () => {
      try {
        const tpoAdmins = await prisma.user.findMany({
          where: {
            tenantId,
            role: "COLLEGE_ADMIN",
            status: "ACTIVE",
          },
        });

        for (const tpo of tpoAdmins) {
          try {
            await prisma.notification.create({
              data: {
                userId: tpo.id,
                tenantId,
                title: `💬 New Placement Enquiry: ${subject.trim()}`,
                message: `${studentName} (${studentRoll}) [${category}]: ${question.trim().slice(0, 150)}`,
                type: "INFO",
                link: "/admin/enquiries",
              },
            });
          } catch (notifErr) {
            console.error("Failed to insert enquiry in-app notification:", notifErr);
          }

          sendEmail({
            to: tpo.email,
            userId: tpo.id,
            tenantId,
            subject: `💬 New Student Placement Enquiry: ${subject.trim()}`,
            text: `Hello Placement Officer,\n\nA new enquiry has been submitted by student ${studentName} (Roll No: ${studentRoll}).\n\nSubject: ${subject.trim()}\nCategory: ${category}\nQuestion:\n"${question.trim()}"\n\nPlease log in to the TPO Command Center to reply: ${process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com"}/admin/enquiries`,
            notificationType: "INFO",
            link: "/admin/enquiries",
          }).catch((e) => console.error("TPO enquiry email error:", e));
        }
      } catch (notifyErr) {
        console.error("TPO enquiry notification failed:", notifyErr);
      }
    })();

    return NextResponse.json({ success: true, data: enquiry }, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create enquiry:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/enquiries - TPO Placement Officer answers an enquiry
export async function PATCH(request: Request) {
  try {
    const session = await getCallerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, answer, status = "RESOLVED", isPublic } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Enquiry ID is required" }, { status: 400 });
    }

    const existing = await prisma.enquiry.findUnique({
      where: { id },
      include: {
        student: true,
        tenant: true,
      },
    });

    if (!existing) {
      return NextResponse.json({ success: false, error: "Enquiry not found" }, { status: 404 });
    }

    // Security check: Only TPO of this tenant or Super Admin can answer
    if (session.role === "STUDENT") {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Students cannot answer enquiries." },
        { status: 403 }
      );
    }
    if (session.role === "COLLEGE_ADMIN" && session.tenantId && existing.tenantId !== session.tenantId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: You can only answer enquiries from your own campus." },
        { status: 403 }
      );
    }

    let tpoOfficerName = "Placement Officer";
    if (session.userId) {
      const officerUser = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { name: true },
      });
      tpoOfficerName = officerUser?.name || "Placement Officer";
    }

    const updated = await prisma.enquiry.update({
      where: { id },
      data: {
        answer: answer !== undefined ? answer.trim() : existing.answer,
        status: status || existing.status,
        answeredBy: tpoOfficerName,
        answeredAt: answer ? new Date() : existing.answeredAt,
        isPublic: isPublic !== undefined ? Boolean(isPublic) : existing.isPublic,
      },
      include: {
        student: {
          include: { studentProfile: true },
        },
        drive: true,
      },
    });

    // Notify student that their question has been answered
    if (answer && answer.trim()) {
      (async () => {
        try {
          try {
            await prisma.notification.create({
              data: {
                userId: existing.student.id,
                tenantId: existing.tenantId,
                title: `💬 Placement Response: ${existing.subject}`,
                message: `${tpoOfficerName} replied: "${answer.trim().slice(0, 150)}"`,
                type: "SUCCESS",
                link: "/student/enquiries",
              },
            });
          } catch (notifErr) {
            console.error("Failed to insert student reply notification:", notifErr);
          }

          sendEmail({
            to: existing.student.email,
            userId: existing.student.id,
            tenantId: existing.tenantId,
            subject: `💬 Placement Cell Response: ${existing.subject}`,
            text: `Hello ${existing.student.name},\n\nThe Campus Placement Officer (${tpoOfficerName}) has responded to your enquiry:\n\nYour Question: "${existing.question}"\n\nOfficial Answer:\n"${answer.trim()}"\n\nView this response anytime in your student portal: ${process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com"}/student/enquiries`,
            notificationType: "SUCCESS",
            link: "/student/enquiries",
          }).catch((e) => console.error("Student reply email error:", e));
        } catch (studentNotifyErr) {
          console.error("Student reply notification failed:", studentNotifyErr);
        }
      })();
    }

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Enquiry response submitted successfully!",
    });
  } catch (error: any) {
    console.error("Failed to update enquiry:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/enquiries - Delete an enquiry
export async function DELETE(request: Request) {
  try {
    const session = await getCallerSession();
    if (!session) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Enquiry ID is required" }, { status: 400 });
    }

    const existing = await prisma.enquiry.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, error: "Enquiry not found" }, { status: 404 });
    }

    // Only the student author or campus TPO / SuperAdmin can delete
    if (session.role === "STUDENT" && existing.studentId !== session.userId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }
    if (session.role === "COLLEGE_ADMIN" && session.tenantId && existing.tenantId !== session.tenantId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 403 });
    }

    await prisma.enquiry.delete({ where: { id } });
    return NextResponse.json({ success: true, message: "Enquiry deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
