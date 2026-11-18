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
} from "lucide-react";
import { evaluateEligibility } from "@/lib/eligibility";

export default function StudentDashboardPage() {
  const { activeStudent, activeTenant, drives, applications } = useAppState();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const isStudentFrozen = Boolean(activeStudent.isFrozen);
  const studentApps = applications.filter((a) => a.studentId === activeStudent.id);

  // Profile readiness calculation (0 - 100%)
  let readinessScore = 0;
  if (activeStudent.cgpa > 0) readinessScore += 25;
  if (activeStudent.skills && activeStudent.skills.length > 0) readinessScore += 25;
  if (activeStudent.resumeName) readinessScore += 25;
  if (activeStudent.linkedInUrl || activeStudent.githubUrl) readinessScore += 25;

  const readinessLabel =
    readinessScore === 100
      ? "Profile Complete • Ready to Apply"
      : readinessScore >= 75
      ? "Strong Profile • Almost There"
      : readinessScore >= 50
      ? "In Progress • Add Resume & Skills"
      : "Getting Started • Complete Profile";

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
  const dreamDrivesCount = eligibleDrives.filter((d) => d.isDreamOffer || (d.ctcLpa && d.ctcLpa >= 15)).length;

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Account Hold / Frozen Notice */}
      {isStudentFrozen && (
        <div className="p-5 rounded-2xl bg-cyan-500/10 border border-cyan-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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

      {/* Hero Header Banner */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-card border border-border/80 shadow-sm">
        <div className="absolute top-0 right-0 w-80 h-80 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 sm:gap-5">
            <TenantLogo
              name={activeTenant.name}
              logoUrl={activeTenant.logoUrl}
              primaryColor={activeTenant.primaryColor}
              size="xl"
              className="ring-2 ring-border shadow-xs shrink-0 rounded-2xl"
            />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  Welcome, {activeStudent.name}
                </h1>
                {activeStudent.isPlaced ? (
                  <Badge variant="success" className="gap-1.5 py-0.5">
                    <Sparkles className="w-3.5 h-3.5" /> Placed @ {activeStudent.placedCompany}
                  </Badge>
                ) : (
                  <Badge variant="default" className="gap-1.5 py-0.5">
                    <Flame className="w-3.5 h-3.5 text-amber-500" /> Active Placement Season
                  </Badge>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{activeTenant.name}</span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground font-mono font-semibold text-[11px]">{activeStudent.branch}</span>
                <span>•</span>
                <span>Class of {activeStudent.batch}</span>
                <span>•</span>
                <span className="font-mono bg-muted/80 px-2 py-0.5 rounded border border-border/70 text-[11px]">{activeStudent.rollNo}</span>
              </div>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/student/drives">
              <Button className="h-11 px-4 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-xs gap-2">
                <Briefcase className="w-4 h-4" /> View Drives ({eligibleDrives.length})
              </Button>
            </Link>
            <Link href="/student/tracker">
              <Button variant="outline" className="h-11 px-3.5 text-xs font-semibold rounded-xl gap-1.5">
                <FileCheck className="w-4 h-4 text-emerald-600" /> Track Stages
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={() => setIsReportModalOpen(true)}
              className="h-11 px-3.5 text-xs font-semibold rounded-xl gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <FileSpreadsheet className="w-4 h-4" /> Placement Report
            </Button>
          </div>
        </div>
      </div>

      {/* Profile Readiness Bar */}
      <Card className="border border-border/80 shadow-xs bg-card rounded-2xl overflow-hidden">
        <CardContent className="p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 flex-1 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-foreground">Placement Profile Readiness</span>
                    <span className="text-[11px] text-muted-foreground">• {readinessLabel}</span>
                  </div>
                  <span className="font-mono font-bold text-xs text-primary">{readinessScore}%</span>
                </div>
                {/* Progress track */}
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{ width: `${readinessScore}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="shrink-0">
              <Link href="/student/profile">
                <Button size="sm" variant={readinessScore === 100 ? "outline" : "default"} className="h-9 text-xs font-semibold rounded-xl gap-1.5">
                  <User className="w-3.5 h-3.5" /> {readinessScore === 100 ? "Edit Profile" : "Complete Profile →"}
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 4 Key Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: CGPA */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Academic CGPA
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Award className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-foreground">{activeStudent.cgpa.toFixed(2)}</div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2">
              <span>Backlogs:</span>
              <strong className={`font-mono font-bold ${activeStudent.activeBacklogs === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                {activeStudent.activeBacklogs}
              </strong>
              {activeStudent.activeBacklogs === 0 && (
                <Badge variant="success" size="sm">Clear</Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Metric 2: Applications */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Applications
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <FileCheck className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-foreground">{studentApps.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              <span>Active in pipeline: </span>
              <strong className="text-foreground font-mono">
                {studentApps.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED" || a.status === "APPLIED").length}
              </strong>
            </p>
          </CardContent>
        </Card>

        {/* Metric 3: Eligible Drives */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Eligible Drives
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">{eligibleDrives.length}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Matched with {activeStudent.branch} criteria
            </p>
          </CardContent>
        </Card>

        {/* Metric 4: Dream Offers */}
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Dream Tier Openings
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-foreground">{dreamDrivesCount}</div>
            <p className="text-xs text-muted-foreground mt-2">
              High CTC (≥ 15 LPA) &amp; Super Dream
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Access Tools Grid */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <Zap className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-bold tracking-tight text-foreground">Career &amp; Placement Tools</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <Link href="/student/drives" className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 shadow-2xs transition-all hover:scale-[1.01] group">
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-2.5">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
            <div className="font-bold text-xs text-foreground">Explore Drives</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Browse active campus jobs</div>
          </Link>

          <Link href="/student/tracker" className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 shadow-2xs transition-all hover:scale-[1.01] group">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-2.5">
              <ListChecks className="w-4.5 h-4.5" />
            </div>
            <div className="font-bold text-xs text-foreground">Live Pipeline</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Interview &amp; round stages</div>
          </Link>

          <Link href="/student/resume-builder" className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 shadow-2xs transition-all hover:scale-[1.01] group">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-2.5">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <div className="font-bold text-xs text-foreground">Resume Locker</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Manage tailored resumes</div>
          </Link>

          <Link href="/student/salary-calculator" className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 shadow-2xs transition-all hover:scale-[1.01] group">
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-2.5">
              <Calculator className="w-4.5 h-4.5" />
            </div>
            <div className="font-bold text-xs text-foreground">CTC Analyzer</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Calculate real in-hand cash</div>
          </Link>

          <Link href="/student/notices" className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 shadow-2xs transition-all hover:scale-[1.01] group">
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-2.5">
              <Megaphone className="w-4.5 h-4.5" />
            </div>
            <div className="font-bold text-xs text-foreground">TPO Notices</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Official circulars &amp; alerts</div>
          </Link>

          <Link href="/student/enquiries" className="p-4 rounded-2xl border border-border/80 bg-card hover:border-primary/50 shadow-2xs transition-all hover:scale-[1.01] group">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-2.5">
              <HelpCircle className="w-4.5 h-4.5" />
            </div>
            <div className="font-bold text-xs text-foreground">Helpdesk</div>
            <div className="text-[11px] text-muted-foreground mt-0.5">Ask questions to TPO</div>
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
                <Card key={drive.id} className="border border-border/80 shadow-xs hover:border-primary/40 flex flex-col justify-between rounded-2xl bg-card transition-all">
                  <CardHeader className="p-4 pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-muted/60 p-2 flex items-center justify-center border border-border/70 shrink-0">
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
                  <CardContent className="p-4 pt-2 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground truncate">
                        <MapPin className="w-3.5 h-3.5 shrink-0" /> {drive.location}
                      </span>
                      <span className="font-bold text-foreground font-mono">
                        {drive.ctcLpa ? `₹${drive.ctcLpa} LPA` : "Best in Industry"}
                      </span>
                    </div>

                    <div className="pt-2.5 border-t border-border/60 flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-medium">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        {isDeadlinePassed ? "Closed" : "Active"}
                      </span>

                      {hasApplied ? (
                        <Badge variant="success" size="sm" className="gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Applied
                        </Badge>
                      ) : (
                        <Link href="/student/drives">
                          <Button size="sm" className="h-8 px-3 text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg">
                            Apply →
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
                      <Badge variant="default">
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
