"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import { DriveData } from "@/lib/mock-data";
import { evaluateEligibility } from "@/lib/eligibility";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Briefcase,
  Search,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  MapPin,
  Calendar,
  AlertTriangle,
  ArrowRight,
  Info,
  ShieldAlert,
  HelpCircle,
  Lock,
  Download,
  RotateCcw,
  Filter,
  X,
  DollarSign,
  GraduationCap,
  Zap,
  Snowflake,
  FileText,
  CheckSquare,
  ShieldCheck,
  Layers,
  Cpu,
  BookOpen,
  Award,
  AlertCircle,
  ExternalLink,
  Calculator,
  Upload,
  Eye,
  FileUp,
  Loader2,
  User,
} from "lucide-react";
import { AtsScoreModal } from "@/components/ats-score-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { toast } from "@/components/ui/toast";

export default function StudentDrivesPage() {
  const { activeStudent, activeTenant, drives, applications, applyToDrive, updateStudentProfile, refreshData } = useAppState();

  const isStudentFrozen = Boolean(activeStudent.isFrozen);

  // Resume Upload & Viewer State for Apply Flow
  const resumeFileInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingResume, setIsUploadingResume] = useState(false);
  const [resumeViewerUrl, setResumeViewerUrl] = useState<string | null>(null);
  const [resumeUploadError, setResumeUploadError] = useState<string | null>(null);

  const handleResumeUpload = async (file: File) => {
    setIsUploadingResume(true);
    setResumeUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "resumes");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.success) {
        const fileUrl = data.fileUrl || data.url || "";
        const filename = data.filename || file.name;
        await updateStudentProfile(activeStudent.id, {
          resumeUrl: fileUrl,
          resumeName: filename,
        });
        await refreshData();
      } else {
        setResumeUploadError(data.error || "Failed to upload resume.");
      }
    } catch (err: any) {
      setResumeUploadError(err.message || "Failed to upload resume file.");
    } finally {
      setIsUploadingResume(false);
    }
  };

  // Combinable Filter States (Feature 7)
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompany, setSelectedCompany] = useState("ALL");
  const [selectedJobType, setSelectedJobType] = useState("ALL"); // ALL, FULL_TIME, INTERNSHIP, DREAM
  const [selectedLocation, setSelectedLocation] = useState("ALL");
  const [selectedSalaryRange, setSelectedSalaryRange] = useState("ALL"); // ALL, LT_6, 6_TO_12, 12_TO_20, GT_20
  const [selectedDeadline, setSelectedDeadline] = useState("ACTIVE"); // Default: ACTIVE, or EXPIRED, ALL
  const [selectedAppStatus, setSelectedAppStatus] = useState("ALL"); // ALL, APPLIED, NOT_APPLIED
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [selectedBatch, setSelectedBatch] = useState("ALL");
  const [filterEligibility, setFilterEligibility] = useState("ALL"); // ALL, ELIGIBLE, INELIGIBLE
  const [selectedSector, setSelectedSector] = useState("ALL");

  // Comprehensive Apply & Criteria Inspection Modal State
  const [applyingDrive, setApplyingDrive] = useState<DriveData | null>(null);
  const [customAnswers, setCustomAnswers] = useState<Record<string, string>>({});
  const [isApplicationConfirmed, setIsApplicationConfirmed] = useState(false);
  const [isSubmittingApp, setIsSubmittingApp] = useState(false);
  const [applyFeedback, setApplyFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // ATS Resume Matcher Modal State
  const [atsModalDrive, setAtsModalDrive] = useState<DriveData | null>(null);

  // Ineligibility breakdown modal
  const [ineligibleModalDrive, setIneligibleModalDrive] = useState<{
    drive: DriveData;
    reasons: string[];
  } | null>(null);

  // Criteria & Questions Modals
  const [criteriaModalDrive, setCriteriaModalDrive] = useState<DriveData | null>(null);
  const [questionsModalDrive, setQuestionsModalDrive] = useState<DriveData | null>(null);

  const studentAppliedDriveIds = applications
    .filter((a) => a.studentId === activeStudent.id)
    .map((a) => a.driveId);

  // Offer policy evaluation
  const studentSelectedCount = applications.filter(
    (a) => a.studentId === activeStudent.id && a.status === "SELECTED"
  ).length;
  const maxOffers = activeTenant?.maxOffersAllowed || 2;
  const isOfferLimitReached = studentSelectedCount >= maxOffers;

  // Auto-eligibility evaluator function powered by central engine
  const checkDriveEligibility = (drive: DriveData) => {
    return evaluateEligibility(activeStudent, drive);
  };

  // Strictly isolate drives to the student's campus
  const studentTenantId = activeStudent?.tenantId || activeTenant?.id;
  const campusDrives = drives.filter((d) => {
    return !studentTenantId || studentTenantId === "default" || d.tenantId === studentTenantId;
  });

  const totalDrivesCount = campusDrives.length;
  const eligibleDrivesCount = campusDrives.filter((d) => checkDriveEligibility(d).isEligible).length;
  const ineligibleDrivesCount = campusDrives.filter((d) => !checkDriveEligibility(d).isEligible).length;
  const appliedDrivesCount = campusDrives.filter((d) => studentAppliedDriveIds.includes(d.id)).length;

  // Derive unique options dynamically
  const uniqueCompanies = Array.from(new Set(campusDrives.map((d) => d.companyName).filter(Boolean))).sort();
  const uniqueLocations = Array.from(new Set(campusDrives.map((d) => d.location).filter(Boolean))).sort();
  const uniqueBranches = Array.from(
    new Set([
      ...(activeTenant?.branches || ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"]),
      ...campusDrives.flatMap((d) => d.eligibleBranches || []),
    ])
  ).sort();
  const uniqueBatches = Array.from(
    new Set([
      ...(campusDrives.flatMap((d) => d.eligibleBatches || [])),
      activeStudent?.batch || 2025,
      2024,
      2025,
      2026,
      2027,
    ])
  ).sort((a, b) => a - b);

  // Check if any non-default filter is applied
  const isAnyFilterActive =
    searchTerm !== "" ||
    selectedCompany !== "ALL" ||
    selectedJobType !== "ALL" ||
    selectedLocation !== "ALL" ||
    selectedSalaryRange !== "ALL" ||
    selectedDeadline !== "ACTIVE" ||
    selectedAppStatus !== "ALL" ||
    selectedBranch !== "ALL" ||
    selectedBatch !== "ALL" ||
    filterEligibility !== "ALL" ||
    selectedSector !== "ALL";

  const handleResetFilters = () => {
    setSearchTerm("");
    setSelectedCompany("ALL");
    setSelectedJobType("ALL");
    setSelectedLocation("ALL");
    setSelectedSalaryRange("ALL");
    setSelectedDeadline("ACTIVE");
    setSelectedAppStatus("ALL");
    setSelectedBranch("ALL");
    setSelectedBatch("ALL");
    setFilterEligibility("ALL");
    setSelectedSector("ALL");
  };

  // Combinable filtering
  const filteredDrives = campusDrives.filter((drive) => {
    // 1. Search keyword (company, role, location, description)
    const matchesSearch =
      !searchTerm.trim() ||
      drive.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      drive.roleTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      drive.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (drive.jobDescription && drive.jobDescription.toLowerCase().includes(searchTerm.toLowerCase()));

    // 2. Company
    const matchesCompany =
      selectedCompany === "ALL" || drive.companyName === selectedCompany;

    // 3. Job Type (Full-time, Internship, Dream)
    const matchesJobType =
      selectedJobType === "ALL" ||
      (selectedJobType === "FULL_TIME" && (drive.offerTypes?.includes("FULL_TIME") || drive.offerTypes?.includes("INTERNSHIP_PLUS_PPO"))) ||
      (selectedJobType === "INTERNSHIP" && (drive.offerTypes?.includes("INTERNSHIP") || drive.offerTypes?.includes("INTERNSHIP_PLUS_PPO"))) ||
      (selectedJobType === "DREAM" && (drive.isDreamOffer || drive.offerTypes?.includes("DREAM_OFFER")));

    // 4. Location
    const matchesLocation =
      selectedLocation === "ALL" || drive.location.toLowerCase() === selectedLocation.toLowerCase();

    // 5. Salary Range
    const ctc = drive.ctcLpa || 0;
    const matchesSalary =
      selectedSalaryRange === "ALL" ||
      (selectedSalaryRange === "LT_6" && ctc < 6) ||
      (selectedSalaryRange === "6_TO_12" && ctc >= 6 && ctc <= 12) ||
      (selectedSalaryRange === "12_TO_20" && ctc >= 12 && ctc <= 20) ||
      (selectedSalaryRange === "GT_20" && ctc > 20);

    // 6. Application deadline (Active vs Expired)
    const isExpired = drive.deadline ? new Date(drive.deadline).getTime() < Date.now() : false;
    const matchesDeadline =
      selectedDeadline === "ALL" ||
      (selectedDeadline === "ACTIVE" && !isExpired) ||
      (selectedDeadline === "EXPIRED" && isExpired);

    // 7. Application status (Applied vs Not Applied)
    const hasApplied = studentAppliedDriveIds.includes(drive.id);
    const matchesAppStatus =
      selectedAppStatus === "ALL" ||
      (selectedAppStatus === "APPLIED" && hasApplied) ||
      (selectedAppStatus === "NOT_APPLIED" && !hasApplied);

    // 8. Branch
    const matchesBranch =
      selectedBranch === "ALL" ||
      !drive.eligibleBranches ||
      drive.eligibleBranches.length === 0 ||
      drive.eligibleBranches.includes(selectedBranch);

    // 9. Batch
    const matchesBatch =
      selectedBatch === "ALL" ||
      !drive.eligibleBatches ||
      drive.eligibleBatches.length === 0 ||
      drive.eligibleBatches.includes(Number(selectedBatch));

    // 10. Eligibility (Eligible only vs All)
    const { isEligible } = checkDriveEligibility(drive);
    const matchesEligibility =
      filterEligibility === "ALL" ||
      (filterEligibility === "ELIGIBLE" && isEligible) ||
      (filterEligibility === "INELIGIBLE" && !isEligible);

    // 11. Sector Filter (Feature 6)
    const matchesSector =
      selectedSector === "ALL" || (drive.sector && drive.sector === selectedSector);

    return (
      matchesSearch &&
      matchesCompany &&
      matchesJobType &&
      matchesLocation &&
      matchesSalary &&
      matchesDeadline &&
      matchesAppStatus &&
      matchesBranch &&
      matchesBatch &&
      matchesEligibility &&
      matchesSector
    );
  });

  const handleExecuteApplication = async (drive: DriveData) => {
    const driveQuestions = Array.isArray(drive.customQuestions) ? drive.customQuestions : [];
    const missingRequired = driveQuestions.filter(
      (q) => q.required && (!customAnswers[q.id] || !customAnswers[q.id].trim())
    );
    if (missingRequired.length > 0) {
      toast.error(`Please answer the required question: "${missingRequired[0].question}"`);
      return;
    }

    const answersToSubmit = { ...customAnswers };
    // Optimistic instantaneous apply
    setApplyingDrive(null);
    setCustomAnswers({});
    setIsApplicationConfirmed(false);
    toast.success(`Application submitted to ${drive.companyName} for ${drive.roleTitle}!`);

    try {
      const res = await applyToDrive(drive.id, activeStudent.id, answersToSubmit);
      if (!res.success) {
        toast.error(res.message || "Failed to submit application.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to submit application.");
    }
  };

  // IF STUDENT ACCOUNT IS FROZEN BY TPO: HIDE ALL DRIVES COMPLETELY
  if (isStudentFrozen) {
    return (
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-primary" /> Campus Placement Drives
            </h1>
            <p className="text-xs text-muted-foreground mt-1">
              Explore job descriptions, eligibility criteria, CTC packages, and apply with 1-click.
            </p>
          </div>
        </div>

        {/* Prominent Frozen Account Banner */}
        <div className="p-8 sm:p-12 rounded-3xl bg-cyan-500/10 border-2 border-cyan-500/30 text-center space-y-5 max-w-3xl mx-auto my-6 shadow-xl backdrop-blur-md animate-in zoom-in-95">
          <div className="w-20 h-20 rounded-3xl bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 mx-auto flex items-center justify-center shadow-inner">
            <Snowflake className="w-10 h-10 animate-pulse" />
          </div>

          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-cyan-500/20 text-cyan-800 dark:text-cyan-200 font-extrabold text-xs border border-cyan-500/30 uppercase tracking-wider">
              ❄️ Placement Account Frozen
            </div>
            <h2 className="text-2xl font-extrabold text-foreground">Drive Visibility Temporarily Restricted</h2>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl mx-auto">
              Your placement portal account has been temporarily frozen by the Campus Placement Officer (TPO).
              During this period, active and upcoming company placement drives are hidden from your portal.
            </p>

            {activeStudent.frozenReason && (
              <div className="p-4 rounded-2xl bg-card border border-border text-xs text-foreground font-semibold max-w-lg mx-auto shadow-xs text-left space-y-1">
                <div className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Placement Cell Reason:</div>
                <div className="text-cyan-700 dark:text-cyan-300">{activeStudent.frozenReason}</div>
                {activeStudent.autoUnfreezeAt && (
                  <div className="pt-2 border-t border-border/60 flex items-center gap-1.5 text-cyan-600 dark:text-cyan-400 font-mono text-[11px]">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Auto-Unfreeze Scheduled: {new Date(activeStudent.autoUnfreezeAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-cyan-500/20 flex flex-col sm:flex-row items-center justify-center gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <Info className="w-4 h-4 text-cyan-600 shrink-0" />
              <span>Please contact or visit the Placement Cell (TPO) to restore drive access.</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in-50 duration-300">
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-card border border-border/80 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-mono font-bold shadow-2xs">
              <Briefcase className="w-3.5 h-3.5" />
              <span>Campus Recruiter Marketplace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Campus Placement Drives &amp; Opportunities
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium max-w-2xl leading-relaxed">
              Explore live hiring opportunities from premier recruiters, inspect verified eligibility criteria, analyze match scores, and apply with 1-click.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Link href="/student/salary-calculator">
              <Button variant="outline" size="sm" className="text-xs font-bold gap-1.5 rounded-xl border-primary/40 text-primary hover:bg-primary/10 shadow-xs">
                <Calculator className="w-3.5 h-3.5" />
                <span>CTC &amp; In-Hand Calculator</span>
              </Button>
            </Link>

            {/* Global Policy Warning Badge */}
            {isOfferLimitReached && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-semibold">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Offer Limit Reached ({studentSelectedCount}/{maxOffers}). Regular drives locked.</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Combinable Filters Bar & Quick Chips */}
      <Card className="shadow-xs border-border/80 rounded-2xl bg-card/90 backdrop-blur-md">
        <CardContent className="p-4 sm:p-5 space-y-3.5">
          {/* Quick Filter Segment Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => {
                setSelectedJobType("ALL");
                setSelectedSalaryRange("ALL");
                setFilterEligibility("ALL");
                setSelectedAppStatus("ALL");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all ${
                selectedJobType === "ALL" && selectedSalaryRange === "ALL" && filterEligibility === "ALL" && selectedAppStatus === "ALL"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              🎯 All Campus Drives ({totalDrivesCount})
            </button>

            <button
              onClick={() => {
                setFilterEligibility("ELIGIBLE");
                setSelectedAppStatus("ALL");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
                filterEligibility === "ELIGIBLE"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20"
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> ✓ Eligible ({eligibleDrivesCount})
            </button>

            <button
              onClick={() => {
                setFilterEligibility("INELIGIBLE");
                setSelectedAppStatus("ALL");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
                filterEligibility === "INELIGIBLE"
                  ? "bg-rose-600 text-white shadow-sm"
                  : "bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20"
              }`}
            >
              <XCircle className="w-3.5 h-3.5" /> ✗ Ineligible ({ineligibleDrivesCount})
            </button>

            <button
              onClick={() => {
                setSelectedAppStatus("APPLIED");
                setFilterEligibility("ALL");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
                selectedAppStatus === "APPLIED"
                  ? "bg-secondary text-primary border border-primary shadow-sm"
                  : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              <CheckSquare className="w-3.5 h-3.5" /> Applied ({appliedDrivesCount})
            </button>

            <button
              onClick={() => {
                setSelectedSalaryRange("GT_20");
                setSelectedJobType("DREAM");
                setFilterEligibility("ALL");
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-1.5 ${
                selectedSalaryRange === "GT_20" || selectedJobType === "DREAM"
                  ? "bg-amber-500 text-white shadow-sm shadow-amber-500/25"
                  : "bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> ✨ Dream Tier
            </button>
          </div>

          {/* Top Search and Reset */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by company, role title, skills, location, or JD keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs rounded-xl"
              />
            </div>
            {isAnyFilterActive && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
                className="gap-1.5 text-xs h-9 text-muted-foreground hover:text-foreground shrink-0 rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
              </Button>
            )}
          </div>

          {/* Filter Dropdown Selectors */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
            {/* 1. Company Filter */}
            <select
              value={selectedCompany}
              onChange={(e) => setSelectedCompany(e.target.value)}
              className="h-8.5 rounded-xl border border-input bg-background px-2.5 text-xs shadow-xs"
            >
              <option value="ALL">All Companies</option>
              {uniqueCompanies.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* 2. Job / Offer Type */}
            <select
              value={selectedJobType}
              onChange={(e) => setSelectedJobType(e.target.value)}
              className="h-8.5 rounded-xl border border-input bg-background px-2.5 text-xs shadow-xs"
            >
              <option value="ALL">All Offer Types</option>
              <option value="FULL_TIME">Full Time (FTE)</option>
              <option value="INTERNSHIP">Internship / PPO</option>
              <option value="DREAM">✨ Dream Offers</option>
            </select>

            {/* 3. CTC Salary Range */}
            <select
              value={selectedSalaryRange}
              onChange={(e) => setSelectedSalaryRange(e.target.value)}
              className="h-8.5 rounded-xl border border-input bg-background px-2.5 text-xs shadow-xs"
            >
              <option value="ALL">All Package Ranges</option>
              <option value="LT_6">&lt; 6 LPA</option>
              <option value="6_TO_12">6 - 12 LPA</option>
              <option value="12_TO_20">12 - 20 LPA</option>
              <option value="GT_20">&gt; 20 LPA</option>
            </select>

            {/* 4. Deadline Status */}
            <select
              value={selectedDeadline}
              onChange={(e) => setSelectedDeadline(e.target.value)}
              className="h-8.5 rounded-xl border border-input bg-background px-2.5 text-xs shadow-xs font-semibold"
            >
              <option value="ACTIVE">🟢 Active Deadlines</option>
              <option value="EXPIRED">🔴 Closed / Expired</option>
              <option value="ALL">All Deadlines</option>
            </select>

            {/* 5. Application Status */}
            <select
              value={selectedAppStatus}
              onChange={(e) => setSelectedAppStatus(e.target.value)}
              className="h-8.5 rounded-xl border border-input bg-background px-2.5 text-xs shadow-xs"
            >
              <option value="ALL">All Applications</option>
              <option value="APPLIED">Applied Drives</option>
              <option value="NOT_APPLIED">Not Applied</option>
            </select>

            {/* 6. Eligibility Filter */}
            <select
              value={filterEligibility}
              onChange={(e) => setFilterEligibility(e.target.value)}
              className="h-8.5 rounded-xl border border-input bg-background px-2.5 text-xs shadow-xs font-semibold text-primary"
            >
              <option value="ALL">All Eligibility</option>
              <option value="ELIGIBLE">✓ Eligible Only</option>
              <option value="INELIGIBLE">✗ Ineligible Only</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Drives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredDrives.map((drive) => {
          const { isEligible, reasons } = checkDriveEligibility(drive);
          const hasApplied = studentAppliedDriveIds.includes(drive.id);
          const isDeadlinePassed = drive.deadline ? new Date(drive.deadline).getTime() < Date.now() : false;
          const formattedDeadline = drive.deadline
            ? new Date(drive.deadline).toLocaleString([], {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "No Deadline Set";

          const isPolicyLocked = isOfferLimitReached && !drive.isDreamOffer;

          return (
            <Card
              key={drive.id}
              onClick={() => setApplyingDrive(drive)}
              className={`glow-card border-border/80 hover:border-primary/60 shadow-xs hover:shadow-lg flex flex-col justify-between rounded-3xl bg-card cursor-pointer transition-all duration-300 hover:-translate-y-1 overflow-hidden relative ${
                drive.isDreamOffer ? "border-t-4 border-t-amber-500" : "border-t-4 border-t-primary"
              } ${hasApplied ? "ring-2 ring-primary/40" : ""}`}
            >
              <CardHeader className="p-5 pb-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-2xl bg-muted/70 p-2 flex items-center justify-center border border-border shrink-0 shadow-md ring-1 ring-border/40">
                      {drive.companyLogo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={drive.companyLogo}
                          alt={drive.companyName}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Building2 className="w-6 h-6 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-extrabold text-base text-foreground tracking-tight truncate">
                          {drive.companyName}
                        </span>
                        {drive.isDreamOffer && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 border border-amber-500/30 flex items-center gap-1">
                            ✨ Dream
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-semibold truncate mt-0.5">{drive.roleTitle}</div>
                    </div>
                  </div>

                  <span className="text-xs font-mono font-bold text-primary bg-primary/10 border border-primary/20 px-3 py-1 rounded-full shrink-0 shadow-2xs">
                    ₹{drive.ctcRange || (drive.ctcLpa ? `${drive.ctcLpa} LPA` : "Competitive")}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-1 p-5">
                {/* Location, Work Mode, Mode of Visit & Precise Deadline Countdown */}
                <div className="flex items-center justify-between text-xs text-muted-foreground gap-2 flex-wrap">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {drive.location}
                    {drive.workMode ? ` (${drive.workMode.replace("_", "-")})` : ""}
                  </span>
                  <span className={`flex items-center gap-1 font-bold ${isDeadlinePassed ? "text-rose-600 dark:text-rose-400" : "text-amber-600"}`}>
                    <Clock className="w-3.5 h-3.5" />
                    {(() => {
                      if (isDeadlinePassed) return "Deadline Passed";
                      const diffMs = new Date(drive.deadline).getTime() - Date.now();
                      const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                      const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                      if (days > 1) return `${days}d ${hours}h left`;
                      if (days === 1) return `1d ${hours}h left`;
                      if (hours > 0) return `${hours}h left`;
                      const mins = Math.max(1, Math.floor(diffMs / (1000 * 60)));
                      return `${mins}m left`;
                    })()}
                  </span>
                </div>

                {/* Deadline Exact Date & Time */}
                <div className="p-2.5 rounded-xl bg-muted/40 border border-border/80 text-[11px] flex items-center justify-between">
                  <span className="text-muted-foreground">Application Cutoff:</span>
                  <span className={`font-bold ${isDeadlinePassed ? "text-rose-600 line-through" : "text-foreground"}`}>
                    {formattedDeadline}
                  </span>
                </div>

                {/* Posted Date & Job Type */}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {drive.createdAt ? `Posted on ${new Date(drive.createdAt).toLocaleDateString()}` : "Active Drive"}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-extrabold text-[10px] border border-primary/20">
                    {drive.offerTypes?.join(", ") || "FULL_TIME"}
                  </span>
                </div>

                {/* Job Summary */}
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {drive.jobDescription}
                </p>

                {/* Eligibility Breakdown Section */}
                <div className="pt-2 border-t border-border/70">
                  {isDeadlinePassed ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>Applications closed on {formattedDeadline}.</span>
                    </div>
                  ) : isEligible ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 p-2.5 rounded-xl border border-primary/20 shadow-2xs">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-primary" />
                      <span>✓ Fully Eligible • CGPA ≥ {drive.minCgpa}, Backlogs ≤ {drive.maxBacklogs}</span>
                    </div>
                  ) : (
                    <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-500/10 p-3 rounded-2xl border border-rose-500/30 space-y-2 shadow-2xs">
                      <div className="flex items-center justify-between font-bold">
                        <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                          <span>Not Eligible for this Company</span>
                        </div>
                        <span className="text-[10px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                          {reasons.length} {reasons.length === 1 ? "Condition" : "Conditions"} Unmet
                        </span>
                      </div>
                      <div className="space-y-1 pt-0.5">
                        {reasons.map((r, i) => (
                          <div key={i} className="flex items-start gap-1.5 text-[11px] leading-tight">
                            <span className="text-rose-600 dark:text-rose-400 font-bold shrink-0">✕</span>
                            <span className="text-foreground/90 font-medium">{r}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Buttons Bar */}
                <div className="flex items-center gap-2 pt-1 flex-wrap" onClick={(e) => e.stopPropagation()}>
                  <a
                    href={`/api/drives/download-jd?id=${drive.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={`PlaceFlow_${drive.companyName.replace(/[^a-zA-Z0-9]/g, "_")}_JD.html`}
                    title="Download Official Job Description Specification Document"
                    className="inline-flex items-center justify-center gap-1 text-[11px] h-8.5 px-3 rounded-xl border border-border/80 bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground font-semibold transition-colors shadow-2xs"
                  >
                    <Download className="w-3.5 h-3.5 text-primary" />
                    <span>JD Doc</span>
                  </a>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAtsModalDrive(drive)}
                    className="flex-1 text-[11px] h-8.5 gap-1 border-primary/40 text-primary hover:bg-primary/10 font-bold rounded-xl shadow-2xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> AI ATS Match
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setApplyingDrive(drive)}
                    className={`flex-1 text-[11px] h-8.5 font-extrabold rounded-xl shadow-sm transition-all ${
                      hasApplied
                        ? "bg-muted text-muted-foreground cursor-default"
                        : isEligible
                        ? "bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/25"
                        : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 shadow-xs"
                    }`}
                  >
                    {hasApplied ? "View Details" : isEligible ? "View & Apply →" : "Why Ineligible? →"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredDrives.length === 0 && (
        <div className="py-12">
          {campusDrives.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No Placement Drives Posted Yet"
              description="Your university placement cell has not scheduled any active recruitment drives for your branch or batch yet. Check back soon for announcements."
              action={
                <Link href="/student/notices">
                  <Button size="sm" className="rounded-xl text-xs gap-1.5 shadow-sm">
                    View Placement Notices <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={Search}
              title="No Drives Match Your Current Filters"
              description="No drives match your current filter criteria. Try resetting filters or switching the deadline filter to view closed drives."
              action={
                <Button size="sm" variant="outline" onClick={handleResetFilters} className="rounded-xl text-xs gap-1.5 shadow-xs">
                  <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
                </Button>
              }
            />
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* COMPREHENSIVE DRIVE CRITERIA, JOB DESCRIPTION & APPLICATION MODAL */}
      {/* ========================================================================= */}
      {applyingDrive && (() => {
        const { isEligible, reasons } = checkDriveEligibility(applyingDrive);
        const hasApplied = studentAppliedDriveIds.includes(applyingDrive.id);
        const isDeadlinePassed = applyingDrive.deadline ? new Date(applyingDrive.deadline).getTime() < Date.now() : false;
        const formattedDeadline = applyingDrive.deadline
          ? new Date(applyingDrive.deadline).toLocaleString([], {
              month: "short",
              day: "numeric",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })
          : "No Deadline Set";

        return (
          <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in-50 duration-200">
            <Card className="w-full max-w-4xl border-border/80 shadow-2xl animate-in zoom-in-95 max-h-[92vh] flex flex-col overflow-hidden bg-card/95 backdrop-blur-xl">
              {/* Header */}
              <CardHeader className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b border-border/80 p-5 sm:p-6 shrink-0">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-background/90 p-2.5 flex items-center justify-center border border-border/80 shrink-0 shadow-md ring-1 ring-border/50">
                      {applyingDrive.companyLogo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={applyingDrive.companyLogo}
                          alt={applyingDrive.companyName}
                          className="w-full h-full object-contain"
                        />
                      ) : (
                        <Building2 className="w-7 h-7 text-primary" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-xl font-extrabold text-foreground tracking-tight">
                          {applyingDrive.companyName}
                        </CardTitle>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary/15 text-primary border border-primary/25">
                          {applyingDrive.offerTypes?.join(", ") || "FULL_TIME"}
                        </span>
                        {applyingDrive.isDreamOffer && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 flex items-center gap-1">
                            <Sparkles className="w-3 h-3" /> Dream Tier
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5 text-primary" />
                          Role: <strong className="text-foreground font-semibold">{applyingDrive.roleTitle}</strong>
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-3.5 h-3.5 text-primary" />
                          CTC: <strong className="text-primary font-mono font-bold">₹{applyingDrive.ctcRange || (applyingDrive.ctcLpa ? `${applyingDrive.ctcLpa} LPA` : "Competitive")}</strong>
                        </span>
                        {(applyingDrive.stipendRange || (applyingDrive.stipendPerMonth ?? 0) > 0) && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              Stipend: <strong className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">{applyingDrive.stipendRange || `₹${applyingDrive.stipendPerMonth?.toLocaleString()}/mo`}</strong>
                            </span>
                          </>
                        )}
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                          <strong className="text-foreground">
                            {applyingDrive.location}
                            {applyingDrive.workMode ? ` (${applyingDrive.workMode.replace("_", "-")})` : ""}
                          </strong>
                        </span>
                        {applyingDrive.modeOfVisit && (
                          <>
                            <span>•</span>
                            <span className="px-2 py-0.5 rounded bg-muted text-foreground font-semibold text-[10px] border border-border">
                              Visit: {applyingDrive.modeOfVisit.replace("_", " ")}
                            </span>
                          </>
                        )}
                        {applyingDrive.genderPreference && applyingDrive.genderPreference !== "Any" && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold text-[10px] border border-amber-500/30">
                            {applyingDrive.genderPreference}
                          </span>
                        )}
                      </div>
                      {applyingDrive.externalLink && (
                        <div className="mt-2">
                          <a
                            href={applyingDrive.externalLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold text-primary hover:underline bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20"
                          >
                            <ExternalLink className="w-3 h-3" /> External Registration / Career Portal Link
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setApplyingDrive(null);
                      setApplyFeedback(null);
                      setIsApplicationConfirmed(false);
                    }}
                    className="h-8 w-8 p-0 rounded-full hover:bg-muted"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>

              {/* Modal Body */}
              <CardContent className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">
                {applyFeedback && (
                  <div
                    className={`p-4 rounded-2xl font-bold flex items-center gap-3 animate-in fade-in-50 ${
                      applyFeedback.success
                        ? "bg-primary/10 text-primary border border-primary/20 shadow-sm"
                        : "bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 shadow-sm"
                    }`}
                  >
                    {applyFeedback.success ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
                    <span>{applyFeedback.message}</span>
                  </div>
                )}

                {/* Pre-Placement Talk (PPT) Highlight in Modal */}
                {applyingDrive.pptDate && (
                  <div className="p-4 rounded-2xl bg-primary/10 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center shrink-0 shadow-inner">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-foreground text-xs">
                            Pre-Placement Talk (PPT) Scheduled
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary text-primary-foreground">
                            {applyingDrive.pptMode || "ONLINE"}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          📅 {new Date(applyingDrive.pptDate).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                          {applyingDrive.pptTime ? ` at ${applyingDrive.pptTime}` : ""}
                          {applyingDrive.pptVenue ? ` · Location/Link: ${applyingDrive.pptVenue}` : ""}
                        </div>
                      </div>
                    </div>
                    <Link
                      href="/student/calendar"
                      className="text-[11px] font-bold text-primary hover:underline bg-background/80 px-3 py-1.5 rounded-xl border border-primary/25 shadow-2xs self-start sm:self-auto shrink-0 flex items-center gap-1"
                    >
                      <Calendar className="w-3.5 h-3.5" /> View on Calendar →
                    </Link>
                  </div>
                )}

                {/* Ineligibility Alert Banner in Modal */}
                {!isEligible && (
                  <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-800 dark:text-rose-200 space-y-2 animate-in fade-in shadow-xs">
                    <div className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-300 text-xs">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Application Restricted: Criteria Not Met</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      Your student profile credentials do not meet one or more minimum requirements specified by {applyingDrive.companyName}:
                    </p>
                    <ul className="text-[11px] space-y-1 pl-1">
                      {reasons.map((r, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-rose-600 dark:text-rose-400 font-bold shrink-0">✕</span>
                          <span className="font-semibold text-foreground">{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* 1. Academic & Eligibility Criteria Inspection Table */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-foreground flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-primary" /> Eligibility Criteria &amp; Candidate Match
                    </h4>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-extrabold border shadow-2xs flex items-center gap-1.5 ${
                        isEligible
                          ? "bg-primary/10 text-primary border-primary/30"
                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                      }`}
                    >
                      {isEligible ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Fully Eligible to Apply
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" /> Criteria Not Met
                        </>
                      )}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-border/80 overflow-hidden shadow-2xs">
                    <div className="overflow-x-auto w-full">
                      <table className="w-full text-left text-xs min-w-[480px]">
                        <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
                          <tr>
                            <th className="p-3">Requirement Parameter</th>
                            <th className="p-3">Drive Criterion</th>
                            <th className="p-3">Your Profile Credentials</th>
                            <th className="p-3 text-right">Match Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border/60 bg-card">
                        {/* CGPA */}
                        <tr className="hover:bg-muted/20 transition-colors">
                          <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                            <Award className="w-3.5 h-3.5 text-primary" /> Minimum CGPA Cutoff
                          </td>
                          <td className="p-3 font-mono font-bold">≥ {applyingDrive.minCgpa}</td>
                          <td className="p-3 font-mono font-bold text-foreground">{activeStudent.cgpa}</td>
                          <td className="p-3 text-right">
                            {activeStudent.cgpa >= applyingDrive.minCgpa ? (
                              <span className="inline-flex items-center gap-1 text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-[11px]">
                                <CheckCircle2 className="w-3 h-3 text-primary" /> Met
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md text-[11px]">
                                <XCircle className="w-3 h-3" /> Below Cutoff
                              </span>
                            )}
                          </td>
                        </tr>

                        {/* Allowed Branches */}
                        <tr className="hover:bg-muted/20 transition-colors">
                          <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                            <Building2 className="w-3.5 h-3.5 text-primary" /> Eligible Branches
                          </td>
                          <td className="p-3">
                            {applyingDrive.eligibleBranches?.length
                              ? applyingDrive.eligibleBranches.join(", ")
                              : "All Engineering Branches"}
                          </td>
                          <td className="p-3 font-bold text-foreground">{activeStudent.branch}</td>
                          <td className="p-3 text-right">
                            {!applyingDrive.eligibleBranches?.length || applyingDrive.eligibleBranches.includes(activeStudent.branch) ? (
                              <span className="inline-flex items-center gap-1 text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-[11px]">
                                <CheckCircle2 className="w-3 h-3 text-primary" /> Met
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md text-[11px]">
                                <XCircle className="w-3 h-3" /> Branch Ineligible
                              </span>
                            )}
                          </td>
                        </tr>

                        {/* Eligible Batches */}
                        <tr className="hover:bg-muted/20 transition-colors">
                          <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-primary" /> Graduating Batch
                          </td>
                          <td className="p-3">
                            {applyingDrive.eligibleBatches?.length
                              ? `Class of ${applyingDrive.eligibleBatches.join(", ")}`
                              : "All Batches"}
                          </td>
                          <td className="p-3 font-mono font-bold text-foreground">Class of {activeStudent.batch}</td>
                          <td className="p-3 text-right">
                            {!applyingDrive.eligibleBatches?.length || applyingDrive.eligibleBatches.includes(activeStudent.batch) ? (
                              <span className="inline-flex items-center gap-1 text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-[11px]">
                                <CheckCircle2 className="w-3 h-3 text-primary" /> Met
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md text-[11px]">
                                <XCircle className="w-3 h-3" /> Batch Ineligible
                              </span>
                            )}
                          </td>
                        </tr>

                        {/* Active Backlogs */}
                        <tr className="hover:bg-muted/20 transition-colors">
                          <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-primary" /> Max Active Backlogs Allowed
                          </td>
                          <td className="p-3 font-mono font-bold">≤ {applyingDrive.maxBacklogs}</td>
                          <td className="p-3 font-mono font-bold text-foreground">{activeStudent.activeBacklogs} backlog(s)</td>
                          <td className="p-3 text-right">
                            {activeStudent.activeBacklogs <= applyingDrive.maxBacklogs ? (
                              <span className="inline-flex items-center gap-1 text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-[11px]">
                                <CheckCircle2 className="w-3 h-3 text-primary" /> Met
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md text-[11px]">
                                <XCircle className="w-3 h-3" /> Exceeds Max
                              </span>
                            )}
                          </td>
                        </tr>

                        {/* History of Backlogs */}
                        {applyingDrive.allowHistoryOfBacklogs !== undefined && (
                          <tr className="hover:bg-muted/20 transition-colors">
                            <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                              <ShieldCheck className="w-3.5 h-3.5 text-primary" /> History of Backlogs Permitted
                            </td>
                            <td className="p-3">{applyingDrive.allowHistoryOfBacklogs ? "Allowed" : "No History Allowed"}</td>
                            <td className="p-3 font-mono font-bold text-foreground">{activeStudent.historyOfBacklogs || 0}</td>
                            <td className="p-3 text-right">
                              {applyingDrive.allowHistoryOfBacklogs || (activeStudent.historyOfBacklogs || 0) === 0 ? (
                                <span className="inline-flex items-center gap-1 text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-[11px]">
                                  <CheckCircle2 className="w-3 h-3 text-primary" /> Met
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md text-[11px]">
                                  <XCircle className="w-3 h-3" /> Not Permitted
                                </span>
                              )}
                            </td>
                          </tr>
                        )}

                        {/* Gender Eligibility */}
                        {applyingDrive.genderPreference && applyingDrive.genderPreference.toUpperCase() !== "ANY" && (
                          <tr className="hover:bg-muted/20 transition-colors">
                            <td className="p-3 font-semibold text-foreground flex items-center gap-2">
                              <User className="w-3.5 h-3.5 text-primary" /> Gender Eligibility
                            </td>
                            <td className="p-3 font-semibold">{applyingDrive.genderPreference}</td>
                            <td className="p-3 font-bold text-foreground">{activeStudent.gender || "Not Specified"}</td>
                            <td className="p-3 text-right">
                              {(() => {
                                const normPref = applyingDrive.genderPreference.replace(/\s*only\s*/gi, "").trim().toLowerCase();
                                const normStud = (activeStudent.gender || "").trim().toLowerCase();
                                return normStud && normStud === normPref ? (
                                  <span className="inline-flex items-center gap-1 text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-md text-[11px]">
                                    <CheckCircle2 className="w-3 h-3 text-primary" /> Met
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold bg-rose-500/10 px-2 py-0.5 rounded-md text-[11px]">
                                    <XCircle className="w-3 h-3" /> Gender Restricted
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                    </div>
                  </div>
                </div>

                {/* 2. Job Description & Role Overview */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-foreground flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-primary" /> Full Job Description &amp; Role Details
                    </h4>
                    <a
                      href={`/api/drives/download-jd?id=${applyingDrive.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={`PlaceFlow_${applyingDrive.companyName.replace(/[^a-zA-Z0-9]/g, "_")}_JD.html`}
                      className="inline-flex items-center gap-1.5 text-xs text-primary font-bold hover:underline bg-primary/10 hover:bg-primary/20 transition-colors px-3 py-1.5 rounded-xl border border-primary/20 shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Official JD Document</span>
                    </a>
                  </div>

                  <div className="p-4 sm:p-5 rounded-2xl bg-muted/40 border border-border/80 leading-relaxed whitespace-pre-line text-muted-foreground text-xs shadow-inner">
                    {applyingDrive.jobDescription}
                  </div>
                </div>

                {/* 3. Selection Process & Evaluation Rounds */}
                {applyingDrive.rounds && applyingDrive.rounds.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-foreground flex items-center gap-2">
                      <Layers className="w-4 h-4 text-primary" /> Selection Rounds &amp; Hiring Pipeline
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {applyingDrive.rounds.map((round) => (
                        <div key={round.roundNumber} className="p-3.5 rounded-2xl bg-card border border-border shadow-xs space-y-1.5 hover:border-primary/40 transition-colors">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-foreground flex items-center gap-1.5">
                              <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-black">
                                {round.roundNumber}
                              </span>
                              Round {round.roundNumber}
                            </span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-secondary font-mono font-semibold">{round.mode}</span>
                          </div>
                          <div className="font-bold text-primary text-xs">{round.name}</div>
                          {round.description && (
                            <p className="text-[11px] text-muted-foreground leading-snug">{round.description}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 4. Verified Uploaded Resume Section with AI ATS Match & View/Upload Controls */}
                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h4 className="font-extrabold text-xs uppercase tracking-wider text-foreground flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary" /> Attached Student Resume &amp; AI Analysis
                    </h4>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAtsModalDrive(applyingDrive)}
                      className="text-xs gap-1.5 border-primary/40 text-primary hover:bg-primary/10 h-8 rounded-xl font-bold shadow-2xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Analyze AI ATS Match Score
                    </Button>
                  </div>

                  {/* Hidden File Input for Resume Upload */}
                  <input
                    ref={resumeFileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleResumeUpload(file);
                    }}
                  />

                  {resumeUploadError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-medium flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" /> {resumeUploadError}
                    </div>
                  )}

                  {!activeStudent.resumeUrl && !activeStudent.resumeName ? (
                    /* Case A: No Resume Uploaded Yet */
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-2xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0 border border-amber-500/30">
                          <AlertTriangle className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-foreground text-xs">
                            No Resume Attached to Your Student Profile
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            Upload your resume (PDF or DOCX) to apply for this campus drive and enable AI ATS matching.
                          </div>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => resumeFileInputRef.current?.click()}
                        disabled={isUploadingResume}
                        className="text-xs font-bold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground shrink-0 rounded-xl px-4 shadow-xs"
                      >
                        {isUploadingResume ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        {isUploadingResume ? "Uploading Resume..." : "Upload Resume Now"}
                      </Button>
                    </div>
                  ) : (
                    /* Case B: Resume Already Linked */
                    <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-foreground text-xs flex items-center gap-2">
                            <span>{activeStudent.resumeName || "Student_Resume.pdf"}</span>
                            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold text-[10px] border border-primary/20">
                              ✓ Attached
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">
                            Auto-attached for recruiter screening • Review or replace before submission
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                        {activeStudent.resumeUrl && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (activeStudent.resumeUrl) {
                                setResumeViewerUrl(activeStudent.resumeUrl);
                              }
                            }}
                            className="text-xs font-semibold gap-1.5 rounded-xl h-8 border-border bg-background hover:bg-muted"
                          >
                            <Eye className="w-3.5 h-3.5 text-primary" /> View Resume
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => resumeFileInputRef.current?.click()}
                          disabled={isUploadingResume}
                          className="text-xs font-semibold gap-1.5 rounded-xl h-8 border-border bg-background hover:bg-muted text-muted-foreground"
                        >
                          {isUploadingResume ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          {isUploadingResume ? "Uploading..." : "Replace Resume"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* 4.5 Custom Application Questions (If any) */}
                {!hasApplied &&
                  isEligible &&
                  !isDeadlinePassed &&
                  Array.isArray(applyingDrive.customQuestions) &&
                  applyingDrive.customQuestions.length > 0 && (
                    <div className="space-y-3 pt-2 border-t border-border">
                      <h4 className="font-extrabold text-xs uppercase tracking-wider text-foreground flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-primary" /> Additional Application Questions
                      </h4>
                      <div className="space-y-3">
                        {applyingDrive.customQuestions.map((q, idx) => (
                          <div key={q.id} className="p-3.5 rounded-xl bg-muted/30 border border-border space-y-1.5">
                            <label className="text-xs font-semibold text-foreground block">
                              {idx + 1}. {q.question} {q.required && <span className="text-rose-500">*</span>}
                            </label>
                            {q.type === "YES_NO" ? (
                              <select
                                value={customAnswers[q.id] || ""}
                                onChange={(e) => setCustomAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                                required={q.required}
                              >
                                <option value="">Select Yes or No</option>
                                <option value="Yes">Yes</option>
                                <option value="No">No</option>
                              </select>
                            ) : q.type === "SELECT" && Array.isArray(q.options) && q.options.length > 0 ? (
                              <select
                                value={customAnswers[q.id] || ""}
                                onChange={(e) => setCustomAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs"
                                required={q.required}
                              >
                                <option value="">Select an option</option>
                                {q.options.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <Input
                                placeholder="Type your answer..."
                                value={customAnswers[q.id] || ""}
                                onChange={(e) => setCustomAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                                className="h-9 text-xs"
                                required={q.required}
                              />
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* 5. Confirmation Verification Checkbox */}
                {!hasApplied && isEligible && !isDeadlinePassed && (
                  <div className="p-4 rounded-2xl bg-primary/5 border border-primary/20 flex items-start gap-3 shadow-xs">
                    <input
                      type="checkbox"
                      id="confirmAppCheck"
                      checked={isApplicationConfirmed}
                      onChange={(e) => setIsApplicationConfirmed(e.target.checked)}
                      className="mt-0.5 rounded border-border cursor-pointer w-4 h-4 accent-primary"
                    />
                    <label htmlFor="confirmAppCheck" className="text-xs text-foreground font-medium cursor-pointer leading-relaxed">
                      I certify that all my academic credentials (CGPA: <strong>{activeStudent.cgpa}</strong>, Branch: <strong>{activeStudent.branch}</strong>) and attached resume are authentic and up-to-date. I agree to attend all recruitment rounds conducted by <strong>{applyingDrive.companyName}</strong>.
                    </label>
                  </div>
                )}
              </CardContent>

              {/* Modal Footer */}
              <div className="p-4 sm:p-5 bg-muted/40 border-t border-border/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary" />
                  <span>Deadline: <strong className="text-foreground">{formattedDeadline}</strong></span>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setApplyingDrive(null);
                      setApplyFeedback(null);
                      setIsApplicationConfirmed(false);
                    }}
                    className="text-xs rounded-xl"
                  >
                    Close
                  </Button>

                  {hasApplied ? (
                    <Button disabled variant="outline" size="sm" className="text-xs font-bold bg-primary/10 text-primary border border-primary/30 rounded-xl">
                      <CheckCircle2 className="w-4 h-4 mr-1.5" /> Already Applied (Under Review)
                    </Button>
                  ) : isDeadlinePassed ? (
                    <Button disabled variant="outline" size="sm" className="text-xs font-bold bg-rose-500/10 text-rose-600 opacity-80 cursor-not-allowed rounded-xl">
                      <Clock className="w-4 h-4 mr-1.5" /> Application Deadline Passed
                    </Button>
                  ) : !isEligible ? (
                    <Button disabled variant="outline" size="sm" className="text-xs font-bold opacity-50 cursor-not-allowed rounded-xl">
                      <Lock className="w-4 h-4 mr-1.5" /> Ineligible to Apply
                    </Button>
                  ) : !activeStudent.resumeUrl && !activeStudent.resumeName ? (
                    <Button
                      size="sm"
                      onClick={() => resumeFileInputRef.current?.click()}
                      disabled={isUploadingResume}
                      className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold gap-2 rounded-xl px-5 h-9"
                    >
                      <Upload className="w-4 h-4" /> Upload Resume to Apply
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={!isApplicationConfirmed || isSubmittingApp}
                      onClick={() => handleExecuteApplication(applyingDrive)}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-extrabold gap-2 shadow-lg shadow-primary/25 rounded-xl px-5 h-9"
                    >
                      {isSubmittingApp ? "Submitting Application..." : "Confirm & Submit Application →"}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </div>
        );
      })()}

      {/* Embedded Resume Viewer Modal */}
      {resumeViewerUrl && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="w-full max-w-3xl border-border shadow-2xl animate-in zoom-in-95 h-[85vh] flex flex-col overflow-hidden bg-card">
            <CardHeader className="p-4 bg-muted/40 border-b border-border flex flex-row items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-primary" />
                <CardTitle className="text-sm font-bold">
                  {activeStudent.resumeName || "Attached Student Resume"}
                </CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={resumeViewerUrl}
                  download={activeStudent.resumeName || "Student_Resume.pdf"}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </a>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setResumeViewerUrl(null)}
                  className="h-8 w-8 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 flex-1 bg-muted/20 overflow-hidden">
              <iframe
                src={resumeViewerUrl}
                title="Student Resume Preview"
                className="w-full h-full border-none"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* AI ATS Resume & JD Matcher Modal */}
      {atsModalDrive && (
        <AtsScoreModal
          isOpen={!!atsModalDrive}
          onClose={() => setAtsModalDrive(null)}
          driveId={atsModalDrive.id}
          studentId={activeStudent.id}
          roleTitle={atsModalDrive.roleTitle}
          companyName={atsModalDrive.companyName}
          jobDescription={atsModalDrive.jobDescription}
          studentSkills={activeStudent.skills || []}
          resumeName={activeStudent.resumeName}
          resumeUrl={activeStudent.resumeUrl}
        />
      )}
    </div>
  );
}
