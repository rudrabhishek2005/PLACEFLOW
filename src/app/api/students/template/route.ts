import { NextResponse } from "next/server";
import * as XLSX from "xlsx";

export const dynamic = "force-dynamic";

// GET /api/students/template?format=xlsx
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") || "xlsx";
    const subdomain = searchParams.get("subdomain") || "amrita";

    const sampleRows = [
      {
        "Name": "Devika Nair",
        "Email": `devika.aie25@${subdomain}.edu`,
        "RollNo": "CB.EN.U4AIE21055",
        "Branch": "AIE",
        "Batch": 2025,
        "CGPA": 8.95,
        "TenthPercentage": 95.5,
        "TwelfthPercentage": 93.0,
        "ActiveBacklogs": 0,
        "Skills": "Python; TensorFlow; NLP; PyTorch",
      },
      {
        "Name": "Vikramaditya S",
        "Email": `vikram.cse25@${subdomain}.edu`,
        "RollNo": "CB.EN.U4CSE21088",
        "Branch": "CSE",
        "Batch": 2025,
        "CGPA": 7.80,
        "TenthPercentage": 91.0,
        "TwelfthPercentage": 88.5,
        "ActiveBacklogs": 0,
        "Skills": "React; Node.js; Java; PostgreSQL",
      },
      {
        "Name": "Meera Krishnan",
        "Email": `meera.ece25@${subdomain}.edu`,
        "RollNo": "CB.EN.U4ECE21021",
        "Branch": "ECE",
        "Batch": 2025,
        "CGPA": 8.40,
        "TenthPercentage": 94.0,
        "TwelfthPercentage": 92.0,
        "ActiveBacklogs": 0,
        "Skills": "VLSI; Embedded C; Verilog; MATLAB",
      },
      {
        "Name": "Karthik Rajan",
        "Email": `karthik.cys25@${subdomain}.edu`,
        "RollNo": "CB.EN.U4CYS21014",
        "Branch": "CYS",
        "Batch": 2025,
        "CGPA": 8.15,
        "TenthPercentage": 89.5,
        "TwelfthPercentage": 87.0,
        "ActiveBacklogs": 0,
        "Skills": "Ethical Hacking; Wireshark; Linux; Cryptography",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    worksheet["!cols"] = [
      { wch: 22 },
      { wch: 32 },
      { wch: 20 },
      { wch: 12 },
      { wch: 10 },
      { wch: 10 },
      { wch: 16 },
      { wch: 18 },
      { wch: 16 },
      { wch: 45 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Student Template");

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return new NextResponse("\uFEFF" + csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="PlaceFlow_Student_Upload_Template.csv"`,
        },
      });
    }

    const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="PlaceFlow_Student_Upload_Template.xlsx"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
