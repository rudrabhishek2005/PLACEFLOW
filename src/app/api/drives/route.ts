import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/drives?tenantId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId");
    const company = searchParams.get("company");
    const jobType = searchParams.get("jobType");
    const location = searchParams.get("location");
    const minCtc = searchParams.get("minCtc");
    const maxCtc = searchParams.get("maxCtc");
    const deadline = searchParams.get("deadline");
    const branch = searchParams.get("branch");
    const batch = searchParams.get("batch");
    const isDreamOffer = searchParams.get("isDreamOffer");

    const whereClause: any = {};
    if (tenantId) whereClause.tenantId = tenantId;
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
    if (!effectiveTenantId) {
      const defaultTenant = await prisma.tenant.findFirst();
      effectiveTenantId = defaultTenant?.id;
    }
    if (!effectiveTenantId) {
      return NextResponse.json({ success: false, error: "No college tenant found to attach drive to." }, { status: 400 });
    }

    // Auto-sync company to campus directory (Feature 4)
    let companyRecord = await prisma.company.findFirst({
      where: {
        tenantId: effectiveTenantId,
        name: { equals: companyName.trim(), mode: "insensitive" },
      },
    });

    if (!companyRecord) {
      companyRecord = await prisma.company.create({
        data: {
          tenantId: effectiveTenantId,
          name: companyName.trim(),
          logoUrl: companyLogo || null,
          website: companyWebsite || null,
          sector: sector || "IT_PRODUCT",
          location: location || null,
        },
      });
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
    const body = await request.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Drive ID is required" }, { status: 400 });
    }

    const drive = await prisma.drive.update({
      where: { id },
      data: {
        companyName: updates.companyName || undefined,
        roleTitle: updates.roleTitle || undefined,
        jobDescription: updates.jobDescription || undefined,
        location: updates.location || undefined,
        ctcLpa: updates.ctcLpa !== undefined ? parseFloat(updates.ctcLpa) : undefined,
        stipendPerMonth: updates.stipendPerMonth !== undefined ? parseInt(updates.stipendPerMonth) : undefined,
        minCgpa: updates.minCgpa !== undefined ? parseFloat(updates.minCgpa) : undefined,
        maxBacklogs: updates.maxBacklogs !== undefined ? parseInt(updates.maxBacklogs) : undefined,
        eligibleBranches: updates.eligibleBranches || undefined,
        status: updates.status || undefined,
        deadline: updates.deadline ? new Date(updates.deadline) : undefined,
      },
      include: { rounds: true },
    });

    return NextResponse.json({ success: true, data: drive });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/drives?id=... - Delete drive and cascading applications/rounds
export async function DELETE(request: Request) {
  try {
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

    await prisma.application.deleteMany({ where: { driveId: id } });
    await prisma.driveRound.deleteMany({ where: { driveId: id } });
    await prisma.drive.delete({ where: { id } });

    return NextResponse.json({ success: true, message: "Drive deleted successfully" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

