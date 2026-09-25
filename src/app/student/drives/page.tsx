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
} from "lucide-react";

export default function StudentDrivesPage() {
  const { activeStudent, activeTenant, drives, applications, applyToDrive } = useAppState();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSector, setSelectedSector] = useState("ALL");
  const [filterEligibility, setFilterEligibility] = useState("ALL");
  const [applyingDrive, setApplyingDrive] = useState<DriveData | null>(null);
  const [applyFeedback, setApplyFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Ineligibility breakdown modal
  const [ineligibleModalDrive, setIneligibleModalDrive] = useState<{
    drive: DriveData;
    reasons: string[];
  } | null>(null);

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

  const filteredDrives = drives.filter((drive) => {
    const matchesSearch =
      searchTerm === "" ||
      drive.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      drive.roleTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      drive.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSector = selectedSector === "ALL" || drive.sector === selectedSector;

    const { isEligible } = checkDriveEligibility(drive);
    const matchesEligibility =
      filterEligibility === "ALL" ||
      (filterEligibility === "ELIGIBLE" && isEligible) ||
      (filterEligibility === "INELIGIBLE" && !isEligible);

    return matchesSearch && matchesSector && matchesEligibility;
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

      {/* Search & Filter Bar */}
      <Card className="shadow-2xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search company, role, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <select
              value={selectedSector}
              onChange={(e) => setSelectedSector(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Sectors & Domains</option>
              <option value="IT_PRODUCT">IT Product & SaaS</option>
              <option value="IT_SERVICES">IT Services</option>
              <option value="CORE_ENGINEERING">Core Engineering</option>
              <option value="ANALYTICS_DATA_SCIENCE">Analytics & Data Science</option>
              <option value="MANAGEMENT_CONSULTING">Management Consulting</option>
            </select>

            <select
              value={filterEligibility}
              onChange={(e) => setFilterEligibility(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Drives (Eligible & Ineligible)</option>
              <option value="ELIGIBLE">Eligible to Apply Only</option>
              <option value="INELIGIBLE">Ineligible Only</option>
            </select>
          </div>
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

      {/* Drives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDrives.map((drive) => {
          const hasApplied = studentAppliedDriveIds.includes(drive.id);
          const { isEligible, reasons } = checkDriveEligibility(drive);
          const isPolicyLocked = isOfferLimitReached && !drive.isDreamOffer;

          return (
            <Card
              key={drive.id}
              onClick={() => {
                if (!isEligible) {
                  setIneligibleModalDrive({ drive, reasons });
                }
              }}
              className={`shadow-xs transition-all flex flex-col justify-between ${
                isPolicyLocked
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
                        {/* Clear Eligibility Badges */}
                        {isPolicyLocked ? (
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
                {/* Location & Days Left Countdown */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {drive.location}
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-amber-600">
                    <Clock className="w-3.5 h-3.5" />
                    {(() => {
                      const days = Math.ceil((new Date(drive.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                      if (days > 1) return `${days} Days Left`;
                      if (days === 1) return "1 Day Left";
                      if (days === 0) return "Closes Today";
                      return "Application Closed";
                    })()}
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
                  {isEligible ? (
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

                {/* Apply Button */}
                <div className="pt-2" onClick={(e) => e.stopPropagation()}>
                  {hasApplied ? (
                    <Button disabled variant="outline" className="w-full text-xs font-semibold bg-muted">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-1.5" /> Applied (In Review)
                    </Button>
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
    </div>
  );
}
