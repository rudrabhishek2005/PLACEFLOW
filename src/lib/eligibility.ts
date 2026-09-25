export interface StudentEvaluationProfile {
  id?: string;
  name?: string;
  email?: string;
  rollNo?: string;
  cgpa?: number | null;
  activeBacklogs?: number | null;
  branch?: string | null;
  batch?: number | null;
  gender?: string | null;
}

export interface DriveCriteria {
  minCgpa?: number | null;
  maxBacklogs?: number | null;
  eligibleBranches?: string[] | null;
  eligibleBatches?: number[] | null;
  genderPreference?: string | null;
}

export interface EligibilityResult {
  isEligible: boolean;
  reasons: string[];
}

/**
 * Evaluates whether a student meets the 5 criteria for a drive:
 * 1. Minimum CGPA
 * 2. Maximum backlogs allowed
 * 3. Eligible branches (multi-select)
 * 4. Eligible batches (multi-select)
 * 5. Gender preference (optional: Any, Male only, Female only)
 */
export function evaluateEligibility(
  student: StudentEvaluationProfile | null,
  drive: DriveCriteria | null
): EligibilityResult {
  const reasons: string[] = [];

  if (!student || !drive) {
    return { isEligible: false, reasons: ["Student or drive details not available."] };
  }

  // 1. Minimum CGPA
  const studentCgpa = student.cgpa ?? 0;
  const minCgpa = drive.minCgpa ?? 0;
  if (studentCgpa < minCgpa) {
    reasons.push(`Your CGPA: ${studentCgpa.toFixed(2)} < Required: ${minCgpa.toFixed(2)}`);
  }

  // 2. Maximum Backlogs Allowed
  const activeBacklogs = student.activeBacklogs ?? 0;
  const maxBacklogs = drive.maxBacklogs ?? 0;
  if (activeBacklogs > maxBacklogs) {
    reasons.push(`Active Backlogs: ${activeBacklogs} > Max Allowed: ${maxBacklogs}`);
  }

  // 3. Eligible Branches
  const eligibleBranches = drive.eligibleBranches || [];
  if (eligibleBranches.length > 0 && student.branch) {
    const studentBranch = student.branch.toUpperCase().trim();
    const isBranchEligible = eligibleBranches.some(
      (b) => b.toUpperCase().trim() === studentBranch
    );
    if (!isBranchEligible) {
      reasons.push(`Branch: ${student.branch} not in [${eligibleBranches.join(", ")}]`);
    }
  }

  // 4. Eligible Batches
  const eligibleBatches = drive.eligibleBatches || [];
  if (eligibleBatches.length > 0 && student.batch) {
    if (!eligibleBatches.includes(student.batch)) {
      reasons.push(`Batch: ${student.batch} not in [${eligibleBatches.join(", ")}]`);
    }
  }

  // 5. Gender Preference
  const genderPref = drive.genderPreference?.trim();
  if (genderPref && genderPref !== "Any" && genderPref !== "ANY") {
    const studentGender = student.gender?.trim();
    if (studentGender && studentGender.toLowerCase() !== genderPref.toLowerCase()) {
      reasons.push(`Gender preference: ${genderPref} (Your profile: ${studentGender})`);
    }
  }

  return {
    isEligible: reasons.length === 0,
    reasons,
  };
}
