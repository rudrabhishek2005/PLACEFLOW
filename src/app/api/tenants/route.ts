import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// High-concurrency In-Memory Cache for Tenants
let cachedTenantsData: any = null;
let cachedTenantsExpiry = 0;
const TENANT_CACHE_TTL_MS = 60 * 1000; // 60 seconds

export function invalidateTenantsCache() {
  cachedTenantsData = null;
  cachedTenantsExpiry = 0;
}

// GET /api/tenants - Get all college tenants with accurate, real aggregated statistics
export async function GET() {
  try {
    const now = Date.now();
    if (cachedTenantsData && now < cachedTenantsExpiry) {
      return NextResponse.json({ success: true, data: cachedTenantsData }, {
        headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" }
      });
    }
    const tenants = await prisma.tenant.findMany({
      include: {
        _count: {
          select: {
            users: { where: { role: "STUDENT" } },
            drives: true,
          },
        },
        drives: {
          select: {
            id: true,
            status: true,
            _count: { select: { applications: true } },
          },
        },
        users: {
          where: { role: "STUDENT" },
          select: {
            id: true,
            studentProfile: {
              select: {
                isPlaced: true,
                placedPackageLpa: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const enrichedTenants = tenants.map((t) => {
      const studentUsers = t.users || [];
      const totalStudents = studentUsers.length;
      
      const placedStudentsList = studentUsers.filter((u) => u.studentProfile?.isPlaced);
      const placedStudents = placedStudentsList.length;

      const packages = placedStudentsList
        .map((u) => u.studentProfile?.placedPackageLpa)
        .filter((pkg): pkg is number => typeof pkg === "number" && pkg > 0);

      const highestPackageLpa = packages.length > 0 ? Math.max(...packages) : 0;
      const avgPackageLpa =
        packages.length > 0
          ? Math.round((packages.reduce((sum, p) => sum + p, 0) / packages.length) * 10) / 10
          : 0;

      const activeDrives = (t.drives || []).filter(
        (d) => d.status === "PUBLISHED" || d.status === "ONGOING"
      ).length;

      const totalApplications = (t.drives || []).reduce(
        (acc, d) => acc + (d._count?.applications || 0),
        0
      );

      const { users, drives, ...tenantData } = t;

      return {
        ...tenantData,
        totalStudents,
        placedStudents,
        activeDrives,
        totalDrives: (t.drives || []).length,
        totalApplications,
        highestPackageLpa,
        avgPackageLpa,
      };
    });

    cachedTenantsData = enrichedTenants;
    cachedTenantsExpiry = Date.now() + TENANT_CACHE_TTL_MS;

    return NextResponse.json({ success: true, data: enrichedTenants }, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/tenants - Super Admin creates single or bulk college tenants
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Bulk creation support
    if (body.tenants && Array.isArray(body.tenants)) {
      const results = [];
      for (const t of body.tenants) {
        if (!t.name || !t.subdomain) continue;

        const cleanSubdomain = t.subdomain.toLowerCase().trim().replace(/[^a-z0-9-]/g, "");
        const allowedDomains = Array.isArray(t.allowedDomains)
          ? t.allowedDomains
          : typeof t.allowedDomains === "string" && t.allowedDomains.trim()
          ? t.allowedDomains.split(",").map((d: string) => d.trim().toLowerCase()).filter(Boolean)
          : [];

        const branches = Array.isArray(t.branches)
          ? t.branches
          : typeof t.branches === "string" && t.branches.trim()
          ? t.branches.split(",").map((b: string) => b.trim().toUpperCase()).filter(Boolean)
          : ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"];

        const tenant = await prisma.tenant.upsert({
          where: { subdomain: cleanSubdomain },
          update: {
            name: t.name,
            primaryColor: t.primaryColor || "#4f46e5",
            accentColor: t.accentColor || "#06b6d4",
            allowedDomains: allowedDomains.length > 0 ? allowedDomains : undefined,
            branches: branches.length > 0 ? branches : undefined,
            maxOffersAllowed: t.maxOffersAllowed ? parseInt(t.maxOffersAllowed) : undefined,
          },
          create: {
            name: t.name,
            subdomain: cleanSubdomain,
            logoUrl: t.logoUrl || null,
            primaryColor: t.primaryColor || "#4f46e5",
            accentColor: t.accentColor || "#06b6d4",
            allowedDomains,
            branches,
            maxOffersAllowed: t.maxOffersAllowed ? parseInt(t.maxOffersAllowed) : 2,
          },
        });

        results.push(tenant);
      }

      return NextResponse.json(
        {
          success: true,
          count: results.length,
          message: `Successfully onboarded ${results.length} college workspace(s)!`,
          data: results,
        },
        { status: 201 }
      );
    }

    // Single creation
    const { name, subdomain, logoUrl, primaryColor, accentColor, allowedDomains, branches, maxOffersAllowed } = body;

    if (!name || !subdomain) {
      return NextResponse.json(
        { success: false, error: "College Name and Subdomain are required." },
        { status: 400 }
      );
    }

    const cleanSubdomain = subdomain.toLowerCase().trim().replace(/[^a-z0-9-]/g, "");

    const existing = await prisma.tenant.findUnique({
      where: { subdomain: cleanSubdomain },
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: `A college with subdomain '${cleanSubdomain}' already exists.` },
        { status: 400 }
      );
    }

    const tenant = await prisma.tenant.create({
      data: {
        name,
        subdomain: cleanSubdomain,
        logoUrl,
        primaryColor: primaryColor || "#4f46e5",
        accentColor: accentColor || "#06b6d4",
        allowedDomains: allowedDomains || [],
        branches: branches || ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"],
        maxOffersAllowed: maxOffersAllowed ? parseInt(maxOffersAllowed) : 2,
      },
    });

    invalidateTenantsCache();
    return NextResponse.json({ success: true, data: tenant }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/tenants - Update college settings and branding
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, name, logoUrl, primaryColor, accentColor, allowedDomains, branches, maxOffersAllowed } = body;

    const updated = await prisma.tenant.update({
      where: { id },
      data: {
        name: name || undefined,
        logoUrl: logoUrl !== undefined ? logoUrl : undefined,
        primaryColor: primaryColor || undefined,
        accentColor: accentColor || undefined,
        allowedDomains: allowedDomains || undefined,
        branches: branches || undefined,
        maxOffersAllowed: maxOffersAllowed !== undefined ? parseInt(maxOffersAllowed) : undefined,
      },
    });

    // If placement policy (offer quota) is changed, notify all active students
    if (maxOffersAllowed !== undefined) {
      const students = await prisma.user.findMany({
        where: {
          tenantId: id,
          role: "STUDENT",
          status: "ACTIVE",
        },
      });

      const { sendEmail } = await import("@/lib/email");
      const parsedOffers = parseInt(maxOffersAllowed);
      for (const student of students) {
        await sendEmail({
          to: student.email,
          userId: student.id,
          tenantId: id,
          subject: `Placement Policy Updated: ${parsedOffers} Offer(s) Allowed`,
          text: `Hello ${student.name},\n\nThe campus placement policy for ${updated.name} has been updated.\n\nMaximum Offers Allowed: ${parsedOffers} offer(s) per student.\n\nOnce a student secures ${parsedOffers} offer(s), they will be restricted from participating in further regular placement drives to ensure equitable placement opportunities across the batch.`,
          notificationType: "STATUS",
        });
      }
    }

    invalidateTenantsCache();
    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/tenants?id=... - Super Admin deletes a college tenant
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
      return NextResponse.json({ success: false, error: "College ID is required." }, { status: 400 });
    }

    const tenant = await prisma.tenant.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true,
            drives: true,
          },
        },
      },
    });

    if (!tenant) {
      return NextResponse.json({ success: false, error: "College workspace not found." }, { status: 404 });
    }

    // Cascade delete is configured on relations in schema.prisma
    await prisma.tenant.delete({
      where: { id },
    });

    invalidateTenantsCache();

    return NextResponse.json({
      success: true,
      message: `College "${tenant.name}" (${tenant.subdomain}) and all associated ${tenant._count.users} user(s) and ${tenant._count.drives} drive(s) deleted permanently.`,
    });
  } catch (error: any) {
    console.error("Error deleting college tenant:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
