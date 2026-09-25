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
  const { drives, activeTenant } = useAppState();
  const [selectedDriveId, setSelectedDriveId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [qrInput, setQrInput] = useState("");
  const [qrScanResult, setQrScanResult] = useState<{
    success: boolean;
    candidate?: CandidateStage;
    message: string;
  } | null>(null);

  // Active candidate stage data
  const [candidates, setCandidates] = useState<CandidateStage[]>([
    {
      id: "app-1",
      studentId: "u-101",
      studentName: "Palisetty Rudrabhishek",
      rollNo: "AV.SC.U4CSE23233",
      branch: "CSE",
      cgpa: 8.64,
      driveId: "google-2027",
      companyName: "Google",
      roleTitle: "Software Development Engineer - Intern + PPO",
      currentRound: 3,
      roundName: "Round 3: Technical Problem Solving Interview",
      attendanceVerified: true,
      status: "IN_PROGRESS",
    },
    {
      id: "app-2",
      studentId: "u-102",
      studentName: "Aarav Sharma",
      rollNo: "AV.SC.U4CSE23101",
      branch: "CSE",
      cgpa: 8.92,
      driveId: "google-2027",
      companyName: "Google",
      roleTitle: "Software Development Engineer - Intern + PPO",
      currentRound: 2,
      roundName: "Round 2: Online Coding / Aptitude Assessment",
      attendanceVerified: false,
      status: "SHORTLISTED",
    },
    {
      id: "app-3",
      studentId: "u-103",
      studentName: "Ananya Iyer",
      rollNo: "AV.SC.U4CSE23045",
      branch: "CSE",
      cgpa: 9.15,
      driveId: "google-2027",
      companyName: "Google",
      roleTitle: "Software Development Engineer - Intern + PPO",
      currentRound: 4,
      roundName: "Round 4: Engineering Leadership & HR",
      attendanceVerified: true,
      status: "IN_PROGRESS",
    },
    {
      id: "app-4",
      studentId: "u-104",
      studentName: "Rohan Varma",
      rollNo: "AV.SC.U4ECE23188",
      branch: "ECE",
      cgpa: 7.95,
      driveId: "caterpillar-core",
      companyName: "Caterpillar",
      roleTitle: "Embedded Systems Engineer",
      currentRound: 1,
      roundName: "Round 1: Resume Screening & Eligibility",
      attendanceVerified: false,
      status: "APPLIED",
    },
    {
      id: "app-5",
      studentId: "u-105",
      studentName: "Kavya Nair",
      rollNo: "AV.SC.U4AI23012",
      branch: "AI&DS",
      cgpa: 8.78,
      driveId: "microsoft-swe",
      companyName: "Microsoft",
      roleTitle: "Software Engineer - Campus Graduate",
      currentRound: 5,
      roundName: "Round 5: Final Selection & Offer Letter",
      attendanceVerified: true,
      status: "SELECTED",
    },
  ]);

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

  const handleRejectCandidate = (candidateId: string) => {
    if (!confirm("Are you sure you want to mark this candidate as REJECTED from this drive?")) {
      return;
    }
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, status: "REJECTED" } : c))
    );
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
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-emerald-600/10 via-indigo-600/5 to-background border border-emerald-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-600 text-white shadow-md">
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
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center gap-1.5">
            <UserCheck className="w-4 h-4" /> Live Verification Terminal
          </span>
        </div>
      </div>

      {/* QR Scanner / Check-in Terminal Card */}
      <Card className="rounded-2xl border-emerald-500/30 bg-emerald-500/5 shadow-xs">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
            <QrCode className="w-5 h-5 text-emerald-600" /> Digital Hall Pass / QR Scanner Check-in
          </CardTitle>
          <CardDescription className="text-xs">
            Scan student's digital QR pass token or enter their Roll Number (e.g. AV.SC.U4CSE23233) to verify and mark attendance.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <form onSubmit={handleScanQr} className="flex gap-2 max-w-xl">
            <Input
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Paste QR pass token or enter Roll Number (e.g. AV.SC.U4CSE23233)..."
              className="text-xs bg-background"
            />
            <Button type="submit" size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5 shrink-0">
              <ShieldCheck className="w-4 h-4" /> Check-in & Verify
            </Button>
          </form>

          {qrScanResult && (
            <div
              className={`p-3.5 rounded-xl border text-xs font-medium flex items-center justify-between ${
                qrScanResult.success
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400"
                  : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
              }`}
            >
              <div className="flex items-center gap-2">
                {qrScanResult.success ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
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
            <option value="all">All Visiting Companies</option>
            <option value="google-2027">Google (SDE 2027)</option>
            <option value="caterpillar-core">Caterpillar (Embedded)</option>
            <option value="microsoft-swe">Microsoft (Campus SWE)</option>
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
          <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card">
            <p className="text-sm font-semibold text-muted-foreground">No candidate records found.</p>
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
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 flex items-center gap-1">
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
                          ? "bg-emerald-500"
                          : c.status === "REJECTED"
                          ? "bg-rose-500"
                          : "bg-indigo-600"
                      }`}
                      style={{ width: `${(c.currentRound / 5) * 100}%` }}
                    />
                  </div>
                </div>

                {/* Attendance Verification Status */}
                <div className="flex items-center gap-2 pt-1 text-xs">
                  <span className="font-semibold text-muted-foreground">Gate Attendance:</span>
                  {c.attendanceVerified ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20 text-[11px]">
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
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1"
                  >
                    Advance to Round {c.currentRound + 1} <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                )}

                {c.status !== "REJECTED" && c.status !== "SELECTED" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRejectCandidate(c.id)}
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
    </div>
  );
}
