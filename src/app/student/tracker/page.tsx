"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  ListChecks,
  Briefcase,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileCheck,
  Building2,
  Calendar,
  MapPin,
  FileText,
  Download,
  QrCode,
  ShieldCheck,
  ChevronRight,
  ExternalLink,
  Sparkles,
  Info,
  Check,
  X,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { downloadFile } from "@/lib/download";

interface DriveRoundItem {
  number: number;
  name: string;
  type: string;
  date?: string;
  mode: "ONLINE" | "OFFLINE" | "VIDEO_CALL" | "HYBRID";
  venue?: string;
  status: "COMPLETED" | "CURRENT" | "UPCOMING" | "REJECTED";
  feedback?: string;
  requiresAttendanceConfirmation?: boolean;
  attendanceConfirmed?: boolean;
}

export default function StudentTrackerPage() {
  const { applications, drives, activeStudent, activeTenant } = useAppState();

  const studentApps = applications.filter((app) => app.studentId === activeStudent.id);

  // Combine applications with drive data
  const appliedDrives = studentApps.map((app) => {
    const drive = drives.find((d) => d.id === app.driveId);
    return {
      applicationId: app.id,
      driveId: app.driveId,
      companyName: drive?.companyName || "Partner Company",
      companyLogo: drive?.companyLogo || "/placeholder.svg",
      roleTitle: drive?.roleTitle || "Software Engineer",
      ctcLpa: drive?.ctcLpa || 0,
      stipendPerMonth: drive?.stipendPerMonth,
      location: drive?.location || "Campus Venue",
      appliedAt: app.appliedAt,
      status: app.status,
      currentRoundNumber: app.currentRound || 1,
      offerLetterUrl: app.offerLetterUrl,
    };
  });

  const [selectedAppId, setSelectedAppId] = useState<string>(
    appliedDrives[0]?.applicationId || ""
  );

  const selectedApp =
    appliedDrives.find((a) => a.applicationId === selectedAppId) ||
    appliedDrives[0] ||
    null;

  // Attendance confirmation state for demo
  const [attendanceConfirmed, setAttendanceConfirmed] = useState<Record<string, boolean>>({});
  const [showQrModal, setShowQrModal] = useState(false);

  const selectedDrive = drives.find((d) => d.id === selectedApp?.driveId);

  // Generate standardized rounds for the selected drive dynamically
  const rounds: DriveRoundItem[] = selectedDrive?.rounds && selectedDrive.rounds.length > 0
    ? selectedDrive.rounds.map((r, idx) => {
        const roundNum = r.roundNumber || idx + 1;
        const curRound = selectedApp?.currentRoundNumber || 1;
        const isPast = curRound > roundNum;
        const isCurrent = curRound === roundNum;
        return {
          number: roundNum,
          name: r.name,
          type: r.mode === "ONLINE" ? "Online Assessment" : r.mode === "VIDEO_CALL" ? "Virtual Interview" : "In-Person Interview",
          mode: r.mode,
          venue: r.mode === "OFFLINE" ? "Campus Placement Cell" : r.mode === "VIDEO_CALL" ? "Virtual Interview Link" : "Online Platform",
          status: isPast ? "COMPLETED" : isCurrent ? "CURRENT" : "UPCOMING",
          requiresAttendanceConfirmation: isCurrent && r.mode !== "ONLINE",
          attendanceConfirmed: attendanceConfirmed[selectedApp?.applicationId || ""],
          feedback: selectedApp?.status === "SELECTED" && idx === selectedDrive.rounds!.length - 1 ? "Offer rolled out successfully!" : undefined,
        };
      })
    : [
        {
          number: 1,
          name: "Resume & Academic Screening",
          type: "Eligibility Screening",
          mode: "ONLINE",
          status: (selectedApp?.currentRoundNumber || 1) > 1 ? "COMPLETED" : "CURRENT",
          feedback: "Application submitted and verified against campus eligibility criteria.",
        },
        {
          number: 2,
          name: "Technical Assessment",
          type: "Technical Evaluation",
          mode: "ONLINE",
          status: (selectedApp?.currentRoundNumber || 1) > 2 ? "COMPLETED" : (selectedApp?.currentRoundNumber || 1) === 2 ? "CURRENT" : "UPCOMING",
        },
        {
          number: 3,
          name: "Technical Interview Round",
          type: "Technical Interview",
          mode: "VIDEO_CALL",
          venue: "Interview Link (Activated prior to slot)",
          status: (selectedApp?.currentRoundNumber || 1) > 3 ? "COMPLETED" : (selectedApp?.currentRoundNumber || 1) === 3 ? "CURRENT" : "UPCOMING",
          requiresAttendanceConfirmation: true,
          attendanceConfirmed: attendanceConfirmed[selectedApp?.applicationId || ""],
        },
        {
          number: 4,
          name: "Final Decision & Offer Rollout",
          type: "Final Offer",
          mode: "ONLINE",
          status: selectedApp?.status === "SELECTED" ? "COMPLETED" : "UPCOMING",
          feedback: selectedApp?.status === "SELECTED" ? "Offer rolled out successfully!" : undefined,
        },
      ];


  const handleConfirmAttendance = (appId: string) => {
    setAttendanceConfirmed((prev) => ({ ...prev, [appId]: true }));
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SELECTED":
        return "bg-emerald-500/15 text-emerald-600 border-emerald-500/30";
      case "SHORTLISTED":
        return "bg-indigo-500/15 text-indigo-600 border-indigo-500/30";
      case "IN_PROGRESS":
        return "bg-amber-500/15 text-amber-600 border-amber-500/30";
      case "REJECTED":
        return "bg-rose-500/15 text-rose-600 border-rose-500/30";
      default:
        return "bg-blue-500/15 text-blue-600 border-blue-500/30";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Banner & Summary Metrics */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-blue-500/10 via-indigo-500/5 to-background border border-blue-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-md">
              <ListChecks className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Placement Application Tracker</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Master-detail hiring pipeline tracking for all applied campus recruitment drives.
          </p>
        </div>

        {/* Quick Metrics */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-card border border-border text-center">
            <div className="text-xl font-black text-indigo-600">{appliedDrives.length}</div>
            <div className="text-[10px] uppercase font-bold text-muted-foreground">Applied Drives</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-card border border-border text-center">
            <div className="text-xl font-black text-amber-600">
              {appliedDrives.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED").length}
            </div>
            <div className="text-[10px] uppercase font-bold text-muted-foreground">Active Stages</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-card border border-border text-center">
            <div className="text-xl font-black text-emerald-600">
              {appliedDrives.filter((a) => a.status === "SELECTED").length}
            </div>
            <div className="text-[10px] uppercase font-bold text-muted-foreground">Offers Received</div>
          </div>
        </div>
      </div>

      {/* Main Split Layout: Left Applications List + Right Round-by-Round Stepper */}
      {appliedDrives.length === 0 ? (
        <div className="p-16 text-center border rounded-2xl border-dashed bg-card/30 space-y-4">
          <Briefcase className="w-10 h-10 mx-auto text-muted-foreground opacity-40" />
          <div className="space-y-1">
            <h2 className="text-base font-bold">No active applications found</h2>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              You haven't submitted applications to any campus drives yet. Explore open drives to apply.
            </p>
          </div>
          <Link href="/student/drives">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white">
              Explore Active Drives
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: List of Applied Companies (4 Cols) */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-2 flex items-center justify-between">
              <span>Applied Drives ({appliedDrives.length})</span>
              <span className="text-[11px] font-normal lowercase">Click to inspect timeline</span>
            </div>

            <div className="space-y-2">
              {appliedDrives.map((app) => {
                const isSelected = app.applicationId === selectedApp?.applicationId;
                return (
                  <div
                    key={app.applicationId}
                    onClick={() => setSelectedAppId(app.applicationId)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2 ${
                      isSelected
                        ? "bg-primary/5 border-primary shadow-sm ring-1 ring-primary/20"
                        : "bg-card border-border hover:border-primary/40 hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white border border-border p-1 flex items-center justify-center shrink-0 shadow-xs">
                          <img
                            src={app.companyLogo}
                            alt={app.companyName}
                            className="w-full h-full object-contain"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = "/file.svg";
                            }}
                          />
                        </div>
                        <div>
                          <h3 className="font-bold text-sm tracking-tight">{app.companyName}</h3>
                          <p className="text-xs text-muted-foreground line-clamp-1">{app.roleTitle}</p>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border shrink-0 ${getStatusBadge(
                          app.status
                        )}`}
                      >
                        {app.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-border/40">
                      <span className="font-semibold text-foreground">
                        {app.ctcLpa ? `${app.ctcLpa} LPA` : "Stipend Only"}
                      </span>
                      <span>
                        Applied: {new Date(app.appliedAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Column: Detailed Master-Detail Round Stepper (7 Cols) */}
          {selectedApp && (
            <div className="lg:col-span-7 space-y-5">
              {/* Selected Drive Hero Card */}
              <Card className="rounded-2xl border-border shadow-xs">
                <CardHeader className="pb-3 border-b border-border/60">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-white border border-border p-1.5 flex items-center justify-center shrink-0 shadow-xs">
                        <img
                          src={selectedApp.companyLogo}
                          alt={selectedApp.companyName}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div>
                        <CardTitle className="text-lg font-black tracking-tight">
                          {selectedApp.companyName}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {selectedApp.roleTitle} · {selectedApp.location}
                        </CardDescription>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowQrModal(true)}
                        className="gap-1.5 text-xs"
                      >
                        <QrCode className="w-3.5 h-3.5" /> Check-in QR Pass
                      </Button>
                      <Link href={`/student/drives`}>
                        <Button size="sm" variant="ghost" className="gap-1 text-xs text-primary">
                          View Drive <ExternalLink className="w-3 h-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-6">
                  {/* Attendance Confirmation Alert Banner if Pending */}
                  {!attendanceConfirmed[selectedApp.applicationId] && (
                    <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                          <UserCheck className="w-4 h-4" /> Round 3 Participation Confirmation Required
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Please confirm your availability for the Technical Interview round at least 15 minutes before start.
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleConfirmAttendance(selectedApp.applicationId)}
                        className="bg-amber-600 hover:bg-amber-700 text-white shrink-0 text-xs gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Confirm Attendance
                      </Button>
                    </div>
                  )}

                  {attendanceConfirmed[selectedApp.applicationId] && (
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Attendance Confirmed! Your slot is verified with the recruiter.
                    </div>
                  )}

                  {/* Hiring Process Stepper Timeline */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Hiring Process & Stage Progression
                    </h4>

                    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
                      {rounds.map((round) => {
                        const isCompleted = round.status === "COMPLETED";
                        const isCurrent = round.status === "CURRENT";
                        return (
                          <div key={round.number} className="relative group">
                            {/* Step Node Icon */}
                            <span
                              className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ring-4 ring-background transition-colors ${
                                isCompleted
                                  ? "bg-emerald-600 text-white"
                                  : isCurrent
                                  ? "bg-indigo-600 text-white animate-pulse"
                                  : "bg-muted text-muted-foreground border border-border"
                              }`}
                            >
                              {isCompleted ? <Check className="w-3 h-3 stroke-[3]" /> : round.number}
                            </span>

                            {/* Round Content Card */}
                            <div
                              className={`p-3.5 rounded-xl border transition-all space-y-1.5 ${
                                isCurrent
                                  ? "bg-indigo-500/5 border-indigo-500/30"
                                  : "bg-card/70 border-border/80"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="font-bold text-sm text-foreground flex items-center gap-2">
                                  {round.name}
                                  {isCurrent && (
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-600">
                                      Active Round
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md ${
                                    isCompleted
                                      ? "text-emerald-600 bg-emerald-500/10"
                                      : isCurrent
                                      ? "text-indigo-600 bg-indigo-500/10"
                                      : "text-muted-foreground bg-muted"
                                  }`}
                                >
                                  {round.status}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                                {round.date && (
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5" /> {round.date}
                                  </span>
                                )}
                                {round.venue && (
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5" /> {round.venue}
                                  </span>
                                )}
                              </div>

                              {round.feedback && (
                                <p className="text-xs text-muted-foreground pt-1 border-t border-border/40 italic">
                                  "{round.feedback}"
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Attached Resume & Offer Download Actions */}
                  <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-bold text-foreground flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-indigo-600" />
                        Submitted Resume for this Drive
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {activeStudent?.resumeName || `${activeStudent?.name || "Candidate"}_Resume.pdf`} (Verified)
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs gap-1.5 font-semibold"
                        onClick={() =>
                          downloadFile(
                            activeStudent?.resumeUrl,
                            activeStudent?.resumeName || `${activeStudent?.name || "Candidate"}_Resume.pdf`
                          )
                        }
                      >
                        <Download className="w-3.5 h-3.5 text-emerald-600" /> Download Resume
                      </Button>

                      {selectedApp.status === "SELECTED" && selectedApp.offerLetterUrl && (
                        <Button
                          size="sm"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5 shadow-sm shadow-emerald-600/20"
                          onClick={() => {
                            downloadFile(
                              selectedApp.offerLetterUrl,
                              `${selectedApp.companyName}_Offer_Letter.pdf`
                            );
                          }}
                        >
                          <Sparkles className="w-3.5 h-3.5" /> Download Offer Letter
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* QR Check-in Pass Modal */}
      <Dialog open={showQrModal} onOpenChange={setShowQrModal}>
        <DialogContent className="max-w-sm text-center">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Campus Drive Check-in Pass</DialogTitle>
            <DialogDescription className="text-xs">
              Present this QR verification pass at the interview venue for attendance scanning.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 flex flex-col items-center space-y-3">
            <div className="p-4 rounded-2xl bg-white border border-border shadow-md">
              <QrCode className="w-40 h-40 text-slate-900" />
            </div>

            <div className="space-y-1">
              <div className="font-black text-sm">{activeStudent?.name || "Student Candidate"}</div>
              <div className="font-mono text-xs text-muted-foreground">
                Roll No: {activeStudent?.rollNo || "N/A"}
              </div>
              <div className="text-[11px] text-emerald-600 font-semibold flex items-center justify-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Verified Candidate Token
              </div>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={() => setShowQrModal(false)}>
            Close Pass
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
