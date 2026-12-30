import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES, getCallerSession } from "@/lib/auth-cookies";
import { syncDriveNotice } from "@/app/api/notices/route";
import { syncDriveCalendarEvents } from "@/app/api/calendar/route";

export const dynamic = "force-dynamic";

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

    const session = await getCallerSession(request);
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

    return NextResponse.json(
      { success: true, data: drives },
      { headers: { "Cache-Control": "private, max-age=10, stale-while-revalidate=30" } }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/drives - Create a new placement drive
export async function POST(request: Request) {
  try {
    const session = await getCallerSession(request);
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
      workMode,
      modeOfVisit,
      externalLink,
      attachmentUrl,
      attachmentName,
      ctcLpa,
      ctcRange,
      stipendPerMonth,
      stipendRange,
      isCtcConfidential,
      pptDate,
      pptTime,
      pptMode,
      pptVenue,
      pptMeetingLink,
      offerTypes,
      sector,
      isDreamOffer,
      eligibleBranches,
      minCgpa,
      maxBacklogs,
      eligibleBatches,
      genderPreference,
      customCriteria,
      customQuestions,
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

    let parsedCtcLpa: number | null = null;
    let parsedCtcRange: string | null = ctcRange?.trim() || null;

    if (typeof ctcLpa === "string" && ctcLpa.includes("-")) {
      parsedCtcRange = parsedCtcRange || `${ctcLpa.replace(/lpa/gi, "").trim()} LPA`;
      const parts = ctcLpa.split("-").map((p) => parseFloat(p.replace(/[^0-9.]/g, "")));
      parsedCtcLpa = parts[1] || parts[0] || null;
    } else if (ctcLpa) {
      parsedCtcLpa = parseFloat(ctcLpa);
    }

    if (!parsedCtcRange && parsedCtcLpa) {
      parsedCtcRange = `${parsedCtcLpa} LPA`;
    }

    let parsedStipendPerMonth: number | null = stipendPerMonth ? parseInt(stipendPerMonth) : null;
    let parsedStipendRange: string | null = stipendRange?.trim() || null;
    if (parsedStipendRange && !parsedStipendPerMonth) {
      const parts = parsedStipendRange
        .replace(/,/g, "")
        .split("-")
        .map((p: string) => parseInt(p.replace(/[^0-9]/g, "")))
        .filter((n: number) => !isNaN(n) && n > 0);
      if (parts.length > 0) parsedStipendPerMonth = parts[parts.length - 1];
    } else if (!parsedStipendRange && parsedStipendPerMonth) {
      parsedStipendRange = `₹${parsedStipendPerMonth.toLocaleString()}/mo`;
    }

    const drive = await prisma.drive.create({
      data: {
        tenantId: effectiveTenantId,
        companyId: companyRecord.id,
        companyName,
        companyLogo: companyLogo?.trim() || companyRecord.logoUrl || null,
        companyWebsite: companyWebsite?.trim() || companyRecord.website || null,
        roleTitle,
        jobDescription,
        location,
        workMode: workMode || "ON_SITE",
        modeOfVisit: modeOfVisit || "ON_CAMPUS",
        externalLink: externalLink?.trim() || null,
        attachmentUrl: attachmentUrl || null,
        attachmentName: attachmentName || null,
        ctcLpa: parsedCtcLpa,
        ctcRange: parsedCtcRange,
        stipendPerMonth: parsedStipendPerMonth,
        stipendRange: parsedStipendRange,
        isCtcConfidential: Boolean(isCtcConfidential),
        pptDate: pptDate ? new Date(pptDate) : null,
        pptTime: pptTime || null,
        pptMode: (pptMode as any) || "ONLINE",
        pptVenue: pptVenue || null,
        pptMeetingLink: pptMeetingLink || null,
        offerTypes: offerTypes || ["FULL_TIME"],
        sector: sector || "IT_PRODUCT",
        isDreamOffer: Boolean(isDreamOffer),
        eligibleBranches: eligibleBranches || [],
        minCgpa: minCgpa ? parseFloat(minCgpa) : 0,
        maxBacklogs: maxBacklogs ? parseInt(maxBacklogs) : 0,
        eligibleBatches: eligibleBatches || [2025],
        genderPreference: genderPreference || "Any",
        customCriteria,
        customQuestions: Array.isArray(customQuestions) ? customQuestions : undefined,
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

    // Sync notice & calendar events immediately
    try {
      syncDriveNotice(drive);
      syncDriveCalendarEvents(drive);
    } catch (syncErr) {
      console.error("Notice/Calendar sync error:", syncErr);
    }

    // 1. Immediately create in-app notifications in PostgreSQL for all active campus students
    try {
      const activeStudents = await prisma.user.findMany({
        where: {
          tenantId: effectiveTenantId,
          role: "STUDENT",
          status: "ACTIVE",
        },
        select: { id: true, email: true, name: true, studentProfile: true },
      });

      const deadlineFormatted = new Date(drive.deadline).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      if (activeStudents.length > 0) {
        await prisma.notification.createMany({
          data: activeStudents.map((st) => ({
            userId: st.id,
            tenantId: effectiveTenantId,
            title: `🏢 New Placement Drive: ${drive.companyName} (${drive.roleTitle})`,
            message: `₹${drive.ctcLpa || "Competitive"} LPA · ${drive.location || "On-Campus"} · Deadline: ${deadlineFormatted}. Submit your application before registrations close!`,
            type: "DRIVE",
            link: `/student/drives?driveId=${drive.id}`,
          })),
        });
      }

      // Also create confirmation notification for the current admin/TPO
      if (session?.userId) {
        await prisma.notification.create({
          data: {
            userId: session.userId,
            tenantId: effectiveTenantId,
            title: `Placement Drive Published: ${drive.companyName}`,
            message: `Drive for ${drive.companyName} (${drive.roleTitle}) is now active. ${activeStudents.length} student(s) were notified.`,
            type: "SUCCESS",
            link: `/admin/drives?driveId=${drive.id}`,
          },
        });
      }

      // 2. Dispatch rich HTML emails asynchronously in background without blocking response
      (async () => {
        try {
          const { evaluateEligibility } = await import("@/lib/eligibility");
          const { sendEmail } = await import("@/lib/email");
          const portalUrl = process.env.NEXTAUTH_URL || "https://placeflow-a889.onrender.com";
          const driveUrl = `${portalUrl}/student/drives`;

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

            const isEligibleBatch =
              !drive.eligibleBatches ||
              drive.eligibleBatches.length === 0 ||
              drive.eligibleBatches.includes(st.studentProfile.batch);

            if (isEligibleBatch) {
              const subject = `🏢 New Campus Placement Drive: ${drive.companyName} (${drive.roleTitle})`;
              const text = `Hello ${st.name},\n\nA new campus placement drive has been posted!\n\n• Company: ${drive.companyName}\n• Role: ${drive.roleTitle}\n• CTC Package: ₹${drive.ctcLpa || "Competitive"} LPA\n• Location: ${drive.location || "Pan India / Flexible"}\n• Minimum CGPA: ${drive.minCgpa || 0.0}\n• Deadline: ${deadlineFormatted}\n• Status: ${evaluation.isEligible ? "You are ELIGIBLE to apply!" : "Profile criteria check required"}\n\nApply directly from your student portal:\n${driveUrl}\n\nBest of luck with your applications!\nPlacement & Training Cell`;

              const html = `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #ffffff; border-radius: 16px; border: 1px solid #e2e8f0;">
                  <div style="text-align: center; margin-bottom: 24px;">
                    <div style="display: inline-block; background: #4f46e5; color: #ffffff; padding: 6px 14px; border-radius: 20px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
                      New Placement Drive
                    </div>
                    <h1 style="color: #0f172a; font-size: 22px; font-weight: 800; margin: 16px 0 6px 0;">
                      ${drive.companyName} is Hiring!
                    </h1>
                    <p style="color: #64748b; font-size: 14px; margin: 0;">
                      Role: <strong style="color: #0f172a;">${drive.roleTitle}</strong>
                    </p>
                  </div>

                  <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 20px;">
                    <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                      <tr>
                        <td style="padding: 6px 0; color: #64748b;">💰 Annual CTC Package:</td>
                        <td style="padding: 6px 0; font-weight: 700; color: #059669; text-align: right;">₹${drive.ctcLpa || "Competitive"} LPA</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b;">📍 Location:</td>
                        <td style="padding: 6px 0; font-weight: 600; color: #0f172a; text-align: right;">${drive.location || "Pan India"}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b;">🎓 Minimum CGPA:</td>
                        <td style="padding: 6px 0; font-weight: 600; color: #0f172a; text-align: right;">${drive.minCgpa || 0.0}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b;">⏰ Application Deadline:</td>
                        <td style="padding: 6px 0; font-weight: 700; color: #e11d48; text-align: right;">${deadlineFormatted}</td>
                      </tr>
                      <tr>
                        <td style="padding: 6px 0; color: #64748b;">🎯 Your Eligibility:</td>
                        <td style="padding: 6px 0; font-weight: 700; color: ${evaluation.isEligible ? "#059669" : "#d97706"}; text-align: right;">
                          ${evaluation.isEligible ? "✅ Eligible to Apply" : "⚠️ Review Criteria in Portal"}
                        </td>
                      </tr>
                    </table>
                  </div>

                  <div style="text-align: center; margin: 28px 0 16px 0;">
                    <a href="${driveUrl}" style="background: #4f46e5; color: #ffffff; padding: 12px 28px; border-radius: 10px; font-weight: 700; text-decoration: none; display: inline-block; font-size: 14px; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.25);">
                      View Drive & Apply Now →
                    </a>
                  </div>

                  <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0 16px 0;" />
                  <p style="color: #94a3b8; font-size: 11px; text-align: center; margin: 0;">
                    Sent via PlaceFlow Campus Recruitment Engine.
                  </p>
                </div>
              `;

              sendEmail({
                to: st.email,
                userId: st.id,
                tenantId: effectiveTenantId,
                subject,
                text,
                html,
                link: "/student/drives",
                notificationType: "DRIVE",
              }).catch(() => null);
            }
          }
        } catch (notifyErr) {
          console.error("Background student email delivery error:", notifyErr);
        }
      })();
    } catch (notifErr) {
      console.error("Failed to create drive notifications:", notifErr);
    }

    return NextResponse.json({ success: true, data: drive }, { status: 201 });
  } catch (error: any) {
    console.error("Failed to create drive:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/drives - Update drive details
export async function PATCH(request: Request) {
  try {
    const session = await getCallerSession(request);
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

    let parsedCtcLpa = updates.ctcLpa !== undefined ? (updates.ctcLpa ? parseFloat(updates.ctcLpa) : null) : undefined;
    let parsedCtcRange = updates.ctcRange !== undefined ? (updates.ctcRange?.trim() || null) : undefined;

    if (typeof updates.ctcLpa === "string" && updates.ctcLpa.includes("-")) {
      parsedCtcRange = parsedCtcRange || `${updates.ctcLpa.replace(/lpa/gi, "").trim()} LPA`;
      const parts = updates.ctcLpa.split("-").map((p: string) => parseFloat(p.replace(/[^0-9.]/g, "")));
      parsedCtcLpa = parts[1] || parts[0] || null;
    } else if (parsedCtcLpa && !parsedCtcRange && updates.ctcLpa !== undefined) {
      parsedCtcRange = `${parsedCtcLpa} LPA`;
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
        workMode: updates.workMode !== undefined ? updates.workMode : undefined,
        modeOfVisit: updates.modeOfVisit !== undefined ? updates.modeOfVisit : undefined,
        externalLink: updates.externalLink !== undefined ? (updates.externalLink?.trim() || null) : undefined,
        ctcLpa: parsedCtcLpa,
        ctcRange: parsedCtcRange,
        stipendPerMonth: updates.stipendPerMonth !== undefined ? (updates.stipendPerMonth ? parseInt(updates.stipendPerMonth) : null) : undefined,
        stipendRange: updates.stipendRange !== undefined ? (updates.stipendRange?.trim() || null) : undefined,
        isCtcConfidential: updates.isCtcConfidential !== undefined ? Boolean(updates.isCtcConfidential) : undefined,
        pptDate: updates.pptDate !== undefined ? (updates.pptDate ? new Date(updates.pptDate) : null) : undefined,
        pptTime: updates.pptTime !== undefined ? updates.pptTime : undefined,
        pptMode: updates.pptMode !== undefined ? updates.pptMode : undefined,
        pptVenue: updates.pptVenue !== undefined ? updates.pptVenue : undefined,
        pptMeetingLink: updates.pptMeetingLink !== undefined ? updates.pptMeetingLink : undefined,
        offerTypes: updates.offerTypes !== undefined ? updates.offerTypes : undefined,
        sector: updates.sector !== undefined ? updates.sector : undefined,
        isDreamOffer: updates.isDreamOffer !== undefined ? Boolean(updates.isDreamOffer) : undefined,
        minCgpa: updates.minCgpa !== undefined ? parseFloat(updates.minCgpa) : undefined,
        maxBacklogs: updates.maxBacklogs !== undefined ? parseInt(updates.maxBacklogs) : undefined,
        eligibleBranches: updates.eligibleBranches !== undefined ? updates.eligibleBranches : undefined,
        eligibleBatches: updates.eligibleBatches !== undefined ? updates.eligibleBatches : undefined,
        genderPreference: updates.genderPreference !== undefined ? updates.genderPreference : undefined,
        customCriteria: updates.customCriteria !== undefined ? updates.customCriteria : undefined,
        customQuestions: updates.customQuestions !== undefined ? updates.customQuestions : undefined,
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

    // Sync notice & calendar events immediately
    if (freshDrive) {
      try {
        syncDriveNotice(freshDrive);
        syncDriveCalendarEvents(freshDrive);
      } catch (syncErr) {
        console.error("Notice/Calendar sync error on update:", syncErr);
      }
    }

    // Immediately create notifications for all campus students and the updating admin
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", tenantId: existingDrive.tenantId, status: "ACTIVE" },
        select: { id: true, email: true },
      });

      if (students.length > 0 && freshDrive) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: existingDrive.tenantId,
            title: `📢 Update: ${freshDrive.companyName} Drive Updated`,
            message: `Placement drive information/schedule for ${freshDrive.companyName} (${freshDrive.roleTitle || "Drive"}) was updated. Check the drives portal for latest details.`,
            type: "DRIVE",
            link: `/student/drives?driveId=${freshDrive.id}`,
          })),
        });
      }

      if (session?.userId && freshDrive) {
        await prisma.notification.create({
          data: {
            userId: session.userId,
            tenantId: existingDrive.tenantId,
            title: `Drive Updated: ${freshDrive.companyName}`,
            message: `Changes to ${freshDrive.companyName} (${freshDrive.roleTitle}) were saved and broadcasted to ${students.length} students.`,
            type: "INFO",
            link: `/admin/drives?driveId=${freshDrive.id}`,
          },
        });
      }
    } catch (err) {
      console.error("Notice update broadcast error:", err);
    }

    return NextResponse.json({ success: true, data: freshDrive, message: "Drive updated successfully!" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/drives?id=... - Delete drive and cascading applications/rounds
export async function DELETE(request: Request) {
  try {
    const session = await getCallerSession(request);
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

    const existingDrive = await prisma.drive.findUnique({
      where: { id },
      include: { applications: { select: { studentId: true } } },
    });
    if (!existingDrive) {
      return NextResponse.json({ success: false, error: "Drive not found" }, { status: 404 });
    }

    if (session?.role === "COLLEGE_ADMIN" && session.tenantId && existingDrive.tenantId !== session.tenantId) {
      return NextResponse.json({ success: false, error: "Unauthorized: You can only delete drives for your own campus." }, { status: 403 });
    }

    // Notify affected applicants and students
    try {
      const applicantStudentIds = existingDrive.applications.map((a) => a.studentId);
      if (applicantStudentIds.length > 0) {
        await prisma.notification.createMany({
          data: applicantStudentIds.map((studentId) => ({
            userId: studentId,
            tenantId: existingDrive.tenantId,
            title: `⚠️ Drive Cancelled: ${existingDrive.companyName}`,
            message: `The placement drive for ${existingDrive.companyName} (${existingDrive.roleTitle}) has been cancelled by the Placement Cell.`,
            type: "WARNING",
            link: "/student/applications",
          })),
        });
      }

      if (session?.userId) {
        await prisma.notification.create({
          data: {
            userId: session.userId,
            tenantId: existingDrive.tenantId,
            title: `Drive Deleted: ${existingDrive.companyName}`,
            message: `Placement drive for ${existingDrive.companyName} was removed. ${applicantStudentIds.length} applicant(s) were notified.`,
            type: "INFO",
          },
        });
      }
    } catch (notifErr) {
      console.error("Failed to create delete notifications:", notifErr);
    }

    await prisma.application.deleteMany({ where: { driveId: id } });
    await prisma.driveRound.deleteMany({ where: { driveId: id } });
    await prisma.drive.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Drive deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

