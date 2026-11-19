"use client";

import React, { useState, useMemo, useRef } from "react";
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
  Upload,
  Download,
  FileSpreadsheet,
  CheckSquare,
  Square,
  FileText,
  ExternalLink,
  RefreshCw,
  Layers,
  Check,
  X,
  Clock,
  HelpCircle,
  Loader2,
  SlidersHorizontal,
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
import {
  downloadAttendanceExcelTemplate,
  downloadOffersExcelTemplate,
  parseAttendanceExcelFile,
  parseOffersExcelFile,
} from "@/lib/excel";

interface CandidateStage {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  branch: string;
  cgpa: number;
  tenthPercentage?: number | null;
  twelfthPercentage?: number | null;
  phone?: string;
  email?: string;
  resumeUrl?: string;
  driveId: string;
  companyName: string;
  roleTitle: string;
  driveCtc?: number | null;
  currentRound: number; // 1 to 5
  roundName: string;
  attendanceVerified: boolean;
  status: "APPLIED" | "SHORTLISTED" | "IN_PROGRESS" | "SELECTED" | "REJECTED";
  isPlaced?: boolean;
  placedCompany?: string;
  placedPackageLpa?: number | null;
}

const ROUND_NAMES = [
  "Round 1: Resume Screening & Eligibility",
  "Round 2: Online Coding / Aptitude Assessment",
  "Round 3: Technical Problem Solving Interview",
  "Round 4: Engineering Leadership & HR",
  "Round 5: Final Selection & Offer Letter",
];

export default function AdminAttendanceDeskPage() {
  const {
    drives,
    applications,
    students,
    activeTenant,
    updateApplicationStatus,
    bulkUpdateApplicationStatus,
    bulkSelectOffers,
    bulkFreezeStudents,
  } = useAppState();

  // Active Tab: ATTENDANCE or COMPANY_OFFERS
  const [activeTab, setActiveTab] = useState<"ATTENDANCE" | "COMPANY_OFFERS">("ATTENDANCE");

  // Filter & Search states
  const [selectedDriveId, setSelectedDriveId] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Selection states
  const [selectedCandidateIds, setSelectedCandidateIds] = useState<string[]>([]);

  // Scanner state
  const [qrInput, setQrInput] = useState("");
  const [qrScanResult, setQrScanResult] = useState<{
    success: boolean;
    candidate?: CandidateStage;
    message: string;
  } | null>(null);

  // Modals & Dialogs state
  const [isBulkAttendanceOpen, setIsBulkAttendanceOpen] = useState(false);
  const [isBulkOfferUploadOpen, setIsBulkOfferUploadOpen] = useState(false);
  const [isMarkPlacedModalOpen, setIsMarkPlacedModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Bulk Attendance Upload Form State
  const attendanceFileInputRef = useRef<HTMLInputElement>(null);
  const [attendanceInputMode, setAttendanceInputMode] = useState<"FILE" | "PASTE">("FILE");
  const [attendancePasteText, setAttendancePasteText] = useState("");
  const [attendanceActionType, setAttendanceActionType] = useState<"PRESENT" | "ABSENT">("PRESENT");
  const [autoUnfreezeAttendanceShortage, setAutoUnfreezeAttendanceShortage] = useState(true);
  const [parsedAttendanceList, setParsedAttendanceList] = useState<Array<{ rollNo: string; status: "PRESENT" | "ABSENT"; studentName?: string }>>([]);

  // Bulk Offer Form State
  const offerFileInputRef = useRef<HTMLInputElement>(null);
  const [offerTargetDriveId, setOfferTargetDriveId] = useState<string>("");
  const [offerInputMode, setOfferInputMode] = useState<"FILE" | "PASTE">("FILE");
  const [offerPasteText, setOfferPasteText] = useState("");
  const [offerDefaultCtc, setOfferDefaultCtc] = useState<number>(18.0);
  const [offerDefaultRole, setOfferDefaultRole] = useState<string>("Software Development Engineer");
  const [parsedOffersList, setParsedOffersList] = useState<Array<{ rollNo: string; ctcLpa: number; roleTitle: string; studentName?: string }>>([]);

  // Mark Selected as Placed Dialog State
  const [manualOfferCtc, setManualOfferCtc] = useState<number>(18.0);
  const [manualOfferRole, setManualOfferRole] = useState<string>("Software Development Engineer");

  // Reject Confirmation State
  const [rejectConfirmState, setRejectConfirmState] = useState<{ open: boolean; candidate: CandidateStage | null; isBulk?: boolean }>({
    open: false,
    candidate: null,
  });

  // Active candidate stage data derived from real applications and students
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
          tenthPercentage: student?.tenthPercentage,
          twelfthPercentage: student?.twelfthPercentage,
          phone: student?.phone || "N/A",
          email: student?.email || "",
          resumeUrl: student?.resumeUrl || undefined,
          driveId: app.driveId,
          companyName: drive?.companyName || "Visiting Company",
          roleTitle: drive?.roleTitle || "Job Role",
          driveCtc: drive?.ctcLpa || 0,
          currentRound: roundNum,
          roundName: ROUND_NAMES[roundNum - 1] || `Round ${roundNum}`,
          attendanceVerified: false,
          status: app.status as any,
          isPlaced: student?.isPlaced,
          placedCompany: student?.placedCompany || undefined,
          placedPackageLpa: student?.placedPackageLpa || undefined,
        };
      });
      setCandidates(derived);
    } else {
      setCandidates([]);
    }
  }, [applications, students, drives]);

  // Set default offerTargetDriveId whenever drives are loaded
  React.useEffect(() => {
    if (drives.length > 0 && !offerTargetDriveId) {
      const firstDrive = selectedDriveId !== "all" ? drives.find((d) => d.id === selectedDriveId) : drives[0];
      if (firstDrive) {
        setOfferTargetDriveId(firstDrive.id);
        setOfferDefaultCtc(firstDrive.ctcLpa || 18.0);
        setOfferDefaultRole(firstDrive.roleTitle || "Software Engineer");
        setManualOfferCtc(firstDrive.ctcLpa || 18.0);
        setManualOfferRole(firstDrive.roleTitle || "Software Engineer");
      }
    }
  }, [drives, selectedDriveId, offerTargetDriveId]);

  // Update CTC and Role when offerTargetDriveId changes
  const handleOfferTargetDriveChange = (driveId: string) => {
    setOfferTargetDriveId(driveId);
    const drive = drives.find((d) => d.id === driveId);
    if (drive) {
      setOfferDefaultCtc(drive.ctcLpa || 18.0);
      setOfferDefaultRole(drive.roleTitle || "Software Engineer");
      setManualOfferCtc(drive.ctcLpa || 18.0);
      setManualOfferRole(drive.roleTitle || "Software Engineer");
    }
  };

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
      setCandidates((prev) =>
        prev.map((c) => (c.id === candidate.id ? { ...c, attendanceVerified: true } : c))
      );

      setQrScanResult({
        success: true,
        candidate: { ...candidate, attendanceVerified: true },
        message: `Candidate Verified! Attendance marked PRESENT for ${candidate.roundName}.`,
      });
      toast.success(`Verified: ${candidate.studentName} (${candidate.rollNo})`);
    } else {
      setQrScanResult({
        success: false,
        message: `No candidate found matching token "${qrInput}". Ensure roll number is valid.`,
      });
      toast.error(`No candidate found matching token "${qrInput}"`);
    }

    setQrInput("");
  };

  // Stage Advancement Handlers
  const handleAdvanceStage = async (candidateId: string) => {
    const candidate = candidates.find((c) => c.id === candidateId);
    if (!candidate) return;
    const nextRound = Math.min(5, candidate.currentRound + 1);
    const nextStatus = nextRound === 5 ? "SELECTED" : "IN_PROGRESS";

    // Optimistically update candidate in local state
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === candidateId
          ? {
              ...c,
              currentRound: nextRound,
              roundName: ROUND_NAMES[nextRound - 1],
              status: nextStatus,
            }
          : c
      )
    );

    try {
      await updateApplicationStatus(candidateId, nextStatus, nextRound);
      toast.success(`Advanced ${candidate.studentName} to Round ${nextRound}!`);
    } catch (e: any) {
      toast.error("Failed to advance stage: " + e.message);
    }
  };

  const handleRejectCandidate = async (candidate: CandidateStage) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidate.id ? { ...c, status: "REJECTED" } : c))
    );

    try {
      await updateApplicationStatus(candidate.id, "REJECTED");
      toast.success(`Marked ${candidate.studentName} as REJECTED`);
    } catch (e: any) {
      toast.error("Failed to reject candidate: " + e.message);
    }
  };

  const toggleAttendance = (candidateId: string) => {
    setCandidates((prev) =>
      prev.map((c) =>
        c.id === candidateId ? { ...c, attendanceVerified: !c.attendanceVerified } : c
      )
    );
  };

  // Bulk Actions
  const handleBulkMarkAttendance = (verified: boolean) => {
    if (selectedCandidateIds.length === 0) return;
    setCandidates((prev) =>
      prev.map((c) =>
        selectedCandidateIds.includes(c.id) ? { ...c, attendanceVerified: verified } : c
      )
    );
    toast.success(
      `Marked ${selectedCandidateIds.length} candidate(s) as ${verified ? "PRESENT / Verified" : "ABSENT"}`
    );
    setSelectedCandidateIds([]);
  };

  const handleBulkAdvanceStage = async () => {
    if (selectedCandidateIds.length === 0) return;
    setIsSubmitting(true);
    try {
      // Advance selected candidates by 1 round
      const selectedCandidates = candidates.filter((c) => selectedCandidateIds.includes(c.id));
      for (const cand of selectedCandidates) {
        const nextRound = Math.min(5, cand.currentRound + 1);
        const nextStatus = nextRound === 5 ? "SELECTED" : "IN_PROGRESS";
        await updateApplicationStatus(cand.id, nextStatus, nextRound);
      }

      setCandidates((prev) =>
        prev.map((c) => {
          if (!selectedCandidateIds.includes(c.id)) return c;
          const nextRound = Math.min(5, c.currentRound + 1);
          return {
            ...c,
            currentRound: nextRound,
            roundName: ROUND_NAMES[nextRound - 1],
            status: nextRound === 5 ? "SELECTED" : "IN_PROGRESS",
          };
        })
      );

      toast.success(`Advanced ${selectedCandidateIds.length} candidates to next round!`);
      setSelectedCandidateIds([]);
    } catch (e: any) {
      toast.error("Failed to bulk advance: " + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBulkRejectCandidates = async () => {
    if (selectedCandidateIds.length === 0) return;
    setIsSubmitting(true);
    try {
      await bulkUpdateApplicationStatus(selectedCandidateIds, "REJECTED");
      setCandidates((prev) =>
        prev.map((c) => (selectedCandidateIds.includes(c.id) ? { ...c, status: "REJECTED" } : c))
      );
      toast.success(`Marked ${selectedCandidateIds.length} candidates as REJECTED.`);
      setSelectedCandidateIds([]);
      setRejectConfirmState({ open: false, candidate: null });
    } catch (e: any) {
      toast.error("Bulk reject failed: " + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter candidates list
  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const matchesDrive = selectedDriveId === "all" || c.driveId === selectedDriveId;
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "SELECTED" && c.status === "SELECTED") ||
        (statusFilter === "IN_PROGRESS" && (c.status === "IN_PROGRESS" || c.status === "SHORTLISTED" || c.status === "APPLIED")) ||
        (statusFilter === "REJECTED" && c.status === "REJECTED");
      const matchesSearch =
        !searchQuery.trim() ||
        c.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.branch.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesDrive && matchesStatus && matchesSearch;
    });
  }, [candidates, selectedDriveId, statusFilter, searchQuery]);

  // Select all helpers
  const isAllSelected = filteredCandidates.length > 0 && filteredCandidates.every((c) => selectedCandidateIds.includes(c.id));
  const isIndeterminate = filteredCandidates.some((c) => selectedCandidateIds.includes(c.id)) && !isAllSelected;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedCandidateIds([]);
    } else {
      setSelectedCandidateIds(filteredCandidates.map((c) => c.id));
    }
  };

  const handleToggleSelectCandidate = (candidateId: string) => {
    setSelectedCandidateIds((prev) =>
      prev.includes(candidateId) ? prev.filter((id) => id !== candidateId) : [...prev, candidateId]
    );
  };

  // Bulk Attendance File Upload Handlers
  const handleAttendanceFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const list = await parseAttendanceExcelFile(file);
      setParsedAttendanceList(list);
      toast.success(`Parsed ${list.length} candidate rows from ${file.name}`);
    } catch (err: any) {
      toast.error("Failed to read file: " + err.message);
    }
  };

  const handleConfirmProcessAttendance = async () => {
    setIsSubmitting(true);
    try {
      let rollStatusMap: Record<string, "PRESENT" | "ABSENT"> = {};

      if (attendanceInputMode === "FILE") {
        parsedAttendanceList.forEach((item) => {
          rollStatusMap[item.rollNo.toUpperCase()] = item.status || attendanceActionType;
        });
      } else {
        const rawLines = attendancePasteText
          .split(/[\n,;]/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean);
        rawLines.forEach((r) => {
          rollStatusMap[r] = attendanceActionType;
        });
      }

      const rollCount = Object.keys(rollStatusMap).length;
      if (rollCount === 0) {
        toast.error("Please upload a file or paste at least one roll number.");
        setIsSubmitting(false);
        return;
      }

      // Match against candidate list
      let matchedCount = 0;
      const matchedStudentIds: string[] = [];

      setCandidates((prev) =>
        prev.map((c) => {
          const targetStatus = rollStatusMap[c.rollNo.toUpperCase()];
          if (targetStatus !== undefined) {
            matchedCount++;
            if (!matchedStudentIds.includes(c.studentId)) {
              matchedStudentIds.push(c.studentId);
            }
            return {
              ...c,
              attendanceVerified: targetStatus === "PRESENT",
            };
          }
          return c;
        })
      );

      // If auto-unfreeze attendance shortage is checked, automatically restore account for attendance-frozen students
      if (autoUnfreezeAttendanceShortage && matchedStudentIds.length > 0) {
        const frozenAttendanceStudents = students.filter(
          (s) =>
            matchedStudentIds.includes(s.id) &&
            s.isFrozen &&
            s.frozenReason?.toLowerCase().includes("attendance")
        );

        if (frozenAttendanceStudents.length > 0) {
          const idsToUnfreeze = frozenAttendanceStudents.map((s) => s.id);
          await bulkFreezeStudents(idsToUnfreeze, false);
          toast.success(
            `Auto-unfroze ${idsToUnfreeze.length} student(s) who cleared attendance requirements!`
          );
        }
      }

      toast.success(
        `Successfully processed attendance for ${matchedCount} matching candidate(s)!`
      );
      setIsBulkAttendanceOpen(false);
      setParsedAttendanceList([]);
      setAttendancePasteText("");
    } catch (err: any) {
      toast.error("Failed to process attendance: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Bulk Offer File Upload Handlers
  const handleOfferFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const list = await parseOffersExcelFile(file, offerDefaultCtc, offerDefaultRole);
      setParsedOffersList(list);
      toast.success(`Parsed ${list.length} offer entries from ${file.name}`);
    } catch (err: any) {
      toast.error("Failed to parse offers spreadsheet: " + err.message);
    }
  };

  const handleConfirmBulkOffers = async () => {
    if (!offerTargetDriveId) {
      toast.error("Please select a target visiting company.");
      return;
    }

    setIsSubmitting(true);
    try {
      const selections: Array<{ rollNo?: string; ctcLpa?: number; roleTitle?: string }> = [];

      if (offerInputMode === "FILE") {
        if (parsedOffersList.length === 0) {
          toast.error("Please upload an Excel or CSV file containing offer rows.");
          setIsSubmitting(false);
          return;
        }
        parsedOffersList.forEach((o) => {
          selections.push({
            rollNo: o.rollNo,
            ctcLpa: o.ctcLpa || offerDefaultCtc,
            roleTitle: o.roleTitle || offerDefaultRole,
          });
        });
      } else {
        const lines = offerPasteText
          .split(/[\n;]/)
          .map((l) => l.trim())
          .filter(Boolean);

        if (lines.length === 0) {
          toast.error("Please paste at least one roll number.");
          setIsSubmitting(false);
          return;
        }

        lines.forEach((line) => {
          const parts = line.split(/[,\t|]/).map((p) => p.trim());
          const rollNo = parts[0]?.toUpperCase();
          const parsedCtc = parts[1] ? parseFloat(parts[1].replace(/[^0-9.]/g, "")) : offerDefaultCtc;
          const roleTitle = parts[2] || offerDefaultRole;
          if (rollNo) {
            selections.push({
              rollNo,
              ctcLpa: isNaN(parsedCtc) ? offerDefaultCtc : parsedCtc,
              roleTitle,
            });
          }
        });
      }

      const res = await bulkSelectOffers({
        driveId: offerTargetDriveId,
        selections,
        defaultCtcLpa: offerDefaultCtc,
        defaultRoleTitle: offerDefaultRole,
      });

      if (res.success) {
        toast.success(res.message || `Successfully marked ${res.count} student(s) as Selected/Placed!`);
        setIsBulkOfferUploadOpen(false);
        setParsedOffersList([]);
        setOfferPasteText("");
      } else {
        toast.error(res.error || "Failed to process bulk offers.");
      }
    } catch (err: any) {
      toast.error("Bulk offer submission failed: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Mark Selected Candidates as Placed (from checkbox selections)
  const handleConfirmMarkSelectedPlaced = async () => {
    if (selectedCandidateIds.length === 0) return;
    const activeDrive = drives.find((d) => d.id === selectedDriveId) || drives[0];
    if (!activeDrive) {
      toast.error("Please select a specific company first.");
      return;
    }

    setIsSubmitting(true);
    try {
      const targetStudentIds = candidates
        .filter((c) => selectedCandidateIds.includes(c.id))
        .map((c) => c.studentId);

      const res = await bulkSelectOffers({
        driveId: activeDrive.id,
        studentIds: targetStudentIds,
        defaultCtcLpa: manualOfferCtc,
        defaultRoleTitle: manualOfferRole,
      });

      if (res.success) {
        // Update local candidates state
        setCandidates((prev) =>
          prev.map((c) =>
            selectedCandidateIds.includes(c.id)
              ? {
                  ...c,
                  status: "SELECTED",
                  currentRound: 5,
                  roundName: ROUND_NAMES[4],
                  isPlaced: true,
                  placedCompany: activeDrive.companyName,
                  placedPackageLpa: manualOfferCtc,
                }
              : c
          )
        );

        toast.success(
          `🎉 Congratulations! Successfully marked ${targetStudentIds.length} candidate(s) as Placed at ${activeDrive.companyName} with ₹${manualOfferCtc} LPA!`
        );
        setSelectedCandidateIds([]);
        setIsMarkPlacedModalOpen(false);
      } else {
        toast.error(res.error || "Failed to mark selected candidates as placed.");
      }
    } catch (err: any) {
      toast.error("Failed to mark placed: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Active Company Object for Tab 2
  const activeCompany = useMemo(() => {
    if (selectedDriveId === "all") return drives[0] || null;
    return drives.find((d) => d.id === selectedDriveId) || null;
  }, [selectedDriveId, drives]);

  // Company-specific metrics
  const companyMetrics = useMemo(() => {
    const list = selectedDriveId === "all" ? candidates : candidates.filter((c) => c.driveId === selectedDriveId);
    return {
      total: list.length,
      placed: list.filter((c) => c.status === "SELECTED").length,
      inProgress: list.filter((c) => c.status === "IN_PROGRESS" || c.status === "SHORTLISTED" || c.status === "APPLIED").length,
      rejected: list.filter((c) => c.status === "REJECTED").length,
    };
  }, [candidates, selectedDriveId]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-24">
      {/* Top Banner & Segmented Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-card border border-border shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-primary text-primary-foreground shadow-md">
              {activeTab === "ATTENDANCE" ? <QrCode className="w-6 h-6" /> : <Award className="w-6 h-6" />}
            </span>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-foreground">
                {activeTab === "ATTENDANCE"
                  ? "Interview Attendance & Round Desk"
                  : "Company Offers & Selections Desk"}
              </h1>
              <p className="text-xs text-muted-foreground">
                {activeTab === "ATTENDANCE"
                  ? "Gate check-ins, roll number / QR hall pass verification, round advancement, and bulk attendance upload."
                  : "Select a visiting company to view all candidate records, select all or choose candidates, mark as Placed with CTC, or upload offers in bulk mode."}
              </p>
            </div>
          </div>
        </div>

        {/* Tab Switcher Pills */}
        <div className="flex items-center p-1.5 rounded-2xl bg-muted/60 border border-border gap-1 shrink-0">
          <button
            onClick={() => {
              setActiveTab("ATTENDANCE");
              setSelectedCandidateIds([]);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === "ATTENDANCE"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <UserCheck className="w-4 h-4" /> Attendance & Gate Terminal
          </button>
          <button
            onClick={() => {
              setActiveTab("COMPANY_OFFERS");
              setSelectedCandidateIds([]);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === "COMPANY_OFFERS"
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Award className="w-4 h-4" /> Company Offers & Selection Desk
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: INTERVIEW ATTENDANCE DESK */}
      {/* ========================================================================= */}
      {activeTab === "ATTENDANCE" && (
        <div className="space-y-6">
          {/* QR Scanner / Check-in Terminal Card */}
          <Card className="rounded-3xl border-border bg-card shadow-xs overflow-hidden">
            <CardHeader className="pb-3 border-b border-border/60 bg-muted/20">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2 text-foreground">
                    <QrCode className="w-5 h-5 text-primary" /> Digital Hall Pass / QR Scanner Check-in
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Scan student&apos;s digital QR pass token or enter their Roll Number to verify and mark attendance instantly.
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setIsBulkAttendanceOpen(true)}
                  className="text-xs font-bold gap-2 border-primary/30 text-primary hover:bg-primary/10 shadow-xs shrink-0 self-start sm:self-auto"
                >
                  <Upload className="w-4 h-4" /> Bulk Upload Attendance
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <form onSubmit={handleScanQr} className="flex gap-2 max-w-xl">
                <Input
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Paste QR pass token or enter Roll Number (e.g. CB.EN.U4CSE21088)..."
                  className="text-xs bg-background h-10"
                />
                <Button type="submit" size="sm" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 shrink-0 h-10 px-4">
                  <ShieldCheck className="w-4 h-4" /> Check-in & Verify
                </Button>
              </form>

              {qrScanResult && (
                <div
                  className={`p-4 rounded-2xl border text-xs font-medium flex items-center justify-between ${
                    qrScanResult.success
                      ? "bg-primary/10 border-primary/30 text-primary"
                      : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {qrScanResult.success ? (
                      <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
                    )}
                    <div>
                      <span className="font-bold block">{qrScanResult.message}</span>
                      {qrScanResult.candidate && (
                        <span className="text-[11px] opacity-80">
                          {qrScanResult.candidate.studentName} ({qrScanResult.candidate.rollNo}) · {qrScanResult.candidate.companyName}
                        </span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => setQrScanResult(null)} className="text-xs hover:underline font-bold px-2 py-1">
                    Clear
                  </button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-card border border-border">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-muted-foreground whitespace-nowrap">
                  Visiting Drive:
                </label>
                <select
                  value={selectedDriveId}
                  onChange={(e) => setSelectedDriveId(e.target.value)}
                  className="rounded-xl border border-input bg-background px-3 py-1.5 text-xs shadow-2xs font-semibold max-w-xs"
                >
                  <option value="all">All Visiting Companies ({drives.length})</option>
                  {drives.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.companyName} — {d.roleTitle}
                    </option>
                  ))}
                </select>
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1.5">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-xl border border-input bg-background px-3 py-1.5 text-xs shadow-2xs font-semibold"
                >
                  <option value="ALL">All Statuses</option>
                  <option value="IN_PROGRESS">Active / In Progress</option>
                  <option value="SELECTED">Selected / Placed</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search candidate name, roll no, branch..."
                  className="pl-9 text-xs h-9"
                />
              </div>
            </div>
          </div>

          {/* Candidate Selection Toolbar & Select All Header */}
          <div className="flex items-center justify-between px-2 text-xs font-semibold text-muted-foreground">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none text-foreground font-bold hover:text-primary transition-colors">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isIndeterminate;
                  }}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <span>
                  Select All ({filteredCandidates.length} candidate{filteredCandidates.length === 1 ? "" : "s"})
                </span>
              </label>
              {selectedCandidateIds.length > 0 && (
                <span className="text-primary font-bold bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                  {selectedCandidateIds.length} Selected
                </span>
              )}
            </div>

            {selectedCandidateIds.length > 0 && (
              <button
                onClick={() => setSelectedCandidateIds([])}
                className="text-xs hover:underline text-muted-foreground hover:text-foreground"
              >
                Clear Selection
              </button>
            )}
          </div>

          {/* Candidate List */}
          <div className="space-y-3">
            {filteredCandidates.length === 0 ? (
              <div className="py-12 bg-card rounded-3xl border border-border">
                <EmptyState
                  icon={UserCheck}
                  title="No Candidates Found"
                  description="No candidates match your current filter and search criteria. Change the drive filter or clear the search to see candidates."
                />
              </div>
            ) : (
              filteredCandidates.map((c) => {
                const isSelected = selectedCandidateIds.includes(c.id);
                return (
                  <div
                    key={c.id}
                    className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      isSelected
                        ? "bg-primary/5 border-primary shadow-xs"
                        : "bg-card border-border hover:border-primary/40 hover:shadow-2xs"
                    }`}
                  >
                    <div className="flex items-start gap-3.5 flex-1">
                      {/* Checkbox */}
                      <div className="pt-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectCandidate(c.id)}
                          className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                        />
                      </div>

                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-muted text-foreground border border-border">
                            {c.rollNo}
                          </span>
                          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5" /> {c.companyName}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            Branch: {c.branch} · CGPA: {c.cgpa}
                          </span>
                          {c.status === "SELECTED" && (
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 flex items-center gap-1 font-mono">
                              <Award className="w-3 h-3" /> Offer Selected {c.placedPackageLpa ? `(₹${c.placedPackageLpa} LPA)` : ""}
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
                        <div className="space-y-1 pt-1 max-w-xl">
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

                        {/* Gate Attendance Status */}
                        <div className="flex items-center gap-2 pt-1 text-xs">
                          <span className="font-semibold text-muted-foreground">Gate Attendance:</span>
                          {c.attendanceVerified ? (
                            <span className="inline-flex items-center gap-1 font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20 text-[11px] font-mono">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Verified / Present
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20 text-[11px]">
                              <AlertCircle className="w-3.5 h-3.5" /> Not Checked In
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Single Candidate Actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleAttendance(c.id)}
                        className="text-xs font-semibold"
                      >
                        {c.attendanceVerified ? "Mark Absent" : "Verify Attendance"}
                      </Button>

                      {c.currentRound < 5 && c.status !== "REJECTED" && (
                        <Button
                          size="sm"
                          onClick={() => handleAdvanceStage(c.id)}
                          className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1 shadow-2xs"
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
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: COMPANY OFFERS & SELECTIONS DESK */}
      {/* ========================================================================= */}
      {activeTab === "COMPANY_OFFERS" && (
        <div className="space-y-6">
          {/* Company Selection Header & Overview Card */}
          <Card className="rounded-3xl border-border bg-card shadow-xs overflow-hidden">
            <CardHeader className="p-6 border-b border-border/60 bg-muted/20">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-primary" />
                    <CardTitle className="text-lg font-bold text-foreground">
                      Select Recruitment Drive / Visiting Company
                    </CardTitle>
                  </div>
                  <CardDescription className="text-xs">
                    Choose a company drive to view all applicant student details and roll out job offers.
                  </CardDescription>
                </div>

                {/* Company Dropdown Selector */}
                <div className="flex items-center gap-2">
                  <select
                    value={selectedDriveId}
                    onChange={(e) => {
                      setSelectedDriveId(e.target.value);
                      handleOfferTargetDriveChange(e.target.value === "all" ? drives[0]?.id || "" : e.target.value);
                      setSelectedCandidateIds([]);
                    }}
                    className="h-10 rounded-xl border border-input bg-background px-3.5 text-xs shadow-xs font-bold min-w-[280px]"
                  >
                    <option value="all">All Visiting Companies ({drives.length})</option>
                    {drives.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.companyName} — {d.roleTitle} (₹{d.ctcLpa} LPA)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-6 space-y-6">
              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-muted/30 border border-border">
                  <span className="text-[11px] text-muted-foreground font-semibold block">Total Applicants</span>
                  <span className="text-2xl font-black text-foreground">{companyMetrics.total}</span>
                </div>
                <div className="p-4 rounded-2xl bg-primary/10 border border-primary/20 text-primary">
                  <span className="text-[11px] font-semibold block">Selected / Placed</span>
                  <span className="text-2xl font-black">{companyMetrics.placed}</span>
                </div>
                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400">
                  <span className="text-[11px] font-semibold block">In Progress / Active</span>
                  <span className="text-2xl font-black">{companyMetrics.inProgress}</span>
                </div>
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-400">
                  <span className="text-[11px] font-semibold block">Eliminated / Rejected</span>
                  <span className="text-2xl font-black">{companyMetrics.rejected}</span>
                </div>
              </div>

              {/* Action Buttons Header */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button
                    size="sm"
                    onClick={() => setIsBulkOfferUploadOpen(true)}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 shadow-xs"
                  >
                    <FileSpreadsheet className="w-4 h-4" /> Bulk Offer Upload (.xlsx / .csv)
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={selectedCandidateIds.length === 0}
                    onClick={() => setIsMarkPlacedModalOpen(true)}
                    className="text-xs font-bold gap-1.5 border-primary/40 text-primary hover:bg-primary/10 shadow-xs disabled:opacity-50"
                  >
                    <Award className="w-4 h-4" /> Mark Selected as Placed ({selectedCandidateIds.length})
                  </Button>
                </div>

                {/* Search Bar */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search applicant name, roll no, branch..."
                    className="pl-9 text-xs h-9"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Table Header with Select All */}
          <div className="flex items-center justify-between px-2 text-xs font-semibold text-muted-foreground">
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer select-none text-foreground font-bold hover:text-primary transition-colors">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = isIndeterminate;
                  }}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                />
                <span>
                  Select All ({filteredCandidates.length} applicant{filteredCandidates.length === 1 ? "" : "s"})
                </span>
              </label>
              {selectedCandidateIds.length > 0 && (
                <span className="text-primary font-bold bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                  {selectedCandidateIds.length} Selected for Offer Placement
                </span>
              )}
            </div>

            {selectedCandidateIds.length > 0 && (
              <button
                onClick={() => setSelectedCandidateIds([])}
                className="text-xs hover:underline text-muted-foreground hover:text-foreground"
              >
                Deselect All
              </button>
            )}
          </div>

          {/* Student Applicants Roster Table */}
          <Card className="rounded-3xl border-border bg-card shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-muted-foreground font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3.5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={isAllSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = isIndeterminate;
                        }}
                        onChange={handleToggleSelectAll}
                        className="w-3.5 h-3.5 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                      />
                    </th>
                    <th className="p-3.5">Student / Roll No</th>
                    <th className="p-3.5">Company / Role</th>
                    <th className="p-3.5">Academic Scores (CGPA / 10th / 12th)</th>
                    <th className="p-3.5">Current Stage</th>
                    <th className="p-3.5">Selection Status</th>
                    <th className="p-3.5">Resume</th>
                    <th className="p-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-12 text-center text-muted-foreground">
                        <EmptyState
                          icon={Users}
                          title="No Applicants Found"
                          description="No student applications recorded for this company or search query."
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredCandidates.map((c) => {
                      const isSelected = selectedCandidateIds.includes(c.id);
                      return (
                        <tr
                          key={c.id}
                          className={`hover:bg-muted/30 transition-colors ${
                            isSelected ? "bg-primary/5" : ""
                          }`}
                        >
                          {/* Checkbox */}
                          <td className="p-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelectCandidate(c.id)}
                              className="w-4 h-4 rounded border-border text-primary focus:ring-primary accent-primary cursor-pointer"
                            />
                          </td>

                          {/* Student Info */}
                          <td className="p-3.5">
                            <div className="font-bold text-foreground">{c.studentName}</div>
                            <div className="font-mono text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                              <span>{c.rollNo}</span>
                              <span>·</span>
                              <span>{c.branch}</span>
                            </div>
                            {c.email && (
                              <div className="text-[10px] text-muted-foreground truncate max-w-[180px]">
                                {c.email}
                              </div>
                            )}
                          </td>

                          {/* Company / Role */}
                          <td className="p-3.5">
                            <div className="font-semibold text-foreground flex items-center gap-1">
                              <Building2 className="w-3.5 h-3.5 text-primary" /> {c.companyName}
                            </div>
                            <div className="text-[11px] text-muted-foreground">{c.roleTitle}</div>
                            {c.driveCtc ? (
                              <div className="text-[10px] font-mono text-primary font-bold">
                                ₹{c.driveCtc} LPA Package
                              </div>
                            ) : null}
                          </td>

                          {/* Academic Scores */}
                          <td className="p-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-foreground">CGPA: {c.cgpa || 0.0}</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                              <span>10th: <strong className="text-foreground">{c.tenthPercentage ? `${c.tenthPercentage}%` : "—"}</strong></span>
                              <span>·</span>
                              <span>12th: <strong className="text-foreground">{c.twelfthPercentage ? `${c.twelfthPercentage}%` : "—"}</strong></span>
                            </div>
                          </td>

                          {/* Stage */}
                          <td className="p-3.5">
                            <div className="font-semibold text-foreground">{c.roundName}</div>
                            <div className="text-[10px] text-muted-foreground">Stage {c.currentRound} of 5</div>
                          </td>

                          {/* Selection Status */}
                          <td className="p-3.5">
                            {c.status === "SELECTED" ? (
                              <div className="flex flex-col gap-0.5">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 font-mono">
                                  <Award className="w-3 h-3" /> SELECTED / PLACED
                                </span>
                                {c.placedPackageLpa && (
                                  <span className="text-[10px] font-mono font-bold text-primary pl-1">
                                    ₹{c.placedPackageLpa} LPA
                                  </span>
                                )}
                              </div>
                            ) : c.status === "REJECTED" ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/15 text-rose-600 border border-rose-500/30">
                                Rejected
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                                In Progress (Round {c.currentRound})
                              </span>
                            )}
                          </td>

                          {/* Resume Link */}
                          <td className="p-3.5">
                            {c.resumeUrl ? (
                              <a
                                href={c.resumeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:underline bg-primary/10 px-2.5 py-1 rounded-lg border border-primary/20 font-mono"
                              >
                                <FileText className="w-3 h-3" /> View Resume
                              </a>
                            ) : (
                              <span className="text-[10px] text-muted-foreground italic">
                                Not Uploaded
                              </span>
                            )}
                          </td>

                          {/* Row Actions */}
                          <td className="p-3.5 text-right">
                            {c.status !== "SELECTED" ? (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setSelectedCandidateIds([c.id]);
                                  setIsMarkPlacedModalOpen(true);
                                }}
                                className="h-7 text-[11px] px-2.5 font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1"
                              >
                                <Award className="w-3 h-3" /> Mark Placed
                              </Button>
                            ) : (
                              <span className="text-[11px] font-bold text-primary font-mono">
                                Offer Confirmed
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ========================================================================= */}
      {/* FLOATING ACTION TOOLBAR (When >= 1 Candidate is Selected) */}
      {/* ========================================================================= */}
      {selectedCandidateIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-card/95 backdrop-blur-md border-2 border-primary/40 shadow-2xl rounded-2xl px-5 py-3 flex items-center gap-4 animate-in slide-in-from-bottom-5">
          <div className="flex items-center gap-2 text-xs font-bold text-foreground">
            <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping" />
            <span>{selectedCandidateIds.length} candidate(s) selected</span>
          </div>

          <div className="h-4 w-px bg-border" />

          {activeTab === "ATTENDANCE" ? (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => handleBulkMarkAttendance(true)}
                className="h-8 text-xs font-bold bg-primary text-primary-foreground gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Mark Present
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkMarkAttendance(false)}
                className="h-8 text-xs font-semibold"
              >
                Mark Absent
              </Button>
              <Button
                size="sm"
                onClick={handleBulkAdvanceStage}
                disabled={isSubmitting}
                className="h-8 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1"
              >
                Advance Round <ArrowRight className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRejectConfirmState({ open: true, candidate: null, isBulk: true })}
                className="h-8 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-500/20"
              >
                Reject Selected
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => setIsMarkPlacedModalOpen(true)}
                className="h-8 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-sm"
              >
                <Award className="w-3.5 h-3.5" /> Roll Out Offers ({selectedCandidateIds.length})
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRejectConfirmState({ open: true, candidate: null, isBulk: true })}
                className="h-8 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-500/20"
              >
                Reject Selected
              </Button>
            </div>
          )}

          <Button
            size="sm"
            variant="ghost"
            onClick={() => setSelectedCandidateIds([])}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: BULK ATTENDANCE UPLOAD */}
      {/* ========================================================================= */}
      <Dialog open={isBulkAttendanceOpen} onOpenChange={setIsBulkAttendanceOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-6 rounded-3xl bg-card border-border shadow-2xl">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-primary/10 text-primary">
                <Upload className="w-5 h-5" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Bulk Upload Candidate Attendance
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Upload an attendance spreadsheet or paste roll numbers to mark candidate attendance in bulk.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-3 flex-1 overflow-y-auto text-xs">
            {/* Download Template Banner */}
            <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-primary" /> Download Sample Attendance Sheet
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Contains pre-filled headers: Roll Number, Status (PRESENT/ABSENT), Student Name.
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => downloadAttendanceExcelTemplate()}
                className="text-xs font-bold gap-1 border-primary/30 text-primary hover:bg-primary/10 shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> Download (.xlsx)
              </Button>
            </div>

            {/* Input Mode Selector */}
            <div className="flex items-center p-1 rounded-xl bg-muted border border-border">
              <button
                type="button"
                onClick={() => setAttendanceInputMode("FILE")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  attendanceInputMode === "FILE"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Upload Excel / CSV File
              </button>
              <button
                type="button"
                onClick={() => setAttendanceInputMode("PASTE")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  attendanceInputMode === "PASTE"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Paste Roll Numbers
              </button>
            </div>

            {attendanceInputMode === "FILE" ? (
              <div className="space-y-2">
                <div
                  onClick={() => attendanceFileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-primary/50 rounded-2xl p-6 text-center cursor-pointer transition-all bg-muted/20"
                >
                  <input
                    type="file"
                    ref={attendanceFileInputRef}
                    onChange={handleAttendanceFileChange}
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                  />
                  <div className="flex flex-col items-center gap-2">
                    <FileSpreadsheet className="w-8 h-8 text-primary/70" />
                    <span className="font-bold text-xs text-foreground">
                      Click to choose or drag & drop attendance file (.xlsx, .csv)
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Columns: Roll Number (required), Status (optional: PRESENT / ABSENT)
                    </span>
                  </div>
                </div>

                {parsedAttendanceList.length > 0 && (
                  <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-xs text-primary font-semibold flex items-center justify-between">
                    <span>Parsed {parsedAttendanceList.length} candidate rows ready to process.</span>
                    <button
                      onClick={() => setParsedAttendanceList([])}
                      className="hover:underline text-[11px]"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">
                  Paste Candidate Roll Numbers:
                </label>
                <textarea
                  rows={5}
                  value={attendancePasteText}
                  onChange={(e) => setAttendancePasteText(e.target.value)}
                  placeholder={`CB.EN.U4CSE21088\nCB.EN.U4AIE21055\nCB.EN.U4ECE21032`}
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs font-mono"
                />
                <span className="text-[11px] text-muted-foreground">
                  Separate roll numbers with newlines, commas, or semicolons.
                </span>
              </div>
            )}

            {/* Attendance Mark Action */}
            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Mark Matching Candidates As:</label>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={attendanceActionType === "PRESENT" ? "default" : "outline"}
                  onClick={() => setAttendanceActionType("PRESENT")}
                  className={`flex-1 text-xs font-bold gap-1 ${
                    attendanceActionType === "PRESENT" ? "bg-primary text-primary-foreground" : ""
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> PRESENT / Verified
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={attendanceActionType === "ABSENT" ? "default" : "outline"}
                  onClick={() => setAttendanceActionType("ABSENT")}
                  className={`flex-1 text-xs font-bold gap-1 ${
                    attendanceActionType === "ABSENT" ? "bg-rose-600 text-white" : ""
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" /> ABSENT / Not Attended
                </Button>
              </div>
            </div>

            {/* Auto Unfreeze Checkbox */}
            <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-800 dark:text-cyan-200">
              <label className="flex items-start gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoUnfreezeAttendanceShortage}
                  onChange={(e) => setAutoUnfreezeAttendanceShortage(e.target.checked)}
                  className="w-4 h-4 rounded mt-0.5 border-cyan-500 text-cyan-600 focus:ring-cyan-500 accent-cyan-600 cursor-pointer"
                />
                <div className="space-y-0.5">
                  <span className="font-bold text-xs flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Auto-unfreeze students with attendance shortage
                  </span>
                  <p className="text-[11px] opacity-80 leading-relaxed">
                    If any present candidate was previously frozen due to an attendance shortage, automatically unfreeze their account and restore their drive visibility immediately.
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border mt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsBulkAttendanceOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleConfirmProcessAttendance}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing...
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" /> Confirm Attendance
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 2: BULK OFFER UPLOAD (.xlsx / .csv) */}
      {/* ========================================================================= */}
      <Dialog open={isBulkOfferUploadOpen} onOpenChange={setIsBulkOfferUploadOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-6 rounded-3xl bg-card border-border shadow-2xl">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-primary/10 text-primary">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Bulk Offer Letter & Selection Upload
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Upload an offline campus placement result sheet to automatically mark students as Selected/Placed.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-3 flex-1 overflow-y-auto text-xs">
            {/* Target Drive Selector */}
            <div className="space-y-1.5">
              <label className="font-bold text-foreground">Target Visiting Company:</label>
              <select
                value={offerTargetDriveId}
                onChange={(e) => handleOfferTargetDriveChange(e.target.value)}
                className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-bold"
              >
                {drives.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.companyName} — {d.roleTitle} (₹{d.ctcLpa} LPA)
                  </option>
                ))}
              </select>
            </div>

            {/* Template Download Banner */}
            <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <span className="font-bold text-foreground flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-primary" /> Download Offer Upload Template
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Columns: Roll Number (required), Offered CTC (LPA), Job Role, Student Name.
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const drive = drives.find((d) => d.id === offerTargetDriveId);
                  downloadOffersExcelTemplate(
                    drive?.companyName || "Visiting Company",
                    drive?.ctcLpa || offerDefaultCtc,
                    drive?.roleTitle || offerDefaultRole
                  );
                }}
                className="text-xs font-bold gap-1 border-primary/30 text-primary hover:bg-primary/10 shrink-0"
              >
                <Download className="w-3.5 h-3.5" /> Download (.xlsx)
              </Button>
            </div>

            {/* Default Package & Role Override */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-foreground">Default CTC (LPA):</label>
                <Input
                  type="number"
                  step="0.1"
                  value={offerDefaultCtc}
                  onChange={(e) => setOfferDefaultCtc(parseFloat(e.target.value) || 0)}
                  className="h-9 text-xs font-mono font-bold"
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-foreground">Default Job Role:</label>
                <Input
                  value={offerDefaultRole}
                  onChange={(e) => setOfferDefaultRole(e.target.value)}
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Input Mode Selector */}
            <div className="flex items-center p-1 rounded-xl bg-muted border border-border">
              <button
                type="button"
                onClick={() => setOfferInputMode("FILE")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  offerInputMode === "FILE"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Upload Excel / CSV File
              </button>
              <button
                type="button"
                onClick={() => setOfferInputMode("PASTE")}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  offerInputMode === "PASTE"
                    ? "bg-background text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Paste Roll Numbers & CTC
              </button>
            </div>

            {offerInputMode === "FILE" ? (
              <div className="space-y-2">
                <div
                  onClick={() => offerFileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-primary/50 rounded-2xl p-6 text-center cursor-pointer transition-all bg-muted/20"
                >
                  <input
                    type="file"
                    ref={offerFileInputRef}
                    onChange={handleOfferFileChange}
                    accept=".xlsx,.xls,.csv"
                    className="hidden"
                  />
                  <div className="flex flex-col items-center gap-2">
                    <FileSpreadsheet className="w-8 h-8 text-primary/70" />
                    <span className="font-bold text-xs text-foreground">
                      Click to choose or drag & drop offer spreadsheet (.xlsx, .csv)
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Auto-extracts Roll Number, Offered CTC, and Role Title
                    </span>
                  </div>
                </div>

                {parsedOffersList.length > 0 && (
                  <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-xs text-primary font-semibold flex items-center justify-between">
                    <span>Parsed {parsedOffersList.length} candidate offer records ready to roll out.</span>
                    <button onClick={() => setParsedOffersList([])} className="hover:underline text-[11px]">
                      Clear
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <label className="font-bold text-foreground">
                  Paste Roll Numbers with Optional CTC:
                </label>
                <textarea
                  rows={5}
                  value={offerPasteText}
                  onChange={(e) => setOfferPasteText(e.target.value)}
                  placeholder={`CB.EN.U4CSE21088, 24.0, Software Development Engineer\nCB.EN.U4AIE21055, 24.0\nCB.EN.U4ECE21032`}
                  className="w-full rounded-xl border border-input bg-background p-3 text-xs font-mono"
                />
                <span className="text-[11px] text-muted-foreground">
                  Format: Roll Number, CTC (optional), Role (optional)
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border mt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsBulkOfferUploadOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleConfirmBulkOffers}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Rolling Out...
                </>
              ) : (
                <>
                  <Award className="w-3.5 h-3.5" /> Roll Out Offers
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* MODAL 3: MARK SELECTED AS PLACED (Manual Selection) */}
      {/* ========================================================================= */}
      <Dialog open={isMarkPlacedModalOpen} onOpenChange={setIsMarkPlacedModalOpen}>
        <DialogContent className="max-w-md p-6 rounded-3xl bg-card border-border shadow-2xl">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-primary/10 text-primary">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <DialogTitle className="text-base font-bold text-foreground">
                  Mark Selected Candidates as Placed
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  Roll out official job offer selections for {selectedCandidateIds.length} candidate(s).
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 pt-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 space-y-1">
              <span className="text-[11px] text-muted-foreground font-semibold block">Company:</span>
              <span className="text-sm font-bold text-foreground block">
                {activeCompany?.companyName || "Visiting Company"}
              </span>
            </div>

            <div className="space-y-1">
              <label className="font-bold text-foreground">Offered CTC Package (LPA):</label>
              <Input
                type="number"
                step="0.1"
                value={manualOfferCtc}
                onChange={(e) => setManualOfferCtc(parseFloat(e.target.value) || 0)}
                className="h-9 text-xs font-mono font-bold"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-foreground">Job Role Title:</label>
              <Input
                value={manualOfferRole}
                onChange={(e) => setManualOfferRole(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="p-3 rounded-xl bg-muted text-[11px] text-muted-foreground leading-relaxed">
              This will update each candidate's application status to <strong>SELECTED</strong>, mark their student profile as <strong>Placed</strong> in PostgreSQL, and send a celebratory in-app notification & congratulations email.
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border mt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsMarkPlacedModalOpen(false)}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={isSubmitting}
              onClick={handleConfirmMarkSelectedPlaced}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Confirming...
                </>
              ) : (
                <>
                  <Award className="w-3.5 h-3.5" /> Confirm Selection ({selectedCandidateIds.length})
                </>
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* REJECT CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      <ConfirmDialog
        open={rejectConfirmState.open}
        onOpenChange={(open) => setRejectConfirmState((prev) => ({ ...prev, open }))}
        title={rejectConfirmState.isBulk ? "Reject Selected Candidates" : "Mark Candidate as Rejected"}
        itemName={rejectConfirmState.candidate?.studentName || `${selectedCandidateIds.length} selected candidates`}
        description={
          rejectConfirmState.isBulk
            ? `Are you sure you want to mark all ${selectedCandidateIds.length} selected candidates as REJECTED? They will be eliminated from further rounds.`
            : `Are you sure you want to mark ${rejectConfirmState.candidate?.studentName} (${rejectConfirmState.candidate?.rollNo}) as REJECTED for ${rejectConfirmState.candidate?.companyName}?`
        }
        confirmText="Confirm Rejection"
        destructive={true}
        onConfirm={() => {
          if (rejectConfirmState.isBulk) {
            handleBulkRejectCandidates();
          } else if (rejectConfirmState.candidate) {
            handleRejectCandidate(rejectConfirmState.candidate);
          }
        }}
      />
    </div>
  );
}
