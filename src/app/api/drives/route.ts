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
