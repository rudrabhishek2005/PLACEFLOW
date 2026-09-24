import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/tenants - Get all college tenants with aggregated statistics
export async function GET() {
  try {
    const tenants = await prisma.tenant.findMany({
      include: {
        _count: {
          select: {
            users: { where: { role: "STUDENT" } },
            drives: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: tenants });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/tenants - Super Admin creates a new college tenant
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, subdomain, logoUrl, primaryColor, accentColor, allowedDomains, branches, maxOffersAllowed } = body;

    const tenant = await prisma.tenant.create({
      data: {
        name,
        subdomain: subdomain.toLowerCase().trim(),
        logoUrl,
        primaryColor: primaryColor || "#4f46e5",
        accentColor: accentColor || "#06b6d4",
        allowedDomains: allowedDomains || [],
        branches: branches || ["CSE", "ECE", "EEE", "MECH", "CIVIL"],
        maxOffersAllowed: maxOffersAllowed ? parseInt(maxOffersAllowed) : 2,
      },
    });

    return NextResponse.json({ success: true, data: tenant }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/tenants - Update college settings and branding
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, name, primaryColor, accentColor, allowedDomains, branches, maxOffersAllowed } = body;

    const updated = await prisma.tenant.update({
      where: { id },
      data: {
        name: name || undefined,
        primaryColor: primaryColor || undefined,
        accentColor: accentColor || undefined,
        allowedDomains: allowedDomains || undefined,
        branches: branches || undefined,
        maxOffersAllowed: maxOffersAllowed !== undefined ? parseInt(maxOffersAllowed) : undefined,
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
