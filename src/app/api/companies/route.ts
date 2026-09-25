import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

export const dynamic = "force-dynamic";

// GET /api/companies?tenantId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantIdParam = searchParams.get("tenantId");

    // Check session
    let sessionUser: any = null;
    try {
      const cookieStore = await cookies();
      const sessionCookie = cookieStore.get("placeflow_user");
      if (sessionCookie?.value) {
        sessionUser = JSON.parse(sessionCookie.value);
      }
    } catch {
      // outside request context or cookie error
    }

    let targetTenantId = tenantIdParam;
    if (sessionUser && sessionUser.role === "COLLEGE_ADMIN") {
      // Strictly enforce campus admin's own tenant
      targetTenantId = sessionUser.tenantId;
    }

    if (!targetTenantId) {
      // If superadmin without specific tenant, allow listing all
      if (sessionUser?.role === "SUPER_ADMIN") {
        const allCompanies = await prisma.company.findMany({
          include: {
            tenant: { select: { id: true, name: true, subdomain: true } },
            _count: { select: { drives: true } },
          },
          orderBy: { name: "asc" },
        });
        return NextResponse.json({ success: true, data: allCompanies });
      }
      return NextResponse.json(
        { success: false, error: "tenantId is required" },
        { status: 400 }
      );
    }

    // Scoped strictly per campus tenant to prevent cross-campus leakage
    const companies = await prisma.company.findMany({
      where: { tenantId: targetTenantId },
      include: {
        _count: { select: { drives: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ success: true, data: companies });
  } catch (error: any) {
    console.error("GET /api/companies error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch companies." },
      { status: 500 }
    );
  }
}

// POST /api/companies - Add a new company to a campus
export async function POST(request: Request) {
  try {
    let sessionUser: any = null;
    try {
      const cookieStore = await cookies();
      const sessionCookie = cookieStore.get("placeflow_user");
      if (sessionCookie?.value) {
        sessionUser = JSON.parse(sessionCookie.value);
      }
    } catch {
      // outside request context or cookie error
    }

    const body = await request.json();
    const {
      tenantId: requestedTenantId,
      name,
      logoUrl,
      website,
      sector,
      description,
      location,
      tier,
      lastYearHires,
      lastYearAvgCtc,
    } = body;

    // RBAC validation: Super Admin or Campus Admin
    let effectiveTenantId = requestedTenantId;
    if (sessionUser) {
      if (sessionUser.role === "STUDENT") {
        return NextResponse.json(
          { success: false, error: "Students are not permitted to add companies." },
          { status: 403 }
        );
      }
      if (sessionUser.role === "COLLEGE_ADMIN") {
        effectiveTenantId = sessionUser.tenantId;
      }
    }

    if (!effectiveTenantId) {
      return NextResponse.json(
        { success: false, error: "tenantId is required." },
        { status: 400 }
      );
    }

    if (!name || !name.trim()) {
      return NextResponse.json(
        { success: false, error: "Company name is required." },
        { status: 400 }
      );
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id: effectiveTenantId },
      include: {
        users: {
          where: { role: "COLLEGE_ADMIN", status: "ACTIVE" },
        },
      },
    });

    if (!tenant) {
      return NextResponse.json(
        { success: false, error: "Campus tenant not found." },
        { status: 404 }
      );
    }

    // Check for duplicate company within this campus
    const existing = await prisma.company.findFirst({
      where: {
        tenantId: effectiveTenantId,
        name: { equals: name.trim(), mode: "insensitive" },
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: `Company '${name}' is already registered in ${tenant.name}.`,
          data: existing,
        },
        { status: 409 }
      );
    }

    // Create company scoped to this campus
    const company = await prisma.company.create({
      data: {
        tenantId: effectiveTenantId,
        name: name.trim(),
        logoUrl: logoUrl || `https://logo.clearbit.com/${website ? website.replace(/^https?:\/\//, "").split("/")[0] : name.toLowerCase().replace(/[^a-z0-9]/g, "") + ".com"}`,
        website: website?.trim() || null,
        sector: sector || "IT_PRODUCT",
        description: description?.trim() || null,
        location: location?.trim() || null,
        tier: tier || "TIER_1",
        lastYearHires: lastYearHires ? parseInt(lastYearHires) : 0,
        lastYearAvgCtc: lastYearAvgCtc ? parseFloat(lastYearAvgCtc) : null,
      },
    });

    // Notify all Campus Admins of this campus via email
    const baseUrl = process.env.NEXTAUTH_URL || "http://localhost:3000";
    for (const admin of tenant.users) {
      await sendEmail({
        to: admin.email,
        userId: admin.id,
        tenantId: tenant.id,
        subject: `New Company Added to Campus: ${company.name}`,
        text: `Hello ${admin.name},\n\nA new recruiting company has been added to your campus directory on PlaceFlow:\n\nCompany: ${company.name}\nSector: ${company.sector}\nWebsite: ${company.website || "N/A"}\nTier: ${company.tier}\n\nIt is now automatically synced to your campus Companies tab: ${baseUrl}/admin/companies`,
        notificationType: "DRIVE",
      });
    }

    return NextResponse.json({ success: true, data: company }, { status: 201 });
  } catch (error: any) {
    console.error("POST /api/companies error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to create company." },
      { status: 500 }
    );
  }
}

// DELETE /api/companies?id=... - Placement Officer & SuperAdmin company removal
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get("id");

    if (!companyId) {
      return NextResponse.json(
        { success: false, error: "Company ID is required." },
        { status: 400 }
      );
    }

    let sessionUser: any = null;
    try {
      const cookieStore = await cookies();
      const sessionCookie = cookieStore.get("placeflow_user");
      if (sessionCookie?.value) {
        sessionUser = JSON.parse(sessionCookie.value);
      }
    } catch {
      // outside request context or cookie error
    }

    if (sessionUser?.role === "STUDENT") {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Students cannot delete companies." },
        { status: 403 }
      );
    }

    // Verify company exists
    const company = await prisma.company.findUnique({
      where: { id: companyId },
    });

    if (!company) {
      return NextResponse.json(
        { success: false, error: "Company not found." },
        { status: 404 }
      );
    }

    // If College Admin, ensure company belongs to their tenant
    if (sessionUser?.role === "COLLEGE_ADMIN" && company.tenantId !== sessionUser.tenantId) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. You can only delete companies registered to your campus." },
        { status: 403 }
      );
    }

    // Check if company has active drives
    const driveCount = await prisma.drive.count({
      where: { companyName: company.name, tenantId: company.tenantId },
    });

    if (driveCount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot delete company '${company.name}' because it has ${driveCount} associated placement drive(s). Remove those drives first.`,
        },
        { status: 409 }
      );
    }

    await prisma.company.delete({
      where: { id: companyId },
    });

    return NextResponse.json({
      success: true,
      message: `Company '${company.name}' deleted successfully.`,
    });
  } catch (error: any) {
    console.error("DELETE /api/companies error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to delete company." },
      { status: 500 }
    );
  }
}

