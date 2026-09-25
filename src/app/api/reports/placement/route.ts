import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export const dynamic = "force-dynamic";

// GET /api/reports/placement
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId");
    const format = (searchParams.get("format") || "xlsx").toLowerCase();
    const branch = searchParams.get("branch");
    const batch = searchParams.get("batch");
    const company = searchParams.get("company");
    const status = searchParams.get("status"); // "ALL", "PLACED", "UNPLACED"
    const requesterRole = searchParams.get("requesterRole");
    const userTenantId = searchParams.get("userTenantId");

    // Security & Scope Enforcement:
    // If requester is COLLEGE_ADMIN, they can ONLY download for their campus
    if (requesterRole === "COLLEGE_ADMIN") {
      if (!userTenantId) {
        return NextResponse.json(
          {
            success: false,
            error: "Campus Admin must provide their assigned userTenantId.",
          },
          { status: 403 }
        );
      }
      if (tenantId && tenantId !== "ALL" && tenantId !== userTenantId) {
        return NextResponse.json(
          {
            success: false,
            error: "Access Denied: Campus Admins can only download placement reports for their assigned campus.",
          },
          { status: 403 }
        );
      }
    }

    // Determine target tenant ID
    const effectiveTenantId =
      requesterRole === "COLLEGE_ADMIN"
        ? userTenantId
        : tenantId && tenantId !== "ALL"
        ? tenantId
        : undefined;

    // Build Prisma query
    const userWhere: any = { role: "STUDENT" };
    if (effectiveTenantId) {
      userWhere.tenantId = effectiveTenantId;
    }

    const profileWhere: any = {};
    if (branch && branch !== "ALL") {
      profileWhere.branch = branch;
    }
    if (batch && batch !== "ALL") {
      profileWhere.batch = parseInt(batch, 10);
    }
    if (status === "PLACED") {
      profileWhere.isPlaced = true;
    } else if (status === "UNPLACED") {
      profileWhere.isPlaced = false;
    }
    if (company && company !== "ALL") {
      profileWhere.placedCompany = { contains: company, mode: "insensitive" };
    }

    if (Object.keys(profileWhere).length > 0) {
      userWhere.studentProfile = profileWhere;
    }

    const students = await prisma.user.findMany({
      where: userWhere,
      include: {
        tenant: { select: { id: true, name: true, subdomain: true } },
        studentProfile: true,
        applications: {
          where: { status: "SELECTED" },
          include: { drive: true },
          orderBy: { appliedAt: "desc" },
        },
      },
      orderBy: [{ tenantId: "asc" }, { name: "asc" }],
    });

    const isMultiCampus = !effectiveTenantId;

    const rows = students.map((u, idx) => {
      const p = u.studentProfile;
      const placedApp = u.applications?.[0]; // Most recent selected offer

      const companyName = placedApp?.drive?.companyName || p?.placedCompany || "N/A";
      const roleTitle = placedApp?.drive?.roleTitle || (p?.isPlaced ? "Campus Placed" : "N/A");
      const packageLpa = placedApp?.drive?.ctcLpa ?? p?.placedPackageLpa ?? "N/A";
      const offerLetterLink = placedApp?.offerLetterUrl || "N/A";
      const placementStatus = p?.isPlaced ? "Placed" : "Unplaced";

      const rowData: Record<string, any> = {
        "S.No": idx + 1,
      };

      if (isMultiCampus) {
        rowData["Campus"] = u.tenant?.name || "Global Platform";
      }

      rowData["Student Name"] = u.name;
      rowData["Roll No"] = p?.rollNo || "N/A";
      rowData["Email"] = u.email;
      rowData["Branch"] = p?.branch || "N/A";
      rowData["CGPA"] = p?.cgpa !== undefined ? p.cgpa : "N/A";
      rowData["Company"] = companyName;
      rowData["Role"] = roleTitle;
      rowData["Package (LPA)"] = packageLpa !== "N/A" ? `${packageLpa}` : "N/A";
      rowData["Offer Letter Link"] = offerLetterLink;
      rowData["Placement Status"] = placementStatus;

      return rowData;
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet["!cols"] = [
      { wch: 6 },
      ...(isMultiCampus ? [{ wch: 25 }] : []),
      { wch: 22 },
      { wch: 18 },
      { wch: 30 },
      { wch: 12 },
      { wch: 10 },
      { wch: 22 },
      { wch: 24 },
      { wch: 15 },
      { wch: 45 },
      { wch: 16 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Placement Report");

    const timestamp = Date.now();
    const filenamePrefix = effectiveTenantId
      ? `Placement_Report_${effectiveTenantId.slice(0, 8)}_${timestamp}`
      : `Platform_Placement_Report_${timestamp}`;

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return new NextResponse("\uFEFF" + csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filenamePrefix}.csv"`,
        },
      });
    }

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filenamePrefix}.xlsx"`,
      },
    });
  } catch (error: any) {
    console.error("Placement Report Generation Error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
