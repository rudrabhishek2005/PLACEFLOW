import { StudentData } from "@/lib/mock-data";

// Lazy-load XLSX only when an export or import action is executed
const getXLSX = async () => await import("xlsx");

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

export interface ParsedCollegeInput {
  name: string;
  subdomain: string;
  allowedDomains: string[];
  primaryColor?: string;
  branches: string[];
  maxOffersAllowed: number;
}

export interface ParsedPlatformUserInput {
  name: string;
  email: string;
  role: "STUDENT" | "COLLEGE_ADMIN" | "SUPER_ADMIN";
  college?: string;
  rollNo?: string;
  branch?: string;
  batch?: number;
  cgpa?: number;
  activeBacklogs?: number;
  tenthPercentage?: number;
  twelfthPercentage?: number;
  skills?: string[];
  password?: string;
}

/**
 * Bulletproof helper to trigger a clean .xlsx file download in all browsers
 */
export async function saveWorkbookAsXlsx(workbook: any, filename: string) {
  const XLSX = await getXLSX();
  // Ensure extension is .xlsx
  const safeFilename = filename.endsWith(".xlsx") ? filename : `${filename}.xlsx`;

  try {
    // Official SheetJS browser file-writing mechanism
    XLSX.writeFile(workbook, safeFilename);
  } catch (err) {
    console.warn("XLSX.writeFile failed, falling back to Blob download:", err);
    try {
      const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
      const blob = new Blob([excelBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.style.display = "none";
      anchor.href = url;
      anchor.download = safeFilename;

      document.body.appendChild(anchor);
      anchor.click();

      // Keep blob alive for 60 seconds so browser download manager never corrupts filename to UUID
      setTimeout(() => {
        try {
          document.body.removeChild(anchor);
          window.URL.revokeObjectURL(url);
        } catch {}
      }, 60000);
    } catch (fallbackErr) {
      console.error("All Excel download methods failed:", fallbackErr);
    }
  }
}

/**
 * Downloads a pre-formatted Excel (.xlsx) template for bulk student onboarding
 */
export async function downloadSampleExcelTemplate(tenantSubdomain: string = "amrita") {
  try {
    const anchor = document.createElement("a");
    anchor.href = "/api/templates/download?type=students&format=xlsx";
    anchor.download = "PlaceFlow_Student_Upload_Template.xlsx";
    document.body.appendChild(anchor);
    anchor.click();
    setTimeout(() => {
      try {
        document.body.removeChild(anchor);
      } catch {}
    }, 1000);
    return;
  } catch (e) {
    console.warn("Static template download failed, generating dynamically:", e);
  }

  const XLSX = await getXLSX();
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
  await saveWorkbookAsXlsx(workbook, "PlaceFlow_Student_Upload_Template.xlsx");
}

/**
 * Downloads a pre-formatted Excel (.xlsx) template for bulk college onboarding (Super Admin)
 */
export async function downloadCollegesExcelTemplate() {
  try {
    const anchor = document.createElement("a");
    anchor.href = "/templates/PlaceFlow_Colleges_Bulk_Template.xlsx";
    anchor.download = "PlaceFlow_Colleges_Bulk_Template.xlsx";
    document.body.appendChild(anchor);
    anchor.click();
    setTimeout(() => {
      try {
        document.body.removeChild(anchor);
      } catch {}
    }, 1000);
    return;
  } catch (e) {
    console.warn("Static template download failed, generating dynamically:", e);
  }

  const XLSX = await getXLSX();
  const sampleRows = [
    {
      "Name": "Indian Institute of Technology Madras",
      "Subdomain": "iitm",
      "AllowedDomains": "iitm.ac.in, smail.iitm.ac.in",
      "PrimaryColor": "#1e3a8a",
      "Branches": "CSE, ECE, EE, MECH, CIVIL, CHE, AERO",
      "MaxOffersAllowed": 2,
    },
    {
      "Name": "Amrita Vishwa Vidyapeetham",
      "Subdomain": "amrita",
      "AllowedDomains": "amrita.edu, cb.amrita.edu",
      "PrimaryColor": "#b91c1c",
      "Branches": "CSE, ECE, EEE, MECH, CIVIL, AI&DS, CYS",
      "MaxOffersAllowed": 2,
    },
    {
      "Name": "Vellore Institute of Technology",
      "Subdomain": "vit",
      "AllowedDomains": "vit.ac.in, vitstudent.ac.in",
      "PrimaryColor": "#047857",
      "Branches": "CSE, IT, ECE, EEE, MECH, BIOTECH",
      "MaxOffersAllowed": 3,
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet["!cols"] = [
    { wch: 38 },
    { wch: 15 },
    { wch: 35 },
    { wch: 14 },
    { wch: 42 },
    { wch: 18 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Colleges");
  await saveWorkbookAsXlsx(workbook, "PlaceFlow_Colleges_Bulk_Template.xlsx");
}

/**
 * Downloads a pre-formatted Excel (.xlsx) template for bulk platform user onboarding (Super Admin)
 */
export async function downloadPlatformUsersExcelTemplate() {
  try {
    const anchor = document.createElement("a");
    anchor.href = "/templates/PlaceFlow_Users_Bulk_Template.xlsx";
    anchor.download = "PlaceFlow_Users_Bulk_Template.xlsx";
    document.body.appendChild(anchor);
    anchor.click();
    setTimeout(() => {
      try {
        document.body.removeChild(anchor);
      } catch {}
    }, 1000);
    return;
  } catch (e) {
    console.warn("Static template download failed, generating dynamically:", e);
  }

  const XLSX = await getXLSX();
  const sampleRows = [
    {
      "Name": "Dr. Ramesh Nair",
      "Email": "tpo@amrita.edu",
      "Role": "COLLEGE_ADMIN",
      "College": "amrita",
      "RollNo": "",
      "Branch": "",
      "Batch": "",
      "CGPA": "",
      "ActiveBacklogs": "",
      "Skills": "",
    },
    {
      "Name": "Aarav Sharma",
      "Email": "aarav.cse25@amrita.edu",
      "Role": "STUDENT",
      "College": "amrita",
      "RollNo": "AM.EN.U4CSE21001",
      "Branch": "CSE",
      "Batch": 2025,
      "CGPA": 8.75,
      "ActiveBacklogs": 0,
      "Skills": "React; Next.js; Node.js; PostgreSQL",
    },
    {
      "Name": "Sneha Reddy",
      "Email": "sneha.ece25@amrita.edu",
      "Role": "STUDENT",
      "College": "amrita",
      "RollNo": "AM.EN.U4ECE21045",
      "Branch": "ECE",
      "Batch": 2025,
      "CGPA": 9.10,
      "ActiveBacklogs": 0,
      "Skills": "Embedded C; VLSI; Python; Verilog",
    },
  ];

  const worksheet = XLSX.utils.json_to_sheet(sampleRows);
  worksheet["!cols"] = [
    { wch: 22 }, // Name
    { wch: 30 }, // Email
    { wch: 16 }, // Role
    { wch: 16 }, // College
    { wch: 20 }, // RollNo
    { wch: 12 }, // Branch
    { wch: 10 }, // Batch
    { wch: 10 }, // CGPA
    { wch: 15 }, // ActiveBacklogs
    { wch: 38 }, // Skills
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Platform Users");
  await saveWorkbookAsXlsx(workbook, "PlaceFlow_Users_Bulk_Template.xlsx");
}

/**
 * Exports real student data into a comprehensive Excel (.xlsx) file
 */
export async function exportStudentsToExcel(
  students: StudentData[],
  tenantName: string = "PlaceFlow",
  customSheetName: string = "Student Directory",
  customFilename?: string
) {
  const XLSX = await getXLSX();
  const exportRows = students.map((s, idx) => ({
    "S.No": idx + 1,
    "Full Name": s.name || "",
    "Email Address": s.email || "",
    "Roll Number": s.rollNo || "",
    "Branch / Dept": s.branch || "",
    "Batch Year": s.batch || 2025,
    "Current CGPA": s.cgpa || 0,
    "10th %": s.tenthPercentage ? `${s.tenthPercentage}%` : "N/A",
    "12th %": s.twelfthPercentage ? `${s.twelfthPercentage}%` : "N/A",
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

  worksheet["!cols"] = [
    { wch: 6 },  // S.No
    { wch: 24 }, // Full Name
    { wch: 32 }, // Email Address
    { wch: 22 }, // Roll Number
    { wch: 18 }, // Branch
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
  const safeSheet = customSheetName.slice(0, 31);
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheet);

  const sanitizedTenant = tenantName.replace(/[^a-zA-Z0-9_-]/g, "_");
  const timestamp = new Date().toISOString().split("T")[0];
  const filename = customFilename || `${sanitizedTenant}_Students_Export_${timestamp}.xlsx`;
  await saveWorkbookAsXlsx(workbook, filename);
}

/**
 * Generates a comprehensive multi-sheet Excel workbook where each branch
 * has its own dedicated worksheet tab, preceded by a Master Sheet.
 */
export async function exportStudentsBranchWiseToExcel(
  students: StudentData[],
  tenantName: string = "PlaceFlow"
) {
  const XLSX = await getXLSX();
  const workbook = XLSX.utils.book_new();

  const createStudentRows = (list: StudentData[]) =>
    list.map((s, idx) => ({
      "S.No": idx + 1,
      "Full Name": s.name || "",
      "Email Address": s.email || "",
      "Roll Number": s.rollNo || "",
      "Branch / Dept": s.branch || "",
      "Batch Year": s.batch || 2025,
      "Current CGPA": s.cgpa || 0,
      "10th %": s.tenthPercentage ? `${s.tenthPercentage}%` : "N/A",
      "12th %": s.twelfthPercentage ? `${s.twelfthPercentage}%` : "N/A",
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

  const colWidths = [
    { wch: 6 },  // S.No
    { wch: 24 }, // Full Name
    { wch: 32 }, // Email Address
    { wch: 22 }, // Roll Number
    { wch: 18 }, // Branch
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

  // 1. Master Tab: All Students Combined
  const masterWs = XLSX.utils.json_to_sheet(createStudentRows(students));
  masterWs["!cols"] = colWidths;
  XLSX.utils.book_append_sheet(workbook, masterWs, "All Branches Combined");

  // 2. Group students by branch
  const branchMap: Record<string, StudentData[]> = {};
  students.forEach((s) => {
    const b = (s.branch || "General").trim();
    if (!branchMap[b]) branchMap[b] = [];
    branchMap[b].push(s);
  });

  // Sort branches alphabetically
  const sortedBranches = Object.keys(branchMap).sort();

  sortedBranches.forEach((branchName) => {
    const branchStudents = branchMap[branchName];
    const ws = XLSX.utils.json_to_sheet(createStudentRows(branchStudents));
    ws["!cols"] = colWidths;
    // Excel sheet name max length is 31 chars and cannot contain: \ / ? * [ ] :
    const cleanSheetName = branchName.replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
    XLSX.utils.book_append_sheet(workbook, ws, cleanSheetName);
  });

  const sanitizedTenant = tenantName.replace(/[^a-zA-Z0-9_-]/g, "_");
  const timestamp = new Date().toISOString().split("T")[0];
  await saveWorkbookAsXlsx(workbook, `${sanitizedTenant}_BranchWise_Students_${timestamp}.xlsx`);
}

/**
 * Generates and downloads the official company-wise applicants Excel workbook (.xlsx).
 * Contains the 10 mandatory columns:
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
export async function exportDriveApplicantsToExcel(
  drive: { id: string; companyName: string; roleTitle?: string },
  driveApplications: { studentId: string; status?: string }[],
  students: StudentData[],
  filterBranch?: string
) {
  const XLSX = await getXLSX();
  const origin = typeof window !== "undefined" ? window.location.origin : "https://www.placeflow.in";
  const rows: any[] = [];
  const resumeLinks: { row: number; url: string }[] = [];

  const filteredApps = driveApplications.filter((app) => {
    if (!filterBranch || filterBranch === "ALL") return true;
    const s = students.find((st) => st.id === app.studentId);
    if (!s) return false;
    const sBranch = (s.branch || "").trim().toUpperCase();
    const fBranch = filterBranch.trim().toUpperCase();
    return sBranch === fBranch || sBranch.replace(/[^A-Z0-9]/g, "") === fBranch.replace(/[^A-Z0-9]/g, "");
  });

  filteredApps.forEach((app, idx) => {
    const s = students.find((st) => st.id === app.studentId);
    const rowIdx = idx + 1; // 1-based data row (header is 0)

    const hasResume = Boolean(s?.resumeUrl || s?.resumeName);
    let resumeUrlStr = "Resume Not Uploaded";

    if (hasResume) {
      resumeUrlStr = `${origin}/api/students/resume?studentId=${s?.id || app.studentId}`;
      resumeLinks.push({ row: rowIdx, url: resumeUrlStr });
    }

    rows.push({
      "S. No.": rowIdx,
      "Student Name": s?.name || "N/A",
      "Roll Number": s?.rollNo || "N/A",
      "Email ID": s?.email || "N/A",
      "Mobile Number": s?.phone || "N/A",
      "Department / Branch": s?.branch || "CSE",
      "10th Percentage": s?.tenthPercentage !== null && s?.tenthPercentage !== undefined ? `${s.tenthPercentage}%` : "N/A",
      "12th Percentage": s?.twelfthPercentage !== null && s?.twelfthPercentage !== undefined ? `${s.twelfthPercentage}%` : "N/A",
      "B.Tech CGPA": s?.cgpa !== null && s?.cgpa !== undefined ? Number(s.cgpa).toFixed(2) : "0.00",
      "Resume Public Link": resumeUrlStr,
    });
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Set clickable hyperlinks for Resume Public Link (column index 9)
  resumeLinks.forEach((item) => {
    const cellRef = XLSX.utils.encode_cell({ c: 9, r: item.row });
    if (worksheet[cellRef]) {
      worksheet[cellRef].l = {
        Target: item.url,
        Tooltip: "Click to open candidate resume",
      };
    }
  });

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
  const branchLabel = filterBranch && filterBranch !== "ALL" ? ` - ${filterBranch}` : "";
  const safeSheet = `${(drive.companyName || "Drive").slice(0, 18)}${branchLabel} Apps`.slice(0, 31);
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheet);

  const sanitizedCompany = (drive.companyName || "Company").replace(/[^a-zA-Z0-9_-]/g, "_");
  const branchSuffix = filterBranch && filterBranch !== "ALL" ? `_${filterBranch.replace(/[^a-zA-Z0-9_-]/g, "_")}` : "";
  const dateStamp = new Date().toISOString().split("T")[0];
  await saveWorkbookAsXlsx(workbook, `${sanitizedCompany}${branchSuffix}_Applicants_${dateStamp}.xlsx`);
}

/**
 * Exports Drive applicants grouped into separate sheets per branch
 */
export async function exportDriveApplicantsBranchWiseToExcel(
  drive: { id: string; companyName: string; roleTitle?: string },
  driveApplications: { studentId: string; status?: string }[],
  students: StudentData[]
) {
  const XLSX = await getXLSX();
  const origin = typeof window !== "undefined" ? window.location.origin : "https://www.placeflow.in";
  const workbook = XLSX.utils.book_new();

  const cols = [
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

  const buildSheetForApps = (apps: typeof driveApplications) => {
    const rows: any[] = [];
    const links: { row: number; url: string }[] = [];

    apps.forEach((app, idx) => {
      const s = students.find((st) => st.id === app.studentId);
      const rowIdx = idx + 1;
      const hasResume = Boolean(s?.resumeUrl || s?.resumeName);
      let resumeUrlStr = "Resume Not Uploaded";

      if (hasResume) {
        resumeUrlStr = `${origin}/api/students/resume?studentId=${s?.id || app.studentId}`;
        links.push({ row: rowIdx, url: resumeUrlStr });
      }

      rows.push({
        "S. No.": rowIdx,
        "Student Name": s?.name || "N/A",
        "Roll Number": s?.rollNo || "N/A",
        "Email ID": s?.email || "N/A",
        "Mobile Number": s?.phone || "N/A",
        "Department / Branch": s?.branch || "CSE",
        "10th Percentage": s?.tenthPercentage !== null && s?.tenthPercentage !== undefined ? `${s.tenthPercentage}%` : "N/A",
        "12th Percentage": s?.twelfthPercentage !== null && s?.twelfthPercentage !== undefined ? `${s.twelfthPercentage}%` : "N/A",
        "B.Tech CGPA": s?.cgpa !== null && s?.cgpa !== undefined ? Number(s.cgpa).toFixed(2) : "0.00",
        "Resume Public Link": resumeUrlStr,
      });
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    links.forEach((item) => {
      const cellRef = XLSX.utils.encode_cell({ c: 9, r: item.row });
      if (ws[cellRef]) {
        ws[cellRef].l = { Target: item.url, Tooltip: "Click to open candidate resume" };
      }
    });
    ws["!cols"] = cols;
    return ws;
  };

  // 1. All Applicants Tab
  const masterSheet = buildSheetForApps(driveApplications);
  XLSX.utils.book_append_sheet(workbook, masterSheet, "All Applicants");

  // 2. Branch-specific tabs
  const branchMap: Record<string, typeof driveApplications> = {};
  driveApplications.forEach((app) => {
    const s = students.find((st) => st.id === app.studentId);
    const b = (s?.branch || "General").trim();
    if (!branchMap[b]) branchMap[b] = [];
    branchMap[b].push(app);
  });

  Object.keys(branchMap).sort().forEach((bName) => {
    const ws = buildSheetForApps(branchMap[bName]);
    const cleanSheet = bName.replace(/[\\/?*[\]:]/g, "_").slice(0, 31);
    XLSX.utils.book_append_sheet(workbook, ws, cleanSheet);
  });

  const sanitizedCompany = (drive.companyName || "Company").replace(/[^a-zA-Z0-9_-]/g, "_");
  const dateStamp = new Date().toISOString().split("T")[0];
  await saveWorkbookAsXlsx(workbook, `${sanitizedCompany}_BranchWise_Applicants_${dateStamp}.xlsx`);
}

/**
 * Parses an uploaded Excel (.xlsx, .xls) or CSV file into clean Student input objects
 */
export async function parseExcelOrCsvFile(file: File): Promise<ParsedStudentInput[]> {
  const XLSX = await getXLSX();
  const dataBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(dataBuffer, { type: "array" });
  
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  return rawRows.map((row) => {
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

/**
 * Parses an uploaded Excel (.xlsx, .xls) or CSV file into clean College Tenant input objects
 */
export async function parseCollegesExcelFile(file: File): Promise<ParsedCollegeInput[]> {
  const XLSX = await getXLSX();
  const dataBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(dataBuffer, { type: "array" });
  
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  return rawRows.map((row) => {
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

    const name = findValue(["Name", "College Name", "University Name", "College", "Tenant"]) || "";
    let subdomain = findValue(["Subdomain", "Code", "Short Name", "Prefix"]) || "";
    if (!subdomain && name) {
      subdomain = name.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10);
    }

    const rawDomains = findValue(["AllowedDomains", "Allowed Domains", "Domains", "Domain"]) || "";
    const allowedDomains = typeof rawDomains === "string"
      ? rawDomains.split(/[;,|]/).map((d) => d.trim().toLowerCase()).filter(Boolean)
      : Array.isArray(rawDomains) ? rawDomains : [];

    const primaryColor = findValue(["PrimaryColor", "Primary Color", "Theme Color", "Color"]) || "#4f46e5";

    const rawBranches = findValue(["Branches", "Departments", "Programs"]) || "";
    const branches = typeof rawBranches === "string" && rawBranches.trim()
      ? rawBranches.split(/[;,|]/).map((b) => b.trim().toUpperCase()).filter(Boolean)
      : ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"];

    const maxOffersAllowed = parseInt(findValue(["MaxOffersAllowed", "Max Offers", "Max Offers Allowed", "Offers Limit"]) || "2") || 2;

    return {
      name: String(name).trim(),
      subdomain: String(subdomain).toLowerCase().trim().replace(/[^a-z0-9-]/g, ""),
      allowedDomains,
      primaryColor: String(primaryColor).trim(),
      branches,
      maxOffersAllowed,
    };
  }).filter((c) => c.name && c.subdomain);
}

/**
 * Parses an uploaded Excel (.xlsx, .xls) or CSV file into clean Platform User input objects
 */
export async function parsePlatformUsersExcelFile(file: File): Promise<ParsedPlatformUserInput[]> {
  const XLSX = await getXLSX();
  const dataBuffer = await file.arrayBuffer();
  const workbook = XLSX.read(dataBuffer, { type: "array" });
  
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  return rawRows.map((row) => {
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

    const name = findValue(["Name", "Full Name", "User Name", "FullName"]) || "User";
    const email = findValue(["Email", "Email ID", "Email Address", "Mail", "EmailId"]) || "";
    
    // Role parsing
    const rawRole = (findValue(["Role", "User Role", "Account Type", "Type"]) || "STUDENT").toString().toUpperCase().trim();
    let role: "STUDENT" | "COLLEGE_ADMIN" | "SUPER_ADMIN" = "STUDENT";
    if (rawRole.includes("SUPER") || rawRole.includes("SUPER_ADMIN")) {
      role = "SUPER_ADMIN";
    } else if (rawRole.includes("ADMIN") || rawRole.includes("TPO") || rawRole.includes("OFFICER")) {
      role = "COLLEGE_ADMIN";
    }

    const college = findValue(["College", "University", "Tenant", "Subdomain", "Campus"]) || "";
    const rollNo = findValue(["RollNo", "Roll No", "Roll Number", "Register No", "RegNo", "Roll_No"]) || "";
    const branch = (findValue(["Branch", "Department", "Dept", "Major"]) || "CSE").toString().toUpperCase();
    const batch = parseInt(findValue(["Batch", "Batch Year", "Year"]) || "2025") || 2025;
    const cgpa = parseFloat(findValue(["CGPA", "GPA", "Score"]) || "0.0") || 0.0;
    const activeBacklogs = parseInt(findValue(["ActiveBacklogs", "Active Backlogs", "Backlogs"]) || "0") || 0;
    const tenthPercentage = parseFloat(findValue(["TenthPercentage", "10th %", "10th"]) || "90") || 90;
    const twelfthPercentage = parseFloat(findValue(["TwelfthPercentage", "12th %", "12th"]) || "90") || 90;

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
      role,
      college: String(college).trim(),
      rollNo: String(rollNo).trim().toUpperCase(),
      branch: String(branch).trim(),
      batch,
      cgpa,
      activeBacklogs,
      tenthPercentage,
      twelfthPercentage,
      skills: skills.length > 0 ? skills : ["General"],
    };
  }).filter((u) => u.email && u.email.includes("@"));
}

/**
 * Downloads pre-formatted Attendance Excel Template
 */
export async function downloadAttendanceExcelTemplate() {
  const XLSX = await getXLSX();
  const sampleRows = [
    {
      "Roll Number": "CB.EN.U4CSE21088",
      "Status": "PRESENT",
      "Student Name": "Vikramaditya S",
    },
    {
      "Roll Number": "CB.EN.U4AIE21055",
      "Status": "PRESENT",
      "Student Name": "Devika Nair",
    },
    {
      "Roll Number": "CB.EN.U4ECE21032",
      "Status": "ABSENT",
      "Student Name": "Rahul M",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws["!cols"] = [{ wch: 22 }, { wch: 14 }, { wch: 24 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Attendance");
  await saveWorkbookAsXlsx(wb, "PlaceFlow_Attendance_Template.xlsx");
}

/**
 * Downloads pre-formatted Bulk Offers Excel Template
 */
export async function downloadOffersExcelTemplate(
  companyName: string = "Visiting Company",
  defaultCtc: number = 18.0,
  defaultRole: string = "Software Development Engineer"
) {
  const XLSX = await getXLSX();
  const sampleRows = [
    {
      "Roll Number": "CB.EN.U4CSE21088",
      "Offered CTC (LPA)": defaultCtc,
      "Job Role": defaultRole,
      "Student Name": "Vikramaditya S",
    },
    {
      "Roll Number": "CB.EN.U4AIE21055",
      "Offered CTC (LPA)": defaultCtc,
      "Job Role": defaultRole,
      "Student Name": "Devika Nair",
    },
  ];

  const ws = XLSX.utils.json_to_sheet(sampleRows);
  ws["!cols"] = [{ wch: 22 }, { wch: 18 }, { wch: 32 }, { wch: 24 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Selected Offers");
  await saveWorkbookAsXlsx(wb, `PlaceFlow_Bulk_Offers_${companyName.replace(/[^a-zA-Z0-9]/g, "_")}.xlsx`);
}

/**
 * Parses Attendance file (.xlsx, .xls, .csv)
 */
export async function parseAttendanceExcelFile(
  file: File
): Promise<Array<{ rollNo: string; status: "PRESENT" | "ABSENT"; studentName?: string }>> {
  const XLSX = await getXLSX();
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  const findValue = (row: any, keys: string[]): any => {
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

  const results: Array<{ rollNo: string; status: "PRESENT" | "ABSENT"; studentName?: string }> = [];

  for (const row of rawRows) {
    const rollNo = findValue(row, ["Roll Number", "RollNo", "Roll No", "Register No", "RegNo", "Registration Number", "Roll_No"]);
    if (!rollNo) continue;

    const rawStatus = String(findValue(row, ["Status", "Attendance", "Gate Status", "Present", "State"]) || "PRESENT").toUpperCase();
    const status: "PRESENT" | "ABSENT" = rawStatus.includes("ABS") || rawStatus === "A" || rawStatus === "FALSE" ? "ABSENT" : "PRESENT";
    const studentName = findValue(row, ["Student Name", "Name", "Student", "Candidate"]);

    results.push({
      rollNo: String(rollNo).trim().toUpperCase(),
      status,
      studentName: studentName ? String(studentName).trim() : undefined,
    });
  }

  return results;
}

/**
 * Parses Bulk Offers file (.xlsx, .xls, .csv)
 */
export async function parseOffersExcelFile(
  file: File,
  fallbackCtc: number = 0,
  fallbackRole: string = "Hired Graduate"
): Promise<Array<{ rollNo: string; ctcLpa: number; roleTitle: string; studentName?: string }>> {
  const XLSX = await getXLSX();
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[] = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

  const findValue = (row: any, keys: string[]): any => {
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

  const results: Array<{ rollNo: string; ctcLpa: number; roleTitle: string; studentName?: string }> = [];

  for (const row of rawRows) {
    const rollNo = findValue(row, ["Roll Number", "RollNo", "Roll No", "Register No", "RegNo", "Registration Number", "Roll_No"]);
    if (!rollNo) continue;

    const rawCtc = findValue(row, ["Offered CTC (LPA)", "CTC (LPA)", "CTC", "Package", "Offered Package", "Package (LPA)", "Salary", "LPA"]);
    const parsedCtc = parseFloat(String(rawCtc || fallbackCtc).replace(/[^0-9.]/g, "")) || fallbackCtc;

    const roleTitle = String(
      findValue(row, ["Job Role", "Role Title", "Designation", "Position", "Role", "Title"]) || fallbackRole
    ).trim();

    const studentName = findValue(row, ["Student Name", "Name", "Student", "Candidate"]);

    results.push({
      rollNo: String(rollNo).trim().toUpperCase(),
      ctcLpa: parsedCtc,
      roleTitle,
      studentName: studentName ? String(studentName).trim() : undefined,
    });
  }

  return results;
}

/**
 * Exports platform users to Excel using dynamic SheetJS
 */
export async function exportPlatformUsersToExcel(users: any[]) {
  const XLSX = await getXLSX();
  const exportData = users.map((u, idx) => ({
    "S.No": idx + 1,
    "Name": u.name,
    "Email": u.email,
    "Role": u.role,
    "College / Workspace": u.tenantName || "Global Platform",
    "Roll Number": u.studentProfile?.rollNo || "N/A",
    "Branch": u.studentProfile?.branch || "N/A",
    "Batch": u.studentProfile?.batch || "N/A",
    "CGPA": u.studentProfile?.cgpa ?? "N/A",
    "Active Backlogs": u.studentProfile?.activeBacklogs ?? "N/A",
    "Skills": Array.isArray(u.studentProfile?.skills)
      ? u.studentProfile.skills.join(", ")
      : u.studentProfile?.skills || "N/A",
    "Created Date": new Date(u.createdAt).toLocaleDateString(),
  }));

  const worksheet = XLSX.utils.json_to_sheet(exportData);
  worksheet["!cols"] = [
    { wch: 6 },
    { wch: 22 },
    { wch: 28 },
    { wch: 16 },
    { wch: 30 },
    { wch: 18 },
    { wch: 12 },
    { wch: 10 },
    { wch: 10 },
    { wch: 15 },
    { wch: 35 },
    { wch: 14 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "PlaceFlow Users");
  await saveWorkbookAsXlsx(workbook, `PlaceFlow_Platform_Users_${new Date().toISOString().split("T")[0]}.xlsx`);
}
