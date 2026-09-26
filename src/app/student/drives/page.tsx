"use client";

import React, { useState } from "react";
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
} from "lucide-react";
import { AtsScoreModal } from "@/components/ats-score-modal";

export default function StudentDrivesPage() {
  const { activeStudent, activeTenant, drives, applications, applyToDrive } = useAppState();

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

  const [applyingDrive, setApplyingDrive] = useState<DriveData | null>(null);
  const [applyFeedback, setApplyFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // ATS Resume Matcher Modal State
  const [atsModalDrive, setAtsModalDrive] = useState<DriveData | null>(null);

  // Ineligibility breakdown modal
  const [ineligibleModalDrive, setIneligibleModalDrive] = useState<{
    drive: DriveData;
    reasons: string[];
  } | null>(null);

  // Haveloc Criteria & Questions Modals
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

  // Derive unique options dynamically
  const uniqueCompanies = Array.from(new Set(drives.map((d) => d.companyName).filter(Boolean))).sort();
  const uniqueLocations = Array.from(new Set(drives.map((d) => d.location).filter(Boolean))).sort();
  const uniqueBranches = Array.from(
    new Set([
      ...(activeTenant?.branches || ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"]),
      ...drives.flatMap((d) => d.eligibleBranches || []),
    ])
  ).sort();
  const uniqueBatches = Array.from(
    new Set([
      ...(drives.flatMap((d) => d.eligibleBatches || [])),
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
  const filteredDrives = drives.filter((drive) => {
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

    // 11. Sector
    const matchesSector = selectedSector === "ALL" || drive.sector === selectedSector;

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

  const handleConfirmApply = async () => {
    if (!applyingDrive) return;
    const res = await applyToDrive(applyingDrive.id, activeStudent.id);
    setApplyFeedback(res);
    setTimeout(() => {
      setApplyingDrive(null);
      setApplyFeedback(null);
    }, 1500);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Campus Placement Drives</h1>
          <p className="text-sm text-muted-foreground">
            Explore verified company drives, check live criteria eligibility, and submit 1-click applications.
          </p>
        </div>
      </div>

      {/* Placement Policy Limit Banner */}
      {isOfferLimitReached && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 shadow-xs">
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
              Campus Placement Policy Notice: Offer Quota Reached ({studentSelectedCount}/{maxOffers} Offers)
            </h4>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5 leading-relaxed">
              Congratulations on securing {studentSelectedCount} offer(s)! Under {activeTenant?.name || "campus"} placement policy, your profile is locked from further general placement drives to ensure equitable opportunities for classmates. You remain eligible to apply for designated <strong>Dream Offers</strong>.
            </p>
          </div>
        </div>
      )}

      {/* Combinable Filters Card (Feature 7) */}
      <Card className="shadow-2xs border-border">
        <CardContent className="p-4 space-y-3.5">
          {/* Top Search & Actions Row */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search company, role title, skills, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-8 h-9 text-xs"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-muted-foreground font-medium px-2 py-1 bg-muted rounded-md border border-border">
                {filteredDrives.length} of {drives.length} Drives
              </span>

              {isAnyFilterActive && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-9 text-xs gap-1.5 text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset All</span>
                </Button>
              )}
            </div>
          </div>

          {/* Grid of 9 Combinable Filter Selects */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-xs">
            {/* 1. Company Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Company</label>
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All Companies</option>
                {uniqueCompanies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Job Type Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Job Type</label>
              <select
                value={selectedJobType}
                onChange={(e) => setSelectedJobType(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All Types</option>
                <option value="FULL_TIME">Full-Time (FT)</option>
                <option value="INTERNSHIP">Internship</option>
                <option value="DREAM">✨ Dream Offer</option>
              </select>
            </div>

            {/* 3. Location Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Location</label>
              <select
                value={selectedLocation}
                onChange={(e) => setSelectedLocation(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All Locations</option>
                {uniqueLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Salary Range Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Salary (CTC)</label>
              <select
                value={selectedSalaryRange}
                onChange={(e) => setSelectedSalaryRange(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All CTCs</option>
                <option value="LT_6">&lt; ₹6 LPA</option>
                <option value="6_TO_12">₹6 - ₹12 LPA</option>
                <option value="12_TO_20">₹12 - ₹20 LPA</option>
                <option value="GT_20">&gt; ₹20 LPA</option>
              </select>
            </div>

            {/* 5. Application Deadline Filter (Active vs Expired) */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Deadline</label>
              <select
                value={selectedDeadline}
                onChange={(e) => setSelectedDeadline(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary font-medium"
              >
                <option value="ACTIVE">🟢 Active (Open)</option>
                <option value="EXPIRED">🔴 Expired (Closed)</option>
                <option value="ALL">All Deadlines</option>
              </select>
            </div>

            {/* 6. Application Status Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">My Status</label>
              <select
                value={selectedAppStatus}
                onChange={(e) => setSelectedAppStatus(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All Applications</option>
                <option value="APPLIED">Applied</option>
                <option value="NOT_APPLIED">Not Applied</option>
              </select>
            </div>

            {/* 7. Branch Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Branch</label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All Branches</option>
                {uniqueBranches.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            {/* 8. Batch Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Batch</label>
              <select
                value={selectedBatch}
                onChange={(e) => setSelectedBatch(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All Batches</option>
                {uniqueBatches.map((b) => (
                  <option key={b} value={b.toString()}>
                    Class of {b}
                  </option>
                ))}
              </select>
            </div>

            {/* 9. Eligibility Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Eligibility</label>
              <select
                value={filterEligibility}
                onChange={(e) => setFilterEligibility(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All (Eligible &amp; Not)</option>
                <option value="ELIGIBLE">Eligible Only</option>
                <option value="INELIGIBLE">Ineligible Only</option>
              </select>
            </div>

            {/* Sector / Domain Filter */}
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-muted-foreground">Domain / Sector</label>
              <select
                value={selectedSector}
                onChange={(e) => setSelectedSector(e.target.value)}
                className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:ring-1 focus:ring-primary"
              >
                <option value="ALL">All Sectors</option>
                <option value="IT_PRODUCT">IT Product &amp; SaaS</option>
                <option value="IT_SERVICES">IT Services</option>
                <option value="CORE_ENGINEERING">Core Engineering</option>
                <option value="ANALYTICS_DATA_SCIENCE">Analytics</option>
                <option value="MANAGEMENT_CONSULTING">Consulting</option>
              </select>
            </div>
          </div>

          {/* Active Filter Chips / Pills */}
          {isAnyFilterActive && (
            <div className="flex items-center gap-1.5 flex-wrap pt-1 text-[11px]">
              <span className="text-muted-foreground font-semibold">Active Filters:</span>

              {searchTerm && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Search: &quot;{searchTerm}&quot;
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSearchTerm("")} />
                </span>
              )}

              {selectedCompany !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Company: {selectedCompany}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedCompany("ALL")} />
                </span>
              )}

              {selectedJobType !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Job: {selectedJobType}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedJobType("ALL")} />
                </span>
              )}

              {selectedLocation !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Loc: {selectedLocation}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedLocation("ALL")} />
                </span>
              )}

              {selectedSalaryRange !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Salary: {selectedSalaryRange.replace("_", " ")}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedSalaryRange("ALL")} />
                </span>
              )}

              {selectedDeadline !== "ACTIVE" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Deadline: {selectedDeadline}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedDeadline("ACTIVE")} />
                </span>
              )}

              {selectedAppStatus !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Status: {selectedAppStatus}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedAppStatus("ALL")} />
                </span>
              )}

              {selectedBranch !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Branch: {selectedBranch}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedBranch("ALL")} />
                </span>
              )}

              {selectedBatch !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Batch: {selectedBatch}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedBatch("ALL")} />
                </span>
              )}

              {filterEligibility !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Eligibility: {filterEligibility}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setFilterEligibility("ALL")} />
                </span>
              )}

              {selectedSector !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground border border-border">
                  Sector: {selectedSector}
                  <X className="w-3 h-3 cursor-pointer" onClick={() => setSelectedSector("ALL")} />
                </span>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ONE-CLICK APPLY MODAL */}
      {applyingDrive && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-lg shadow-2xl border-primary/40">
            <CardHeader className="bg-primary/5 border-b border-border">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Confirm Application to {applyingDrive.companyName}</CardTitle>
              </div>
              <CardDescription className="text-xs">
                Review your profile details being submitted to the company recruiter.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {applyFeedback ? (
                <div
                  className={`p-4 rounded-xl text-center font-bold text-sm flex items-center justify-center gap-2 ${
                    applyFeedback.success
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30"
                      : "bg-red-500/10 text-red-600 border border-red-500/30"
                  }`}
                >
                  {applyFeedback.success ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                  {applyFeedback.message}
                </div>
              ) : (
                <>
                  <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Applying for:</span>
                      <strong className="text-foreground">{applyingDrive.roleTitle}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">CTC Package:</span>
                      <strong className="text-foreground">₹{applyingDrive.ctcLpa || "Competitive"} LPA</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Candidate Name:</span>
                      <strong className="text-foreground">{activeStudent.name}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Roll No / Branch:</span>
                      <strong className="text-foreground">{activeStudent.rollNo} ({activeStudent.branch})</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Current CGPA:</span>
                      <strong className="text-foreground">{activeStudent.cgpa.toFixed(2)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Resume Attached:</span>
                      <strong className="text-primary">{activeStudent.resumeName || "Default_Resume.pdf"}</strong>
                    </div>
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    By clicking Confirm, your academic records and resume will be submitted to {applyingDrive.companyName} for screening.
                  </p>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button variant="outline" onClick={() => setApplyingDrive(null)}>
                      Cancel
                    </Button>
                    <Button onClick={handleConfirmApply} className="bg-emerald-600 hover:bg-emerald-700 text-white">
                      Confirm & Submit Application
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Ineligibility Reason Detail Modal */}
      {ineligibleModalDrive && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card border border-destructive/30 rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-foreground">
                    Ineligibility Breakdown
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {ineligibleModalDrive.drive.companyName} — {ineligibleModalDrive.drive.roleTitle}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIneligibleModalDrive(null)}
                className="text-muted-foreground hover:text-foreground font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-xl bg-destructive/5 border border-destructive/20 space-y-2">
              <div className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" /> Why You Cannot Apply:
              </div>
              <ul className="text-xs space-y-1.5 pt-1 text-foreground">
                {ineligibleModalDrive.reasons.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-destructive font-bold">•</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Profile vs Required Quick Comparison */}
            <div className="p-3 bg-muted/40 rounded-xl border border-border text-[11px] space-y-1.5">
              <div className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">
                Your Profile Details:
              </div>
              <div className="grid grid-cols-2 gap-2 text-foreground">
                <div>Branch: <strong className="font-mono">{activeStudent.branch}</strong></div>
                <div>CGPA: <strong>{activeStudent.cgpa.toFixed(2)}</strong></div>
                <div>Batch: <strong>{activeStudent.batch}</strong></div>
                <div>Active Backlogs: <strong>{activeStudent.activeBacklogs}</strong></div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIneligibleModalDrive(null)}
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Haveloc Full Criteria Breakdown Modal */}
      {criteriaModalDrive && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                  <Info className="w-5 h-5 text-indigo-600" />
                  Eligibility Criteria Breakdown
                </h3>
                <p className="text-xs text-muted-foreground">
                  {criteriaModalDrive.companyName} — {criteriaModalDrive.roleTitle}
                </p>
              </div>
              <button
                onClick={() => setCriteriaModalDrive(null)}
                className="text-muted-foreground hover:text-foreground font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-muted/40 border border-border">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Min CGPA</span>
                  <span className="font-black text-sm text-foreground">{criteriaModalDrive.minCgpa || 6.0} CGPA</span>
                  <span className="text-[10px] text-muted-foreground block">Yours: {activeStudent.cgpa.toFixed(2)}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">Max Backlogs</span>
                  <span className="font-black text-sm text-foreground">{criteriaModalDrive.maxBacklogs || 0} Arrears</span>
                  <span className="text-[10px] text-muted-foreground block">Yours: {activeStudent.activeBacklogs}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">10th Standard %</span>
                  <span className="font-black text-sm text-foreground">60.0% Minimum</span>
                  <span className="text-[10px] text-muted-foreground block">Yours: {activeStudent.tenthPercentage || 85}%</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">12th / Diploma %</span>
                  <span className="font-black text-sm text-foreground">60.0% Minimum</span>
                  <span className="text-[10px] text-muted-foreground block">Yours: {activeStudent.twelfthPercentage || 88}%</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Eligible Branches</span>
                <div className="flex flex-wrap gap-1.5">
                  {(criteriaModalDrive.eligibleBranches || ["CSE", "ECE", "AI&DS"]).map((b) => (
                    <span key={b} className="px-2 py-0.5 rounded-md bg-primary/10 text-primary font-mono text-[11px] font-semibold">
                      {b}
                    </span>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Targeted Batch</span>
                <span className="font-semibold text-foreground">
                  {(criteriaModalDrive.eligibleBatches || [2027]).join(", ")} Passing Out Batch
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-border">
              <Button size="sm" onClick={() => setCriteriaModalDrive(null)}>
                Got it
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Haveloc Additional Employer Questions Modal */}
      {questionsModalDrive && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-lg text-foreground flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-indigo-600" />
                  Employer Application Questions
                </h3>
                <p className="text-xs text-muted-foreground">
                  {questionsModalDrive.companyName} — Custom Candidate Questionnaire
                </p>
              </div>
              <button
                onClick={() => setQuestionsModalDrive(null)}
                className="text-muted-foreground hover:text-foreground font-bold p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1.5">
                <span className="font-bold text-foreground block">
                  1. Are you willing to relocate to {questionsModalDrive.location || "Bangalore"}?
                </span>
                <span className="text-muted-foreground">Single select (Yes / No). Mandatory for joining consideration.</span>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1.5">
                <span className="font-bold text-foreground block">
                  2. Primary programming languages & frameworks:
                </span>
                <span className="text-muted-foreground">Candidate selects top 3 proficiencies (e.g. Java, Python, TypeScript, React).</span>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1.5">
                <span className="font-bold text-foreground block">
                  3. Earliest availability / Internship start timeline:
                </span>
                <span className="text-muted-foreground">Full-time start June 2027 or immediate 6-month spring internship.</span>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-border">
              <Button size="sm" onClick={() => setQuestionsModalDrive(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Drives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDrives.map((drive) => {
          const hasApplied = studentAppliedDriveIds.includes(drive.id);
          const { isEligible, reasons } = checkDriveEligibility(drive);
          const isPolicyLocked = isOfferLimitReached && !drive.isDreamOffer;
          const isDeadlinePassed = drive.deadline ? new Date(drive.deadline).getTime() < Date.now() : false;
          const formattedDeadline = drive.deadline
            ? new Date(drive.deadline).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })
            : "No Deadline Set";

          return (
            <Card
              key={drive.id}
              onClick={() => {
                if (!isEligible) {
                  setIneligibleModalDrive({ drive, reasons });
                }
              }}
              className={`shadow-xs transition-all flex flex-col justify-between ${
                isDeadlinePassed
                  ? "opacity-70 border-border/60 bg-muted/10"
                  : isPolicyLocked
                  ? "opacity-75 border-amber-500/30 bg-muted/10"
                  : isEligible
                  ? "hover:border-primary/50"
                  : "opacity-90 hover:border-destructive/40 cursor-pointer"
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-muted p-2 flex items-center justify-center border border-border shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={drive.companyLogo || "/placeholder.svg"} alt={drive.companyName} className="w-full h-full object-contain" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <CardTitle className="text-base font-bold">{drive.companyName}</CardTitle>
                        {drive.isDreamOffer && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                            ✨ Dream
                          </span>
                        )}
                        {/* Clear Eligibility & Deadline Badges */}
                        {isDeadlinePassed ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 border border-rose-500/30 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> Closed
                          </span>
                        ) : isPolicyLocked ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-700 border border-amber-500/30 flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Quota Reached
                          </span>
                        ) : isEligible ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Eligible
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 border border-rose-500/30 flex items-center gap-1">
                            <XCircle className="w-3 h-3" /> Not Eligible
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-medium">{drive.roleTitle}</div>
                    </div>
                  </div>

                  <span className="text-xs font-bold text-foreground bg-secondary px-2.5 py-1 rounded-full shrink-0">
                    ₹{drive.ctcLpa || "12"} LPA
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-1">
                {/* Location & Precise Deadline Countdown */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {drive.location}
                  </span>
                  <span className={`flex items-center gap-1 font-semibold ${isDeadlinePassed ? "text-rose-600 dark:text-rose-400" : "text-amber-600"}`}>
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
                <div className="p-2 rounded-lg bg-muted/40 border border-border/80 text-[11px] flex items-center justify-between">
                  <span className="text-muted-foreground">Deadline:</span>
                  <span className={`font-semibold ${isDeadlinePassed ? "text-rose-600 line-through" : "text-foreground"}`}>
                    {formattedDeadline}
                  </span>
                </div>

                {/* Posted Date & Job Type (Feature 6) */}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {drive.createdAt ? `Posted on ${new Date(drive.createdAt).toLocaleDateString()}` : "Active Drive"}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-bold text-[10px]">
                    {drive.offerTypes?.join(", ") || "FULL_TIME"}
                  </span>
                </div>

                {/* Job Summary */}
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {drive.jobDescription}
                </p>

                {/* JD Document Attachment Link (Feature 6) */}
                {drive.attachmentUrl && (
                  <div className="pt-0.5">
                    <a
                      href={drive.attachmentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-1.5 text-xs text-emerald-600 font-bold hover:underline"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Job Description: {drive.attachmentName || "Download Attachment"}</span>
                    </a>
                  </div>
                )}

                {/* Eligibility Pill */}
                <div className="pt-2 border-t border-border">
                  {isDeadlinePassed ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
                      <Clock className="w-4 h-4 shrink-0" />
                      <span>Applications for this drive closed on {formattedDeadline}.</span>
                    </div>
                  ) : isEligible ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>You meet all academic criteria! (CGPA &gt;= {drive.minCgpa})</span>
                    </div>
                  ) : (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setIneligibleModalDrive({ drive, reasons });
                      }}
                      className="text-xs text-rose-600 dark:text-rose-400 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20 space-y-1 cursor-pointer hover:bg-rose-500/15 transition-colors"
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <div className="flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" /> Not Eligible to Apply
                        </div>
                        <span className="text-[10px] underline font-bold flex items-center gap-0.5">
                          Why? <Info className="w-3 h-3" />
                        </span>
                      </div>
                      <ul className="text-[11px] list-disc list-inside space-y-0.5">
                        {reasons.slice(0, 2).map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                        {reasons.length > 2 && (
                          <li className="list-none font-semibold text-[10px] pt-0.5">
                            +{reasons.length - 2} more criteria not met (click to view)
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Criteria, Questions & AI ATS Match Score Buttons */}
                <div className="flex items-center gap-1.5 pt-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setCriteriaModalDrive(drive)}
                    className="flex-1 text-[11px] h-8 gap-1 border-border"
                  >
                    <Info className="w-3.5 h-3.5 text-primary" /> Criteria
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setQuestionsModalDrive(drive)}
                    className="flex-1 text-[11px] h-8 gap-1 border-border"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-primary" /> Questions
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setAtsModalDrive(drive)}
                    className="w-full sm:w-auto text-[11px] h-8 gap-1 border-primary/40 text-primary hover:bg-primary/10 font-semibold shadow-2xs"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-primary" /> AI ATS Score
                  </Button>
                </div>

                {/* Apply Button */}
                <div className="pt-1.5" onClick={(e) => e.stopPropagation()}>
                  {hasApplied ? (
                    <Button disabled variant="outline" className="w-full text-xs font-semibold bg-muted">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-1.5" /> Applied (In Review)
                    </Button>
                  ) : isDeadlinePassed ? (
                    <div title={`Applications closed on ${formattedDeadline}`}>
                      <Button
                        disabled
                        variant="outline"
                        className="w-full text-xs font-semibold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 opacity-90 cursor-not-allowed flex items-center justify-center gap-1.5"
                      >
                        <Clock className="w-3.5 h-3.5" /> Application Closed (Deadline Passed)
                      </Button>
                    </div>
                  ) : isPolicyLocked ? (
                    <div title="Placement Policy Restriction: You have reached the campus placement offer quota. You can only apply to Dream Offers.">
                      <Button
                        disabled
                        variant="outline"
                        className="w-full text-xs font-semibold bg-muted text-muted-foreground opacity-60 cursor-not-allowed flex items-center justify-center gap-1.5"
                      >
                        <Lock className="w-3.5 h-3.5" /> Quota Reached (Policy Locked)
                      </Button>
                    </div>
                  ) : (
                    <div
                      title={
                        !isEligible
                          ? `Locked: You do not meet the drive's criteria. ${reasons.join(". ")}`
                          : undefined
                      }
                    >
                      <Button
                        onClick={() => {
                          if (isEligible) {
                            setApplyingDrive(drive);
                          } else {
                            setIneligibleModalDrive({ drive, reasons });
                          }
                        }}
                        disabled={!isEligible}
                        className={`w-full text-xs font-semibold shadow-xs ${
                          isEligible ? "bg-primary hover:opacity-90" : "opacity-50 cursor-not-allowed"
                        }`}
                      >
                        {isEligible ? "1-Click Apply Now" : "Locked (Criteria Not Met)"}
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Empty State when no drives match filters */}
      {filteredDrives.length === 0 && (
        <div className="text-center py-16 px-4 border border-dashed border-border rounded-2xl bg-muted/20 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary mx-auto flex items-center justify-center">
            <Search className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-lg text-foreground">No Placement Drives Match Your Filters</h3>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              No drives match your current combination of filters. Try clearing some criteria or switching the deadline filter.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Button size="sm" variant="outline" onClick={handleResetFilters} className="gap-1.5 text-xs">
              <RotateCcw className="w-3.5 h-3.5" /> Reset All Filters
            </Button>
            {selectedDeadline === "ACTIVE" && (
              <Button size="sm" variant="secondary" onClick={() => setSelectedDeadline("ALL")} className="text-xs">
                Show All Drives (Including Past/Closed)
              </Button>
            )}
          </div>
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
