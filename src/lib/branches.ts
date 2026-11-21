/**
 * Standard Academic Engineering Branches for B.Tech & M.Tech Programs
 * Used across TPO (College Admin), Student Profiles, Placement Filters, and Excel Exports
 */

export interface BranchInfo {
  code: string;
  name: string;
  degree: "B.Tech" | "M.Tech" | "Other";
}

export const BTECH_BRANCHES: BranchInfo[] = [
  { code: "CSE", name: "Computer Science & Engineering", degree: "B.Tech" },
  { code: "AI & DS", name: "Artificial Intelligence & Data Science", degree: "B.Tech" },
  { code: "AI & ML", name: "Artificial Intelligence & Machine Learning", degree: "B.Tech" },
  { code: "CYS", name: "Computer Science & Cyber Security", degree: "B.Tech" },
  { code: "IT", name: "Information Technology", degree: "B.Tech" },
  { code: "ECE", name: "Electronics & Communication Engineering", degree: "B.Tech" },
  { code: "EEE", name: "Electrical & Electronics Engineering", degree: "B.Tech" },
  { code: "EIE", name: "Electronics & Instrumentation Engineering", degree: "B.Tech" },
  { code: "MECH", name: "Mechanical Engineering", degree: "B.Tech" },
  { code: "CIVIL", name: "Civil Engineering", degree: "B.Tech" },
  { code: "CHE", name: "Chemical Engineering", degree: "B.Tech" },
  { code: "AERO", name: "Aerospace Engineering", degree: "B.Tech" },
  { code: "AUTO", name: "Automobile Engineering", degree: "B.Tech" },
  { code: "BIOTECH", name: "Biotechnology", degree: "B.Tech" },
  { code: "BIOMEDICAL", name: "Biomedical Engineering", degree: "B.Tech" },
  { code: "ROBOTICS", name: "Robotics & Automation", degree: "B.Tech" },
  { code: "MECHATRONICS", name: "Mechatronics Engineering", degree: "B.Tech" },
  { code: "DATA SCIENCE", name: "Data Science & Analytics", degree: "B.Tech" },
];

export const MTECH_BRANCHES: BranchInfo[] = [
  { code: "M.Tech CSE", name: "M.Tech Computer Science & Engineering", degree: "M.Tech" },
  { code: "M.Tech AI & ML", name: "M.Tech Artificial Intelligence & Machine Learning", degree: "M.Tech" },
  { code: "M.Tech Data Science", name: "M.Tech Data Science & Big Data", degree: "M.Tech" },
  { code: "M.Tech CYS", name: "M.Tech Cyber Security", degree: "M.Tech" },
  { code: "M.Tech VLSI", name: "M.Tech VLSI Design & Microelectronics", degree: "M.Tech" },
  { code: "M.Tech Embedded Systems", name: "M.Tech Embedded Systems & IoT", degree: "M.Tech" },
  { code: "M.Tech Communication", name: "M.Tech Communication Systems & Signal Processing", degree: "M.Tech" },
  { code: "M.Tech Power Systems", name: "M.Tech Power Systems & Power Electronics", degree: "M.Tech" },
  { code: "M.Tech Thermal", name: "M.Tech Thermal & Fluid Engineering", degree: "M.Tech" },
  { code: "M.Tech CAD/CAM", name: "M.Tech CAD/CAM & Robotics", degree: "M.Tech" },
  { code: "M.Tech Structural", name: "M.Tech Structural Engineering", degree: "M.Tech" },
  { code: "M.Tech Environmental", name: "M.Tech Environmental Engineering", degree: "M.Tech" },
  { code: "M.Tech Biotech", name: "M.Tech Biotechnology", degree: "M.Tech" },
];

export const ALL_BRANCH_CODES: string[] = [
  ...BTECH_BRANCHES.map((b) => b.code),
  ...MTECH_BRANCHES.map((b) => b.code),
];

/**
 * Normalizes branch strings for tolerant comparison across formats
 * (e.g. "AI & DS" vs "AI&DS" vs "aie", "M.Tech CSE" vs "MTECH CSE")
 */
export function normalizeBranch(branch: string | null | undefined): string {
  if (!branch) return "";
  const cleaned = branch.trim().toUpperCase();
  
  // Specific common abbreviations
  if (cleaned === "AI&DS" || cleaned === "AIDS" || cleaned === "AI-DS" || cleaned === "AI_DS") return "AI & DS";
  if (cleaned === "AI&ML" || cleaned === "AIML" || cleaned === "AI-ML" || cleaned === "AIE") return "AI & ML";
  if (cleaned.startsWith("MTECH") || cleaned.startsWith("M-TECH") || cleaned.startsWith("M TECH")) {
    return cleaned.replace(/^M[- ]?TECH\s*/, "M.Tech ");
  }
  return cleaned;
}

/**
 * Determines whether a given branch code belongs to B.Tech programs
 */
export function isBTechBranch(branch: string | null | undefined): boolean {
  if (!branch) return false;
  const norm = normalizeBranch(branch);
  if (norm.startsWith("M.TECH") || norm.startsWith("MTECH")) return false;
  return BTECH_BRANCHES.some(
    (b) => b.code.toUpperCase() === norm || normalizeBranch(b.code) === norm
  );
}

/**
 * Determines whether a given branch code belongs to M.Tech programs
 */
export function isMTechBranch(branch: string | null | undefined): boolean {
  if (!branch) return false;
  const norm = normalizeBranch(branch);
  if (norm.startsWith("M.TECH") || norm.startsWith("MTECH")) return true;
  return MTECH_BRANCHES.some(
    (b) => b.code.toUpperCase() === norm || normalizeBranch(b.code) === norm
  );
}

/**
 * Checks whether a candidate student branch satisfies the TPO filter selection.
 * Handles "ALL", degree level filters ("DEGREE:BTECH", "DEGREE:MTECH"), and specific branch codes.
 */
export function matchesBranchFilter(studentBranch: string | null | undefined, filterBranch: string): boolean {
  if (!filterBranch || filterBranch === "ALL") return true;
  if (!studentBranch) return false;

  const sNorm = normalizeBranch(studentBranch);
  const fNorm = normalizeBranch(filterBranch);

  if (filterBranch === "DEGREE:BTECH") {
    return isBTechBranch(studentBranch) || (!isMTechBranch(studentBranch) && !sNorm.startsWith("M."));
  }

  if (filterBranch === "DEGREE:MTECH") {
    return isMTechBranch(studentBranch) || sNorm.startsWith("M.TECH") || sNorm.startsWith("MTECH");
  }

  // Exact or normalized match
  if (studentBranch.toUpperCase() === filterBranch.toUpperCase()) return true;
  if (sNorm === fNorm) return true;

  // Stripped alphanumeric match (handles "AI&DS" == "AI & DS", "M.Tech CSE" == "MTech CSE")
  const strippedS = sNorm.replace(/[^A-Z0-9]/g, "");
  const strippedF = fNorm.replace(/[^A-Z0-9]/g, "");
  return strippedS.length > 0 && strippedS === strippedF;
}
