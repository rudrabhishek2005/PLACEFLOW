"use client";

import React from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { TenantLogo } from "@/components/tenant-logo";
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
} from "lucide-react";

export default function StudentDashboardPage() {
  const { activeStudent, activeTenant, drives, applications } = useAppState();

  const isStudentFrozen = Boolean(activeStudent.isFrozen);
  const studentApps = applications.filter((a) => a.studentId === activeStudent.id);

  // Profile completion calculation
  let completionPoints = 0;
  if (activeStudent.cgpa > 0) completionPoints += 25;
  if (activeStudent.skills.length > 0) completionPoints += 25;
  if (activeStudent.resumeName) completionPoints += 25;
  if (activeStudent.linkedInUrl || activeStudent.githubUrl) completionPoints += 25;

  // Eligible drives calculation (empty if frozen)
  const eligibleDrives = isStudentFrozen
    ? []
    : drives.filter((drive) => {
        const branchMatch = drive.eligibleBranches.length === 0 || drive.eligibleBranches.includes(activeStudent.branch);
        const cgpaMatch = activeStudent.cgpa >= drive.minCgpa;
        const backlogMatch = activeStudent.activeBacklogs <= drive.maxBacklogs;
        return branchMatch && cgpaMatch && backlogMatch;
      });

  const featuredDrives = eligibleDrives.slice(0, 3);

  return (
    <div className="space-y-7">
      {/* Frozen Placement Account Alert Banner */}
      {isStudentFrozen && (
        <Card className="border-cyan-500/40 bg-gradient-to-r from-cyan-500/15 via-cyan-500/5 to-card shadow-lg animate-in slide-in-from-top-3">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-600 flex items-center justify-center shrink-0 shadow-inner">
                <Snowflake className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground flex items-center gap-2">
                  <span>Placement Account Status: FROZEN</span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                    Drives Hidden
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Your campus drive access has been frozen by the Placement Cell.
                  {activeStudent.frozenReason ? ` Reason: "${activeStudent.frozenReason}".` : ""} Please contact the TPO office to restore access.
                </div>
              </div>
            </div>
            <Link href="/student/drives">
              <Button size="sm" variant="outline" className="text-xs font-bold border-cyan-500/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10">
                View Status Details
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}
      {/* Dynamic Hero Banner with Ambient Aurora Glow */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-indigo-950/20 via-card to-emerald-950/10 border border-primary/20 shadow-lg backdrop-blur-md">
        {/* Luminous Glow Halo */}
        <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-primary/15 blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/4 w-80 h-80 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none -mb-20" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <TenantLogo
              name={activeTenant.name}
              logoUrl={activeTenant.logoUrl}
              primaryColor={activeTenant.primaryColor}
              size="xl"
              className="ring-4 ring-primary/20 shadow-xl"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                  Welcome back, <span className="gradient-text">{activeStudent.name}</span>!
                </h1>
                {activeStudent.isPlaced ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/40 shadow-xs animate-pulse">
                    <Sparkles className="w-3.5 h-3.5" /> Placed @ {activeStudent.placedCompany}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    <Flame className="w-3.5 h-3.5" /> Active in Placement Season
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground font-medium">
                <span className="font-semibold text-foreground">{activeTenant.name}</span>
                <span>•</span>
                <span className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground font-mono font-bold">{activeStudent.branch}</span>
                <span>•</span>
                <span>Class of {activeStudent.batch}</span>
                <span>•</span>
                <span className="font-mono bg-muted/80 px-2 py-0.5 rounded border border-border/70">{activeStudent.rollNo}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link href="/student/drives">
              <Button className="gap-2 shadow-lg shadow-primary/25 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold px-4 py-2.5 rounded-xl transition-all hover:scale-[1.02]">
                <Briefcase className="w-4 h-4" /> Explore Placement Drives ({eligibleDrives.length})
              </Button>
            </Link>
            <Link href="/student/tracker">
              <Button variant="outline" className="gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl shadow-xs border-border/80 hover:bg-muted">
                <FileCheck className="w-4 h-4 text-emerald-600" /> Track Stages
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Profile Completion / Readiness Banner */}
      {completionPoints < 100 && (
        <Card className="border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-card shadow-xs overflow-hidden">
          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0 font-bold shadow-inner">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground flex items-center gap-2">
                  <span>Placement Profile Readiness: {completionPoints}%</span>
                  <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-mono font-bold">
                    Action Needed
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Upload your default PDF resume and add GitHub/LinkedIn URLs to maximize recruiter shortlisting.
                </div>
              </div>
            </div>
            <Link href="/student/profile">
              <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 shadow-sm">
                Complete Profile <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Elevated Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5">
        <Card className="glow-card border-border/70 hover:border-primary/50 shadow-sm bg-card/90 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Academic CGPA
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold shadow-xs">
              <Award className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-foreground">{activeStudent.cgpa.toFixed(2)}</div>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1.5">
              <span>Active Arrears:</span>
              <strong className={`font-mono ${activeStudent.activeBacklogs === 0 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                {activeStudent.activeBacklogs}
              </strong>
              {activeStudent.activeBacklogs === 0 && <span className="text-[10px] text-emerald-600">✓ All Clear</span>}
            </div>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/70 hover:border-indigo-500/50 shadow-sm bg-card/90 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Active Applications
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold shadow-xs">
              <FileCheck className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-indigo-600 dark:text-indigo-400">{studentApps.length}</div>
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
              <span>In active rounds:</span>
              <strong className="text-foreground font-bold font-mono">
                {studentApps.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED" || a.status === "APPLIED").length}
              </strong>
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/70 hover:border-emerald-500/50 shadow-sm bg-card/90 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Eligible Openings
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold shadow-xs">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">{eligibleDrives.length}</div>
            <p className="text-xs text-muted-foreground mt-1.5">
              100% criteria match with your branch
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/70 hover:border-amber-500/50 shadow-sm bg-card/90 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Placement Status
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold shadow-xs">
              <TrendingUp className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent>
            {activeStudent.isPlaced ? (
              <div>
                <div className="text-base font-extrabold text-emerald-600 truncate">{activeStudent.placedCompany}</div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  CTC: <strong className="text-foreground font-mono">₹{activeStudent.placedPackageLpa} LPA</strong>
                </p>
              </div>
            ) : (
              <div>
                <div className="text-base font-bold text-foreground">In Recruitment</div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Applying &amp; attending interviews
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Featured Hiring Drives Spotlight */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4.5 h-4.5 text-primary" />
            <h2 className="text-lg font-bold tracking-tight text-foreground">Featured Campus Hiring Drives</h2>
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4.5">
            {featuredDrives.map((drive) => {
              const hasApplied = studentApps.some((a) => a.driveId === drive.id);
              const isDeadlinePassed = drive.deadline ? new Date(drive.deadline).getTime() < Date.now() : false;

              return (
                <Card key={drive.id} className="glow-card border-border/80 hover:border-primary/50 shadow-xs flex flex-col justify-between rounded-2xl bg-card">
                  <CardHeader className="p-4.5 pb-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-muted/60 p-2 flex items-center justify-center border border-border shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={drive.companyLogo || "/placeholder.svg"} alt={drive.companyName} className="w-full h-full object-contain" />
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-foreground">{drive.companyName}</span>
                            {drive.isDreamOffer && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                                ✨ Dream
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground truncate font-medium">{drive.roleTitle}</p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4.5 pt-2 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <MapPin className="w-3.5 h-3.5" /> {drive.location}
                      </span>
                      <span className="font-extrabold text-foreground px-2.5 py-0.5 rounded-full bg-secondary border border-border text-[11px]">
                        ₹{drive.ctcLpa || "10"} LPA
                      </span>
                    </div>

                    <div className="pt-2 border-t border-border flex items-center justify-between">
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-600" />
                        {isDeadlinePassed ? "Closed" : "Live"}
                      </span>

                      {hasApplied ? (
                        <span className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Applied
                        </span>
                      ) : (
                        <Link href="/student/drives">
                          <Button size="sm" variant="outline" className="text-xs h-7 font-semibold">
                            View &amp; Apply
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
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-bold">My Active Applications</CardTitle>
            <CardDescription className="text-xs">
              Live status across interview rounds and upcoming evaluation schedules
            </CardDescription>
          </div>
          <Link href="/student/tracker" className="text-xs text-primary font-bold flex items-center gap-1 hover:underline">
            View Full Pipeline <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {studentApps.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-xs space-y-2">
                <Briefcase className="w-8 h-8 mx-auto opacity-30" />
                <p className="font-semibold text-foreground">No applications submitted yet</p>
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
                          <span className="font-bold text-sm text-foreground">{drive.companyName}</span>
                          <span className="text-xs text-muted-foreground">{drive.roleTitle}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          CTC: <strong className="text-foreground">₹{drive.ctcLpa || "12"} LPA</strong> • Applied on {new Date(app.appliedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                        Round {app.currentRound} ({app.status})
                      </span>
                      <Link href="/student/tracker">
                        <Button variant="ghost" size="sm" className="h-8 text-xs font-semibold gap-1">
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
    </div>
  );
}
