"use client";

import React from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-card border border-border/80 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="relative">
            {activeTenant.logoUrl ? (
              <div className="w-14 h-14 rounded-2xl overflow-hidden bg-background border border-border/80 shadow-xs flex items-center justify-center shrink-0">
                <img
                  src={activeTenant.logoUrl}
                  alt={activeTenant.name}
                  className="w-full h-full object-contain p-1"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = "none";
                  }}
                />
              </div>
            ) : null}
            <div
              className="w-14 h-14 rounded-2xl bg-emerald-600 text-white font-bold text-xl flex items-center justify-center shadow-xs shrink-0"
              style={{ display: activeTenant.logoUrl ? "none" : "flex" }}
            >
              {activeStudent.name.charAt(0)}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-0.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Welcome back, {activeStudent.name}!</h1>
              {activeStudent.isPlaced && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                  🎉 Placed
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {activeTenant.name} • {activeStudent.branch} • Batch {activeStudent.batch} • Roll: <span className="font-mono font-medium">{activeStudent.rollNo}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/student/drives">
            <Button className="gap-2 shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold">
              <Briefcase className="w-4 h-4" /> Browse Eligible Drives
            </Button>
          </Link>
        </div>
      </div>

      {/* Profile Completion Nudge Card */}
      {completionPoints < 100 && (
        <Card className="border-amber-500/30 bg-amber-500/5 shadow-2xs">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <div className="text-sm font-bold text-foreground">
                  Your Placement Profile is {completionPoints}% complete!
                </div>
                <div className="text-xs text-muted-foreground">
                  Upload your latest PDF resume and add GitHub/LinkedIn to maximize recruiter shortlist rates.
                </div>
              </div>
            </div>
            <Link href="/student/profile">
              <Button variant="outline" size="sm" className="text-xs gap-1 shadow-2xs">
                Complete Profile <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-2xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Current CGPA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{activeStudent.cgpa}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active Backlogs: <strong className={activeStudent.activeBacklogs === 0 ? "text-emerald-600" : "text-red-500"}>{activeStudent.activeBacklogs}</strong>
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Applied Drives
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{studentApps.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active in rounds: <strong className="text-indigo-600">{studentApps.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED").length}</strong>
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Eligible Drives
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-600">{eligibleDrives.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Matches your branch & CGPA
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Placement Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activeStudent.isPlaced ? (
              <div>
                <div className="text-lg font-bold text-emerald-600 truncate">{activeStudent.placedCompany}</div>
                <p className="text-xs text-muted-foreground mt-0.5">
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
