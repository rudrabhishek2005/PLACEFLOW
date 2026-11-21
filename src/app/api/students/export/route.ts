import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import { matchesBranchFilter } from "@/lib/branches";

export const dynamic = "force-dynamic";

// GET /api/students/export?tenantId=...&branch=...&batch=...&status=...&cgpa=...&multiSheet=true&format=xlsx
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId");
    const format = searchParams.get("format") || "xlsx";
    const branchFilter = searchParams.get("branch") || "ALL";
    const batchFilter = searchParams.get("batch");
    const statusFilter = searchParams.get("status");
    const minCgpa = searchParams.get("cgpa") ? parseFloat(searchParams.get("cgpa")!) : null;
    const isMultiSheet = searchParams.get("multiSheet") === "true" || branchFilter === "BRANCH_WISE";

    const whereClause: any = { role: "STUDENT" };
    if (tenantId) whereClause.tenantId = tenantId;

    const students = await prisma.user.findMany({
      where: whereClause,
      include: {
        tenant: { select: { name: true } },
        studentProfile: true,
        applications: {
          include: {
            drive: { select: { companyName: true, roleTitle: true, ctcLpa: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Apply filters
    const filtered = students.filter((u) => {
      const p = u.studentProfile;
      if (!p) return false;

      // Branch filter
      if (branchFilter && branchFilter !== "ALL" && branchFilter !== "BRANCH_WISE") {
        if (!matchesBranchFilter(p.branch, branchFilter)) return false;
      }

      // Batch filter
      if (batchFilter && batchFilter !== "ALL") {
        if (p.batch?.toString() !== batchFilter) return false;
      }

      // Placement status filter
      if (statusFilter && statusFilter !== "ALL") {
        if (statusFilter === "PLACED" && !p.isPlaced) return false;
        if (statusFilter === "UNPLACED" && p.isPlaced) return false;
      }

      // Minimum CGPA filter
      if (minCgpa !== null && !isNaN(minCgpa)) {
        if ((p.cgpa || 0) < minCgpa) return false;
      }

      return true;
    });

    const formatRow = (u: any, idx: number) => {
      const p = u.studentProfile;
      return {
        "S.No": idx + 1,
        "Full Name": u.name,
        "Roll Number": p?.rollNo || "N/A",
        "Email Address": u.email,
        "Mobile Number": p?.phone || "N/A",
        "Branch / Dept": p?.branch || "CSE",
        "Batch Year": p?.batch || 2025,
        "Current CGPA": p?.cgpa || 0,
        "10th %": p?.tenthPercentage ? `${p.tenthPercentage}%` : "N/A",
        "12th %": p?.twelfthPercentage ? `${p.twelfthPercentage}%` : "N/A",
        "Active Backlogs": p?.activeBacklogs || 0,
        "Backlog History": p?.historyOfBacklogs || 0,
        "Technical Skills": Array.isArray(p?.skills) ? p?.skills.join(", ") : (p?.skills || ""),
        "Placement Status": p?.isPlaced ? "PLACED" : "UNPLACED",
        "Placed Company": p?.placedCompany || "N/A",
        "Package (LPA)": p?.placedPackageLpa ? `₹${p?.placedPackageLpa} LPA` : "N/A",
        "Resume Available": p?.resumeName || p?.resumeUrl ? "Yes" : "No",
        "University": u.tenant?.name || "Global Platform",
        "Registration Date": new Date(u.createdAt).toLocaleDateString(),
      };
    };

    const colWidths = [
      { wch: 6 },  // S.No
      { wch: 24 }, // Full Name
      { wch: 32 }, // Email Address
      { wch: 20 }, // Roll Number
      { wch: 18 }, // Branch
      { wch: 12 }, // Batch
      { wch: 14 }, // CGPA
      { wch: 10 }, // 10th %
      { wch: 10 }, // 12th %
      { wch: 15 }, // Active Backlogs
      { wch: 16 }, // Backlog History
      { wch: 36 }, // Skills
      { wch: 18 }, // Placement Status
      { wch: 20 }, // Placed Company
      { wch: 16 }, // Package (LPA)
      { wch: 16 }, // Resume Available
      { wch: 25 }, // University
      { wch: 18 }, // Registration Date
    ];

    const workbook = XLSX.utils.book_new();

    if (isMultiSheet) {
      // 1. Master overview sheet
      const masterRows = filtered.map(formatRow);
      const masterWs = XLSX.utils.json_to_sheet(masterRows);
      masterWs["!cols"] = colWidths;
      XLSX.utils.book_append_sheet(workbook, masterWs, "All Branches Combined");

      // 2. Separate sheet per branch
      const branchMap: Record<string, any[]> = {};
      filtered.forEach((u) => {
        const b = (u.studentProfile?.branch || "General").trim();
        if (!branchMap[b]) branchMap[b] = [];
        branchMap[b].push(u);
      });

      Object.keys(branchMap).sort().forEach((bName) => {
        const bRows = branchMap[bName].map(formatRow);
        const bWs = XLSX.utils.json_to_sheet(bRows);
        bWs["!cols"] = colWidths;
        const cleanName = bName.replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
        XLSX.utils.book_append_sheet(workbook, bWs, cleanName);
      });
    } else {
      const rows = filtered.map(formatRow);
      const worksheet = XLSX.utils.json_to_sheet(rows);
      worksheet["!cols"] = colWidths;
      const sheetName = branchFilter && branchFilter !== "ALL"
        ? `${branchFilter.replace(/[\\/?*[\]:]/g, "_").slice(0, 20)} Students`
        : "Student Directory";
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    }

    const branchLabel = branchFilter && branchFilter !== "ALL" ? `_${branchFilter.replace(/[^a-zA-Z0-9_-]/g, "_")}` : "";
    const dateStamp = new Date().toISOString().split("T")[0];

    if (format === "csv") {
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const csv = XLSX.utils.sheet_to_csv(firstSheet);
      return new NextResponse("\uFEFF" + csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="PlaceFlow_Students${branchLabel}_${dateStamp}.csv"`,
        },
      });
    }

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="PlaceFlow_Students${branchLabel}_${dateStamp}.xlsx"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
