"use client";

import React, { useState, useRef, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { StudentData } from "@/lib/mock-data";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Users,
  Search,
  Filter,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  XCircle,
  GraduationCap,
  Sparkles,
  ArrowUpDown,
  ExternalLink,
  FileUp,
  AlertCircle,
  Snowflake,
  ShieldAlert,
  ShieldCheck,
  Lock,
  Unlock,
  Info,
  X,
  CheckSquare,
  Square,
  Flame,
  Award,
  Mail,
  Loader2,
  Eye,
  Phone,
  Calendar,
  Building2,
  Briefcase,
  Layers,
  Cpu,
  FileText,
  Columns,
  Clock,
  ChevronDown,
  Edit3,
  Save,
  BookOpen,
} from "lucide-react";
import {
  exportStudentsToExcel,
  exportStudentsBranchWiseToExcel,
  downloadSampleExcelTemplate,
  parseExcelOrCsvFile,
  ParsedStudentInput,
} from "@/lib/excel";
import {
  BTECH_BRANCHES,
  MTECH_BRANCHES,
  matchesBranchFilter,
} from "@/lib/branches";
import { PlacementReportModal } from "@/components/placement-report-modal";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";

const PRESET_FREEZE_REASONS = [
  "Disciplinary Action by Placement Cell",
  "Attendance Shortage in Pre-Placement Training",
  "Placement Policy Violation (Unexcused Drive Absence)",
  "CGPA / Document Verification Pending",
  "Fee Clearance Pending",
  "Voluntary Freeze (Opted Out Temporarily)",
];

const AUTO_UNFREEZE_OPTIONS = [
  { label: "Manual Unfreeze only (No auto-unfreeze)", value: "NONE", hours: 0 },
  { label: "Auto-unfreeze after 24 Hours", value: "24h", hours: 24 },
  { label: "Auto-unfreeze after 48 Hours", value: "48h", hours: 48 },
  { label: "Auto-unfreeze after 3 Days", value: "3d", hours: 72 },
  { label: "Auto-unfreeze after 7 Days (1 Week)", value: "7d", hours: 168 },
  { label: "Auto-unfreeze after 14 Days (2 Weeks)", value: "14d", hours: 336 },
  { label: "Custom Date & Time...", value: "CUSTOM", hours: 0 },
];

function StudentsDirectoryContent() {
  const searchParams = useSearchParams();
  const action = searchParams.get("action");

  const {
    activeTenant,
    students,
    applications,
    bulkAddStudents,
    freezeStudent,
    bulkFreezeStudents,
    setSelectedStudentId,
    updateStudentProfile,
    refreshData,
  } = useAppState();

  const [isImportModalOpen, setIsImportModalOpen] = useState(action === "import");
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [placedFilter, setPlacedFilter] = useState("ALL");
  const [backlogFilter, setBacklogFilter] = useState("ALL");
  const [freezeFilter, setFreezeFilter] = useState("ALL"); // ALL, ACTIVE_ONLY, FROZEN_ONLY

  // PlaceFlow Specific Filter States
  const [careerPathFilter, setCareerPathFilter] = useState("ALL");
  const [cgpaFilter, setCgpaFilter] = useState("ALL");
  const [batchYearFilter, setBatchYearFilter] = useState("ALL");
  const [sortOption, setSortOption] = useState("rollNo_asc");
  const [searchField, setSearchField] = useState<"all" | "rollNo" | "name">("all");
  const [isColumnsModalOpen, setIsColumnsModalOpen] = useState(false);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Column Visibility matching PlaceFlow Table
  const [visibleCols, setVisibleCols] = useState({
    nameAndRoll: true,
    college: true,
    course: true,
    branch: true,
    certifications: true,
    cgpa: true,
    contactNumber: true,
    dateOfBirth: true,
    placementStatus: true,
  });

  // Student Info Modal state
  const [infoModalStudent, setInfoModalStudent] = useState<StudentData | null>(null);

  // Edit Student Modal state (Direct TPO Edit)
  const [editingStudent, setEditingStudent] = useState<StudentData | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    rollNo: "",
    phone: "",
    branch: "CSE",
    batch: new Date().getFullYear().toString(),
    gender: "Male",
    cgpa: "0.00",
    activeBacklogs: "0",
    historyOfBacklogs: "0",
    tenthPercentage: "",
    tenthSchool: "",
    tenthBoard: "",
    tenthPassingYear: "",
    twelfthPercentage: "",
    twelfthCollege: "",
    twelfthBoard: "",
    twelfthPassingYear: "",
    isPlaced: false,
    placedCompany: "",
    placedPackageLpa: "",
    skills: "",
    resumeUrl: "",
    resumeName: "",
    linkedInUrl: "",
    githubUrl: "",
    portfolioUrl: "",
  });
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [editFeedback, setEditFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Selection for bulk freeze / unfreeze
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);

  // Single Freeze Dialog state
  const [freezeTargetStudent, setFreezeTargetStudent] = useState<StudentData | null>(null);
  const [freezeReasonSelect, setFreezeReasonSelect] = useState(PRESET_FREEZE_REASONS[0]);
  const [customFreezeReason, setCustomFreezeReason] = useState("");
  const [autoUnfreezeOption, setAutoUnfreezeOption] = useState("NONE");
  const [customAutoUnfreezeDate, setCustomAutoUnfreezeDate] = useState("");
  const [isSubmittingFreeze, setIsSubmittingFreeze] = useState(false);

  // Bulk Freeze Dialog state
  const [isBulkFreezeDialogOpen, setIsBulkFreezeDialogOpen] = useState(false);
  const [bulkFreezeAction, setBulkFreezeAction] = useState<"FREEZE" | "UNFREEZE">("FREEZE");

  // Excel / CSV Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvText, setCsvText] = useState("");
  const [parsedPreview, setParsedPreview] = useState<ParsedStudentInput[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importSuccessMessage, setImportSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resendingStudentId, setResendingStudentId] = useState<string | null>(null);
  const [emailFeedback, setEmailFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Strictly isolate students to the active campus
  const campusStudents = students.filter(
    (s) => !activeTenant?.id || activeTenant.id === "default" || s.tenantId === activeTenant.id
  );

  // Filter students
  const filteredStudents = campusStudents
    .filter((student) => {
      let matchesSearch = true;
      if (searchTerm.trim() !== "") {
        const q = searchTerm.toLowerCase();
        if (searchField === "rollNo") {
          matchesSearch = student.rollNo.toLowerCase().includes(q);
        } else if (searchField === "name") {
          matchesSearch = student.name.toLowerCase().includes(q);
        } else {
          matchesSearch =
            student.name.toLowerCase().includes(q) ||
            student.rollNo.toLowerCase().includes(q) ||
            student.email.toLowerCase().includes(q) ||
            student.skills.some((s) => s.toLowerCase().includes(q));
        }
      }

      const matchesBranch = matchesBranchFilter(student.branch, selectedBranch);
      const matchesPlaced =
        placedFilter === "ALL" ||
        (placedFilter === "PLACED" && student.isPlaced) ||
        (placedFilter === "UNPLACED" && !student.isPlaced);
      const matchesBacklog =
        backlogFilter === "ALL" ||
        (backlogFilter === "ZERO" && student.activeBacklogs === 0) ||
        (backlogFilter === "HAS_BACKLOG" && student.activeBacklogs > 0);
      const matchesFreeze =
        freezeFilter === "ALL" ||
        (freezeFilter === "ACTIVE_ONLY" && !student.isFrozen) ||
        (freezeFilter === "FROZEN_ONLY" && student.isFrozen);

      const matchesCgpa =
        cgpaFilter === "ALL" ||
        (cgpaFilter === "9+" && student.cgpa >= 9.0) ||
        (cgpaFilter === "8+" && student.cgpa >= 8.0) ||
        (cgpaFilter === "7+" && student.cgpa >= 7.0) ||
        (cgpaFilter === "6+" && student.cgpa >= 6.0);

      const matchesBatch =
        batchYearFilter === "ALL" || student.batch.toString() === batchYearFilter;

      return (
        matchesSearch &&
        matchesBranch &&
        matchesPlaced &&
        matchesBacklog &&
        matchesFreeze &&
        matchesCgpa &&
        matchesBatch
      );
    })
    .sort((a, b) => {
      if (sortOption === "rollNo_asc") return a.rollNo.localeCompare(b.rollNo);
      if (sortOption === "rollNo_desc") return b.rollNo.localeCompare(a.rollNo);
      if (sortOption === "cgpa_desc") return b.cgpa - a.cgpa;
      if (sortOption === "name_asc") return a.name.localeCompare(b.name);
      return 0;
    });

  const totalStudentsCount = campusStudents.length;
  const placedStudentsCount = campusStudents.filter((s) => s.isPlaced).length;
  const unplacedStudentsCount = totalStudentsCount - placedStudentsCount;
  const frozenStudentsCount = campusStudents.filter((s) => s.isFrozen).length;

  const registeredBranches = activeTenant.branches || [];
  const otherCampusBranches = registeredBranches.filter(
    (b) => !BTECH_BRANCHES.some((x) => x.code === b) && !MTECH_BRANCHES.some((x) => x.code === b)
  );

  // Bulk Freeze Modes & Paste Support
  const [bulkFreezeTargetMode, setBulkFreezeTargetMode] = useState<"SELECTED" | "FILTERED" | "PASTE" | "ALL_FROZEN">("SELECTED");
  const [pastedRollsText, setPastedRollsText] = useState("");

  const { matchedStudents, unmatchedTokens } = useMemo(() => {
    if (!pastedRollsText.trim()) {
      return { matchedStudents: [] as StudentData[], unmatchedTokens: [] as string[] };
    }
    const rawTokens = pastedRollsText
      .split(/[\n,\t\s]+/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const uniqueTokens = Array.from(new Set(rawTokens));
    const matched: StudentData[] = [];
    const matchedTokenSet = new Set<string>();

    uniqueTokens.forEach((token) => {
      const lower = token.toLowerCase();
      const found = campusStudents.find(
        (s) =>
          s.rollNo.toLowerCase() === lower ||
          s.email.toLowerCase() === lower ||
          s.name.toLowerCase() === lower
      );
      if (found) {
        if (!matched.some((m) => m.id === found.id)) {
          matched.push(found);
        }
        matchedTokenSet.add(token);
      }
    });

    const unmatched = uniqueTokens.filter((t) => !matchedTokenSet.has(t));
    return { matchedStudents: matched, unmatchedTokens: unmatched };
  }, [pastedRollsText, campusStudents]);

  const targetStudentsToAct = useMemo(() => {
    switch (bulkFreezeTargetMode) {
      case "SELECTED":
        return campusStudents.filter((s) => selectedStudentIds.includes(s.id));
      case "FILTERED":
        return filteredStudents;
      case "PASTE":
        return matchedStudents;
      case "ALL_FROZEN":
        return campusStudents.filter((s) => s.isFrozen);
      default:
        return [];
    }
  }, [bulkFreezeTargetMode, selectedStudentIds, filteredStudents, matchedStudents, campusStudents]);

  const handleDownloadFiltered = async (format: "xlsx" | "csv" = "xlsx") => {
    setIsExporting(true);
    setIsExportMenuOpen(false);
    try {
      if (format === "csv") {
        window.location.href = `/api/students/export?tenantId=${activeTenant.id}&branch=${encodeURIComponent(selectedBranch)}&batch=${encodeURIComponent(batchYearFilter)}&status=${encodeURIComponent(placedFilter)}&cgpa=${encodeURIComponent(cgpaFilter !== "ALL" ? cgpaFilter.replace("+", "") : "")}&format=csv`;
        toast.success(`Exporting ${filteredStudents.length} candidates as CSV...`);
        return;
      }
      const branchTitle = selectedBranch !== "ALL" ? `${selectedBranch} Candidates` : "Filtered Students";
      const sanitizedBranch = selectedBranch !== "ALL" ? `_${selectedBranch.replace(/[^a-zA-Z0-9_-]/g, "_")}` : "";
      const dateStamp = new Date().toISOString().split("T")[0];
      await exportStudentsToExcel(
        filteredStudents,
        activeTenant.name,
        branchTitle,
        `${activeTenant.name.replace(/[^a-zA-Z0-9_-]/g, "_")}${sanitizedBranch}_Students_${dateStamp}.xlsx`
      );
      toast.success(`Successfully exported ${filteredStudents.length} student records!`);
    } catch (err: any) {
      console.error("Export error:", err);
      toast.error("Failed to export students: " + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadBranchWiseMultiSheet = async () => {
    setIsExporting(true);
    setIsExportMenuOpen(false);
    try {
      const cohort = selectedBranch === "ALL" ? campusStudents : filteredStudents;
      await exportStudentsBranchWiseToExcel(cohort, activeTenant.name);
      toast.success(`Exported branch-wise workbook across all branches!`);
    } catch (err: any) {
      console.error("Branch-wise export error:", err);
      toast.error("Failed to generate branch-wise workbook: " + err.message);
    } finally {
      setIsExporting(false);
    }
  };

  const handleDownloadMasterRoster = () => {
    setIsExportMenuOpen(false);
    window.location.href = `/api/students/export?tenantId=${activeTenant.id}&format=xlsx`;
    toast.success(`Downloading master university roster...`);
  };

  // Handle single student freeze submit
  const handleConfirmSingleFreeze = async () => {
    if (!freezeTargetStudent) return;
    setIsSubmittingFreeze(true);
    try {
      const reason = customFreezeReason.trim() || freezeReasonSelect;
      let targetAutoUnfreezeAt: string | null = null;
      if (autoUnfreezeOption === "CUSTOM" && customAutoUnfreezeDate) {
        targetAutoUnfreezeAt = new Date(customAutoUnfreezeDate).toISOString();
      } else if (autoUnfreezeOption !== "NONE") {
        const opt = AUTO_UNFREEZE_OPTIONS.find((o) => o.value === autoUnfreezeOption);
        if (opt && opt.hours > 0) {
          targetAutoUnfreezeAt = new Date(Date.now() + opt.hours * 3600 * 1000).toISOString();
        }
      }

      await freezeStudent(freezeTargetStudent.id, true, reason, targetAutoUnfreezeAt);
      toast.success(`Froze ${freezeTargetStudent.name}'s account.${targetAutoUnfreezeAt ? " Auto-unfreeze scheduled." : ""}`);
      setFreezeTargetStudent(null);
      setCustomFreezeReason("");
      setAutoUnfreezeOption("NONE");
      setCustomAutoUnfreezeDate("");
    } catch (e: any) {
      toast.error("Failed to freeze student: " + e.message);
    } finally {
      setIsSubmittingFreeze(false);
    }
  };

  // Handle resending welcome/login credentials email
  const handleResendCredentials = async (student: StudentData) => {
    setResendingStudentId(student.id);
    setEmailFeedback(null);
    try {
      const res = await fetch("/api/auth/resend-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: student.id }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailFeedback({ success: true, message: data.message });
        toast.success(`Credentials sent to ${student.email}`);
      } else {
        setEmailFeedback({ success: false, message: data.error || "Failed to deliver email." });
        toast.error(data.error || "Failed to deliver email.");
      }
    } catch (err: any) {
      setEmailFeedback({ success: false, message: err.message || "Network error." });
      toast.error(err.message || "Network error.");
    } finally {
      setResendingStudentId(null);
      setTimeout(() => setEmailFeedback(null), 6000);
    }
  };

  // Handle bulk resending welcome/login credentials to all selected students
  const [isBulkSendingCredentials, setIsBulkSendingCredentials] = useState(false);
  const [isBulkResendDialogOpen, setIsBulkResendDialogOpen] = useState(false);
  const [unfreezeTargetStudent, setUnfreezeTargetStudent] = useState<StudentData | null>(null);

  const handleBulkResendCredentials = async () => {
    if (selectedStudentIds.length === 0) return;
    setIsBulkSendingCredentials(true);
    setEmailFeedback(null);
    try {
      const res = await fetch("/api/auth/resend-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selectedStudentIds }),
      });
      const data = await res.json();
      if (data.success) {
        setEmailFeedback({ success: true, message: data.message });
        toast.success(`Dispatched credentials to ${selectedStudentIds.length} students.`);
        setSelectedStudentIds([]);
      } else {
        setEmailFeedback({ success: false, message: data.error || "Failed to deliver emails." });
        toast.error(data.error || "Failed to deliver emails.");
      }
    } catch (err: any) {
      setEmailFeedback({ success: false, message: err.message || "Network error." });
      toast.error(err.message || "Network error.");
    } finally {
      setIsBulkSendingCredentials(false);
      setIsBulkResendDialogOpen(false);
      setTimeout(() => setEmailFeedback(null), 8000);
    }
  };

  // Direct TPO Edit student handlers
  const handleOpenEditModal = (student: StudentData) => {
    setEditingStudent(student);
    setEditFeedback(null);
    setEditForm({
      name: student.name || "",
      email: student.email || "",
      rollNo: student.rollNo || "",
      phone: student.phone || "",
      branch: student.branch || "CSE",
      batch: student.batch ? student.batch.toString() : "2026",
      gender: student.gender || "Male",
      cgpa: student.cgpa !== undefined ? student.cgpa.toFixed(2) : "0.00",
      activeBacklogs: student.activeBacklogs !== undefined ? student.activeBacklogs.toString() : "0",
      historyOfBacklogs: student.historyOfBacklogs !== undefined ? student.historyOfBacklogs.toString() : "0",
      tenthPercentage:
        student.tenthPercentage !== null && student.tenthPercentage !== undefined
          ? student.tenthPercentage.toString()
          : "",
      tenthSchool: student.tenthSchool || "",
      tenthBoard: student.tenthBoard || "",
      tenthPassingYear: student.tenthPassingYear ? student.tenthPassingYear.toString() : "",
      twelfthPercentage:
        student.twelfthPercentage !== null && student.twelfthPercentage !== undefined
          ? student.twelfthPercentage.toString()
          : "",
      twelfthCollege: student.twelfthCollege || "",
      twelfthBoard: student.twelfthBoard || "",
      twelfthPassingYear: student.twelfthPassingYear ? student.twelfthPassingYear.toString() : "",
      isPlaced: Boolean(student.isPlaced),
      placedCompany: student.placedCompany || "",
      placedPackageLpa:
        student.placedPackageLpa !== null && student.placedPackageLpa !== undefined
          ? student.placedPackageLpa.toString()
          : "",
      skills: (student.skills || []).join(", "),
      resumeUrl: student.resumeUrl || "",
      resumeName: student.resumeName || "",
      linkedInUrl: student.linkedInUrl || "",
      githubUrl: student.githubUrl || "",
      portfolioUrl: student.portfolioUrl || "",
    });
  };

  const handleSaveStudentEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setEditFeedback(null);

    if (!editForm.name.trim()) {
      setEditFeedback({ type: "error", text: "Student full name is required." });
      return;
    }
    if (!editForm.email.trim()) {
      setEditFeedback({ type: "error", text: "Student email is required." });
      return;
    }
    if (!editForm.rollNo.trim()) {
      setEditFeedback({ type: "error", text: "Roll number is required." });
      return;
    }

    const parsedCgpa = parseFloat(editForm.cgpa);
    if (isNaN(parsedCgpa) || parsedCgpa < 0 || parsedCgpa > 10) {
      setEditFeedback({ type: "error", text: "CGPA must be a valid number between 0.00 and 10.00." });
      return;
    }

    if (editForm.tenthPercentage.trim() !== "") {
      const p10 = parseFloat(editForm.tenthPercentage);
      if (isNaN(p10) || p10 < 0 || p10 > 100) {
        setEditFeedback({ type: "error", text: "10th Percentage must be between 0.00% and 100.00%." });
        return;
      }
    }
    if (editForm.twelfthPercentage.trim() !== "") {
      const p12 = parseFloat(editForm.twelfthPercentage);
      if (isNaN(p12) || p12 < 0 || p12 > 100) {
        setEditFeedback({ type: "error", text: "12th Percentage must be between 0.00% and 100.00%." });
        return;
      }
    }

    setIsSavingEdit(true);
    try {
      await updateStudentProfile(editingStudent.id, {
        name: editForm.name.trim(),
        email: editForm.email.toLowerCase().trim(),
        rollNo: editForm.rollNo.trim(),
        phone: editForm.phone.trim() || null,
        branch: editForm.branch.trim(),
        batch: parseInt(editForm.batch, 10) || 2026,
        gender: editForm.gender,
        cgpa: parsedCgpa,
        activeBacklogs: parseInt(editForm.activeBacklogs, 10) || 0,
        historyOfBacklogs: parseInt(editForm.historyOfBacklogs, 10) || 0,
        tenthPercentage: editForm.tenthPercentage.trim() !== "" ? parseFloat(editForm.tenthPercentage) : null,
        tenthSchool: editForm.tenthSchool.trim() || null,
        tenthBoard: editForm.tenthBoard.trim() || null,
        tenthPassingYear: editForm.tenthPassingYear.trim() !== "" ? parseInt(editForm.tenthPassingYear, 10) : null,
        twelfthPercentage: editForm.twelfthPercentage.trim() !== "" ? parseFloat(editForm.twelfthPercentage) : null,
        twelfthCollege: editForm.twelfthCollege.trim() || null,
        twelfthBoard: editForm.twelfthBoard.trim() || null,
        twelfthPassingYear: editForm.twelfthPassingYear.trim() !== "" ? parseInt(editForm.twelfthPassingYear, 10) : null,
        isPlaced: editForm.isPlaced,
        placedCompany: editForm.isPlaced ? (editForm.placedCompany.trim() || null) : null,
        placedPackageLpa: editForm.isPlaced && editForm.placedPackageLpa.trim() !== "" ? parseFloat(editForm.placedPackageLpa) : null,
        skills: editForm.skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        resumeUrl: editForm.resumeUrl.trim() || null,
        resumeName: editForm.resumeName.trim() || null,
        linkedInUrl: editForm.linkedInUrl.trim() || null,
        githubUrl: editForm.githubUrl.trim() || null,
        portfolioUrl: editForm.portfolioUrl.trim() || null,
      });

      toast.success(`Successfully updated profile for ${editForm.name}`);
      setEditingStudent(null);
    } catch (err: any) {
      setEditFeedback({ type: "error", text: err.message || "Failed to save student details." });
      toast.error(err.message || "Failed to save student details.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Handle single student unfreeze
  const handleUnfreezeStudent = async (student: StudentData) => {
    try {
      await freezeStudent(student.id, false);
      toast.success(`Unfroze ${student.name}'s account.`);
    } catch (e: any) {
      toast.error("Failed to unfreeze student: " + e.message);
    } finally {
      setUnfreezeTargetStudent(null);
    }
  };

  // Handle bulk freeze / unfreeze submit
  const handleConfirmBulkFreezeAction = async () => {
    const targetIds = targetStudentsToAct.map((s) => s.id);
    if (targetIds.length === 0) {
      toast.error("No students selected or matched for this operation.");
      return;
    }
    setIsSubmittingFreeze(true);
    try {
      if (bulkFreezeAction === "FREEZE") {
        const reason = customFreezeReason.trim() || freezeReasonSelect;
        let targetAutoUnfreezeAt: string | null = null;
        if (autoUnfreezeOption === "CUSTOM" && customAutoUnfreezeDate) {
          targetAutoUnfreezeAt = new Date(customAutoUnfreezeDate).toISOString();
        } else if (autoUnfreezeOption !== "NONE") {
          const opt = AUTO_UNFREEZE_OPTIONS.find((o) => o.value === autoUnfreezeOption);
          if (opt && opt.hours > 0) {
            targetAutoUnfreezeAt = new Date(Date.now() + opt.hours * 3600 * 1000).toISOString();
          }
        }

        const res = await bulkFreezeStudents(targetIds, true, reason, targetAutoUnfreezeAt);
        if (res.success) {
          toast.success(`Froze ${targetIds.length} student account(s).${targetAutoUnfreezeAt ? " Auto-unfreeze scheduled." : ""}`);
        } else {
          toast.error(res.error || "Failed to bulk freeze accounts.");
        }
      } else {
        const res = await bulkFreezeStudents(targetIds, false);
        if (res.success) {
          toast.success(`Unfroze ${targetIds.length} student account(s). Placement drive access restored.`);
        } else {
          toast.error(res.error || "Failed to bulk unfreeze accounts.");
        }
      }
      setIsBulkFreezeDialogOpen(false);
      setSelectedStudentIds([]);
      setPastedRollsText("");
      setCustomFreezeReason("");
      setAutoUnfreezeOption("NONE");
      setCustomAutoUnfreezeDate("");
    } catch (e: any) {
      toast.error("Failed to bulk update freeze status: " + e.message);
    } finally {
      setIsSubmittingFreeze(false);
    }
  };

  // Checkbox toggle helpers
  const handleToggleSelectAll = () => {
    if (selectedStudentIds.length === filteredStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map((s) => s.id));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  // Handle direct file upload (.xlsx, .xls, .csv)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setErrorMessage(null);
    setFileName(file.name);

    try {
      const parsed = await parseExcelOrCsvFile(file);
      if (parsed.length === 0) {
        setErrorMessage("No valid student rows found. Ensure the file contains headers: Name, Email, RollNo, Branch, CGPA, Backlogs, Skills");
      } else {
        setParsedPreview(parsed);
      }
    } catch (err: any) {
      console.error("Error parsing file:", err);
      setErrorMessage("Could not parse file. Please verify it is a valid .xlsx or .csv spreadsheet.");
    } finally {
      setIsProcessingFile(false);
    }
  };

  // Handle pasted text (CSV)
  const handleCsvTextChange = (text: string) => {
    setCsvText(text);
    setFileName(null);
    setErrorMessage(null);

    const lines = text.trim().split("\n");
    if (lines.length <= 1) {
      setParsedPreview([]);
      return;
    }

    const parsed: ParsedStudentInput[] = lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim());
      return {
        name: values[0] || "Unknown",
        email: (values[1] || "").toLowerCase(),
        rollNo: (values[2] || "").toUpperCase(),
        branch: (values[3] || "CSE").toUpperCase(),
        cgpa: parseFloat(values[4]) || 0,
        activeBacklogs: parseInt(values[5]) || 0,
        skills: values[6] ? values[6].split(";").map((s) => s.trim()) : [],
      };
    }).filter((s) => s.email && s.email.includes("@"));

    setParsedPreview(parsed);
  };

  const handleBulkImportSubmit = async () => {
    if (parsedPreview.length === 0) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await bulkAddStudents(activeTenant.id, parsedPreview);
      if (result.success) {
        setImportSuccessMessage(
          `Successfully onboarded ${parsedPreview.length} students into ${activeTenant.name}! Default login passwords set to their respective email IDs.`
        );
        setTimeout(() => {
          setIsImportModalOpen(false);
          setImportSuccessMessage(null);
          setCsvText("");
          setFileName(null);
          setParsedPreview([]);
        }, 2000);
      } else {
        setErrorMessage(result.error || "Failed to onboard students.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred during onboarding.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* PlaceFlow Style Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground font-heading">Students</h1>
          <p className="text-sm font-semibold text-primary font-mono mt-1">
            {totalStudentsCount} Students Listed across cohorts
          </p>
        </div>

        {/* Search Bar + Columns + Export + Bulk Actions matching PlaceFlow Screenshot */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <select
              value={searchField}
              onChange={(e) => setSearchField(e.target.value as any)}
              className="bg-muted/40 text-xs font-semibold px-3 py-2 border-r border-border outline-hidden cursor-pointer"
            >
              <option value="all">Roll Number / All</option>
              <option value="rollNo">Roll Number</option>
              <option value="name">Name</option>
            </select>
            <input
              type="text"
              placeholder="Search here..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 text-xs bg-transparent outline-hidden w-36 sm:w-52"
            />
            <button className="bg-primary hover:bg-primary/90 text-primary-foreground p-2.5 transition-colors">
              <Search className="w-4 h-4" />
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsColumnsModalOpen(true)}
            className="text-xs rounded-xl border-border hover:bg-muted font-semibold"
          >
            <Columns className="w-3.5 h-3.5 mr-1" /> Columns
          </Button>

          {/* Export Dropdown Menu with Branch-Wise & Multi-Sheet Options */}
          <div className="relative">
            <Button
              variant="outline"
              size="sm"
              disabled={isExporting}
              onClick={() => setIsExportMenuOpen((prev) => !prev)}
              className="text-xs rounded-xl border-border hover:bg-muted font-semibold gap-1.5 shadow-2xs"
              title="Download Data / Branch-Wise Excel"
            >
              {isExporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
              ) : (
                <Download className="w-3.5 h-3.5 text-primary" />
              )}
              <span>Export</span>
              <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform ${isExportMenuOpen ? "rotate-180" : ""}`} />
            </Button>

            {isExportMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setIsExportMenuOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-72 rounded-2xl bg-card border border-border shadow-xl p-2 z-50 text-xs space-y-1 animate-in fade-in zoom-in-95 duration-100">
                  <div className="px-2 py-1 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                    Export Options ({filteredStudents.length} of {campusStudents.length})
                  </div>

                  {/* Option 1: Current Filtered View */}
                  <button
                    type="button"
                    onClick={() => handleDownloadFiltered("xlsx")}
                    className="w-full text-left p-2 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors flex items-start gap-2.5 group cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-foreground group-hover:text-primary">
                        {selectedBranch !== "ALL"
                          ? `Download ${selectedBranch} Students (.xlsx)`
                          : `Download Filtered Roster (.xlsx)`}
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Exports {filteredStudents.length} student records matching active filters
                      </div>
                    </div>
                  </button>

                  {/* Option 2: Branch-Wise Multi-Sheet Workbook */}
                  <button
                    type="button"
                    onClick={handleDownloadBranchWiseMultiSheet}
                    className="w-full text-left p-2 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors flex items-start gap-2.5 group cursor-pointer"
                  >
                    <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-foreground group-hover:text-primary">
                        Branch-Wise Workbook (.xlsx)
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Generates separate worksheet tab for each B.Tech &amp; M.Tech branch
                      </div>
                    </div>
                  </button>

                  {/* Option 3: Master Roster */}
                  <button
                    type="button"
                    onClick={handleDownloadMasterRoster}
                    className="w-full text-left p-2 rounded-xl hover:bg-muted transition-colors flex items-start gap-2.5 group cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-muted-foreground shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-foreground">
                        All Campus Students ({campusStudents.length})
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        Unfiltered university-wide student database (.xlsx)
                      </div>
                    </div>
                  </button>

                  {/* Option 4: CSV Export */}
                  <div className="pt-1 border-t border-border mt-1">
                    <button
                      type="button"
                      onClick={() => handleDownloadFiltered("csv")}
                      className="w-full text-left p-2 rounded-xl hover:bg-muted transition-colors flex items-center justify-between text-muted-foreground hover:text-foreground text-[11px] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <FileText className="w-3.5 h-3.5" /> Export Filtered as CSV
                      </span>
                      <span className="font-mono text-[10px]">.csv</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <Button
            variant="outline"
            onClick={() => {
              if (selectedStudentIds.length > 0) {
                setBulkFreezeTargetMode("SELECTED");
              } else if (filteredStudents.length < campusStudents.length && filteredStudents.length > 0) {
                setBulkFreezeTargetMode("FILTERED");
              } else if (frozenStudentsCount > 0) {
                setBulkFreezeTargetMode("ALL_FROZEN");
                setBulkFreezeAction("UNFREEZE");
              } else {
                setBulkFreezeTargetMode("PASTE");
                setBulkFreezeAction("FREEZE");
              }
              setIsBulkFreezeDialogOpen(true);
            }}
            className="gap-1.5 border-cyan-500/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10 text-xs font-semibold rounded-xl shadow-2xs cursor-pointer"
          >
            <Snowflake className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span>Bulk Freeze / Unfreeze</span>
          </Button>

          <Button
            onClick={() => setIsImportModalOpen(true)}
            className="gap-1.5 shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-xl cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Bulk Upload
          </Button>
        </div>
      </div>

      {/* PlaceFlow Filter Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <select
          value={sortOption}
          onChange={(e) => setSortOption(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-primary/40 bg-primary/10 text-primary font-mono font-bold outline-hidden shrink-0 cursor-pointer"
        >
          <option value="rollNo_asc">Roll Number (Asc)</option>
          <option value="rollNo_desc">Roll Number (Desc)</option>
          <option value="cgpa_desc">CGPA (High to Low)</option>
          <option value="name_asc">Name (A-Z)</option>
        </select>

        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Branch: All ({campusStudents.length})</option>
          <optgroup label="Degree Level Filters">
            <option value="DEGREE:BTECH">All B.Tech Programs</option>
            <option value="DEGREE:MTECH">All M.Tech Programs</option>
          </optgroup>
          <optgroup label="B.Tech Branches (Undergraduate)">
            {BTECH_BRANCHES.map((b) => (
              <option key={b.code} value={b.code}>
                {b.code} - {b.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="M.Tech Branches (Postgraduate)">
            {MTECH_BRANCHES.map((b) => (
              <option key={b.code} value={b.code}>
                {b.code} - {b.name}
              </option>
            ))}
          </optgroup>
          {otherCampusBranches.length > 0 && (
            <optgroup label="Campus Registered Branches">
              {otherCampusBranches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        {/* Quick Branch-Wise Download Pill when a branch or degree filter is active */}
        {selectedBranch !== "ALL" && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isExporting}
            onClick={() => handleDownloadFiltered("xlsx")}
            className="h-7 px-3 rounded-full text-xs font-semibold gap-1.5 text-primary border-primary/40 bg-primary/10 hover:bg-primary/20 shrink-0 shadow-2xs cursor-pointer"
            title={`Download ${selectedBranch} candidates`}
          >
            <Download className="w-3 h-3" />
            <span>Download {selectedBranch} ({filteredStudents.length})</span>
          </Button>
        )}

        <select
          value={cgpaFilter}
          onChange={(e) => setCgpaFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">CGPA: All</option>
          <option value="9+">CGPA &ge; 9.0</option>
          <option value="8+">CGPA &ge; 8.0</option>
          <option value="7+">CGPA &ge; 7.0</option>
          <option value="6+">CGPA &ge; 6.0</option>
        </select>

        <select
          value={batchYearFilter}
          onChange={(e) => setBatchYearFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Batch: All</option>
          <option value="2027">2027</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
        </select>

        <select
          value={careerPathFilter}
          onChange={(e) => setCareerPathFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Career Path: All</option>
          <option value="PLACEMENT">Placement (Industry)</option>
          <option value="HIGHER_STUDIES">Higher Studies (MS/PhD)</option>
          <option value="ENTREPRENEURSHIP">Entrepreneurship</option>
          <option value="GOVERNMENT">Civil Services / PSU</option>
        </select>

        <select
          value={placedFilter}
          onChange={(e) => setPlacedFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Status: All</option>
          <option value="PLACED">Placed</option>
          <option value="UNPLACED">Unplaced</option>
        </select>

        <select
          value={freezeFilter}
          onChange={(e) => setFreezeFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-cyan-500/30 bg-cyan-500/5 text-cyan-700 dark:text-cyan-300 font-semibold outline-hidden shrink-0 cursor-pointer"
        >
          <option value="ALL">Access: All</option>
          <option value="ACTIVE_ONLY">Active Accounts</option>
          <option value="FROZEN_ONLY">Frozen Only</option>
        </select>

        <button
          onClick={() => {
            setSelectedBranch("ALL");
            setCgpaFilter("ALL");
            setBatchYearFilter("ALL");
            setCareerPathFilter("ALL");
            setPlacedFilter("ALL");
            setFreezeFilter("ALL");
            setSearchTerm("");
          }}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground font-semibold flex items-center gap-1 shrink-0"
        >
          <Filter className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-xs border-border/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Total Cohort
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Users className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-foreground">{totalStudentsCount}</div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Enrolled students in directory</p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-border/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">
              Placed Students
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4 text-primary" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-primary font-mono">{placedStudentsCount}</div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {totalStudentsCount > 0 ? Math.round((placedStudentsCount / totalStudentsCount) * 100) : 0}% placement rate
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-xs border-border/80">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Available / In Process
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <Flame className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-black text-amber-600">{unplacedStudentsCount}</div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Actively seeking campus placements</p>
          </CardContent>
        </Card>

        <Card className={`shadow-xs border-border/80 ${frozenStudentsCount > 0 ? "border-cyan-500/40 bg-cyan-500/5" : ""}`}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
              <Snowflake className="w-3.5 h-3.5" /> Frozen Accounts
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/10 text-cyan-600 flex items-center justify-center font-bold">
              <Lock className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div className="text-2xl font-black text-cyan-600 dark:text-cyan-400">{frozenStudentsCount}</div>
              {frozenStudentsCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setBulkFreezeAction("UNFREEZE");
                    setBulkFreezeTargetMode("ALL_FROZEN");
                    setIsBulkFreezeDialogOpen(true);
                  }}
                  className="text-[11px] font-bold text-cyan-700 dark:text-cyan-300 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Unlock className="w-3 h-3" /> Unfreeze All
                </button>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">Drives hidden from student view</p>
          </CardContent>
        </Card>
      </div>

      {/* EXCEL / CSV IMPORT MODAL */}
      {isImportModalOpen && (
        <Card className="border-primary/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Bulk Student Onboarding (Excel / CSV Engine)</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/templates/download?type=students&format=xlsx"
                  download="PlaceFlow_Student_Upload_Template.xlsx"
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-primary/40 text-primary hover:bg-primary/10 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download Template (.xlsx)
                </a>
                <a
                  href="/api/templates/download?type=students&format=csv"
                  download="PlaceFlow_Student_Upload_Template.csv"
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-border bg-background hover:bg-muted transition-colors text-muted-foreground"
                >
                  <Download className="w-3.5 h-3.5" /> CSV Template
                </a>
              </div>
            </div>
            <CardDescription className="text-xs">
              Upload an Excel workbook (<code>.xlsx, .xls</code>) or CSV file with student records. Each student's initial password will automatically be set to their email ID.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {importSuccessMessage ? (
              <div className="p-6 rounded-2xl bg-primary/10 border border-primary/30 text-primary font-bold text-center flex items-center justify-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> {importSuccessMessage}
              </div>
            ) : (
              <>
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {errorMessage}
                  </div>
                )}

                {/* File Upload Zone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-primary rounded-xl p-6 text-center cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors space-y-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
                    <FileUp className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-semibold">
                    {fileName ? (
                      <span className="text-primary font-bold">Selected File: {fileName}</span>
                    ) : (
                      <span>Click to upload <strong>.xlsx</strong>, <strong>.xls</strong>, or <strong>.csv</strong> spreadsheet</span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Columns: Name, Email, RollNo, Branch, Batch, CGPA, ActiveBacklogs, Skills
                  </p>
                </div>

                {/* OR Paste raw text */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-muted-foreground">Or paste CSV data below:</div>
                  <textarea
                    rows={4}
                    placeholder={`Name,Email,RollNo,Branch,CGPA,ActiveBacklogs,Skills\nRohan Verma,rohan.cse25@${activeTenant.subdomain}.edu,CB.EN.U4CSE21099,CSE,8.5,0,React;Node.js;Python`}
                    value={csvText}
                    onChange={(e) => handleCsvTextChange(e.target.value)}
                    className="w-full font-mono text-xs p-3 rounded-lg border border-input bg-background shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>

                {/* Live Parsed Preview */}
                {parsedPreview.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      <span>Preview: {parsedPreview.length} Students Ready to Onboard</span>
                      <span className="text-primary font-semibold normal-case">✓ Columns Verified</span>
                    </div>
                    <div className="max-h-52 overflow-y-auto rounded-lg border border-border">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-muted text-muted-foreground font-semibold sticky top-0">
                          <tr>
                            <th className="p-2">Name</th>
                            <th className="p-2">Email</th>
                            <th className="p-2">Roll No</th>
                            <th className="p-2">Branch</th>
                            <th className="p-2">CGPA</th>
                            <th className="p-2">Backlogs</th>
                            <th className="p-2">Skills</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {parsedPreview.map((row, idx) => (
                            <tr key={idx} className="hover:bg-muted/30">
                              <td className="p-2 font-medium">{row.name}</td>
                              <td className="p-2 text-muted-foreground">{row.email}</td>
                              <td className="p-2 font-mono">{row.rollNo}</td>
                              <td className="p-2 font-bold">{row.branch}</td>
                              <td className="p-2 font-bold text-foreground">{row.cgpa}</td>
                              <td className="p-2">
                                {row.activeBacklogs === 0 ? (
                                  <span className="text-primary font-bold">0</span>
                                ) : (
                                  <span className="text-red-500 font-bold">{row.activeBacklogs}</span>
                                )}
                              </td>
                              <td className="p-2 text-[11px] text-muted-foreground truncate max-w-[150px]">
                                {Array.isArray(row.skills) ? row.skills.join(", ") : row.skills}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsImportModalOpen(false);
                      setFileName(null);
                      setParsedPreview([]);
                      setCsvText("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleBulkImportSubmit}
                    disabled={parsedPreview.length === 0 || isSubmitting || isProcessingFile}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                  >
                    {isSubmitting
                      ? "Onboarding..."
                      : `Import & Create ${parsedPreview.length} Student Accounts`}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Bulk Action Bar when items are selected */}
      {selectedStudentIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-primary/10 border border-primary/30 flex flex-col sm:flex-row items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <CheckSquare className="w-4 h-4 text-primary" />
            <span>
              <strong>{selectedStudentIds.length}</strong> student(s) selected
            </span>
            {filteredStudents.length > selectedStudentIds.length && (
              <button
                type="button"
                onClick={() => setSelectedStudentIds(filteredStudents.map((s) => s.id))}
                className="ml-2 text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                (Select all {filteredStudents.length} filtered)
              </button>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              size="sm"
              onClick={() => setIsBulkResendDialogOpen(true)}
              disabled={isBulkSendingCredentials}
              className="text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-xs cursor-pointer"
            >
              {isBulkSendingCredentials ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending Emails...
                </>
              ) : (
                <>
                  <Mail className="w-3.5 h-3.5" /> Email Credentials ({selectedStudentIds.length})
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setBulkFreezeAction("FREEZE");
                setBulkFreezeTargetMode("SELECTED");
                setIsBulkFreezeDialogOpen(true);
              }}
              className="text-xs gap-1.5 border-cyan-500/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10 font-bold cursor-pointer"
            >
              <Snowflake className="w-3.5 h-3.5" /> Freeze Selected ({selectedStudentIds.length})
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setBulkFreezeAction("UNFREEZE");
                setBulkFreezeTargetMode("SELECTED");
                setIsBulkFreezeDialogOpen(true);
              }}
              className="text-xs gap-1.5 border-primary/40 text-primary hover:bg-primary/10 font-bold cursor-pointer"
            >
              <Unlock className="w-3.5 h-3.5" /> Unfreeze Selected ({selectedStudentIds.length})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setSelectedStudentIds([])}
              className="text-xs h-8 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Deselect All
            </Button>
          </div>
        </div>
      )}

      {/* Email Feedback Banner */}
      {emailFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between gap-2 animate-in fade-in ${
            emailFeedback.success
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-red-500/10 border-red-500/30 text-red-600"
          }`}
        >
          <div className="flex items-center gap-2">
            {emailFeedback.success ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{emailFeedback.message}</span>
          </div>
          <button
            onClick={() => setEmailFeedback(null)}
            className="hover:opacity-80 p-1 rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Student Table */}
      <Card className="shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
              <tr>
                <th className="p-3.5 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredStudents.length > 0 && selectedStudentIds.length === filteredStudents.length}
                    onChange={handleToggleSelectAll}
                    className="rounded border-border cursor-pointer"
                  />
                </th>
                {visibleCols.nameAndRoll && <th className="p-3.5">Name & Roll No</th>}
                {visibleCols.college && <th className="p-3.5">College</th>}
                {visibleCols.course && <th className="p-3.5">Course</th>}
                {visibleCols.branch && <th className="p-3.5">Branch</th>}
                {visibleCols.certifications && <th className="p-3.5">Certifications</th>}
                {visibleCols.cgpa && <th className="p-3.5">CGPA</th>}
                {visibleCols.contactNumber && <th className="p-3.5">Contact Number</th>}
                {visibleCols.dateOfBirth && <th className="p-3.5">Date Of Birth</th>}
                {visibleCols.placementStatus && <th className="p-3.5">Placement Status</th>}
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-8 text-center text-muted-foreground text-sm">
                    No students match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => {
                  const isSelected = selectedStudentIds.includes(student.id);
                  return (
                    <tr
                      key={student.id}
                      className={`hover:bg-muted/30 transition-colors ${
                        student.isFrozen ? "bg-cyan-500/5" : ""
                      } ${isSelected ? "bg-primary/5" : ""}`}
                    >
                      <td className="p-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOne(student.id)}
                          className="rounded border-border cursor-pointer"
                        />
                      </td>

                      {/* Name & Roll No */}
                      {visibleCols.nameAndRoll && (
                        <td className="p-3.5">
                          <div
                            onClick={() => setInfoModalStudent(student)}
                            className="cursor-pointer group"
                            title="Click to view full student profile"
                          >
                            <div className="font-bold text-foreground group-hover:text-primary transition-colors text-sm">
                              {student.name}
                            </div>
                            <div className="text-[11px] text-muted-foreground font-mono mt-0.5">
                              {student.rollNo}
                            </div>
                          </div>
                        </td>
                      )}

                      {/* College */}
                      {visibleCols.college && (
                        <td className="p-3.5 text-muted-foreground font-medium">
                          {activeTenant.name}
                        </td>
                      )}

                      {/* Course */}
                      {visibleCols.course && (
                        <td className="p-3.5 text-foreground font-semibold">
                          B.Tech
                        </td>
                      )}

                      {/* Branch */}
                      {visibleCols.branch && (
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded font-bold bg-secondary text-secondary-foreground text-[11px]">
                            {student.branch}
                          </span>
                        </td>
                      )}

                      {/* Certifications */}
                      {visibleCols.certifications && (
                        <td className="p-3.5 text-muted-foreground">
                          {student.skills && student.skills.length > 0 ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-muted font-bold text-foreground">
                              {student.skills.length} Skills
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      )}

                      {/* CGPA */}
                      {visibleCols.cgpa && (
                        <td className="p-3.5">
                          <span className="font-extrabold text-foreground px-2 py-0.5 rounded bg-muted/60 text-xs">
                            {student.cgpa}
                          </span>
                        </td>
                      )}

                      {/* Contact Number / Email */}
                      {visibleCols.contactNumber && (
                        <td className="p-3.5 font-mono text-[11px] text-muted-foreground">
                          {student.email}
                        </td>
                      )}

                      {/* Date of Birth / Batch */}
                      {visibleCols.dateOfBirth && (
                        <td className="p-3.5 font-mono text-[11px] text-muted-foreground">
                          Class of {student.batch}
                        </td>
                      )}

                      {/* Placement Status */}
                      {visibleCols.placementStatus && (
                        <td className="p-3.5">
                          {student.isPlaced ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 font-mono">
                              <CheckCircle2 className="w-3 h-3" /> Placed ({student.placedPackageLpa || 8} LPA)
                            </span>
                          ) : student.isFrozen ? (
                            <div className="flex flex-col gap-1 items-start">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30">
                                <Snowflake className="w-3 h-3" /> Frozen
                              </span>
                              {student.autoUnfreezeAt && (
                                <span className="inline-flex items-center gap-1 text-[9px] font-mono text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20" title={`Auto unfreezes: ${new Date(student.autoUnfreezeAt).toLocaleString()}`}>
                                  <Clock className="w-2.5 h-2.5" /> {new Date(student.autoUnfreezeAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-muted text-muted-foreground">
                              Available
                            </span>
                          )}
                        </td>
                      )}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenEditModal(student)}
                            title={`Directly edit profile details for ${student.name}`}
                            className="h-7 text-[11px] px-2.5 gap-1 border-primary/40 text-primary hover:bg-primary/10 font-bold cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" /> Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setInfoModalStudent(student)}
                            title="View student personal info, academic scores & resume"
                            className="h-7 text-[11px] px-2.5 gap-1 border-border text-foreground hover:border-primary hover:text-primary font-bold"
                          >
                            <Eye className="w-3 h-3" /> View Info
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedStudentId(student.id);
                              window.location.href = "/student";
                            }}
                            title={`Open student portal view as ${student.name}`}
                            className="h-7 text-[11px] px-2.5 gap-1 border-primary/40 text-primary hover:bg-primary/10 font-bold"
                          >
                            <GraduationCap className="w-3 h-3" /> Portal
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleResendCredentials(student)}
                            disabled={resendingStudentId === student.id}
                            title="Resend welcome login credentials email to this student"
                            className="h-7 text-[11px] px-2.5 gap-1 border-primary/30 text-primary hover:bg-primary/10 font-semibold"
                          >
                            {resendingStudentId === student.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <Mail className="w-3 h-3" />
                            )}
                            Resend Email
                          </Button>
                          {student.isFrozen ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setUnfreezeTargetStudent(student)}
                              className="h-7 text-[11px] px-2.5 gap-1 border-primary/40 text-primary hover:bg-primary/10 font-bold"
                            >
                              <Unlock className="w-3 h-3" /> Unfreeze
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setFreezeTargetStudent(student)}
                              className="h-7 text-[11px] px-2.5 gap-1 border-cyan-500/40 text-cyan-700 dark:text-cyan-300 hover:bg-cyan-500/10 font-semibold"
                            >
                              <Snowflake className="w-3.5 h-3.5" /> Freeze Drives
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* SINGLE STUDENT FREEZE MODAL */}
      {freezeTargetStudent && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-cyan-500/40 shadow-2xl animate-in zoom-in-95 bg-card">
            <CardHeader className="bg-cyan-500/10 border-b border-border p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-cyan-500/20 text-cyan-600 flex items-center justify-center">
                    <Snowflake className="w-5 h-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">
                      Freeze Student Account
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      Target: <strong className="text-foreground">{freezeTargetStudent.name}</strong> ({freezeTargetStudent.rollNo})
                    </CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setFreezeTargetStudent(null)} className="h-8 w-8 p-0">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-800 dark:text-cyan-200 leading-relaxed">
                When frozen, <strong>all active and upcoming campus placement drives will be hidden</strong> from this student's portal, and they will not be able to submit new drive applications until unfrozen by the Placement Cell.
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Select Freeze Reason:</label>
                <select
                  value={freezeReasonSelect}
                  onChange={(e) => setFreezeReasonSelect(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs shadow-xs"
                >
                  {PRESET_FREEZE_REASONS.map((reason) => (
                    <option key={reason} value={reason}>{reason}</option>
                  ))}
                  <option value="CUSTOM">Custom Reason...</option>
                </select>
              </div>

              {(freezeReasonSelect === "CUSTOM" || customFreezeReason) && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Custom Reason / Notes:</label>
                  <Input
                    placeholder="Enter specific administrative reason..."
                    value={customFreezeReason}
                    onChange={(e) => setCustomFreezeReason(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>
              )}

              {/* Auto Unfreeze Schedule */}
              <div className="space-y-1.5 pt-1 border-t border-border/60">
                <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> Auto-Unfreeze Schedule:
                </label>
                <select
                  value={autoUnfreezeOption}
                  onChange={(e) => setAutoUnfreezeOption(e.target.value)}
                  className="w-full h-9 rounded-lg border border-input bg-background px-3 text-xs shadow-xs"
                >
                  {AUTO_UNFREEZE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
                <p className="text-[11px] text-muted-foreground">
                  The system will automatically restore drive access once this timer expires without requiring manual intervention.
                </p>
              </div>

              {autoUnfreezeOption === "CUSTOM" && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-foreground">Specify Auto-Unfreeze Date & Time:</label>
                  <Input
                    type="datetime-local"
                    value={customAutoUnfreezeDate}
                    onChange={(e) => setCustomAutoUnfreezeDate(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFreezeTargetStudent(null)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={isSubmittingFreeze}
                  onClick={handleConfirmSingleFreeze}
                  className="bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold gap-1.5 shadow-sm"
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  {isSubmittingFreeze ? "Freezing..." : "Confirm & Freeze Drives"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* BULK FREEZE / UNFREEZE DIALOG */}
      {isBulkFreezeDialogOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="w-full max-w-xl border-border shadow-2xl animate-in zoom-in-95 bg-card max-h-[90vh] flex flex-col overflow-hidden rounded-3xl">
            <CardHeader className="bg-primary/5 border-b border-border p-5 shrink-0">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    bulkFreezeAction === "FREEZE" ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400" : "bg-primary/10 text-primary"
                  }`}>
                    {bulkFreezeAction === "FREEZE" ? <Snowflake className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
                  </div>
                  <div>
                    <CardTitle className="text-base font-extrabold text-foreground">
                      Bulk Student Freeze &amp; Unfreeze Operations
                    </CardTitle>
                    <CardDescription className="text-xs text-muted-foreground">
                      Targeting <strong className="text-foreground font-mono">{targetStudentsToAct.length}</strong> student account(s) in active campus
                    </CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setIsBulkFreezeDialogOpen(false)} className="h-8 w-8 p-0 rounded-full">
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Action Segmented Toggle */}
              <div className="grid grid-cols-2 gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setBulkFreezeAction("FREEZE")}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    bulkFreezeAction === "FREEZE"
                      ? "bg-cyan-600 text-white shadow-xs"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Snowflake className="w-3.5 h-3.5" />
                  <span>Freeze Accounts (Hold)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBulkFreezeAction("UNFREEZE")}
                  className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    bulkFreezeAction === "UNFREEZE"
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5" />
                  <span>Unfreeze Accounts (Restore)</span>
                </button>
              </div>
            </CardHeader>

            <CardContent className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Target Selection Mode Tabs */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-foreground">Select Target Cohort:</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-muted/60 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setBulkFreezeTargetMode("SELECTED")}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all text-center truncate ${
                      bulkFreezeTargetMode === "SELECTED"
                        ? "bg-card text-foreground shadow-2xs font-extrabold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Checked ({selectedStudentIds.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setBulkFreezeTargetMode("FILTERED")}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all text-center truncate ${
                      bulkFreezeTargetMode === "FILTERED"
                        ? "bg-card text-foreground shadow-2xs font-extrabold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Filtered ({filteredStudents.length})
                  </button>

                  <button
                    type="button"
                    onClick={() => setBulkFreezeTargetMode("PASTE")}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all text-center truncate ${
                      bulkFreezeTargetMode === "PASTE"
                        ? "bg-card text-foreground shadow-2xs font-extrabold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Paste List
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setBulkFreezeTargetMode("ALL_FROZEN");
                      setBulkFreezeAction("UNFREEZE");
                    }}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition-all text-center truncate ${
                      bulkFreezeTargetMode === "ALL_FROZEN"
                        ? "bg-card text-foreground shadow-2xs font-extrabold"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All Frozen ({frozenStudentsCount})
                  </button>
                </div>
              </div>

              {/* Mode-Specific Context Info */}
              {bulkFreezeTargetMode === "SELECTED" && (
                <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground leading-relaxed flex items-center justify-between">
                  <span>Operating on <strong>{selectedStudentIds.length}</strong> student(s) currently checked in the table.</span>
                  {selectedStudentIds.length === 0 && (
                    <span className="text-amber-600 dark:text-amber-400 font-bold">No students checked</span>
                  )}
                </div>
              )}

              {bulkFreezeTargetMode === "FILTERED" && (
                <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs text-muted-foreground leading-relaxed">
                  Operating on all <strong>{filteredStudents.length}</strong> student(s) currently matching your active branch, batch, and academic filters.
                </div>
              )}

              {bulkFreezeTargetMode === "ALL_FROZEN" && (
                <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-800 dark:text-cyan-200 leading-relaxed">
                  Operating on all <strong>{frozenStudentsCount}</strong> student accounts currently frozen across this entire university campus.
                </div>
              )}

              {bulkFreezeTargetMode === "PASTE" && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-foreground">
                      Paste Roll Numbers or University Emails:
                    </label>
                    <span className="text-[11px] text-muted-foreground font-mono">
                      {matchedStudents.length} matched
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={pastedRollsText}
                    onChange={(e) => setPastedRollsText(e.target.value)}
                    placeholder="Paste roll numbers or emails separated by line, comma, or space (e.g. AA.SC.U4CSE23001, student@adithya.edu)..."
                    className="w-full text-xs font-mono p-3 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />

                  {/* Matched Chips Preview */}
                  {matchedStudents.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Ready to update {matchedStudents.length} student accounts:</span>
                      </div>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-1.5 rounded-lg bg-muted/30 border border-border">
                        {matchedStudents.slice(0, 15).map((s) => (
                          <span key={s.id} className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-card border border-border">
                            {s.rollNo} ({s.name})
                          </span>
                        ))}
                        {matchedStudents.length > 15 && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold text-muted-foreground">
                            +{matchedStudents.length - 15} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Unmatched Warning */}
                  {unmatchedTokens.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-700 dark:text-amber-300 space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{unmatchedTokens.length} roll number(s) not found in campus roster:</span>
                      </div>
                      <div className="text-[11px] font-mono break-all opacity-90">
                        {unmatchedTokens.slice(0, 8).join(", ")}
                        {unmatchedTokens.length > 8 && ` (+${unmatchedTokens.length - 8} more)`}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Action-Specific Options */}
              {bulkFreezeAction === "FREEZE" ? (
                <>
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-xs text-cyan-800 dark:text-cyan-200 leading-relaxed">
                    This will hide all campus placement drives from the <strong>{targetStudentsToAct.length}</strong> target student(s) and restrict new applications.
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-foreground">Official Freeze Reason:</label>
                    <select
                      value={freezeReasonSelect}
                      onChange={(e) => setFreezeReasonSelect(e.target.value)}
                      className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                    >
                      {PRESET_FREEZE_REASONS.map((reason) => (
                        <option key={reason} value={reason}>{reason}</option>
                      ))}
                      <option value="CUSTOM">Custom Reason...</option>
                    </select>
                  </div>

                  {(freezeReasonSelect === "CUSTOM" || customFreezeReason) && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Custom Reason / Notes:</label>
                      <Input
                        placeholder="Enter specific administrative reason..."
                        value={customFreezeReason}
                        onChange={(e) => setCustomFreezeReason(e.target.value)}
                        className="text-xs h-9 rounded-xl"
                      />
                    </div>
                  )}

                  {/* Auto Unfreeze Schedule */}
                  <div className="space-y-1.5 pt-1 border-t border-border/60">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" /> Auto-Unfreeze Schedule:
                    </label>
                    <select
                      value={autoUnfreezeOption}
                      onChange={(e) => setAutoUnfreezeOption(e.target.value)}
                      className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                    >
                      {AUTO_UNFREEZE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <p className="text-[11px] text-muted-foreground">
                      Automatically restores drive visibility for all affected students when the timer expires.
                    </p>
                  </div>

                  {autoUnfreezeOption === "CUSTOM" && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-foreground">Specify Auto-Unfreeze Date &amp; Time:</label>
                      <Input
                        type="datetime-local"
                        value={customAutoUnfreezeDate}
                        onChange={(e) => setCustomAutoUnfreezeDate(e.target.value)}
                        className="text-xs h-9 rounded-xl"
                      />
                    </div>
                  )}
                </>
              ) : (
                <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Restore Placement Drive Access</span>
                  </div>
                  <div>
                    This will unfreeze the accounts of all <strong>{targetStudentsToAct.length}</strong> target students, clear hold status, and immediately restore full drive eligibility and application rights.
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsBulkFreezeDialogOpen(false)}
                  className="text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={isSubmittingFreeze || targetStudentsToAct.length === 0}
                  onClick={handleConfirmBulkFreezeAction}
                  className={`text-xs font-bold gap-1.5 shadow-sm rounded-xl cursor-pointer ${
                    bulkFreezeAction === "FREEZE"
                      ? "bg-cyan-600 hover:bg-cyan-700 text-white"
                      : "bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                  }`}
                >
                  {isSubmittingFreeze ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Updating Accounts...</span>
                    </>
                  ) : bulkFreezeAction === "FREEZE" ? (
                    <>
                      <Snowflake className="w-3.5 h-3.5" />
                      <span>Freeze {targetStudentsToAct.length} Students</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5" />
                      <span>Unfreeze {targetStudentsToAct.length} Students</span>
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Student Comprehensive Info Inspector Modal */}
      {infoModalStudent && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border-primary/30 bg-card">
            {/* Modal Header */}
            <CardHeader className="bg-primary/5 border-b border-border/80 p-5 shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-lg shrink-0 shadow-sm ${
                    infoModalStudent.isFrozen
                      ? "bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30"
                      : "bg-primary text-primary-foreground"
                  }`}>
                    {infoModalStudent.name.charAt(0)}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <CardTitle className="text-lg font-bold text-foreground">
                        {infoModalStudent.name}
                      </CardTitle>
                      {infoModalStudent.isPlaced ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 flex items-center gap-1 font-mono">
                          <CheckCircle2 className="w-3 h-3" /> Placed: {infoModalStudent.placedCompany}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-secondary-foreground border border-border">
                          Seeking Placement
                        </span>
                      )}
                      {infoModalStudent.isFrozen && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                          <Snowflake className="w-3 h-3 animate-pulse" /> Drives Frozen
                        </span>
                      )}
                    </div>
                    <CardDescription className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>Roll No: <strong className="font-mono text-foreground">{infoModalStudent.rollNo}</strong></span>
                      <span>•</span>
                      <span>Branch: <strong className="text-foreground">{infoModalStudent.branch}</strong></span>
                      <span>•</span>
                      <span>Class of <strong className="text-foreground">{infoModalStudent.batch || new Date().getFullYear()}</strong></span>
                    </CardDescription>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setInfoModalStudent(null)}
                  className="h-8 w-8 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>

            {/* Modal Body */}
            <CardContent className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {/* Frozen Status Banner */}
              {infoModalStudent.isFrozen && (
                <div className="p-3.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-800 dark:text-cyan-200 space-y-1">
                  <div className="flex items-center gap-1.5 font-bold text-xs">
                    <Snowflake className="w-4 h-4 text-cyan-600 dark:text-cyan-400" /> Account Frozen by Placement Cell
                  </div>
                  <div className="text-[11px]">
                    Reason: <strong>{infoModalStudent.frozenReason || "Administrative Placement Policy Action"}</strong>
                  </div>
                  {infoModalStudent.autoUnfreezeAt && (
                    <div className="text-[11px] font-mono flex items-center gap-1 text-cyan-700 dark:text-cyan-300 pt-0.5">
                      <Clock className="w-3.5 h-3.5" /> Auto-unfreezes on: {new Date(infoModalStudent.autoUnfreezeAt).toLocaleString()}
                    </div>
                  )}
                </div>
              )}

              {/* Academic Metrics Grid */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-primary" /> Academic Scorecard
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 rounded-xl bg-muted/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block font-medium">Cumulative CGPA</span>
                    <span className="text-base font-black text-foreground">{infoModalStudent.cgpa || 0.0}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block font-medium">Active Backlogs</span>
                    <span className={`text-base font-black ${infoModalStudent.activeBacklogs === 0 ? "text-primary" : "text-rose-600"}`}>
                      {infoModalStudent.activeBacklogs || 0}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block font-medium">10th Score (%)</span>
                    <span className="text-base font-black text-foreground">
                      {infoModalStudent.tenthPercentage ? `${infoModalStudent.tenthPercentage}%` : "—"}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/40 border border-border">
                    <span className="text-[10px] text-muted-foreground block font-medium">12th / Diploma (%)</span>
                    <span className="text-base font-black text-foreground">
                      {infoModalStudent.twelfthPercentage ? `${infoModalStudent.twelfthPercentage}%` : "—"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Personal & Contact Details */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-primary" /> Contact &amp; Personal Info
                </div>
                <div className="p-3.5 rounded-xl bg-card border border-border grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] text-muted-foreground block font-medium">Official Email Address</span>
                    <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
                      <Mail className="w-3 h-3 text-muted-foreground" /> {infoModalStudent.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block font-medium">Contact Phone</span>
                    <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-muted-foreground" /> {infoModalStudent.phone || "Not Specified"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block font-medium">Gender</span>
                    <span className="font-semibold text-foreground mt-0.5 block">
                      {infoModalStudent.gender || "Not Specified"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block font-medium">Date of Birth</span>
                    <span className="font-semibold text-foreground flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3 text-muted-foreground" />
                      {infoModalStudent.dob ? new Date(infoModalStudent.dob).toLocaleDateString() : "Not Specified"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Skills & Resume */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Skills */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-primary" /> Verified Skills ({infoModalStudent.skills?.length || 0})
                  </div>
                  <div className="p-3.5 rounded-xl bg-card border border-border min-h-[90px] flex flex-wrap gap-1.5 items-start">
                    {infoModalStudent.skills && infoModalStudent.skills.length > 0 ? (
                      infoModalStudent.skills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground text-[11px] font-semibold border border-border"
                        >
                          {skill}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted-foreground italic text-xs">No technical skills added yet.</span>
                    )}
                  </div>
                </div>

                {/* Resume Attachment */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-amber-500" /> Resume Document
                  </div>
                  <div className="p-3.5 rounded-xl bg-card border border-border min-h-[90px] flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <span className="font-semibold text-foreground truncate block">
                          {infoModalStudent.resumeName || "Verified_Resume.pdf"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">PDF Document</span>
                      </div>
                    </div>
                    {infoModalStudent.resumeUrl ? (
                      <a
                        href={infoModalStudent.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1 text-[11px] font-bold text-primary hover:underline bg-primary/10 h-7 px-3 rounded-lg border border-primary/20 transition-colors mt-2 font-mono"
                      >
                        <Download className="w-3 h-3" /> View / Download Resume
                      </a>
                    ) : (
                      <span className="text-[10px] text-muted-foreground italic mt-2">
                        No uploaded PDF resume attached.
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Recruitment & Drive Applications History */}
              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-primary" /> Drive Applications History
                </div>
                {(() => {
                  const studentApps = applications.filter((a) => a.studentId === infoModalStudent.id);
                  if (studentApps.length === 0) {
                    return (
                      <div className="p-4 rounded-xl bg-muted/30 border border-border text-center text-muted-foreground text-xs italic">
                        Student has not applied to any campus placement drives yet.
                      </div>
                    );
                  }
                  return (
                    <div className="rounded-xl border border-border overflow-hidden">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-muted text-muted-foreground font-semibold">
                          <tr>
                            <th className="p-2.5">Company &amp; Role</th>
                            <th className="p-2.5">Round</th>
                            <th className="p-2.5">Status</th>
                            <th className="p-2.5 text-right">Offer Letter</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {studentApps.map((app) => (
                            <tr key={app.id} className="hover:bg-muted/20">
                              <td className="p-2.5 font-medium">
                                <span className="font-bold text-foreground">{app.drive?.companyName || "Placement Drive"}</span>
                                <span className="text-muted-foreground block text-[10px]">{app.drive?.roleTitle || "Campus Role"}</span>
                              </td>
                              <td className="p-2.5 font-semibold">Round {app.currentRound || 1}</td>
                              <td className="p-2.5">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  app.status === "SELECTED"
                                    ? "bg-primary/10 text-primary border border-primary/20 font-mono"
                                    : app.status === "REJECTED"
                                    ? "bg-rose-500/15 text-rose-600 border border-rose-500/30"
                                    : app.status === "IN_PROGRESS" || app.status === "SHORTLISTED"
                                    ? "bg-amber-500/15 text-amber-600 border border-amber-500/30"
                                    : "bg-secondary text-secondary-foreground"
                                }`}>
                                  {app.status}
                                </span>
                              </td>
                              <td className="p-2.5 text-right">
                                {app.offerLetterUrl ? (
                                  <a
                                    href={app.offerLetterUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-primary hover:underline bg-primary/10 px-2 py-0.5 rounded border border-primary/20 font-mono"
                                  >
                                    <Download className="w-2.5 h-2.5" /> Offer Letter
                                  </a>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            </CardContent>

            {/* Modal Footer with Actions */}
            <div className="p-4 border-t border-border bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedStudentId(infoModalStudent.id);
                    window.location.href = "/student";
                  }}
                  className="h-8 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs"
                >
                  <GraduationCap className="w-3.5 h-3.5" /> Open Student Portal View
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const target = infoModalStudent;
                    setInfoModalStudent(null);
                    handleOpenEditModal(target);
                  }}
                  className="h-8 text-xs font-semibold gap-1.5 border-primary/40 text-primary hover:bg-primary/10"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Details
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleResendCredentials(infoModalStudent)}
                  disabled={resendingStudentId === infoModalStudent.id}
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-primary" /> Resend Credentials Email
                </Button>
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setInfoModalStudent(null)}
                className="h-8 text-xs font-semibold"
              >
                Close Info
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Placement Report Download Modal */}
      <PlacementReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        currentTenantId={activeTenant.id}
        branches={activeTenant.branches || ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"]}
        userRole="COLLEGE_ADMIN"
      />

      {/* PlaceFlow Columns Chooser Modal */}
      <Dialog open={isColumnsModalOpen} onOpenChange={setIsColumnsModalOpen}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Columns className="w-4 h-4 text-primary" /> Customize Columns
            </DialogTitle>
            <DialogDescription className="text-xs">
              Toggle which fields to display in the student table.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2.5 py-2 text-xs">
            {[
              { key: "nameAndRoll", label: "Name & Roll No" },
              { key: "college", label: "College" },
              { key: "course", label: "Course" },
              { key: "branch", label: "Branch" },
              { key: "certifications", label: "Certifications" },
              { key: "cgpa", label: "CGPA" },
              { key: "contactNumber", label: "Contact Number" },
              { key: "dateOfBirth", label: "Date of Birth / Batch" },
              { key: "placementStatus", label: "Placement Status" },
            ].map((col) => (
              <label
                key={col.key}
                className="flex items-center justify-between p-2 rounded-xl hover:bg-muted/50 cursor-pointer transition-colors"
              >
                <span className="font-semibold text-foreground">{col.label}</span>
                <input
                  type="checkbox"
                  checked={(visibleCols as any)[col.key]}
                  onChange={(e) =>
                    setVisibleCols({
                      ...visibleCols,
                      [col.key]: e.target.checked,
                    })
                  }
                  className="rounded border-border accent-primary cursor-pointer w-4 h-4"
                />
              </label>
            ))}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                setVisibleCols({
                  nameAndRoll: true,
                  college: true,
                  course: true,
                  branch: true,
                  certifications: true,
                  cgpa: true,
                  contactNumber: true,
                  dateOfBirth: true,
                  placementStatus: true,
                })
              }
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Reset All
            </Button>
            <Button
              size="sm"
              onClick={() => setIsColumnsModalOpen(false)}
              className="rounded-xl text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Unfreeze Confirmation Modal */}
      <ConfirmDialog
        open={!!unfreezeTargetStudent}
        onOpenChange={(open) => !open && setUnfreezeTargetStudent(null)}
        title="Unfreeze Placement Account"
        itemName={unfreezeTargetStudent?.name}
        description={`Unfreeze ${unfreezeTargetStudent?.name}'s placement portal account? Campus placement drives will become immediately visible to this student again.`}
        confirmText="Unfreeze Account"
        destructive={false}
        onConfirm={() => {
          if (unfreezeTargetStudent) {
            handleUnfreezeStudent(unfreezeTargetStudent);
          }
        }}
      />

      {/* Bulk Resend Credentials Confirmation Modal */}
      <ConfirmDialog
        open={isBulkResendDialogOpen}
        onOpenChange={setIsBulkResendDialogOpen}
        title="Email Login Credentials"
        itemName={`${selectedStudentIds.length} Student Accounts`}
        description={`Generate and email fresh login credentials and instructions to ${selectedStudentIds.length} selected student(s)? Each student will receive their official login email.`}
        confirmText="Send Credentials"
        destructive={false}
        isLoading={isBulkSendingCredentials}
        onConfirm={handleBulkResendCredentials}
      />

      {/* DIRECT STUDENT EDIT MODAL (TPO / ADMIN) */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="w-full max-w-3xl border-border shadow-2xl animate-in zoom-in-95 bg-card max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <CardHeader className="p-5 border-b border-border bg-muted/30 shrink-0 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                    <Edit3 className="w-4 h-4" />
                  </div>
                  <span>Edit Student Record</span>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground font-semibold">
                    {editingStudent.rollNo}
                  </span>
                </CardTitle>
                <CardDescription className="text-xs mt-1">
                  Direct TPO editing for {editingStudent.name} ({editingStudent.email}). All modifications are persisted directly to PostgreSQL.
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setEditingStudent(null)}
                className="h-8 w-8 p-0"
              >
                <X className="w-4 h-4" />
              </Button>
            </CardHeader>

            {/* Modal Scrollable Form */}
            <form onSubmit={handleSaveStudentEdit} className="flex-1 flex flex-col overflow-hidden">
              <CardContent className="p-5 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs">
                {/* Feedback Banner */}
                {editFeedback && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                      editFeedback.type === "success"
                        ? "bg-primary/10 border-primary/20 text-primary font-medium"
                        : "bg-destructive/10 border-destructive/20 text-destructive font-medium"
                    }`}
                  >
                    {editFeedback.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{editFeedback.text}</span>
                  </div>
                )}

                {/* 1. Basic & Contact Details */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                    <Users className="w-3.5 h-3.5 text-primary" /> Personal &amp; Contact Details
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        Full Name <span className="text-destructive">*</span>
                      </label>
                      <Input
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        required
                        className="h-8 text-xs font-medium"
                        placeholder="e.g. John Doe"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        University Email <span className="text-destructive">*</span>
                      </label>
                      <Input
                        type="email"
                        value={editForm.email}
                        onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                        required
                        className="h-8 text-xs font-medium"
                        placeholder="student@college.edu"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        Roll Number / ID <span className="text-destructive">*</span>
                      </label>
                      <Input
                        value={editForm.rollNo}
                        onChange={(e) => setEditForm({ ...editForm, rollNo: e.target.value })}
                        required
                        className="h-8 text-xs font-mono font-medium"
                        placeholder="e.g. 21BCE1001"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">Mobile Phone</label>
                      <Input
                        value={editForm.phone}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        className="h-8 text-xs font-mono"
                        placeholder="+91 9876543210"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">Gender</label>
                      <select
                        value={editForm.gender}
                        onChange={(e) => setEditForm({ ...editForm, gender: e.target.value })}
                        className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                        <option value="Any">Prefer Not to Say</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* 2. College Academics & Degree */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                    <GraduationCap className="w-3.5 h-3.5 text-primary" /> Engineering Degree &amp; Scores
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div className="space-y-1 sm:col-span-2">
                      <label className="text-[11px] font-semibold text-foreground flex items-center justify-between">
                        <span>Branch / Specialization</span>
                        <span className="text-[10px] text-muted-foreground font-normal">All B.Tech &amp; M.Tech Programs</span>
                      </label>
                      <select
                        value={editForm.branch}
                        onChange={(e) => setEditForm({ ...editForm, branch: e.target.value })}
                        className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                      >
                        <optgroup label="B.Tech Branches (Undergraduate)">
                          {BTECH_BRANCHES.map((b) => (
                            <option key={b.code} value={b.code}>
                              {b.code} — {b.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="M.Tech Branches (Postgraduate)">
                          {MTECH_BRANCHES.map((b) => (
                            <option key={b.code} value={b.code}>
                              {b.code} — {b.name}
                            </option>
                          ))}
                        </optgroup>
                        {editForm.branch &&
                          !BTECH_BRANCHES.some((b) => b.code === editForm.branch) &&
                          !MTECH_BRANCHES.some((b) => b.code === editForm.branch) && (
                            <optgroup label="Other / Custom Branch">
                              <option value={editForm.branch}>{editForm.branch}</option>
                            </optgroup>
                          )}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">Graduation Batch Year</label>
                      <select
                        value={editForm.batch}
                        onChange={(e) => setEditForm({ ...editForm, batch: e.target.value })}
                        className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                      >
                        {[2023, 2024, 2025, 2026, 2027, 2028, 2029].map((yr) => (
                          <option key={yr} value={yr}>
                            Class of {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground flex items-center justify-between">
                        <span>Cumulative CGPA</span>
                        <span className="text-[10px] text-primary font-bold">TPO Override</span>
                      </label>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        max="10"
                        value={editForm.cgpa}
                        onChange={(e) => setEditForm({ ...editForm, cgpa: e.target.value })}
                        className="h-8 text-xs font-mono font-bold"
                        placeholder="8.50"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">Active Backlogs</label>
                      <Input
                        type="number"
                        min="0"
                        value={editForm.activeBacklogs}
                        onChange={(e) => setEditForm({ ...editForm, activeBacklogs: e.target.value })}
                        className="h-8 text-xs font-mono"
                        placeholder="0"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">History of Backlogs</label>
                      <Input
                        type="number"
                        min="0"
                        value={editForm.historyOfBacklogs}
                        onChange={(e) => setEditForm({ ...editForm, historyOfBacklogs: e.target.value })}
                        className="h-8 text-xs font-mono"
                        placeholder="0"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Pre-University (10th & 12th) Details */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-primary" /> Pre-University &amp; Schooling Scores
                  </div>
                  {/* 10th Standard */}
                  <div className="p-3 rounded-xl bg-muted/20 border border-border space-y-2">
                    <span className="text-[11px] font-bold text-foreground block">10th Standard (Secondary)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">10th Percentage (%)</label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={editForm.tenthPercentage}
                          onChange={(e) => setEditForm({ ...editForm, tenthPercentage: e.target.value })}
                          className="h-7 text-xs font-mono font-bold"
                          placeholder="e.g. 92.5"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">School Name</label>
                        <Input
                          value={editForm.tenthSchool}
                          onChange={(e) => setEditForm({ ...editForm, tenthSchool: e.target.value })}
                          className="h-7 text-xs"
                          placeholder="School Name"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">Board</label>
                        <Input
                          value={editForm.tenthBoard}
                          onChange={(e) => setEditForm({ ...editForm, tenthBoard: e.target.value })}
                          className="h-7 text-xs"
                          placeholder="CBSE / ICSE / State"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">Passing Year</label>
                        <Input
                          type="number"
                          value={editForm.tenthPassingYear}
                          onChange={(e) => setEditForm({ ...editForm, tenthPassingYear: e.target.value })}
                          className="h-7 text-xs font-mono"
                          placeholder="2020"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 12th Standard */}
                  <div className="p-3 rounded-xl bg-muted/20 border border-border space-y-2">
                    <span className="text-[11px] font-bold text-foreground block">12th / Intermediate (Higher Secondary)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">12th Percentage (%)</label>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={editForm.twelfthPercentage}
                          onChange={(e) => setEditForm({ ...editForm, twelfthPercentage: e.target.value })}
                          className="h-7 text-xs font-mono font-bold"
                          placeholder="e.g. 89.0"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">College Name</label>
                        <Input
                          value={editForm.twelfthCollege}
                          onChange={(e) => setEditForm({ ...editForm, twelfthCollege: e.target.value })}
                          className="h-7 text-xs"
                          placeholder="Junior College"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">Board</label>
                        <Input
                          value={editForm.twelfthBoard}
                          onChange={(e) => setEditForm({ ...editForm, twelfthBoard: e.target.value })}
                          className="h-7 text-xs"
                          placeholder="State / CBSE / ISC"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-semibold text-muted-foreground">Passing Year</label>
                        <Input
                          type="number"
                          value={editForm.twelfthPassingYear}
                          onChange={(e) => setEditForm({ ...editForm, twelfthPassingYear: e.target.value })}
                          className="h-7 text-xs font-mono"
                          placeholder="2022"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4. Placement Status */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-primary" /> Placement &amp; Offer Status
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">Placement Status</label>
                      <select
                        value={editForm.isPlaced ? "PLACED" : "UNPLACED"}
                        onChange={(e) => setEditForm({ ...editForm, isPlaced: e.target.value === "PLACED" })}
                        className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-ring font-medium"
                      >
                        <option value="UNPLACED">Available / Seeking Placement</option>
                        <option value="PLACED">Placed (Has Offer)</option>
                      </select>
                    </div>
                    {editForm.isPlaced && (
                      <>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-foreground">Placed Company</label>
                          <Input
                            value={editForm.placedCompany}
                            onChange={(e) => setEditForm({ ...editForm, placedCompany: e.target.value })}
                            className="h-8 text-xs font-semibold"
                            placeholder="e.g. Google, Microsoft"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[11px] font-semibold text-foreground">Package CTC (LPA)</label>
                          <Input
                            type="number"
                            step="0.1"
                            min="0"
                            value={editForm.placedPackageLpa}
                            onChange={(e) => setEditForm({ ...editForm, placedPackageLpa: e.target.value })}
                            className="h-8 text-xs font-mono font-bold"
                            placeholder="e.g. 14.5"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* 5. Professional & Links */}
                <div className="space-y-3">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border pb-1.5">
                    <Cpu className="w-3.5 h-3.5 text-primary" /> Skills, Resume &amp; Social Links
                  </div>
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-[11px] font-semibold text-foreground">
                        Technical Skills <span className="text-muted-foreground font-normal">(comma-separated)</span>
                      </label>
                      <Input
                        value={editForm.skills}
                        onChange={(e) => setEditForm({ ...editForm, skills: e.target.value })}
                        className="h-8 text-xs"
                        placeholder="React, Node.js, Python, PostgreSQL, Docker"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-foreground">Resume Public URL</label>
                        <Input
                          value={editForm.resumeUrl}
                          onChange={(e) => setEditForm({ ...editForm, resumeUrl: e.target.value })}
                          className="h-8 text-xs font-mono"
                          placeholder="https://.../resume.pdf"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-foreground">Resume File Name</label>
                        <Input
                          value={editForm.resumeName}
                          onChange={(e) => setEditForm({ ...editForm, resumeName: e.target.value })}
                          className="h-8 text-xs"
                          placeholder="Resume_2026.pdf"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-foreground">LinkedIn URL</label>
                        <Input
                          value={editForm.linkedInUrl}
                          onChange={(e) => setEditForm({ ...editForm, linkedInUrl: e.target.value })}
                          className="h-8 text-xs font-mono"
                          placeholder="https://linkedin.com/in/..."
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-semibold text-foreground">GitHub URL</label>
                        <Input
                          value={editForm.githubUrl}
                          onChange={(e) => setEditForm({ ...editForm, githubUrl: e.target.value })}
                          className="h-8 text-xs font-mono"
                          placeholder="https://github.com/..."
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>

              {/* Modal Footer with Actions */}
              <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between gap-3 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingStudent(null)}
                  disabled={isSavingEdit}
                  className="h-8 text-xs font-semibold"
                >
                  Cancel
                </Button>
                <div className="flex items-center gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSavingEdit}
                    className="h-8 text-xs font-bold gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs cursor-pointer"
                  >
                    {isSavingEdit ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    Save Student Details
                  </Button>
                </div>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

export default function StudentsDirectoryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading Students Directory...</div>}>
      <StudentsDirectoryContent />
    </Suspense>
  );
}
