import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";

export const dynamic = "force-dynamic";

// GET /api/students/export?tenantId=...&format=xlsx
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId");
    const format = searchParams.get("format") || "xlsx";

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

    const rows = students.map((u, idx) => {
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
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    worksheet["!cols"] = [
      { wch: 6 },
      { wch: 24 },
      { wch: 32 },
      { wch: 20 },
      { wch: 15 },
      { wch: 12 },
      { wch: 14 },
      { wch: 10 },
      { wch: 10 },
      { wch: 15 },
      { wch: 16 },
      { wch: 36 },
      { wch: 18 },
      { wch: 20 },
      { wch: 16 },
      { wch: 25 },
      { wch: 18 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Student Directory");

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return new NextResponse("\uFEFF" + csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="PlaceFlow_Students_Directory_${Date.now()}.csv"`,
        },
      });
    }

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="PlaceFlow_Students_Directory_${Date.now()}.xlsx"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
