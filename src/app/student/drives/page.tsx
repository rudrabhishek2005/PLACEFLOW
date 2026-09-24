"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { DriveData } from "@/lib/mock-data";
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
} from "lucide-react";

export default function StudentDrivesPage() {
  const { activeStudent, drives, applications, applyToDrive } = useAppState();

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSector, setSelectedSector] = useState("ALL");
  const [filterEligibility, setFilterEligibility] = useState("ALL");
  const [applyingDrive, setApplyingDrive] = useState<DriveData | null>(null);
  const [applyFeedback, setApplyFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const studentAppliedDriveIds = applications
    .filter((a) => a.studentId === activeStudent.id)
    .map((a) => a.driveId);

  // Auto-eligibility evaluator function
  const checkEligibility = (drive: DriveData) => {
    const reasons: string[] = [];

    const branchMatch =
      drive.eligibleBranches.length === 0 || drive.eligibleBranches.includes(activeStudent.branch);
    if (!branchMatch) {
      reasons.push(`Branch ${activeStudent.branch} is not eligible (Allowed: ${drive.eligibleBranches.join(", ")})`);
    }

    const cgpaMatch = activeStudent.cgpa >= drive.minCgpa;
    if (!cgpaMatch) {
      reasons.push(`Min CGPA ${drive.minCgpa} required (Your CGPA: ${activeStudent.cgpa})`);
    }

    const backlogMatch = activeStudent.activeBacklogs <= drive.maxBacklogs;
    if (!backlogMatch) {
      reasons.push(`Max ${drive.maxBacklogs} active backlogs allowed (You have: ${activeStudent.activeBacklogs})`);
    }

    return {
      isEligible: branchMatch && cgpaMatch && backlogMatch,
      reasons,
    };
  };

  const filteredDrives = drives.filter((drive) => {
    const matchesSearch =
      searchTerm === "" ||
      drive.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      drive.roleTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
      drive.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesSector = selectedSector === "ALL" || drive.sector === selectedSector;

    const { isEligible } = checkEligibility(drive);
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
                      <strong className="text-foreground">{activeStudent.cgpa}</strong>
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

      {/* Drives Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDrives.map((drive) => {
          const hasApplied = studentAppliedDriveIds.includes(drive.id);
          const { isEligible, reasons } = checkEligibility(drive);

          return (
            <Card
              key={drive.id}
              className={`shadow-xs transition-all flex flex-col justify-between ${
                isEligible ? "hover:border-primary/50" : "opacity-90"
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
                      <div className="flex items-center gap-1.5">
                        <CardTitle className="text-base font-bold">{drive.companyName}</CardTitle>
                        {drive.isDreamOffer && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                            ✨ Dream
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
                {/* Location & Deadline */}
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {drive.location}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-500" /> Deadline: {new Date(drive.deadline).toLocaleDateString()}
                  </span>
                </div>

                {/* Job Summary */}
                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {drive.jobDescription}
                </p>

                {/* Eligibility Pill */}
                <div className="pt-2 border-t border-border">
                  {isEligible ? (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-500/10 p-2 rounded-lg border border-emerald-500/20">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>You are Eligible to Apply! (CGPA &gt;= {drive.minCgpa})</span>
                    </div>
                  ) : (
                    <div className="text-xs text-red-500 bg-red-500/10 p-2 rounded-lg border border-red-500/20 space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <AlertTriangle className="w-4 h-4 shrink-0" /> Not Eligible
                      </div>
                      <ul className="text-[11px] list-disc list-inside space-y-0.5 text-red-600 dark:text-red-400">
                        {reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Apply Button */}
                <div className="pt-2">
                  {hasApplied ? (
                    <Button disabled variant="outline" className="w-full text-xs font-semibold bg-muted">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 mr-1.5" /> Applied (In Review)
                    </Button>
                  ) : (
                    <Button
                      onClick={() => setApplyingDrive(drive)}
                      disabled={!isEligible}
                      className={`w-full text-xs font-semibold shadow-xs ${
                        isEligible ? "bg-primary hover:opacity-90" : "opacity-50 cursor-not-allowed"
                      }`}
                    >
                      {isEligible ? "1-Click Apply Now" : "Locked (Criteria Not Met)"}
                    </Button>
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
