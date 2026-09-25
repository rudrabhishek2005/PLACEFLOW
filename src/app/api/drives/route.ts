import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/drives?tenantId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId");

    const whereClause: any = {};
    if (tenantId) whereClause.tenantId = tenantId;

    const drives = await prisma.drive.findMany({
      where: whereClause,
      include: {
        rounds: { orderBy: { roundNumber: "asc" } },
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

    const drive = await prisma.drive.create({
      data: {
        tenantId,
        companyName,
        companyLogo,
        companyWebsite,
        roleTitle,
        jobDescription,
        location,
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
        deadline: new Date(deadline),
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
      include: { rounds: true },
    });

    return NextResponse.json({ success: true, data: drive }, { status: 201 });
  } catch (error: any) {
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

