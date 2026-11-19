"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import {
  QrCode,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  Users,
  Building2,
  Briefcase,
  ChevronRight,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  UserCheck,
  Award,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";

interface CandidateStage {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  branch: string;
  cgpa: number;
  driveId: string;
  companyName: string;
  roleTitle: string;
  currentRound: number; // 1 to 5
  roundName: string;
  attendanceVerified: boolean;
  status: "APPLIED" | "SHORTLISTED" | "IN_PROGRESS" | "SELECTED" | "REJECTED";
}

const ROUND_NAMES = [
  "Round 1: Resume Screening & Eligibility",
  "Round 2: Online Coding / Aptitude Assessment",
  "Round 3: Technical Problem Solving Interview",
  "Round 4: Engineering Leadership & HR",
  "Round 5: Final Selection & Offer Letter",
];

export default function AdminAttendanceDeskPage() {
  const { drives, applications, students, activeTenant } = useAppState();
  const [selectedDriveId, setSelectedDriveId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [qrScanResult, setQrScanResult] = useState<{
    success: boolean;
    candidate?: CandidateStage;
    message: string;
  } | null>(null);
  const [rejectConfirmState, setRejectConfirmState] = useState<{ open: boolean; candidate: CandidateStage | null }>({
    open: false,
    candidate: null,
  });

  // Active candidate stage data derived from real applications
  const [candidates, setCandidates] = useState<CandidateStage[]>([]);

  React.useEffect(() => {
    if (applications && applications.length > 0) {
      const derived: CandidateStage[] = applications.map((app) => {
        const student = students.find((s) => s.id === app.studentId);
        const drive = drives.find((d) => d.id === app.driveId);
        const roundNum = app.currentRound || 1;
        return {
          id: app.id,
          studentId: app.studentId,
          studentName: student?.name || "Student Candidate",
          rollNo: student?.rollNo || "N/A",
          branch: student?.branch || "GENERAL",
          cgpa: student?.cgpa || 0.0,
          driveId: app.driveId,
          companyName: drive?.companyName || "Visiting Company",
          roleTitle: drive?.roleTitle || "Job Role",
          currentRound: roundNum,
          roundName: ROUND_NAMES[roundNum - 1] || `Round ${roundNum}`,
          attendanceVerified: false,
          status: app.status as any,
        };
      });
      setCandidates(derived);
    } else {
      setCandidates([]);
    }
  }, [applications, students, drives]);

  // QR / Roll No scanner handler
  const handleScanQr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim()) return;

    const query = qrInput.trim().toUpperCase();
    const candidate = candidates.find(
      (c) =>
        c.rollNo.toUpperCase().includes(query) ||
        c.studentName.toUpperCase().includes(query) ||
        qrInput.includes(c.rollNo)
    );

    if (candidate) {
      // Automatically verify attendance upon scan
      setCandidates((prev) =>
        prev.map((c) => (c.id === candidate.id ? { ...c, attendanceVerified: true } : c))
      );

      setQrScanResult({
        success: true,
        candidate: { ...candidate, attendanceVerified: true },
        message: `Candidate Verified! Attendance marked PRESENT for ${candidate.roundName}.`,
      });
    } else {
      setQrScanResult({
        success: false,
        message: `No candidate found matching token "${qrInput}". Ensure roll number is valid.`,
      });
    }

    setQrInput("");
  };

  // Stage Advancement Handlers
  const handleAdvanceStage = (candidateId: string) => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id !== candidateId) return c;
        const nextRound = Math.min(5, c.currentRound + 1);
        const nextStatus = nextRound === 5 ? "SELECTED" : "IN_PROGRESS";
        return {
          ...c,
          currentRound: nextRound,
          roundName: ROUND_NAMES[nextRound - 1],
          status: nextStatus,
        };
      })
    );
  };

  const handleRejectCandidate = (candidate: CandidateStage) => {
    const previousCandidates = candidates;
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidate.id ? { ...c, status: "REJECTED" } : c))
    );

    toast.success(`Marked ${candidate.studentName} as REJECTED`, {
      label: "Undo",
      onClick: () => {
        setCandidates(previousCandidates);
      },
    });
  };

  const toggleAttendance = (candidateId: string) => {
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === candidateId ? { ...c, attendanceVerified: !c.attendanceVerified } : c
      )
    );
  };

  const filteredCandidates = candidates.filter((c) => {
    const matchesDrive = selectedDriveId === "all" || c.driveId === selectedDriveId;
    const matchesSearch =
      !searchQuery.trim() ||
      c.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.companyName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesDrive && matchesSearch;
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-card border border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-primary text-primary-foreground shadow-md">
              <QrCode className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">
              Interview Attendance & Selection Desk
            </h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Verify student QR hall passes, confirm attendance for online/offline interviews, advance rounds, and roll out job offers.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center gap-1.5 font-mono">
            <UserCheck className="w-4 h-4" /> Live Verification Terminal
          </span>
        </div>
      </div>

      {/* QR Scanner / Check-in Terminal Card */}
      <Card className="rounded-2xl border-border bg-card shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <QrCode className="w-5 h-5 text-primary" /> Digital Hall Pass / QR Scanner Check-in
          </CardTitle>
          <CardDescription className="text-xs">
            Scan student&apos;s digital QR pass token or enter their Roll Number to verify and mark attendance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleScanQr} className="flex gap-2 max-w-xl">
            <Input
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Paste QR pass token or enter Roll Number..."
              className="text-xs bg-background"
            />
            <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 shrink-0">
              <ShieldCheck className="w-4 h-4" /> Check-in & Verify
            </Button>
          </form>

          {qrScanResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
                qrScanResult.success
                  ? "bg-primary/10 border-primary/30 text-primary"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
              }`}
            >
              <div className="flex items-center gap-2">
                {qrScanResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span>{qrScanResult.message}</span>
              </div>
              <button onClick={() => setQrScanResult(null)} className="text-xs hover:underline">
                Clear
              </button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Filter and Drive Selector */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs font-bold text-muted-foreground whitespace-nowrap">
            Filter by Drive:
          </label>
          <select
            value={selectedDriveId}
            onChange={(e) => setSelectedDriveId(e.target.value)}
            className="rounded-lg border border-input bg-background px-3 py-1.5 text-xs shadow-2xs font-semibold"
          >
            <option value="all">All Visiting Companies ({drives.length})</option>
            {drives.map((d) => (
              <option key={d.id} value={d.id}>
                {d.companyName} — {d.roleTitle}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search candidate name or roll no..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      {/* Candidate Shortlist & Stages Table */}
      <div className="space-y-3">
        {filteredCandidates.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={UserCheck}
              title="No Candidates Found"
              description="No candidates have applied to this drive or match your search criteria. Candidate attendance records will appear here as students register."
            />
          </div>
        ) : (
          filteredCandidates.map((c) => (
            <div
              key={c.id}
              className="p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/40 hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-muted text-foreground border border-border">
                    {c.rollNo}
                  </span>
                  <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                    <Building2 className="w-3 h-3" /> {c.companyName}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Branch: {c.branch} · CGPA: {c.cgpa}
                  </span>
                  {c.status === "SELECTED" && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center gap-1 font-mono">
                      <Award className="w-3 h-3" /> Offer Selected
                    </span>
                  )}
                  {c.status === "REJECTED" && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 border border-rose-500/30">
                      Rejected
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-foreground">{c.studentName}</h3>
                  <span className="text-xs text-muted-foreground">({c.roleTitle})</span>
                </div>

                {/* Round Stepper Indicator */}
                <div className="space-y-1 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                    <span className="text-primary font-bold">{c.roundName}</span>
                    <span>Stage {c.currentRound} of 5</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        c.status === "SELECTED"
                          ? "bg-primary"
                          : c.status === "REJECTED"
                          ? "bg-rose-500"
                          : "bg-primary/70"
                      }`}
                      style={{ width: `${(c.currentRound / 5) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Attendance Verification Status */}
                <div className="flex items-center gap-2 pt-1 text-xs">
                  <span className="font-semibold text-muted-foreground">Gate Attendance:</span>
                  {c.attendanceVerified ? (
                    <span className="inline-flex items-center gap-1 font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 text-[11px] font-mono">
                      <CheckCircle2 className="w-3 h-3" /> Verified / Present
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 text-[11px]">
                      <AlertCircle className="w-3 h-3" /> Not Checked In
                    </span>
                  )}
                </div>
              </div>

              {/* Placement Officer Actions */}
              <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleAttendance(c.id)}
                  className="text-xs"
                >
                  {c.attendanceVerified ? "Mark Absent" : "Verify Attendance"}
                </Button>

                {c.currentRound < 5 && c.status !== "REJECTED" && (
                  <Button
                    size="sm"
                    onClick={() => handleAdvanceStage(c.id)}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1"
                  >
                    Advance to Round {c.currentRound + 1} <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                )}

                {c.status !== "REJECTED" && c.status !== "SELECTED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRejectConfirmState({ open: true, candidate: c })}
                    className="text-xs text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-500/20"
                  >
                    Reject
                  </Button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Reject Candidate Confirmation Modal */}
      <ConfirmDialog
        open={rejectConfirmState.open}
        onOpenChange={(open) => setRejectConfirmState((prev) => ({ ...prev, open }))}
        title="Mark Candidate as Rejected"
        itemName={rejectConfirmState.candidate?.studentName}
        description={`Are you sure you want to mark ${rejectConfirmState.candidate?.studentName} (${rejectConfirmState.candidate?.rollNo}) as REJECTED for ${rejectConfirmState.candidate?.companyName}? They will be eliminated from subsequent interview rounds.`}
        confirmText="Confirm Rejection"
        destructive={true}
        onConfirm={() => {
          if (rejectConfirmState.candidate) {
            handleRejectCandidate(rejectConfirmState.candidate);
          }
        }}
      />
    </div>
  );
}
