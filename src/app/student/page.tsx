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
} from "lucide-react";

export default function StudentDashboardPage() {
  const { activeStudent, activeTenant, drives, applications } = useAppState();

  const studentApps = applications.filter((a) => a.studentId === activeStudent.id);

  // Profile completion calculation
  let completionPoints = 0;
  if (activeStudent.cgpa > 0) completionPoints += 25;
  if (activeStudent.skills.length > 0) completionPoints += 25;
  if (activeStudent.resumeName) completionPoints += 25;
  if (activeStudent.linkedInUrl || activeStudent.githubUrl) completionPoints += 25;

  // Eligible drives calculation
  const eligibleDrives = drives.filter((drive) => {
    const branchMatch = drive.eligibleBranches.length === 0 || drive.eligibleBranches.includes(activeStudent.branch);
    const cgpaMatch = activeStudent.cgpa >= drive.minCgpa;
    const backlogMatch = activeStudent.activeBacklogs <= drive.maxBacklogs;
    return branchMatch && cgpaMatch && backlogMatch;
  });

  return (
    <div className="space-y-6">
      {/* Student Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-card via-card to-emerald-500/5 border border-emerald-500/20 shadow-sm relative overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-48 h-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

        <div className="flex items-start sm:items-center gap-4.5 relative z-10">
          <TenantLogo
            name={activeTenant.name}
            logoUrl={activeTenant.logoUrl}
            primaryColor={activeTenant.primaryColor}
            size="lg"
            className="ring-2 ring-emerald-500/20 shadow-md"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
                Welcome back, {activeStudent.name}!
              </h1>
              {activeStudent.isPlaced && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30 animate-pulse">
                  <Sparkles className="w-3 h-3" /> Placed @ {activeStudent.placedCompany}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground font-medium flex flex-wrap items-center gap-1.5">
              <span>{activeTenant.name}</span>
              <span>•</span>
              <span className="font-semibold text-foreground">{activeStudent.branch}</span>
              <span>•</span>
              <span>Class of {activeStudent.batch}</span>
              <span>•</span>
              <span className="font-mono bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">{activeStudent.rollNo}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative z-10">
          <Link href="/student/drives">
            <Button className="gap-2 shadow-md shadow-emerald-600/20 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-all hover:scale-[1.02]">
              <Briefcase className="w-4 h-4" /> Browse Eligible Drives
            </Button>
          </Link>
        </div>
      </div>

      {/* Profile Completion Nudge Card */}
      {completionPoints < 100 && (
        <Card className="border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent shadow-2xs">
          <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 flex items-center justify-center shrink-0 font-bold">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">
                  Your Placement Profile is {completionPoints}% complete!
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  Upload your verified resume and add GitHub/LinkedIn profiles to maximize recruiter shortlist rates.
                </div>
              </div>
            </div>
            <Link href="/student/profile">
              <Button variant="outline" size="sm" className="text-xs font-semibold gap-1.5 shadow-2xs hover:border-amber-500/50 hover:bg-amber-50/50">
                Complete Profile <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5">
        <Card className="glow-card border-border/70 hover:border-primary/40 transition-all shadow-xs bg-card/90 backdrop-blur-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Current CGPA
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tracking-tight text-foreground">{activeStudent.cgpa}</div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Active Backlogs: <strong className={activeStudent.activeBacklogs === 0 ? "text-emerald-600" : "text-red-500"}>{activeStudent.activeBacklogs}</strong>
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/70 hover:border-indigo-500/40 transition-all shadow-xs bg-card/90 backdrop-blur-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Applied Drives
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold">
              <FileCheck className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tracking-tight text-foreground">{studentApps.length}</div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Active in rounds: <strong className="text-indigo-600">{studentApps.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED").length}</strong>
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/70 hover:border-emerald-500/40 transition-all shadow-xs bg-card/90 backdrop-blur-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Eligible Drives
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <Briefcase className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold tracking-tight text-emerald-600">{eligibleDrives.length}</div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Matches your branch &amp; CGPA
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/70 hover:border-amber-500/40 transition-all shadow-xs bg-card/90 backdrop-blur-xs">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Placement Status
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            {activeStudent.isPlaced ? (
              <div>
                <div className="text-lg font-extrabold text-emerald-600 truncate">{activeStudent.placedCompany}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Package: <strong className="text-foreground">₹{activeStudent.placedPackageLpa} LPA</strong>
                </p>
              </div>
            ) : (
              <div>
                <div className="text-lg font-bold text-muted-foreground">In Progress</div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Active in ongoing campus drives
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Applications Pipeline */}
      <Card className="shadow-2xs">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-bold">My Active Applications</CardTitle>
            <CardDescription className="text-xs">
              Live status across recruitment rounds and upcoming schedules
            </CardDescription>
          </div>
          <Link href="/student/applications" className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
            View All Tracker <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-border">
            {studentApps.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-xs">
                You haven&apos;t applied to any placement drives yet.
              </div>
            ) : (
              studentApps.map((app) => {
                const drive = drives.find((d) => d.id === app.driveId);
                if (!drive) return null;

                return (
                  <div key={app.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-muted p-1 flex items-center justify-center border border-border shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={drive.companyLogo || "/placeholder.svg"} alt={drive.companyName} className="w-full h-full object-contain" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground">{drive.companyName}</span>
                          <span className="text-xs text-muted-foreground">{drive.roleTitle}</span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          Package: <strong className="text-foreground">₹{drive.ctcLpa || "12"} LPA</strong> • Applied on {new Date(app.appliedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                          Round {app.currentRound} ({app.status})
                        </span>
                      </div>
                      <Link href="/student/applications">
                        <Button variant="ghost" size="sm" className="h-8 text-xs">
                          Details <ChevronRight className="w-3.5 h-3.5" />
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
