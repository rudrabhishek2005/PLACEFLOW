import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import { matchesBranchFilter } from "@/lib/branches";

export const dynamic = "force-dynamic";

/**
 * GET /api/drives/export?driveId=...&branch=...&multiSheet=...
 * Generates and downloads a standardized, company-wise applicants Excel (.xlsx) file.
 * Supports branch filtering and branch-wise multi-sheet breakdown.
 * Includes the 10 mandatory columns:
 * 1. S. No.
 * 2. Student Name
 * 3. Roll Number
 * 4. Email ID
 * 5. Mobile Number
 * 6. Department / Branch
 * 7. 10th Percentage
 * 8. 12th Percentage
 * 9. B.Tech CGPA
 * 10. Resume Public Link (Clickable hyperlink)
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const driveId = searchParams.get("driveId");
    const branchFilter = searchParams.get("branch") || "ALL";
    const isMultiSheet = searchParams.get("multiSheet") === "true" || branchFilter === "BRANCH_WISE";

    if (!driveId) {
      return NextResponse.json(
        { success: false, error: "driveId query parameter is required." },
        { status: 400 }
      );
    }

    const drive = await prisma.drive.findUnique({
      where: { id: driveId },
      include: { tenant: { select: { name: true, subdomain: true } } },
    });

    if (!drive) {
      return NextResponse.json(
        { success: false, error: "Placement drive not found." },
        { status: 404 }
      );
    }

    const applications = await prisma.application.findMany({
      where: { driveId },
      include: {
        student: {
          include: {
            studentProfile: true,
          },
        },
      },
      orderBy: { appliedAt: "asc" },
    });

    // Filter by branch if requested
    const filteredApps = applications.filter((app) => {
      if (!branchFilter || branchFilter === "ALL" || branchFilter === "BRANCH_WISE") return true;
      const b = app.student?.studentProfile?.branch;
      return matchesBranchFilter(b, branchFilter);
    });

    // Determine the public canonical origin for stable resume hyperlinks
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const origin = forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : process.env.NEXTAUTH_URL || "https://www.placeflow.in";

    const colWidths = [
      { wch: 8 },  // S. No.
      { wch: 26 }, // Student Name
      { wch: 22 }, // Roll Number
      { wch: 32 }, // Email ID
      { wch: 18 }, // Mobile Number
      { wch: 22 }, // Department / Branch
      { wch: 16 }, // 10th Percentage
      { wch: 16 }, // 12th Percentage
      { wch: 14 }, // B.Tech CGPA
      { wch: 55 }, // Resume Public Link
    ];

    const createWorksheetForApps = (apps: typeof applications) => {
      const rows: any[] = [];
      const resumeLinks: { row: number; url: string }[] = [];

      apps.forEach((app, index) => {
        const s = app.student;
        const p = s.studentProfile;
        const rowIdx = index + 1; // 1-based index (header is row 0)

        const hasResume = Boolean(p?.resumeUrl || p?.resumeName);
        let resumeLinkUrl = "";
        let resumeDisplay = "Resume Not Uploaded";

        if (hasResume) {
          resumeLinkUrl = `${origin}/api/students/resume?studentId=${s.id}`;
          resumeDisplay = resumeLinkUrl;
          resumeLinks.push({
            row: rowIdx,
            url: resumeLinkUrl,
          });
        }

        rows.push({
          "S. No.": rowIdx,
          "Student Name": s.name || "N/A",
          "Roll Number": p?.rollNo || "N/A",
          "Email ID": s.email || "N/A",
          "Mobile Number": p?.phone || "N/A",
          "Department / Branch": p?.branch || "CSE",
          "10th Percentage": p?.tenthPercentage !== null && p?.tenthPercentage !== undefined ? `${p.tenthPercentage}%` : "N/A",
          "12th Percentage": p?.twelfthPercentage !== null && p?.twelfthPercentage !== undefined ? `${p.twelfthPercentage}%` : "N/A",
          "B.Tech CGPA": p?.cgpa !== null && p?.cgpa !== undefined ? Number(p.cgpa).toFixed(2) : "0.00",
          "Resume Public Link": resumeDisplay,
        });
      });

      const ws = XLSX.utils.json_to_sheet(rows);

      // Apply clickable hyperlinks to column index 9
      resumeLinks.forEach((item) => {
        const cellRef = XLSX.utils.encode_cell({ c: 9, r: item.row });
        if (ws[cellRef]) {
          ws[cellRef].l = {
            Target: item.url,
            Tooltip: "Click to open candidate resume in browser",
          };
        }
      });

      ws["!cols"] = colWidths;
      return ws;
    };

    const workbook = XLSX.utils.book_new();

    if (isMultiSheet) {
      // Sheet 1: Master tab
      const masterWs = createWorksheetForApps(filteredApps);
      XLSX.utils.book_append_sheet(workbook, masterWs, "All Applicants");

      // Separate sheet per branch
      const branchMap: Record<string, typeof applications> = {};
      filteredApps.forEach((app) => {
        const b = (app.student?.studentProfile?.branch || "General").trim();
        if (!branchMap[b]) branchMap[b] = [];
        branchMap[b].push(app);
      });

      Object.keys(branchMap).sort().forEach((bName) => {
        const bWs = createWorksheetForApps(branchMap[bName]);
        const cleanName = bName.replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
        XLSX.utils.book_append_sheet(workbook, bWs, cleanName);
      });
    } else {
      const worksheet = createWorksheetForApps(filteredApps);
      const branchLabel = branchFilter && branchFilter !== "ALL" ? ` - ${branchFilter}` : "";
      const sheetName = `${drive.companyName.slice(0, 18)}${branchLabel} Apps`.slice(0, 31);
      XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    }

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    const sanitizedCompany = drive.companyName.replace(/[^a-zA-Z0-9_-]/g, "_");
    const branchSuffix = branchFilter && branchFilter !== "ALL" ? `_${branchFilter.replace(/[^a-zA-Z0-9_-]/g, "_")}` : "";
    const dateStamp = new Date().toISOString().split("T")[0];
    const filename = `${sanitizedCompany}${branchSuffix}_Applicants_${dateStamp}.xlsx`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache",
      },
    });
  } catch (error: any) {
    console.error("Error generating drive applicants Excel:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate applicants export: " + error.message },
      { status: 500 }
    );
  }
}
