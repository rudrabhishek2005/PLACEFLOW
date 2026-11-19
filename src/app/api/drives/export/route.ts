import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export const dynamic = "force-dynamic";

/**
 * GET /api/drives/export?driveId=...
 * Generates and downloads a standardized, company-wise applicants Excel (.xlsx) file.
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

    // Determine the public canonical origin for stable resume hyperlinks
    const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
    const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
    const origin = forwardedHost
      ? `${forwardedProto}://${forwardedHost}`
      : process.env.NEXTAUTH_URL || "https://www.placeflow.in";

    // Prepare Excel rows
    const rows: any[] = [];
    const resumeLinks: { row: number; url: string; label: string }[] = [];

    applications.forEach((app, index) => {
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
          label: resumeLinkUrl,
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

    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Apply clickable hyperlinks to the 10th column ("Resume Public Link" -> column index 9 / 'J')
    resumeLinks.forEach((item) => {
      const cellRef = XLSX.utils.encode_cell({ c: 9, r: item.row });
      if (worksheet[cellRef]) {
        worksheet[cellRef].l = {
          Target: item.url,
          Tooltip: "Click to open candidate resume in browser",
        };
      }
    });

    // Formatting column widths for professional presentation
    worksheet["!cols"] = [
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

    const workbook = XLSX.utils.book_new();
    const sheetName = `${drive.companyName.slice(0, 20)} Applicants`;
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    const sanitizedCompany = drive.companyName.replace(/[^a-zA-Z0-9_-]/g, "_");
    const dateStamp = new Date().toISOString().split("T")[0];
    const filename = `${sanitizedCompany}_Applicants_${dateStamp}.xlsx`;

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
