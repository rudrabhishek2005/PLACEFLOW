"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { TenantLogo } from "@/components/tenant-logo";
import { PlacementReportModal } from "@/components/placement-report-modal";
import {
  Sparkles,
  Briefcase,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  TrendingUp,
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
  Lock,
  Cpu,
  QrCode,
  Megaphone,
  BookOpen,
  DollarSign,
  GraduationCap,
  Star,
  Check,
  ListChecks,
  Calculator,
  HelpCircle,
  FileSpreadsheet,
} from "lucide-react";
import { evaluateEligibility } from "@/lib/eligibility";

export default function StudentDashboardPage() {
  const { activeStudent, activeTenant, drives, applications } = useAppState();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const isStudentFrozen = Boolean(activeStudent.isFrozen);
  const studentApps = applications.filter((a) => a.studentId === activeStudent.id);

  // Profile readiness calculation & gamified level
  let readinessScore = 0;
  if (activeStudent.cgpa > 0) readinessScore += 25;
  if (activeStudent.skills && activeStudent.skills.length > 0) readinessScore += 25;
  if (activeStudent.resumeName) readinessScore += 25;
  if (activeStudent.linkedInUrl || activeStudent.githubUrl) readinessScore += 25;

  const readinessLevel =
    readinessScore === 100
      ? "Level 4 • Recruiter Ready 🚀"
      : readinessScore >= 75
      ? "Level 3 • Profile Strong ✨"
      : readinessScore >= 50
      ? "Level 2 • In Progress ⚡"
      : "Level 1 • Getting Started 🌱";

  const studentTenantId = activeStudent?.tenantId || activeTenant?.id;
  
  // Strictly filter by campus
  const campusDrives = drives.filter((d) => {
    return !studentTenantId || studentTenantId === "default" || d.tenantId === studentTenantId;
  });

  // Eligible drives calculation (empty if frozen)
  const eligibleDrives = isStudentFrozen
    ? []
    : campusDrives.filter((drive) => evaluateEligibility(activeStudent, drive).isEligible);

  const featuredDrives = eligibleDrives.slice(0, 3);
  const dreamDrivesCount = eligibleDrives.filter((d) => d.isDreamOffer || (d.ctcLpa && d.ctcLpa >= 15)).length;

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in-50 duration-300">
      {/* Frozen Placement Account Notice */}
      {isStudentFrozen && (
        <Card className="border-cyan-500/40 bg-gradient-to-r from-cyan-500/15 via-cyan-500/5 to-card shadow-lg animate-in slide-in-from-top-3 overflow-hidden rounded-2xl">
          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 flex items-center justify-center shrink-0 shadow-inner">
                <Snowflake className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-foreground flex items-center gap-2 flex-wrap">
                  <span>Placement Account Status: FROZEN</span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                    Drives Hidden
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  Your placement drive visibility has been temporarily placed on hold by the Placement Cell.
                  {activeStudent.frozenReason ? ` Reason: "${activeStudent.frozenReason}".` : ""} Please contact the TPO office to restore access.
                </div>
              </div>
            </div>
            <Link href="/student/drives">
              <Button size="sm" variant="outline" className="text-xs font-bold border-cyan-500/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10 rounded-xl">
                View Hold Details
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Dynamic Hero Banner with Ambient Aurora Glow */}
      <div className="relative overflow-hidden rounded-3xl p-5 sm:p-8 bg-gradient-to-br from-primary/15 via-card to-emerald-500/10 border border-primary/25 shadow-xl backdrop-blur-xl">
        {/* Ambient Glows */}
        <div className="absolute top-0 right-0 w-80 sm:w-96 h-80 sm:h-96 rounded-full bg-primary/15 blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/4 w-60 sm:w-80 h-60 sm:h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none -mb-20" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <TenantLogo
              name={activeTenant.name}
              logoUrl={activeTenant.logoUrl}
              primaryColor={activeTenant.primaryColor}
              size="xl"
              className="ring-4 ring-primary/20 shadow-2xl shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  Welcome, <span className="bg-gradient-to-r from-primary via-indigo-500 to-emerald-500 bg-clip-text text-transparent">{activeStudent.name}</span>
                </h1>
                {activeStudent.isPlaced ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-extrabold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40 shadow-xs animate-pulse">
                    <Sparkles className="w-3.5 h-3.5" /> Placed @ {activeStudent.placedCompany}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    <Flame className="w-3.5 h-3.5 text-orange-500" /> Active Placement Season
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground font-medium">
                <span className="font-semibold text-foreground">{activeTenant.name}</span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground font-mono font-bold text-[11px]">{activeStudent.branch}</span>
                <span>•</span>
                <span>Class of {activeStudent.batch}</span>
                <span>•</span>
                <span className="font-mono bg-muted/80 px-2 py-0.5 rounded border border-border/70 text-[11px]">{activeStudent.rollNo}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/student/drives">
              <Button className="gap-2 shadow-lg shadow-primary/25 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-extrabold px-4 py-2.5 rounded-xl transition-all hover:scale-[1.02]">
                <Briefcase className="w-4 h-4" /> Explore Placement Drives ({eligibleDrives.length})
              </Button>
            </Link>
            <Link href="/student/tracker">
              <Button variant="outline" className="gap-1.5 text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs border-border/80 hover:bg-muted bg-card">
                <FileCheck className="w-4 h-4 text-emerald-600" /> Track Stages
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setIsReportModalOpen(true)}
              className="gap-1.5 text-xs font-bold px-3.5 py-2.5 rounded-xl shadow-xs border-indigo-500/30 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500/10 bg-card"
            >
              <FileSpreadsheet className="w-4 h-4" /> Placement Report &amp; PDF
            </Button>
          </div>
        </div>
      </div>

      {/* Gamified Profile Readiness & Level Widget */}
      <Card className="border-border/80 shadow-md bg-card/90 backdrop-blur-md rounded-2xl overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-extrabold text-base shrink-0 shadow-inner border border-primary/20">
                <Zap className="w-6 h-6 text-amber-500 fill-amber-500/20" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-sm text-foreground">Placement Readiness</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      {readinessLevel}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-xs text-primary">{readinessScore}%</span>
                </div>
                {/* Progress bar */}
                <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden border border-border/50">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-primary to-emerald-500 transition-all duration-500 shadow-sm"
                    style={{ width: `${readinessScore}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link href="/student/profile">
                <Button size="sm" variant={readinessScore === 100 ? "outline" : "default"} className="text-xs font-bold gap-1.5 rounded-xl shadow-xs">
                  <User className="w-3.5 h-3.5" /> {readinessScore === 100 ? "Manage Profile & Resumes" : "Complete Profile →"}
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Elevated Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4.5">
        {/* Metric 1: CGPA */}
        <Card className="glow-card border-border/80 border-t-4 border-t-primary hover:border-primary/50 shadow-sm bg-card/95 backdrop-blur-md rounded-2xl transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              Academic CGPA
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold shadow-2xs">
              <Award className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-foreground">{activeStudent.cgpa.toFixed(2)}</div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2">
              <span>Active Backlogs:</span>
              <strong className={`font-mono font-bold ${activeStudent.activeBacklogs === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                {activeStudent.activeBacklogs}
              </strong>
              {activeStudent.activeBacklogs === 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                  ✓ Clear
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: Active Applications */}
        <Card className="glow-card border-border/80 border-t-4 border-t-indigo-500 hover:border-indigo-500/50 shadow-sm bg-card/95 backdrop-blur-md rounded-2xl transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              My Applications
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold shadow-2xs">
              <FileCheck className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-indigo-600 dark:text-indigo-400">{studentApps.length}</div>
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
              <span>In active rounds:</span>
              <strong className="text-foreground font-bold font-mono">
                {studentApps.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED" || a.status === "APPLIED").length}
              </strong>
            </p>
          </CardContent>
        </Card>

        {/* Metric 3: Eligible Drives */}
        <Card className="glow-card border-border/80 border-t-4 border-t-emerald-500 hover:border-emerald-500/50 shadow-sm bg-card/95 backdrop-blur-md rounded-2xl transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              Eligible Openings
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold shadow-2xs">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">{eligibleDrives.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Criteria match with branch ({activeStudent.branch})
            </p>
          </CardContent>
        </Card>

        {/* Metric 4: Dream Offers */}
        <Card className="glow-card border-border/80 border-t-4 border-t-amber-500 hover:border-amber-500/50 shadow-sm bg-card/95 backdrop-blur-md rounded-2xl transition-all duration-200">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              Dream Tier Drives
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold shadow-2xs">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-amber-600 dark:text-amber-400">{dreamDrivesCount}</div>
            <p className="text-xs text-muted-foreground mt-2">
              High CTC (≥ 15 LPA) &amp; Super Dream
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Student Supercharger Toolkit */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <Zap className="w-4.5 h-4.5 text-primary" />
          <h2 className="text-base font-extrabold tracking-tight text-foreground">Student Placement Toolkit</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          <Link href="/student/drives" className="group p-4 rounded-2xl border border-indigo-500/20 bg-card hover:bg-indigo-500/5 hover:border-indigo-500/50 shadow-2xs transition-all hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                <Cpu className="w-4.5 h-4.5" />
              </div>
              <ArrowRight className="w-4 h-4 text-indigo-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="font-extrabold text-xs text-foreground">AI ATS Matcher</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Test resume compatibility with live JDs</div>
          </Link>

          <Link href="/student/enquiries" className="group p-4 rounded-2xl border border-primary/20 bg-card hover:bg-primary/5 hover:border-primary/50 shadow-2xs transition-all hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center font-bold">
                <HelpCircle className="w-4.5 h-4.5" />
              </div>
              <ArrowRight className="w-4 h-4 text-primary opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="font-extrabold text-xs text-foreground">TPO Enquiry Desk</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Ask questions to placement officer</div>
          </Link>

          <Link href="/student/salary-calculator" className="group p-4 rounded-2xl border border-teal-500/20 bg-card hover:bg-teal-500/5 hover:border-teal-500/50 shadow-2xs transition-all hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center font-bold">
                <Calculator className="w-4.5 h-4.5" />
              </div>
              <ArrowRight className="w-4 h-4 text-teal-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="font-extrabold text-xs text-foreground">CTC &amp; In-Hand Analyzer</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Calculate real monthly take-home cash</div>
          </Link>

          <Link href="/student/tracker" className="group p-4 rounded-2xl border border-emerald-500/20 bg-card hover:bg-emerald-500/5 hover:border-emerald-500/50 shadow-2xs transition-all hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                <ListChecks className="w-4.5 h-4.5" />
              </div>
              <ArrowRight className="w-4 h-4 text-emerald-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="font-extrabold text-xs text-foreground">Live Round Pipeline</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Track interviews, shortlists &amp; offers</div>
          </Link>

          <Link href="/student/notices" className="group p-4 rounded-2xl border border-purple-500/20 bg-card hover:bg-purple-500/5 hover:border-purple-500/50 shadow-2xs transition-all hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold">
                <Megaphone className="w-4.5 h-4.5" />
              </div>
              <ArrowRight className="w-4 h-4 text-purple-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="font-extrabold text-xs text-foreground">TPO Official Broadcasts</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Important circulars &amp; drive updates</div>
          </Link>

          <Link href="/student/policies" className="group p-4 rounded-2xl border border-amber-500/20 bg-card hover:bg-amber-500/5 hover:border-amber-500/50 shadow-2xs transition-all hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-2">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
                <ShieldCheck className="w-4.5 h-4.5" />
              </div>
              <ArrowRight className="w-4 h-4 text-amber-500 opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
            </div>
            <div className="font-extrabold text-xs text-foreground">Placement Policy &amp; Rules</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Multiple offers &amp; Dream tier guidelines</div>
          </Link>
        </div>
      </div>

      {/* Featured Hiring Drives Spotlight */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4.5 h-4.5 text-primary" />
            <h2 className="text-base font-extrabold tracking-tight text-foreground">Featured Campus Hiring Drives</h2>
          </div>
          <Link href="/student/drives" className="text-xs text-primary font-bold hover:underline flex items-center gap-1">
            Browse All ({drives.length}) <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isStudentFrozen ? (
          <div className="p-8 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-center space-y-3">
            <Snowflake className="w-8 h-8 text-cyan-600 mx-auto animate-pulse" />
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-foreground">Drive Visibility Locked</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Campus placement drives are hidden because your account is currently frozen by the Placement Cell.
              </p>
            </div>
            <Link href="/student/drives">
              <Button size="sm" variant="outline" className="text-xs border-cyan-500/40 text-cyan-700 dark:text-cyan-300">
                View Account Restriction Details
              </Button>
            </Link>
          </div>
        ) : featuredDrives.length === 0 ? (
          <div className="p-8 rounded-2xl bg-muted/20 border border-dashed border-border text-center space-y-2">
            <Briefcase className="w-8 h-8 text-muted-foreground mx-auto opacity-40" />
            <div className="text-xs font-bold text-foreground">No Drives Currently Listed</div>
            <p className="text-[11px] text-muted-foreground">New campus placements will appear here once published by TPO.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5">
            {featuredDrives.map((drive) => {
              const hasApplied = studentApps.some((a) => a.driveId === drive.id);
              const isDeadlinePassed = drive.deadline ? new Date(drive.deadline).getTime() < Date.now() : false;

              return (
                <Card key={drive.id} className="glow-card border-border/80 hover:border-primary/50 shadow-xs flex flex-col justify-between rounded-2xl bg-card transition-all hover:shadow-md">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-muted/60 p-2 flex items-center justify-center border border-border shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={drive.companyLogo || "/placeholder.svg"} alt={drive.companyName} className="w-full h-full object-contain" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-sm text-foreground">{drive.companyName}</span>
                            {drive.isDreamOffer && (
                              <span className="px-1.5 py-0.2 rounded-full text-[9px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                                ✨ Dream
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate font-medium">{drive.roleTitle}</p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 pt-2 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5" /> {drive.location}
                      </span>
                      <span className="font-extrabold text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px]">
                        ₹{drive.ctcLpa || "10"} LPA
                      </span>
                    </div>

                    <div className="pt-2 border-t border-border flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-semibold">
                        <Clock className="w-3 h-3 text-amber-600" />
                        {isDeadlinePassed ? "Closed" : "Live"}
                      </span>

                      {hasApplied ? (
                        <span className="text-[11px] font-extrabold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                        </span>
                      ) : (
                        <Link href="/student/drives">
                          <Button size="sm" className="text-xs h-8 font-extrabold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl">
                            View &amp; Apply →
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
      <Card className="shadow-xs border-border/80 rounded-2xl">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 p-4 sm:p-5">
          <div>
            <CardTitle className="text-base font-extrabold">My Active Applications</CardTitle>
            <CardDescription className="text-xs">
              Live status across interview rounds and evaluation schedules
            </CardDescription>
          </div>
          <Link href="/student/tracker" className="text-xs text-primary font-bold flex items-center gap-1 hover:underline">
            View Full Pipeline <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="p-4 sm:p-5 pt-0">
          <div className="divide-y divide-border">
            {studentApps.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-xs space-y-2">
                <Briefcase className="w-8 h-8 mx-auto opacity-30 text-primary" />
                <p className="font-bold text-foreground">No applications submitted yet</p>
                <p className="text-[11px]">Browse eligible campus drives above and apply with 1 click.</p>
              </div>
            ) : (
              studentApps.map((app) => {
                const drive = drives.find((d) => d.id === app.driveId);
                if (!drive) return null;

                return (
                  <div key={app.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3.5">
                      <div className="w-10 h-10 rounded-xl bg-muted/60 p-1.5 flex items-center justify-center border border-border shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={drive.companyLogo || "/placeholder.svg"} alt={drive.companyName} className="w-full h-full object-contain" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-sm text-foreground">{drive.companyName}</span>
                          <span className="text-xs text-muted-foreground">{drive.roleTitle}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          CTC: <strong className="text-emerald-600 font-bold">₹{drive.ctcLpa || "12"} LPA</strong> • Applied on {new Date(app.appliedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                        Round {app.currentRound} ({app.status})
                      </span>
                      <Link href="/student/tracker">
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold gap-1 rounded-xl">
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

      {/* Student Placement Report Modal */}
      <PlacementReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        currentTenantId={activeTenant.id}
        userRole="STUDENT"
      />
    </div>
  );
}
