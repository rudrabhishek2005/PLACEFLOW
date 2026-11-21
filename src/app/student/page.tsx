"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { TenantLogo } from "@/components/tenant-logo";
import { PlacementReportModal } from "@/components/placement-report-modal";
import {
  Sparkles,
  Briefcase,
  FileCheck,
  CheckCircle2,
  ArrowRight,
  Award,
  Clock,
  ChevronRight,
  User,
  Zap,
  Target,
  FileText,
  MapPin,
  Flame,
  ShieldCheck,
  Snowflake,
  Cpu,
  Megaphone,
  Calculator,
  HelpCircle,
  FileSpreadsheet,
  ListChecks,
  Check,
  Trophy,
  Calendar,
  ExternalLink,
  Star,
  CheckSquare,
} from "lucide-react";
import { evaluateEligibility } from "@/lib/eligibility";

export default function StudentDashboardPage() {
  const { activeStudent, activeTenant, drives, applications } = useAppState();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const isStudentFrozen = Boolean(activeStudent.isFrozen);
  const studentApps = applications.filter((a) => a.studentId === activeStudent.id);

  // Time-aware greeting
  const currentHour = new Date().getHours();
  const timeGreeting =
    currentHour < 12
      ? "Good morning"
      : currentHour < 17
      ? "Good afternoon"
      : "Good evening";

  // Profile readiness checklist (0 - 100%)
  const hasAcademics = activeStudent.tenthPercentage !== null && activeStudent.tenthPercentage !== undefined;
  const hasCgpa = activeStudent.cgpa > 0;
  const hasSkills = activeStudent.skills && activeStudent.skills.length > 0;
  const hasResume = Boolean(activeStudent.resumeName || activeStudent.resumeUrl);
  const hasSocials = Boolean(activeStudent.linkedInUrl || activeStudent.githubUrl);

  let readinessScore = 0;
  if (hasAcademics) readinessScore += 25;
  if (hasSkills) readinessScore += 25;
  if (hasResume) readinessScore += 25;
  if (hasSocials) readinessScore += 25;

  const readinessLabel =
    readinessScore === 100
      ? "Profile 100% Complete • Placement Ready"
      : readinessScore >= 75
      ? "Strong Profile • Almost There"
      : readinessScore >= 50
      ? "In Progress • Add Resume & Skills"
      : "Getting Started • Complete Academic Details";

  const studentTenantId = activeStudent?.tenantId || activeTenant?.id;

  // Filter drives by campus
  const campusDrives = drives.filter((d) => {
    return !studentTenantId || studentTenantId === "default" || d.tenantId === studentTenantId;
  });

  // Calculate eligible drives
  const eligibleDrives = isStudentFrozen
    ? []
    : campusDrives.filter((drive) => evaluateEligibility(activeStudent, drive).isEligible);

  const featuredDrives = eligibleDrives.slice(0, 3);
  const dreamDrivesCount = eligibleDrives.filter((d) => d.isDreamOffer || (d.ctcLpa && d.ctcLpa >= 14)).length;

  // Upcoming placement drive events (Pre-Placement Talks, Online Assessments, Interviews)
  const upcomingEvents = campusDrives
    .filter((d) => d.pptDate && new Date(d.pptDate).getTime() > Date.now())
    .sort((a, b) => new Date(a.pptDate!).getTime() - new Date(b.pptDate!).getTime())
    .slice(0, 3);

  return (
    <div className="space-y-7 animate-in fade-in duration-200">
      {/* Account Hold / Frozen Notice */}
      {isStudentFrozen && (
        <div className="p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Snowflake className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="text-sm font-bold text-foreground flex items-center gap-2">
                <span>Placement Account Status: On Hold</span>
                <Badge variant="warning">Drives Hidden</Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                Your drive access is temporarily on hold by the Placement Cell.
                {activeStudent.frozenReason ? ` Reason: "${activeStudent.frozenReason}".` : ""} Please contact the TPO office.
              </p>
            </div>
          </div>
          <Link href="/student/drives">
            <Button size="sm" variant="outline" className="h-9 rounded-xl text-xs font-semibold shrink-0">
              View Hold Details
            </Button>
          </Link>
        </div>
      )}

      {/* Hero Welcome Banner */}
      <div className="relative rounded-2xl p-6 sm:p-7 bg-card border border-border/80 shadow-xs overflow-hidden">
        {/* Subtle accent glow */}
        <div className="absolute top-0 right-0 w-80 h-40 bg-primary/8 rounded-full blur-3xl pointer-events-none -z-0" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4.5">
            <TenantLogo
              name={activeTenant.name}
              logoUrl={activeTenant.logoUrl}
              primaryColor={activeTenant.primaryColor}
              size="xl"
              className="ring-1 ring-border shadow-xs shrink-0 rounded-2xl"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-heading font-black tracking-tight text-foreground">
                  {timeGreeting}, {activeStudent.name} 👋
                </h1>
                {activeStudent.isPlaced ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-500 dark:text-amber-400 border border-amber-500/30 animate-pulse">
                    <Trophy className="w-3.5 h-3.5" /> Placed @ {activeStudent.placedCompany} (₹{activeStudent.placedPackageLpa || 12} LPA)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                    CAMPUS PLACEMENT SEASON
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{activeTenant.name}</span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground font-mono font-semibold text-[11px] border border-border/60">
                  {activeStudent.branch}
                </span>
                <span>•</span>
                <span>Class of {activeStudent.batch}</span>
                <span>•</span>
                <span className="font-mono bg-muted px-2 py-0.5 rounded-md border border-border text-[11px] font-medium">
                  {activeStudent.rollNo}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Navigation Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link href="/student/drives">
              <Button size="sm" className="h-9 px-4 text-xs font-bold gap-1.5 rounded-xl shadow-xs cursor-pointer">
                <Briefcase className="w-3.5 h-3.5" /> Explore Drives ({eligibleDrives.length})
              </Button>
            </Link>
            <Link href="/student/tracker">
              <Button variant="outline" size="sm" className="h-9 px-3.5 text-xs font-semibold gap-1.5 rounded-xl border-border bg-card hover:bg-muted shadow-2xs">
                <FileCheck className="w-3.5 h-3.5 text-primary" /> Track Pipeline
              </Button>
            </Link>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsReportModalOpen(true)}
              className="h-9 px-3 text-xs font-medium gap-1.5 text-muted-foreground hover:text-foreground rounded-xl shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Placement Report
            </Button>
          </div>
        </div>
      </div>

      {/* Gamified Profile Readiness Bar & Checklist */}
      <Card className="border border-border/80 shadow-xs bg-card rounded-2xl overflow-hidden card-hover-effect">
        <CardContent className="p-5">
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-foreground">Placement Profile Strength</span>
                      <span className="text-[11px] text-muted-foreground">• {readinessLabel}</span>
                    </div>
                    <span className="font-mono font-black text-xs text-primary">{readinessScore}%</span>
                  </div>
                  {/* Progress track */}
                  <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden p-0.5 border border-border/50">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-primary to-blue-400 transition-all duration-500"
                      style={{ width: `${readinessScore}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <Link href="/student/profile">
                  <Button
                    size="sm"
                    variant={readinessScore === 100 ? "outline" : "default"}
                    className="h-8 text-xs font-bold rounded-xl gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5" />
                    {readinessScore === 100 ? "Review Profile" : "Boost Profile Strength →"}
                  </Button>
                </Link>
              </div>
            </div>

            {/* Micro-Checklist Chips */}
            <div className="pt-2 border-t border-border/50 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <Link
                href="/student/profile"
                className={`flex items-center gap-1.5 p-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                  hasAcademics
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted/40 border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {hasAcademics ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
                <span className="truncate">10th / 12th Scores {hasAcademics ? "Verified" : "Missing"}</span>
              </Link>

              <Link
                href="/student/profile"
                className={`flex items-center gap-1.5 p-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                  hasCgpa
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted/40 border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {hasCgpa ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
                <span className="truncate">CGPA: {activeStudent.cgpa.toFixed(2)} Verified</span>
              </Link>

              <Link
                href="/student/profile"
                className={`flex items-center gap-1.5 p-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                  hasResume
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted/40 border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {hasResume ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
                <span className="truncate">{hasResume ? "ATS Resume Attached" : "Upload Resume (+25%)"}</span>
              </Link>

              <Link
                href="/student/profile"
                className={`flex items-center gap-1.5 p-2 rounded-xl border text-[11px] font-semibold transition-colors ${
                  hasSocials
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300"
                    : "bg-muted/40 border-border text-muted-foreground hover:border-primary/40"
                }`}
              >
                {hasSocials ? <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> : <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />}
                <span className="truncate">{hasSocials ? "LinkedIn Connected" : "Add LinkedIn Link"}</span>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4 Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: CGPA */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl card-hover-effect">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-4.5">
            <CardTitle className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider">
              Academic CGPA
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="p-4.5 pt-0">
            <div className="text-3xl font-black font-mono tracking-tight text-foreground">{activeStudent.cgpa.toFixed(2)}</div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2">
              <span>Backlogs:</span>
              <strong className={`font-mono font-bold ${activeStudent.activeBacklogs === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                {activeStudent.activeBacklogs}
              </strong>
              {activeStudent.activeBacklogs === 0 ? (
                <Badge variant="success" size="sm" className="font-mono text-[9px] py-0 px-1.5">
                  Clear
                </Badge>
              ) : (
                <Badge variant="destructive" size="sm" className="font-mono text-[9px] py-0 px-1.5">
                  Action Required
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: Applications */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl card-hover-effect">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-4.5">
            <CardTitle className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider">
              Applications
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-muted text-foreground flex items-center justify-center">
              <FileCheck className="w-4 h-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="p-4.5 pt-0">
            <div className="text-3xl font-black font-mono tracking-tight text-foreground">{studentApps.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              <span>Active in pipeline: </span>
              <strong className="text-primary font-mono font-bold">
                {studentApps.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED" || a.status === "APPLIED").length}
              </strong>
            </p>
          </CardContent>
        </Card>

        {/* Metric 3: Eligible Drives */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl card-hover-effect">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-4.5">
            <CardTitle className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider">
              Eligible Drives
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Briefcase className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="p-4.5 pt-0">
            <div className="text-3xl font-black font-mono tracking-tight text-primary">{eligibleDrives.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Matched with <strong className="text-foreground">{activeStudent.branch}</strong> criteria
            </p>
          </CardContent>
        </Card>

        {/* Metric 4: Dream Offers */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl card-hover-effect">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-4.5">
            <CardTitle className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-wider">
              Dream Tier Openings
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Flame className="w-4 h-4 text-amber-500" />
            </div>
          </CardHeader>
          <CardContent className="p-4.5 pt-0">
            <div className="text-3xl font-black font-mono tracking-tight text-amber-500">{dreamDrivesCount}</div>
            <p className="text-xs text-muted-foreground mt-2">
              High-value placement tracks (&gt;₹14 LPA)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Access Career & Placement Tools Grid */}
      <div className="space-y-3.5">
        <div className="flex items-center gap-2 px-0.5">
          <Zap className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold tracking-tight text-foreground">Career &amp; Placement Tools</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link
            href="/student/drives"
            className="p-4 rounded-2xl border border-border bg-card hover:border-primary/50 shadow-2xs card-hover-effect group flex flex-col justify-between"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-2.5">
                <Briefcase className="w-4.5 h-4.5" />
              </div>
              <div className="font-bold text-xs text-foreground">Explore Drives</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Active campus jobs</div>
            </div>
            <div className="text-[10px] text-primary font-bold mt-2 flex items-center gap-0.5">
              Open <ArrowRight className="w-2.5 h-2.5" />
            </div>
          </Link>

          <Link
            href="/student/tracker"
            className="p-4 rounded-2xl border border-border bg-card hover:border-primary/50 shadow-2xs card-hover-effect group flex flex-col justify-between"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2.5">
                <ListChecks className="w-4.5 h-4.5" />
              </div>
              <div className="font-bold text-xs text-foreground">Live Pipeline</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Track round stages</div>
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold mt-2 flex items-center gap-0.5">
              View <ArrowRight className="w-2.5 h-2.5" />
            </div>
          </Link>

          <Link
            href="/student/resume-builder"
            className="p-4 rounded-2xl border border-border bg-card hover:border-primary/50 shadow-2xs card-hover-effect group flex flex-col justify-between"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2.5">
                <FileText className="w-4.5 h-4.5" />
              </div>
              <div className="font-bold text-xs text-foreground">AI Resume ATS</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Tailor &amp; audit score</div>
            </div>
            <div className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold mt-2 flex items-center gap-0.5">
              Build <ArrowRight className="w-2.5 h-2.5" />
            </div>
          </Link>

          <Link
            href="/student/salary-calculator"
            className="p-4 rounded-2xl border border-border bg-card hover:border-primary/50 shadow-2xs card-hover-effect group flex flex-col justify-between"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-2.5">
                <Calculator className="w-4.5 h-4.5" />
              </div>
              <div className="font-bold text-xs text-foreground">CTC Analyzer</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">In-hand take-home</div>
            </div>
            <div className="text-[10px] text-teal-600 dark:text-teal-400 font-bold mt-2 flex items-center gap-0.5">
              Calculate <ArrowRight className="w-2.5 h-2.5" />
            </div>
          </Link>

          <Link
            href="/student/notices"
            className="p-4 rounded-2xl border border-border bg-card hover:border-primary/50 shadow-2xs card-hover-effect group flex flex-col justify-between"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-2.5">
                <Megaphone className="w-4.5 h-4.5" />
              </div>
              <div className="font-bold text-xs text-foreground">TPO Circulars</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Official campus alerts</div>
            </div>
            <div className="text-[10px] text-purple-600 dark:text-purple-400 font-bold mt-2 flex items-center gap-0.5">
              Read <ArrowRight className="w-2.5 h-2.5" />
            </div>
          </Link>

          <Link
            href="/student/enquiries"
            className="p-4 rounded-2xl border border-border bg-card hover:border-primary/50 shadow-2xs card-hover-effect group flex flex-col justify-between"
          >
            <div>
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2.5">
                <HelpCircle className="w-4.5 h-4.5" />
              </div>
              <div className="font-bold text-xs text-foreground">Helpdesk</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Ask questions to TPO</div>
            </div>
            <div className="text-[10px] text-amber-600 dark:text-amber-400 font-bold mt-2 flex items-center gap-0.5">
              Ask <ArrowRight className="w-2.5 h-2.5" />
            </div>
          </Link>
        </div>
      </div>

      {/* Featured Campus Hiring Drives */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            <h2 className="text-sm font-bold tracking-tight text-foreground">Featured Campus Recruitment Drives</h2>
          </div>
          <Link href="/student/drives" className="text-xs text-primary font-semibold hover:underline flex items-center gap-1">
            Browse All ({campusDrives.length}) <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isStudentFrozen ? (
          <EmptyState
            icon={Snowflake}
            title="Drive Access On Hold"
            description="Placement drives are hidden while your account is on hold by the placement cell."
            action={
              <Link href="/student/drives">
                <Button size="sm" variant="outline" className="h-9 rounded-xl text-xs font-semibold">
                  View Hold Details
                </Button>
              </Link>
            }
          />
        ) : featuredDrives.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No Drives Currently Listed"
            description="New campus recruitment drives will appear here once posted and approved by your TPO."
            action={
              <Link href="/student/drives">
                <Button size="sm" variant="outline" className="h-9 rounded-xl text-xs font-semibold">
                  View All Campus Drives
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {featuredDrives.map((drive) => {
              const hasApplied = studentApps.some((a) => a.driveId === drive.id);
              const isDeadlinePassed = drive.deadline ? new Date(drive.deadline).getTime() < Date.now() : false;

              return (
                <Card
                  key={drive.id}
                  className="border border-border/80 shadow-xs hover:border-primary/50 flex flex-col justify-between rounded-2xl bg-card transition-all card-hover-effect"
                >
                  <CardHeader className="p-4.5 pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-muted/60 p-2 flex items-center justify-center border border-border/70 shrink-0">
                          {drive.companyLogo ? (
                            <img src={drive.companyLogo} alt={drive.companyName} className="w-full h-full object-contain" />
                          ) : (
                            <Briefcase className="w-5 h-5 text-muted-foreground" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-foreground truncate">{drive.companyName}</span>
                            {drive.isDreamOffer && (
                              <Badge variant="warning" size="sm">Dream</Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate">{drive.roleTitle}</p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4.5 pt-2 space-y-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" /> {drive.location}
                      </span>
                      <span className="font-mono font-black text-sm text-primary">
                        {drive.ctcLpa ? `₹${drive.ctcLpa} LPA` : "Best in Industry"}
                      </span>
                    </div>

                    <div className="pt-2.5 border-t border-border/60 flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        {isDeadlinePassed ? "Closed" : "Active Drive"}
                      </span>

                      {hasApplied ? (
                        <Badge variant="success" size="sm" className="gap-1 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Applied
                        </Badge>
                      ) : (
                        <Link href="/student/drives">
                          <Button size="sm" className="h-8 px-3 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg shadow-2xs">
                            Apply Now →
                          </Button>
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Applications Pipeline */}
      <Card className="border border-border/80 shadow-xs rounded-2xl bg-card">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 p-5">
          <div>
            <CardTitle className="text-sm font-bold text-foreground">My Active Applications</CardTitle>
            <CardDescription className="text-xs text-muted-foreground">
              Live status across evaluation rounds and interviews
            </CardDescription>
          </div>
          <Link href="/student/tracker" className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline">
            View Full Pipeline <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div className="divide-y divide-border/60">
            {studentApps.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No Applications Submitted"
                description="Browse active placement drives and apply to start tracking your recruitment rounds."
                action={
                  <Link href="/student/drives">
                    <Button size="sm" className="h-9 rounded-xl text-xs font-semibold">
                      Explore Open Drives
                    </Button>
                  </Link>
                }
                className="my-4"
              />
            ) : (
              studentApps.map((app) => {
                const drive = drives.find((d) => d.id === app.driveId);
                if (!drive) return null;

                return (
                  <div key={app.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-muted/60 p-1.5 flex items-center justify-center border border-border/70 shrink-0">
                        {drive.companyLogo ? (
                          <img src={drive.companyLogo} alt={drive.companyName} className="w-full h-full object-contain" />
                        ) : (
                          <Briefcase className="w-5 h-5 text-muted-foreground" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground">{drive.companyName}</span>
                          <span className="text-xs text-muted-foreground">{drive.roleTitle}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {drive.ctcLpa && <span>CTC: <strong className="text-foreground font-mono">₹{drive.ctcLpa} LPA</strong> • </span>}
                          Applied on {new Date(app.appliedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Badge variant={app.status === "SELECTED" ? "success" : "default"}>
                        Round {app.currentRound} ({app.status})
                      </Badge>
                      <Link href="/student/tracker">
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold gap-1 rounded-lg">
                          Timeline <ChevronRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </CardContent>
      </Card>

      {/* Placement Report Modal */}
      <PlacementReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        currentTenantId={activeTenant.id}
        userRole="STUDENT"
      />
    </div>
  );
}
