export interface TenantData {
  id: string;
  name: string;
  subdomain: string;
  logoUrl?: string | null;
  primaryColor?: string | null;
  accentColor?: string | null;
  allowedDomains: string[];
  branches: string[];
  maxOffersAllowed: number;
  totalStudents?: number;
  placedStudents?: number;
  activeDrives?: number;
  avgPackageLpa?: number;
  highestPackageLpa?: number;
}

export interface DriveRoundData {
  id?: string;
  roundNumber: number;
  name: string;
  mode: "ONLINE" | "OFFLINE" | "VIDEO_CALL" | "HYBRID";
  venue?: string | null;
  date?: string | null;
  description?: string | null;
}

export interface DriveQuestion {
  id: string;
  question: string;
  type: "TEXT" | "YES_NO" | "SELECT";
  options?: string[];
  required: boolean;
}

export interface DriveData {
  id: string;
  tenantId: string;
  companyName: string;
  companyLogo?: string | null;
  companyWebsite?: string | null;
  roleTitle: string;
  jobDescription: string;
  location: string;
  workMode?: string | null;
  modeOfVisit?: string | null;
  externalLink?: string | null;
  ctcLpa?: number | null;
  ctcRange?: string | null;
  stipendPerMonth?: number | null;
  stipendRange?: string | null;
  isCtcConfidential?: boolean;
  pptDate?: string | null;
  pptTime?: string | null;
  pptMode?: "ONLINE" | "OFFLINE" | "HYBRID" | "VIDEO_CALL" | null;
  pptVenue?: string | null;
  pptMeetingLink?: string | null;
  offerTypes: ("FULL_TIME" | "INTERNSHIP" | "INTERNSHIP_PLUS_PPO" | "DREAM_OFFER")[];
  sector: "IT_PRODUCT" | "IT_SERVICES" | "CORE_ENGINEERING" | "ANALYTICS_DATA_SCIENCE" | "FINANCE_FINTECH" | "MANAGEMENT_CONSULTING" | "OTHER";
  isDreamOffer: boolean;
  eligibleBranches: string[];
  minCgpa: number;
  maxBacklogs: number;
  allowHistoryOfBacklogs?: boolean | null;
  tenthCutoff?: number | null;
  twelfthCutoff?: number | null;
  eligibleBatches: number[];
  genderPreference?: string | null;
  customCriteria?: string | null;
  customQuestions?: DriveQuestion[] | null;
  driveDate?: string | null;
  deadline: string;
  status: "DRAFT" | "PUBLISHED" | "ONGOING" | "CLOSED" | "ARCHIVED";
  rounds: DriveRoundData[];
  totalApplicants?: number;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  companyId?: string | null;
  company?: any;
  createdAt?: string;
}

export interface StudentData {
  id: string;
  tenantId: string;
  name: string;
  email: string;
  rollNo: string;
  branch: string;
  batch: number;
  gender?: string | null;
  phone?: string | null;
  dob?: string | null;
  cgpa: number;
  activeBacklogs: number;
  historyOfBacklogs?: number;
  tenthPercentage?: number | null;
  tenthSchool?: string | null;
  tenthBoard?: string | null;
  tenthPassingYear?: number | null;
  twelfthPercentage?: number | null;
  twelfthCollege?: string | null;
  twelfthBoard?: string | null;
  twelfthPassingYear?: number | null;
  skills: string[];
  resumeName?: string | null;
  resumeUrl?: string | null;
  linkedInUrl?: string | null;
  githubUrl?: string | null;
  portfolioUrl?: string | null;
  isPlaced: boolean;
  placedCompany?: string | null;
  placedPackageLpa?: number | null;
  isFrozen?: boolean;
  frozenReason?: string | null;
  frozenAt?: string | null;
  autoUnfreezeAt?: string | null;
  avatar?: string | null;
}

export interface ApplicationData {
  id: string;
  driveId: string;
  studentId: string;
  currentRound: number;
  status: "APPLIED" | "SHORTLISTED" | "IN_PROGRESS" | "SELECTED" | "REJECTED" | "ON_HOLD";
  appliedAt: string;
  customAnswers?: Record<string, string> | null;
  offerLetterUrl?: string | null;
  drive?: DriveData;
  student?: StudentData;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: "INFO" | "SUCCESS" | "WARNING" | "DRIVE" | "STATUS";
  createdAt: string;
  isRead: boolean;
  link?: string | null;
}

// Clean Empty Defaults (No fake/mock data)
export const INITIAL_TENANTS: TenantData[] = [];
export const INITIAL_STUDENTS: StudentData[] = [];
export const INITIAL_DRIVES: DriveData[] = [];
export const INITIAL_APPLICATIONS: ApplicationData[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
