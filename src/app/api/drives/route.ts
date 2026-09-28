import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";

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

// GET /api/drives?tenantId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const paramTenantId = searchParams.get("tenantId");
    const company = searchParams.get("company");
    const jobType = searchParams.get("jobType");
    const location = searchParams.get("location");
    const minCtc = searchParams.get("minCtc");
    const maxCtc = searchParams.get("maxCtc");
    const deadline = searchParams.get("deadline");
    const branch = searchParams.get("branch");
    const batch = searchParams.get("batch");
    const isDreamOffer = searchParams.get("isDreamOffer");

    const session = await getCallerSession();
    const whereClause: any = {};

    // Strict Multi-Tenant Campus Isolation Rule:
    // 1. Students and College Admins ONLY see drives belonging to their own university campus.
    // 2. Cross-tenant leakage is strictly blocked.
    // 3. Super Admins can view all drives or filter by paramTenantId.
    if (session?.role === "STUDENT" || session?.role === "COLLEGE_ADMIN") {
      let userTenantId = session.tenantId;
      let studentBatch: number | null = null;
      if (session.userId) {
        const u = await prisma.user.findUnique({
          where: { id: session.userId },
          select: { 
            tenantId: true,
            studentProfile: { select: { batch: true } }
          },
        });
        userTenantId = u?.tenantId || userTenantId;
        studentBatch = u?.studentProfile?.batch || null;
      }

      if (userTenantId) {
        whereClause.tenantId = userTenantId;
      } else {
        whereClause.tenantId = "__NO_TENANT_ACCESS__"; // Safeguard against null tenantId
      }

      if (session.role === "STUDENT") {
        // Students only see PUBLISHED or ONGOING drives
        whereClause.status = { in: ["PUBLISHED", "ONGOING"] };

        // Strict Batch Isolation Guarantee:
        // If a drive is targeted to specific batch(es) (e.g., 2027),
        // only students of that batch will see the drive.
        if (studentBatch) {
          whereClause.OR = [
            { eligibleBatches: { isEmpty: true } },
            { eligibleBatches: { has: studentBatch } },
          ];
        }
      }
    } else if (paramTenantId && paramTenantId !== "ALL") {
      whereClause.tenantId = paramTenantId;
    }

    if (company && company !== "ALL") {
      whereClause.companyName = { contains: company, mode: "insensitive" };
    }
    if (location && location !== "ALL") {
      whereClause.location = { contains: location, mode: "insensitive" };
    }
    if (jobType && jobType !== "ALL") {
      if (jobType === "DREAM") {
        whereClause.isDreamOffer = true;
      } else {
        whereClause.offerTypes = { has: jobType };
      }
    }
    if (isDreamOffer === "true") whereClause.isDreamOffer = true;
    if (isDreamOffer === "false") whereClause.isDreamOffer = false;

    if (minCtc || maxCtc) {
      whereClause.ctcLpa = {};
      if (minCtc) whereClause.ctcLpa.gte = parseFloat(minCtc);
      if (maxCtc) whereClause.ctcLpa.lte = parseFloat(maxCtc);
    }
    if (deadline === "active") {
      whereClause.deadline = { gte: new Date() };
    } else if (deadline === "expired") {
      whereClause.deadline = { lt: new Date() };
    }
    if (branch && branch !== "ALL") {
      whereClause.eligibleBranches = { has: branch };
    }
    if (batch && batch !== "ALL") {
      whereClause.eligibleBatches = { has: parseInt(batch, 10) };
    }

    const drives = await prisma.drive.findMany({
      where: whereClause,
      include: {
        rounds: { orderBy: { roundNumber: "asc" } },
        company: true,
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: drives });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/drives - Create a new placement drive
export async function POST(request: Request) {
  try {
    const session = await getCallerSession();
    if (session?.role === "STUDENT") {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Students are not permitted to create placement drives." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      tenantId,
      companyName,
      companyLogo,
      companyWebsite,
      roleTitle,
      jobDescription,
      location,
      attachmentUrl,
      attachmentName,
      ctcLpa,
      stipendPerMonth,
      isCtcConfidential,
      offerTypes,
      sector,
      isDreamOffer,
      eligibleBranches,
      minCgpa,
      maxBacklogs,
      eligibleBatches,
      genderPreference,
      customCriteria,
      deadline,
      rounds,
    } = body;

    let effectiveTenantId = tenantId;
    // For College Admins, strictly lock drive creation to their own campus
    if (session?.role === "COLLEGE_ADMIN" && session.tenantId) {
      effectiveTenantId = session.tenantId;
    }

    if (!effectiveTenantId) {
      const defaultTenant = await prisma.tenant.findFirst();
      effectiveTenantId = defaultTenant?.id;
    }
    if (!effectiveTenantId) {
      return NextResponse.json({ success: false, error: "No college tenant found to attach drive to." }, { status: 400 });
    }

    if (!companyName || !companyName.trim()) {
      return NextResponse.json(
        { success: false, error: "Company name is required." },
        { status: 400 }
      );
    }

    // Require company to be pre-registered in the campus Companies directory
    const companyRecord = await prisma.company.findFirst({
      where: {
        tenantId: effectiveTenantId,
        OR: [
          { name: { equals: companyName.trim(), mode: "insensitive" } },
          ...(body.companyId ? [{ id: body.companyId }] : []),
        ],
      },
    });

    if (!companyRecord) {
      return NextResponse.json(
        {
          success: false,
          error: `Company '${companyName.trim()}' is not registered in the Companies Directory. You must register the company under the Companies tab first before posting a drive.`,
          requiresRegistration: true,
          unregisteredCompanyName: companyName.trim(),
        },
        { status: 400 }
      );
    }

    let parsedDeadline = new Date(deadline);
    if (isNaN(parsedDeadline.getTime())) {
      parsedDeadline = new Date();
      parsedDeadline.setDate(parsedDeadline.getDate() + 14);
      parsedDeadline.setHours(23, 59, 59, 999);
    }

    const drive = await prisma.drive.create({
      data: {
        tenantId: effectiveTenantId,
        companyId: companyRecord.id,
        companyName,
        companyLogo: companyLogo || companyRecord.logoUrl,
        companyWebsite: companyWebsite || companyRecord.website,
        roleTitle,
        jobDescription,
        location,
        attachmentUrl: attachmentUrl || null,
        attachmentName: attachmentName || null,
        ctcLpa: ctcLpa ? parseFloat(ctcLpa) : null,
        stipendPerMonth: stipendPerMonth ? parseInt(stipendPerMonth) : null,
        isCtcConfidential: Boolean(isCtcConfidential),
        offerTypes: offerTypes || ["FULL_TIME"],
        sector: sector || "IT_PRODUCT",
        isDreamOffer: Boolean(isDreamOffer),
        eligibleBranches: eligibleBranches || [],
        minCgpa: minCgpa ? parseFloat(minCgpa) : 0,
        maxBacklogs: maxBacklogs ? parseInt(maxBacklogs) : 0,
        eligibleBatches: eligibleBatches || [2025],
        genderPreference,
        customCriteria,
        deadline: parsedDeadline,
        status: "PUBLISHED",
        rounds: rounds && rounds.length > 0 ? {
          create: rounds.map((r: any, idx: number) => ({
            roundNumber: idx + 1,
            name: r.name,
            mode: r.mode || "ONLINE",
            venue: r.venue,
            date: r.date ? new Date(r.date) : null,
          })),
        } : undefined,
      },
      include: { rounds: true, company: true },
    });

    // Notify eligible students in background without delaying response
    (async () => {
      try {
        const activeStudents = await prisma.user.findMany({
          where: {
            tenantId: effectiveTenantId,
            role: "STUDENT",
            status: "ACTIVE",
          },
          include: { studentProfile: true },
        });

        const { evaluateEligibility } = await import("@/lib/eligibility");
        const { sendEmail } = await import("@/lib/email");
        const deadlineFormatted = new Date(drive.deadline).toLocaleString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });

        for (const st of activeStudents) {
          if (!st.studentProfile) continue;
          const evaluation = evaluateEligibility(
            {
              ...st.studentProfile,
              name: st.name,
              email: st.email,
            },
            drive
          );

          if (evaluation.isEligible) {
            await sendEmail({
              to: st.email,
              userId: st.id,
              tenantId: effectiveTenantId,
              subject: `New Job Opportunity: ${drive.companyName} (${drive.roleTitle}) - Apply Now!`,
              text: `Hello ${st.name},\n\nA new placement opportunity matching your profile has been announced!\n\nCompany: ${drive.companyName}\nRole: ${drive.roleTitle}\nPackage: ₹${drive.ctcLpa || "Competitive"} LPA\nLocation: ${drive.location}\nDeadline: ${deadlineFormatted}\n\nReview the detailed hiring rounds and apply directly from your portal: ${process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com"}/student/drives`,
              notificationType: "DRIVE",
            });
          }
        }
      } catch (notifyErr) {
        console.error("Background student notification error:", notifyErr);
      }
    })();

    return NextResponse.json({ success: true, data: drive }, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create drive:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/drives - Update drive details
export async function PATCH(request: Request) {
  try {
    const session = await getCallerSession();
    const body = await request.json();
    const { id, rounds, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Drive ID is required" }, { status: 400 });
    }

    const existingDrive = await prisma.drive.findUnique({
      where: { id },
      include: { rounds: true },
    });
    if (!existingDrive) {
      return NextResponse.json({ success: false, error: "Drive not found" }, { status: 404 });
    }

    if (session?.role === "COLLEGE_ADMIN" && session.tenantId && existingDrive.tenantId !== session.tenantId) {
      return NextResponse.json({ success: false, error: "Unauthorized: You can only edit drives for your own campus." }, { status: 403 });
    }

    // Validate company is registered if company name changed
    if (updates.companyName && updates.companyName !== existingDrive.companyName) {
      const companyRecord = await prisma.company.findFirst({
        where: {
          tenantId: existingDrive.tenantId,
          OR: [
            { name: { equals: updates.companyName.trim(), mode: "insensitive" } },
            ...(updates.companyId ? [{ id: updates.companyId }] : []),
          ],
        },
      });
      if (!companyRecord) {
        return NextResponse.json(
          {
            success: false,
            error: `Company '${updates.companyName.trim()}' is not registered in the Companies Directory. Please register this company first under the Companies tab.`,
            requiresRegistration: true,
          },
          { status: 400 }
        );
      }
      updates.companyId = companyRecord.id;
    }

    const updatedDrive = await prisma.drive.update({
      where: { id },
      data: {
        companyName: updates.companyName !== undefined ? updates.companyName : undefined,
        companyLogo: updates.companyLogo !== undefined ? updates.companyLogo : undefined,
        companyWebsite: updates.companyWebsite !== undefined ? updates.companyWebsite : undefined,
        companyId: updates.companyId !== undefined ? updates.companyId : undefined,
        roleTitle: updates.roleTitle !== undefined ? updates.roleTitle : undefined,
        jobDescription: updates.jobDescription !== undefined ? updates.jobDescription : undefined,
        location: updates.location !== undefined ? updates.location : undefined,
        ctcLpa: updates.ctcLpa !== undefined ? (updates.ctcLpa ? parseFloat(updates.ctcLpa) : null) : undefined,
        stipendPerMonth: updates.stipendPerMonth !== undefined ? (updates.stipendPerMonth ? parseInt(updates.stipendPerMonth) : null) : undefined,
        isCtcConfidential: updates.isCtcConfidential !== undefined ? Boolean(updates.isCtcConfidential) : undefined,
        offerTypes: updates.offerTypes !== undefined ? updates.offerTypes : undefined,
        sector: updates.sector !== undefined ? updates.sector : undefined,
        isDreamOffer: updates.isDreamOffer !== undefined ? Boolean(updates.isDreamOffer) : undefined,
        minCgpa: updates.minCgpa !== undefined ? parseFloat(updates.minCgpa) : undefined,
        maxBacklogs: updates.maxBacklogs !== undefined ? parseInt(updates.maxBacklogs) : undefined,
        eligibleBranches: updates.eligibleBranches !== undefined ? updates.eligibleBranches : undefined,
        eligibleBatches: updates.eligibleBatches !== undefined ? updates.eligibleBatches : undefined,
        genderPreference: updates.genderPreference !== undefined ? updates.genderPreference : undefined,
        customCriteria: updates.customCriteria !== undefined ? updates.customCriteria : undefined,
        attachmentUrl: updates.attachmentUrl !== undefined ? updates.attachmentUrl : undefined,
        attachmentName: updates.attachmentName !== undefined ? updates.attachmentName : undefined,
        status: updates.status !== undefined ? updates.status : undefined,
        deadline: updates.deadline ? new Date(updates.deadline) : undefined,
        driveDate: updates.driveDate ? new Date(updates.driveDate) : undefined,
      },
      include: { rounds: true, company: true },
    });

    // Sync hiring rounds if rounds array provided
    if (rounds && Array.isArray(rounds)) {
      await prisma.driveRound.deleteMany({ where: { driveId: id } });
      if (rounds.length > 0) {
        await prisma.driveRound.createMany({
          data: rounds.map((r: any, idx: number) => ({
            driveId: id,
            roundNumber: idx + 1,
            name: r.name || `Round ${idx + 1}`,
            mode: r.mode || "ONLINE",
            venue: r.venue || null,
            date: r.date ? new Date(r.date) : null,
            description: r.description || null,
          })),
        });
      }
    }

    const freshDrive = await prisma.drive.findUnique({
      where: { id },
      include: {
        rounds: { orderBy: { roundNumber: "asc" } },
        company: true,
        _count: { select: { applications: true } },
      },
    });

    return NextResponse.json({ success: true, data: freshDrive, message: "Drive updated successfully!" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/drives?id=... - Delete drive and cascading applications/rounds
export async function DELETE(request: Request) {
  try {
    const session = await getCallerSession();
    const { searchParams } = new URL(request.url);
    let id = searchParams.get("id");

    if (!id) {
      try {
        const body = await request.json();
        id = body.id;
      } catch {
        // no body
      }
    }

    if (!id) {
      return NextResponse.json({ success: false, error: "Drive ID is required" }, { status: 400 });
    }

    const existingDrive = await prisma.drive.findUnique({ where: { id } });
    if (!existingDrive) {
      return NextResponse.json({ success: false, error: "Drive not found" }, { status: 404 });
    }

    if (session?.role === "COLLEGE_ADMIN" && session.tenantId && existingDrive.tenantId !== session.tenantId) {
      return NextResponse.json({ success: false, error: "Unauthorized: You can only delete drives for your own campus." }, { status: 403 });
    }

    await prisma.application.deleteMany({ where: { driveId: id } });
    await prisma.driveRound.deleteMany({ where: { driveId: id } });
    await prisma.drive.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Drive deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

