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
  Layers,
  Award,
  Zap,
  PartyPopper,
  Video,
  Laptop,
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
import { toast } from "@/components/ui/toast";
import { EmptyState } from "@/components/ui/empty-state";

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
      companyName: drive?.companyName || "Recruiting Partner",
      companyLogo: drive?.companyLogo || null,
      roleTitle: drive?.roleTitle || "Graduate Trainee",
      ctcLpa: drive?.ctcLpa || 0,
      stipendPerMonth: drive?.stipendPerMonth,
      location: drive?.location || "On-Campus",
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

  // Attendance confirmation state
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
    toast.success("Interview slot attendance confirmed successfully!");
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "SELECTED":
        return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-mono";
      case "SHORTLISTED":
        return "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30 font-mono";
      case "IN_PROGRESS":
        return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 font-mono";
      case "REJECTED":
        return "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 font-mono";
      default:
        return "bg-primary/10 text-primary border-primary/20 font-mono";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in-50 duration-300">
      {/* Top Hero Banner & Summary Metrics */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-card border border-border/80 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-mono font-bold shadow-2xs">
              <ListChecks className="w-3.5 h-3.5" />
              <span>Real-Time Hiring Journey</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Application Pipeline &amp; Stage Tracker
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground font-medium max-w-2xl leading-relaxed">
              Track your recruitment milestones in real time, confirm interview slots, download entry passes, and view offer letters as they get released.
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap font-mono">
            <div className="px-4 py-3 rounded-2xl bg-muted/40 border border-border/80 shadow-2xs text-center min-w-[95px]">
              <div className="text-2xl sm:text-3xl font-black text-foreground">{appliedDrives.length}</div>
              <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Applied</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 shadow-2xs text-center min-w-[95px]">
              <div className="text-2xl sm:text-3xl font-black text-amber-600 dark:text-amber-400">
                {appliedDrives.filter((a) => a.status === "IN_PROGRESS" || a.status === "SHORTLISTED").length}
              </div>
              <div className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 tracking-wider">Active</div>
            </div>
            <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 shadow-2xs text-center min-w-[95px]">
              <div className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400">
                {appliedDrives.filter((a) => a.status === "SELECTED").length}
              </div>
              <div className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 tracking-wider">Offers</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Layout: Left Applications List + Right Round-by-Round Stepper */}
      {appliedDrives.length === 0 ? (
        <div className="py-12">
          <EmptyState
            icon={ListChecks}
            title="No Applications Submitted Yet"
            description="You haven't applied to any campus placement drives yet. Explore eligible recruitment drives and submit your application with one click."
            action={
              <Link href="/student/drives">
                <Button className="rounded-xl text-xs font-bold gap-1.5 shadow-md shadow-primary/25">
                  Explore Active Drives →
                </Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: List of Applied Companies (5 Cols) */}
          <div className="lg:col-span-5 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground px-2 flex items-center justify-between">
              <span>Applied Companies ({appliedDrives.length})</span>
              <span className="text-[11px] font-semibold text-primary">Click to view pipeline</span>
            </div>

            <div className="space-y-2.5">
              {appliedDrives.map((app) => {
                const isSelected = app.applicationId === selectedApp?.applicationId;
                const isSelectedOffer = app.status === "SELECTED";
                return (
                  <div
                    key={app.applicationId}
                    onClick={() => setSelectedAppId(app.applicationId)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-2.5 relative overflow-hidden ${
                      isSelected
                        ? "bg-card border-primary shadow-md ring-2 ring-primary/20 scale-[1.01]"
                        : "bg-card/70 border-border hover:border-primary/40 hover:bg-muted/40"
                    }`}
                  >
                    {isSelectedOffer && (
                      <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[9px] font-extrabold px-2 py-0.5 rounded-bl-lg uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                        <Award className="w-2.5 h-2.5" /> Offered
                      </div>
                    )}

                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-card border border-border/80 p-2 flex items-center justify-center shrink-0 shadow-xs">
                          {app.companyLogo ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={app.companyLogo}
                              alt={app.companyName}
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <Building2 className="w-6 h-6 text-primary" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-extrabold text-sm tracking-tight text-foreground truncate">{app.companyName}</h3>
                          <p className="text-xs text-muted-foreground truncate">{app.roleTitle}</p>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-full border shrink-0 ${getStatusBadge(
                          app.status
                        )}`}
                      >
                        {app.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                      <span className="font-mono font-bold text-primary">
                        {app.ctcLpa ? `₹${app.ctcLpa} LPA` : "Stipend Only"}
                      </span>
                      <span>
                        Applied {new Date(app.appliedAt).toLocaleDateString("en-IN", { month: "short", day: "numeric" })}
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
              {/* Special Celebratory Card if Candidate is Selected */}
              {selectedApp.status === "SELECTED" && (
                <div className="p-6 rounded-3xl bg-gradient-to-r from-emerald-500/15 via-emerald-500/10 to-transparent border border-emerald-500/40 shadow-sm relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/30">
                        <PartyPopper className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs uppercase font-mono font-extrabold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                            Offer Confirmed
                          </span>
                        </div>
                        <h2 className="text-lg font-black tracking-tight text-foreground mt-1">
                          Congratulations! You are selected at {selectedApp.companyName}
                        </h2>
                        <p className="text-xs text-muted-foreground font-medium">
                          Package: <strong className="text-emerald-600 dark:text-emerald-400 font-mono text-sm">₹{selectedApp.ctcLpa} LPA</strong> • Verified by Campus Placement Office
                        </p>
                      </div>
                    </div>

                    {selectedApp.offerLetterUrl && (
                      <Button
                        onClick={() => downloadFile(selectedApp.offerLetterUrl!, `${selectedApp.companyName}_Offer_Letter.pdf`)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 rounded-xl shadow-md shrink-0"
                      >
                        <Download className="w-3.5 h-3.5" /> Download Offer Letter
                      </Button>
                    )}
                  </div>
                </div>
              )}

              {/* Selected Drive Hero Card */}
              <Card className="rounded-3xl border-border/80 shadow-md bg-card/95 backdrop-blur-md overflow-hidden">
                <CardHeader className="p-5 pb-4 border-b border-border/60 bg-gradient-to-r from-primary/5 via-card to-transparent">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-2xl bg-card border border-border/80 p-2.5 flex items-center justify-center shrink-0 shadow-xs">
                        {selectedApp.companyLogo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={selectedApp.companyLogo}
                            alt={selectedApp.companyName}
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <Building2 className="w-7 h-7 text-primary" />
                        )}
                      </div>
                      <div>
                        <CardTitle className="text-lg font-black tracking-tight text-foreground flex items-center gap-2">
                          {selectedApp.companyName}
                          <span className={`text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(selectedApp.status)}`}>
                            {selectedApp.status}
                          </span>
                        </CardTitle>
                        <CardDescription className="text-xs font-semibold text-muted-foreground mt-0.5">
                          {selectedApp.roleTitle} • {selectedApp.location} • Applied {new Date(selectedApp.appliedAt).toLocaleDateString()}
                        </CardDescription>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setShowQrModal(true)}
                        className="gap-1.5 text-xs font-bold rounded-xl shadow-2xs"
                      >
                        <QrCode className="w-3.5 h-3.5 text-primary" /> QR Hall Pass
                      </Button>
                      <Link href={`/student/drives`}>
                        <Button size="sm" variant="ghost" className="gap-1 text-xs text-primary font-bold rounded-xl">
                          Drive Details <ExternalLink className="w-3 h-3" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-5 sm:p-6 space-y-6">
                  {/* Attendance Confirmation Alert Banner if Pending */}
                  {!attendanceConfirmed[selectedApp.applicationId] && (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                          <UserCheck className="w-4 h-4 text-amber-500" /> Interview Slot Confirmation Required
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          Please confirm your availability for the active round to lock in your interview time with the technical panel.
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => handleConfirmAttendance(selectedApp.applicationId)}
                        className="bg-amber-600 hover:bg-amber-700 text-white shrink-0 text-xs font-bold gap-1.5 rounded-xl shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" /> Confirm My Slot
                      </Button>
                    </div>
                  )}

                  {attendanceConfirmed[selectedApp.applicationId] && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center gap-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 shadow-2xs">
                      <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
                      Slot Confirmed! Your attendance is verified with the recruiting coordinator.
                    </div>
                  )}

                  {/* Hiring Process Stepper Timeline */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 font-mono">
                      <Layers className="w-4 h-4 text-primary" /> Hiring Pipeline &amp; Stage Progression
                    </h4>

                    <div className="relative pl-7 space-y-5 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-border/80">
                      {rounds.map((round) => {
                        const isCompleted = round.status === "COMPLETED";
                        const isCurrent = round.status === "CURRENT";
                        return (
                          <div key={round.number} className="relative group">
                            {/* Step Node Icon */}
                            <span
                              className={`absolute -left-7 top-1 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black ring-4 ring-card transition-colors ${
                                isCompleted
                                  ? "bg-emerald-500 text-white shadow-xs"
                                  : isCurrent
                                  ? "bg-primary text-primary-foreground shadow-md shadow-primary/30 animate-pulse"
                                  : "bg-muted text-muted-foreground border border-border"
                              }`}
                            >
                              {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : round.number}
                            </span>

                            {/* Round Content Card */}
                            <div
                              className={`p-4 rounded-2xl border transition-all space-y-2.5 ${
                                isCurrent
                                  ? "bg-primary/5 border-primary/40 shadow-xs"
                                  : isCompleted
                                  ? "bg-emerald-500/5 border-emerald-500/20"
                                  : "bg-card border-border/70"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="font-extrabold text-sm text-foreground flex items-center gap-2 flex-wrap">
                                  {round.name}
                                  {isCurrent && (
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/25">
                                      Active Round
                                    </span>
                                  )}
                                  {isCompleted && (
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                      Cleared
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] uppercase font-mono font-bold tracking-wider px-2.5 py-0.5 rounded-full border ${
                                    isCompleted
                                      ? "text-emerald-600 bg-emerald-500/10 border-emerald-500/20"
                                      : isCurrent
                                      ? "text-primary bg-primary/10 border-primary/20"
                                      : "text-muted-foreground bg-muted border-border"
                                  }`}
                                >
                                  {round.status}
                                </span>
                              </div>

                              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground font-medium">
                                <span className="flex items-center gap-1">
                                  {round.mode === "ONLINE" ? (
                                    <Laptop className="w-3.5 h-3.5 text-primary" />
                                  ) : round.mode === "VIDEO_CALL" ? (
                                    <Video className="w-3.5 h-3.5 text-primary" />
                                  ) : (
                                    <Building2 className="w-3.5 h-3.5 text-primary" />
                                  )}
                                  <span>{round.type}</span>
                                </span>
                                {round.date && (
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3.5 h-3.5 text-primary" /> {round.date}
                                  </span>
                                )}
                                {round.venue && (
                                  <span className="flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-muted-foreground" /> {round.venue}
                                  </span>
                                )}
                              </div>

                              {round.feedback && (
                                <p className="text-xs text-foreground bg-muted/40 p-3 rounded-xl border border-border/50 italic leading-relaxed">
                                  "{round.feedback}"
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Attached Resume Actions */}
                  <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-0.5">
                      <div className="font-extrabold text-foreground flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-primary" />
                        Submitted Resume for this Drive
                      </div>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        {activeStudent?.resumeName || `${activeStudent?.name || "Candidate"}_Resume.pdf`} (Linked)
                      </p>
                    </div>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (activeStudent?.resumeUrl) {
                          downloadFile(activeStudent.resumeUrl, activeStudent.resumeName || "Resume.pdf");
                        } else {
                          toast.info("No PDF file attached to student profile yet. Please upload one in your profile.");
                        }
                      }}
                      className="text-xs gap-1.5 font-bold rounded-xl shadow-2xs"
                    >
                      <Download className="w-3.5 h-3.5" /> Download Attached Resume
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* QR Check-in Pass Modal */}
      {showQrModal && selectedApp && (
        <Dialog open={showQrModal} onOpenChange={setShowQrModal}>
          <DialogContent className="sm:max-w-md rounded-3xl p-6 bg-card border-border shadow-2xl">
            <DialogHeader className="text-center">
              <DialogTitle className="text-lg font-black text-foreground">
                Digital Attendance &amp; Hall Pass
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Show this QR Code at the placement venue for instant candidate check-in.
              </DialogDescription>
            </DialogHeader>

            <div className="p-6 rounded-2xl bg-white border border-border flex flex-col items-center justify-center space-y-3 shadow-inner my-2">
              <div className="w-48 h-48 bg-muted/20 border-2 border-dashed border-border rounded-xl flex items-center justify-center p-3">
                <QrCode className="w-36 h-36 text-slate-800" />
              </div>
              <div className="text-center">
                <div className="font-extrabold text-slate-900 text-sm">{activeStudent.name}</div>
                <div className="text-xs text-slate-500 font-mono">{activeStudent.rollNo} • {selectedApp.companyName}</div>
              </div>
            </div>

            <Button onClick={() => setShowQrModal(false)} className="w-full font-bold text-xs rounded-xl">
              Done
            </Button>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
