import * as XLSX from "xlsx";
import { StudentData } from "@/lib/mock-data";

export interface ParsedStudentInput {
  name: string;
  email: string;
  rollNo: string;
  branch: string;
  batch?: number;
  cgpa: number;
  tenthPercentage?: number;
  twelfthPercentage?: number;
  activeBacklogs: number;
  historyOfBacklogs?: number;
  skills: string[];
  gender?: string;
}

/**
 * Bulletproof helper to trigger a clean .xlsx file download in all browsers
 */
export function saveWorkbookAsXlsx(workbook: XLSX.WorkBook, filename: string) {
  // Ensure extension is .xlsx
  const safeFilename = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;

  try {
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8",
    });

    // Create object URL
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.style.display = "none";
    anchor.href = url;
    anchor.download = safeFilename;
    anchor.setAttribute("download", safeFilename);

    document.body.appendChild(anchor);
    anchor.click();

    // Clean up
    setTimeout(() => {
      document.body.removeChild(anchor);
      window.URL.revokeObjectURL(url);
    }, 200);
  } catch (err) {
    console.warn("Falling back to XLSX.writeFile:", err);
    XLSX.writeFile(workbook, safeFilename);
  }
}

/**
 * Downloads a pre-formatted Excel (.xlsx) template for bulk student onboarding
 */
export function downloadSampleExcelTemplate(tenantSubdomain: string = "amrita") {
  const sampleRows = [
    {
      "Name": "Devika Nair",
      "Email": `devika.aie25@${tenantSubdomain}.edu`,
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
      "Email": `vikram.cse25@${tenantSubdomain}.edu`,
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
      "Email": `meera.ece25@${tenantSubdomain}.edu`,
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
      "Email": `karthik.cys25@${tenantSubdomain}.edu`,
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
  
  // Set generous column widths
  worksheet["!cols"] = [
    { wch: 22 }, // Name
    { wch: 32 }, // Email
    { wch: 20 }, // RollNo
    { wch: 12 }, // Branch
    { wch: 10 }, // Batch
    { wch: 10 }, // CGPA
    { wch: 16 }, // TenthPercentage
    { wch: 18 }, // TwelfthPercentage
    { wch: 16 }, // ActiveBacklogs
    { wch: 45 }, // Skills
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Student Template");

  saveWorkbookAsXlsx(workbook, "PlaceFlow_Student_Upload_Template.xlsx");
}

/**
 * Exports real student data into a comprehensive Excel (.xlsx) file
 */
export function exportStudentsToExcel(
  students: StudentData[],
  tenantName: string = "PlaceFlow"
) {
  const exportRows = students.map((s, idx) => ({
    "S.No": idx + 1,
    "Full Name": s.name || "",
    "Email Address": s.email || "",
    "Roll Number": s.rollNo || "",
    "Branch / Dept": s.branch || "",
    "Batch Year": s.batch || 2025,
    "Current CGPA": s.cgpa || 0,
    "10th %": s.tenthPercentage || "",
    "12th %": s.twelfthPercentage || "",
    "Active Backlogs": s.activeBacklogs || 0,
    "Backlog History": s.historyOfBacklogs || 0,
    "Technical Skills": Array.isArray(s.skills) ? s.skills.join(", ") : (s.skills || ""),
    "Placement Status": s.isPlaced ? "PLACED" : "UNPLACED",
    "Placed Company": s.placedCompany || "N/A",
    "Package (LPA)": s.placedPackageLpa ? `₹${s.placedPackageLpa} LPA` : "N/A",
    "Resume Uploaded": s.resumeName ? "Yes" : "No",
    "LinkedIn Profile": s.linkedInUrl || "",
    "GitHub Profile": s.githubUrl || "",
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportRows);

  // Auto-fit column widths
  worksheet["!cols"] = [
    { wch: 6 },  // S.No
    { wch: 24 }, // Full Name
    { wch: 32 }, // Email Address
    { wch: 22 }, // Roll Number
    { wch: 15 }, // Branch
    { wch: 12 }, // Batch
    { wch: 14 }, // CGPA
    { wch: 10 }, // 10th %
    { wch: 10 }, // 12th %
    { wch: 15 }, // Active Backlogs
    { wch: 16 }, // Backlog History
    { wch: 38 }, // Skills
    { wch: 18 }, // Placement Status
    { wch: 20 }, // Placed Company
    { wch: 16 }, // Package (LPA)
    { wch: 16 }, // Resume Uploaded
    { wch: 35 }, // LinkedIn
    { wch: 35 }, // GitHub
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Student Directory");

  const sanitizedTenant = tenantName.replace(/[^a-zA-Z0-9_-]/g, "_");
  const timestamp = new Date().toISOString().split("T")[0];
  saveWorkbookAsXlsx(workbook, `${sanitizedTenant}_Students_Export_${timestamp}.xlsx`);
}

/**
 * Parses an uploaded Excel (.xlsx, .xls) or CSV file into clean Student input objects
 */
export async function parseExcelOrCsvFile(file: File): Promise<ParsedStudentInput[]> {
  const dataBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(dataBuffer, { type: "array" });
  
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  return rawRows.map((row) => {
    // Flexible header mapping (case-insensitive & handles variants)
    const findValue = (keys: string[]): any => {
      for (const k of keys) {
        const matchingKey = Object.keys(row).find(
          (rk) => rk.trim().toLowerCase() === k.toLowerCase()
        );
        if (matchingKey && row[matchingKey] !== undefined && row[matchingKey] !== "") {
          return row[matchingKey];
        }
      }
      return undefined;
    };

    const name = findValue(["Name", "Full Name", "Student Name", "FullName"]) || "Student";
    const email = findValue(["Email", "Email ID", "Email Address", "Mail", "EmailId"]) || "";
    const rollNo = findValue(["RollNo", "Roll No", "Roll Number", "Register No", "RegNo", "Roll_No"]) || "";
    const branch = (findValue(["Branch", "Department", "Dept", "Major"]) || "CSE").toString().toUpperCase();
    const batch = parseInt(findValue(["Batch", "Batch Year", "Year", "Graduation Year"]) || "2025") || 2025;
    const cgpa = parseFloat(findValue(["CGPA", "GPA", "Score"]) || "0.0") || 0.0;
    const tenthPercentage = parseFloat(findValue(["TenthPercentage", "10th %", "10th Percentage", "10th"]) || "90") || 90;
    const twelfthPercentage = parseFloat(findValue(["TwelfthPercentage", "12th %", "12th Percentage", "12th", "Inter %"]) || "90") || 90;
    const activeBacklogs = parseInt(findValue(["ActiveBacklogs", "Active Backlogs", "Backlogs", "Current Backlogs"]) || "0") || 0;
    const historyOfBacklogs = parseInt(findValue(["HistoryOfBacklogs", "History Backlogs", "Total Backlogs"]) || "0") || 0;
    
    const rawSkills = findValue(["Skills", "Technical Skills", "Skillset"]) || "";
    let skills: string[] = ["General"];
    if (typeof rawSkills === "string" && rawSkills.trim().length > 0) {
      skills = rawSkills
        .split(/[;,|]/)
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (Array.isArray(rawSkills)) {
      skills = rawSkills;
    }

    return {
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      rollNo: String(rollNo).trim().toUpperCase(),
      branch: String(branch).trim(),
      batch,
      cgpa,
      tenthPercentage,
      twelfthPercentage,
      activeBacklogs,
      historyOfBacklogs,
      skills: skills.length > 0 ? skills : ["General"],
      gender: "Any",
    };
  }).filter((s) => s.email && s.email.includes("@"));
}
