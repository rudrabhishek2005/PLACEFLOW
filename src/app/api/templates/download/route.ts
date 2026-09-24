import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import * as XLSX from "xlsx";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "colleges";
    const format = searchParams.get("format") || "xlsx";

    let filename = "PlaceFlow_Colleges_Bulk_Template.xlsx";
    if (type === "colleges") {
      filename = format === "csv" ? "PlaceFlow_Colleges_Bulk_Template.csv" : "PlaceFlow_Colleges_Bulk_Template.xlsx";
    } else if (type === "users") {
      filename = format === "csv" ? "PlaceFlow_Users_Bulk_Template.csv" : "PlaceFlow_Users_Bulk_Template.xlsx";
    } else if (type === "students") {
      filename = format === "csv" ? "PlaceFlow_Student_Upload_Template.csv" : "PlaceFlow_Student_Upload_Template.xlsx";
    }

    const filePath = path.join(process.cwd(), "public", "templates", filename);

    if (fs.existsSync(filePath)) {
      const fileBuffer = fs.readFileSync(filePath);
      const contentType =
        format === "csv"
          ? "text/csv; charset=utf-8"
          : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

      return new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "no-cache, no-store, must-revalidate",
        },
      });
    }

    // Dynamic generation fallback if file not on disk
    let rows: any[] = [];
    let sheetName = "Template";

    if (type === "colleges") {
      sheetName = "Colleges";
      rows = [
        {
          Name: "Indian Institute of Technology Madras",
          Subdomain: "iitm",
          AllowedDomains: "iitm.ac.in, smail.iitm.ac.in",
          PrimaryColor: "#1e3a8a",
          Branches: "CSE, ECE, EE, MECH, CIVIL, CHE, AERO",
          MaxOffersAllowed: 2,
        },
        {
          Name: "Amrita Vishwa Vidyapeetham",
          Subdomain: "amrita",
          AllowedDomains: "amrita.edu, cb.amrita.edu",
          PrimaryColor: "#dc2626",
          Branches: "CSE, ECE, EEE, MECH, CIVIL, AI&DS, CYS",
          MaxOffersAllowed: 2,
        },
      ];
    } else if (type === "users") {
      sheetName = "Platform Users";
      rows = [
        {
          Name: "Dr. Ramesh Nair",
          Email: "tpo@amrita.edu",
          Role: "COLLEGE_ADMIN",
          College: "amrita",
          RollNo: "",
          Branch: "",
          Batch: "",
          CGPA: "",
          ActiveBacklogs: "",
          Skills: "",
        },
        {
          Name: "Aarav Sharma",
          Email: "aarav.cse25@amrita.edu",
          Role: "STUDENT",
          College: "amrita",
          RollNo: "AM.EN.U4CSE21001",
          Branch: "CSE",
          Batch: 2025,
          CGPA: 8.75,
          ActiveBacklogs: 0,
          Skills: "React; Next.js; Node.js; PostgreSQL",
        },
      ];
    } else {
      sheetName = "Students";
      rows = [
        {
          Name: "Devika Nair",
          Email: "devika.aie25@amrita.edu",
          RollNo: "CB.EN.U4AIE21055",
          Branch: "AIE",
          Batch: 2025,
          CGPA: 8.95,
          TenthPercentage: 95.5,
          TwelfthPercentage: 93.0,
          ActiveBacklogs: 0,
          Skills: "Python; TensorFlow; PyTorch",
        },
      ];
    }

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return new NextResponse("\uFEFF" + csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
