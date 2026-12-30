export interface StudentEvaluationProfile {
  id?: string;
  name?: string;
  email?: string;
  rollNo?: string;
  cgpa?: number | null;
  activeBacklogs?: number | null;
  historyOfBacklogs?: number | null;
  tenthPercentage?: number | null;
  twelfthPercentage?: number | null;
  branch?: string | null;
  batch?: number | null;
  gender?: string | null;
}

export interface DriveCriteria {
  minCgpa?: number | null;
  maxBacklogs?: number | null;
  maxHistoryOfBacklogs?: number | null;
  minTenthPercentage?: number | null;
  minTwelfthPercentage?: number | null;
  eligibleBranches?: string[] | null;
  eligibleBatches?: number[] | null;
  genderPreference?: string | null;
  deadline?: string | Date | null;
}

export interface EligibilityResult {
  isEligible: boolean;
  reasons: string[];
}

/**
 * Evaluates whether a student meets the criteria for a drive:
 * 1. Minimum CGPA (with floating point epsilon precision)
 * 2. Maximum active backlogs allowed
 * 3. Maximum history of backlogs allowed
 * 4. Minimum 10th Standard %
 * 5. Minimum 12th / Diploma %
 * 6. Eligible branches (case & whitespace insensitive)
 * 7. Eligible graduation batches
 * 8. Gender preference (Any, Male, Female)
 * 9. Application deadline check
 */
export function evaluateEligibility(
  student: StudentEvaluationProfile | null,
  drive: DriveCriteria | null
): EligibilityResult {
  const reasons: string[] = [];

  if (!student || !drive) {
    return { isEligible: false, reasons: ["Student or drive details not available."] };
  }

  // 1. Minimum CGPA (Epsilon tolerance of 0.0001 to prevent IEEE-754 precision edge cases)
  const studentCgpa = student.cgpa ?? 0;
  const minCgpa = drive.minCgpa ?? 0;
  if (minCgpa > 0 && studentCgpa + 0.0001 < minCgpa) {
    reasons.push(`Your CGPA: ${studentCgpa.toFixed(2)} < Required: ${minCgpa.toFixed(2)}`);
  }

  // 2. Maximum Active Backlogs Allowed
  const activeBacklogs = student.activeBacklogs ?? 0;
  const maxBacklogs = drive.maxBacklogs ?? 0;
  if (activeBacklogs > maxBacklogs) {
    reasons.push(`Active Backlogs: ${activeBacklogs} > Max Allowed: ${maxBacklogs}`);
  }

  // 3. Maximum History of Backlogs Allowed
  if (drive.maxHistoryOfBacklogs !== undefined && drive.maxHistoryOfBacklogs !== null) {
    const historyOfBacklogs = student.historyOfBacklogs ?? 0;
    if (historyOfBacklogs > drive.maxHistoryOfBacklogs) {
      reasons.push(`Arrears History: ${historyOfBacklogs} > Max Allowed: ${drive.maxHistoryOfBacklogs}`);
    }
  }

  // 4. Minimum 10th Standard Percentage
  if (drive.minTenthPercentage && drive.minTenthPercentage > 0) {
    const student10th = student.tenthPercentage ?? 0;
    if (student10th + 0.0001 < drive.minTenthPercentage) {
      reasons.push(`10th Marks: ${student10th.toFixed(1)}% < Required: ${drive.minTenthPercentage.toFixed(1)}%`);
    }
  }

  // 5. Minimum 12th / Diploma Percentage
  if (drive.minTwelfthPercentage && drive.minTwelfthPercentage > 0) {
    const student12th = student.twelfthPercentage ?? 0;
    if (student12th + 0.0001 < drive.minTwelfthPercentage) {
      reasons.push(`12th / Diploma: ${student12th.toFixed(1)}% < Required: ${drive.minTwelfthPercentage.toFixed(1)}%`);
    }
  }

  // 6. Eligible Branches (Case and whitespace insensitive)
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

  // 7. Eligible Batches
  const eligibleBatches = (drive.eligibleBatches || []).map((b) => Number(b)).filter((b) => !isNaN(b));
  if (eligibleBatches.length > 0 && student.batch !== undefined && student.batch !== null) {
    const studentBatch = Number(student.batch);
    if (!isNaN(studentBatch) && !eligibleBatches.includes(studentBatch)) {
      reasons.push(`Batch: Class of ${studentBatch} not in [${eligibleBatches.join(", ")}]`);
    }
  }

  // 8. Gender Preference (Strict Enforcement)
  const genderPref = drive.genderPreference?.trim();
  if (genderPref && genderPref.toUpperCase() !== "ANY" && genderPref.toUpperCase() !== "ALL" && genderPref !== "") {
    const normalizedPref = genderPref.replace(/\s*only\s*/gi, "").trim().toLowerCase();
    const studentGender = student.gender?.trim().toLowerCase();
    if (!studentGender) {
      reasons.push(`Gender requirement: ${genderPref} (Please update your gender in Profile)`);
    } else if (studentGender !== normalizedPref) {
      reasons.push(`Gender requirement: ${genderPref} (Your profile: ${student.gender})`);
    }
  }

  // 9. Application Deadline Check
  if (drive.deadline) {
    const deadlineDate = new Date(drive.deadline);
    if (!isNaN(deadlineDate.getTime()) && deadlineDate.getTime() < Date.now()) {
      reasons.push("Application deadline for this drive has expired.");
    }
  }

  return {
    isEligible: reasons.length === 0,
    reasons,
  };
}
