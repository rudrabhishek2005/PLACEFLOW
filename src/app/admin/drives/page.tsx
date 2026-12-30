"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { DriveData, DriveRoundData, DriveQuestion } from "@/lib/mock-data";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Briefcase,
  PlusCircle,
  Users,
  Search,
  CheckCircle2,
  XCircle,
  ArrowRight,
  Download,
  Calendar,
  Building2,
  Trash2,
  Sparkles,
  ChevronRight,
  ChevronDown,
  FileSpreadsheet,
  Filter,
  Bell,
  Mail,
  Send,
  Loader2,
  AlertCircle,
  Paperclip,
  FileUp,
  FileText,
  Clock,
  Radio,
  Edit3,
  X,
  Upload,
  Image as ImageIcon,
  Globe,
  MapPin,
  Layers,
  ArrowLeft,
  ExternalLink,
  HelpCircle,
} from "lucide-react";
import { evaluateEligibility } from "@/lib/eligibility";
import { BroadcastModal } from "@/components/broadcast-modal";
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
  exportDriveApplicantsToExcel,
  exportDriveApplicantsBranchWiseToExcel,
} from "@/lib/excel";
import {
  BTECH_BRANCHES,
  MTECH_BRANCHES,
  matchesBranchFilter,
} from "@/lib/branches";

interface RegisteredCompany {
  id: string;
  name: string;
  logoUrl?: string | null;
  website?: string | null;
  sector?: string | null;
  tier?: string | null;
  location?: string | null;
  description?: string | null;
}

function DrivesContent() {
  const searchParams = useSearchParams();
  const initialDriveId = searchParams.get("driveId");
  const action = searchParams.get("action");

  const {
    activeTenant,
    drives,
    students,
    applications,
    addDrive,
    updateDrive,
    updateApplicationStatus,
    deleteDrive,
  } = useAppState();

  const [selectedDriveId, setSelectedDriveId] = useState<string | null>(initialDriveId || (drives[0]?.id ?? null));
  const [isCreatingDrive, setIsCreatingDrive] = useState<boolean>(action === "new");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBranch, setFilterBranch] = useState("ALL");
  const [applicantBranchFilter, setApplicantBranchFilter] = useState("ALL");
  const [isDriveExportMenuOpen, setIsDriveExportMenuOpen] = useState(false);
  const [broadcastModalDrive, setBroadcastModalDrive] = useState<DriveData | null>(null);
  const [driveToDelete, setDriveToDelete] = useState<DriveData | null>(null);
  const [isDeletingDrive, setIsDeletingDrive] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Registered Companies in Campus Directory
  const [registeredCompanies, setRegisteredCompanies] = useState<RegisteredCompany[]>([]);
  const [isLoadingCompanies, setIsLoadingCompanies] = useState(false);

  // Quick Register Modal State
  const [showQuickRegisterModal, setShowQuickRegisterModal] = useState(false);
  const [quickRegName, setQuickRegName] = useState("");
  const [quickRegWebsite, setQuickRegWebsite] = useState("");
  const [quickRegLogo, setQuickRegLogo] = useState("");
  const [quickRegSector, setQuickRegSector] = useState("IT_PRODUCT");
  const [quickRegLocation, setQuickRegLocation] = useState("");
  const [quickRegTier, setQuickRegTier] = useState("TIER_1");
  const [quickRegDescription, setQuickRegDescription] = useState("");
  const [isQuickRegistering, setIsQuickRegistering] = useState(false);
  const [quickRegError, setQuickRegError] = useState<string | null>(null);

  const fetchRegisteredCompanies = async () => {
    if (!activeTenant?.id) return;
    try {
      setIsLoadingCompanies(true);
      const res = await fetch(`/api/companies?tenantId=${activeTenant.id}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setRegisteredCompanies(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch registered companies:", err);
    } finally {
      setIsLoadingCompanies(false);
    }
  };

  useEffect(() => {
    fetchRegisteredCompanies();
  }, [activeTenant?.id]);

  // New Drive Form State
  const [companyName, setCompanyName] = useState("");
  const [companyLogo, setCompanyLogo] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [location, setLocation] = useState("");
  const [workMode, setWorkMode] = useState<"ON_SITE" | "HYBRID" | "REMOTE">("ON_SITE");
  const [modeOfVisit, setModeOfVisit] = useState<"ON_CAMPUS" | "VIRTUAL" | "POOL_CAMPUS" | "OFF_CAMPUS">("ON_CAMPUS");
  const [externalLink, setExternalLink] = useState("");
  const [ctcLpa, setCtcLpa] = useState("");
  const [ctcRange, setCtcRange] = useState("");
  const [stipendPerMonth, setStipendPerMonth] = useState("");
  const [stipendRange, setStipendRange] = useState("");
  const [genderPreference, setGenderPreference] = useState("Any");
  const [customQuestions, setCustomQuestions] = useState<DriveQuestion[]>([]);
  const [isDreamOffer, setIsDreamOffer] = useState(false);
  const [pptDate, setPptDate] = useState("");
  const [pptTime, setPptTime] = useState("");
  const [pptMode, setPptMode] = useState<"ONLINE" | "VIDEO_CALL" | "OFFLINE" | "HYBRID">("ONLINE");
  const [pptVenue, setPptVenue] = useState("");
  const [pptMeetingLink, setPptMeetingLink] = useState("");
  const [sector, setSector] = useState<DriveData["sector"]>("IT_PRODUCT");
  const [minCgpa, setMinCgpa] = useState("6.0");
  const [maxBacklogs, setMaxBacklogs] = useState("0");
  const [selectedBranches, setSelectedBranches] = useState<string[]>([]);
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split("T")[0];
  });
  const [deadlineTime, setDeadlineTime] = useState("23:59");
  const [isSubmittingDrive, setIsSubmittingDrive] = useState(false);
  const [driveFeedback, setDriveFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [rounds, setRounds] = useState<DriveRoundData[]>([
    { roundNumber: 1, name: "Online Assessment", mode: "ONLINE" },
    { roundNumber: 2, name: "Technical Interview", mode: "VIDEO_CALL" },
  ]);
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [attachmentName, setAttachmentName] = useState("");
  const [isUploadingJd, setIsUploadingJd] = useState(false);
  const [eligibleBatches, setEligibleBatches] = useState<number[]>([new Date().getFullYear()]);
  const [customBatchInput, setCustomBatchInput] = useState("");
  const [availableBatchOptions, setAvailableBatchOptions] = useState<number[]>([2024, 2025, 2026, 2027, 2028, 2029, 2030]);

  // Edit Drive State
  const [editingDrive, setEditingDrive] = useState<DriveData | null>(null);
  const [editCompanyName, setEditCompanyName] = useState("");
  const [editCompanyLogo, setEditCompanyLogo] = useState("");
  const [editCompanyWebsite, setEditCompanyWebsite] = useState("");
  const [editRoleTitle, setEditRoleTitle] = useState("");
  const [editJobDescription, setEditJobDescription] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editWorkMode, setEditWorkMode] = useState<"ON_SITE" | "HYBRID" | "REMOTE">("ON_SITE");
  const [editModeOfVisit, setEditModeOfVisit] = useState<"ON_CAMPUS" | "VIRTUAL" | "POOL_CAMPUS" | "OFF_CAMPUS">("ON_CAMPUS");
  const [editExternalLink, setEditExternalLink] = useState("");
  const [editCtcLpa, setEditCtcLpa] = useState("");
  const [editCtcRange, setEditCtcRange] = useState("");
  const [editStipendPerMonth, setEditStipendPerMonth] = useState("");
  const [editStipendRange, setEditStipendRange] = useState("");
  const [editGenderPreference, setEditGenderPreference] = useState("Any");
  const [editCustomQuestions, setEditCustomQuestions] = useState<DriveQuestion[]>([]);
  const [editIsDreamOffer, setEditIsDreamOffer] = useState(false);
  const [editPptDate, setEditPptDate] = useState("");
  const [editPptTime, setEditPptTime] = useState("");
  const [editPptMode, setEditPptMode] = useState<"ONLINE" | "VIDEO_CALL" | "OFFLINE" | "HYBRID">("ONLINE");
  const [editPptVenue, setEditPptVenue] = useState("");
  const [editPptMeetingLink, setEditPptMeetingLink] = useState("");
  const [editSector, setEditSector] = useState<DriveData["sector"]>("IT_PRODUCT");
  const [editMinCgpa, setEditMinCgpa] = useState("6.0");
  const [editMaxBacklogs, setEditMaxBacklogs] = useState("0");
  const [editSelectedBranches, setEditSelectedBranches] = useState<string[]>([]);
  const [editEligibleBatches, setEditEligibleBatches] = useState<number[]>([]);
  const [editDeadline, setEditDeadline] = useState("");
  const [editDeadlineTime, setEditDeadlineTime] = useState("23:59");
  const [editStatus, setEditStatus] = useState<DriveData["status"]>("PUBLISHED");
  const [editRounds, setEditRounds] = useState<DriveRoundData[]>([]);
  const [editAttachmentUrl, setEditAttachmentUrl] = useState("");
  const [editAttachmentName, setEditAttachmentName] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isUploadingEditJd, setIsUploadingEditJd] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isUploadingEditLogo, setIsUploadingEditLogo] = useState(false);
  const [editFeedback, setEditFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const isCompanyRegistered = Boolean(
    companyName?.trim() &&
    registeredCompanies.some(
      (c) => c.name.trim().toLowerCase() === companyName.trim().toLowerCase()
    )
  );

  const isEditCompanyRegistered = Boolean(
    editCompanyName?.trim() &&
    registeredCompanies.some(
      (c) => c.name.trim().toLowerCase() === editCompanyName.trim().toLowerCase()
    )
  );

  const handleSelectCompany = (selectedName: string) => {
    setCompanyName(selectedName);
    const found = registeredCompanies.find(
      (c) => c.name.trim().toLowerCase() === selectedName.trim().toLowerCase()
    );
    if (found) {
      if (found.logoUrl) setCompanyLogo(found.logoUrl);
      if (found.website) setCompanyWebsite(found.website);
      if (found.location) setLocation(found.location);
      if (found.sector) setSector(found.sector as any);
      if (found.tier === "DREAM") setIsDreamOffer(true);
    }
  };

  useEffect(() => {
    const queryCompany = searchParams.get("company");
    if (queryCompany && registeredCompanies.length > 0) {
      handleSelectCompany(queryCompany);
    }
  }, [searchParams, registeredCompanies]);

  const handleSelectEditCompany = (selectedName: string) => {
    setEditCompanyName(selectedName);
    const found = registeredCompanies.find(
      (c) => c.name.trim().toLowerCase() === selectedName.trim().toLowerCase()
    );
    if (found) {
      if (found.logoUrl) setEditCompanyLogo(found.logoUrl);
      if (found.website) setEditCompanyWebsite(found.website);
      if (found.location) setEditLocation(found.location);
      if (found.sector) setEditSector(found.sector as any);
    }
  };

  const handleQuickRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickRegName.trim()) return;
    setIsQuickRegistering(true);
    setQuickRegError(null);

    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant.id,
          name: quickRegName.trim(),
          website: quickRegWebsite.trim() || undefined,
          logoUrl: quickRegLogo.trim() || undefined,
          sector: quickRegSector,
          tier: quickRegTier,
          location: quickRegLocation.trim() || undefined,
          description: quickRegDescription.trim() || undefined,
        }),
      });

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Failed to register company.");
      }

      const createdCompany = json.data;
      await fetchRegisteredCompanies();

      // Automatically populate into current form
      setCompanyName(createdCompany.name);
      if (createdCompany.logoUrl) setCompanyLogo(createdCompany.logoUrl);
      if (createdCompany.website) setCompanyWebsite(createdCompany.website);
      if (createdCompany.location) setLocation(createdCompany.location);
      if (createdCompany.sector) setSector(createdCompany.sector as any);

      if (editingDrive) {
        setEditCompanyName(createdCompany.name);
        if (createdCompany.logoUrl) setEditCompanyLogo(createdCompany.logoUrl);
        if (createdCompany.website) setEditCompanyWebsite(createdCompany.website);
        if (createdCompany.location) setEditLocation(createdCompany.location);
        if (createdCompany.sector) setEditSector(createdCompany.sector as any);
      }

      setShowQuickRegisterModal(false);
      setQuickRegName("");
      setQuickRegWebsite("");
      setQuickRegLogo("");
      setQuickRegLocation("");
      setQuickRegDescription("");
    } catch (err: any) {
      setQuickRegError(err.message || "An error occurred during company registration.");
    } finally {
      setIsQuickRegistering(false);
    }
  };

  const handleOpenEditModal = (drive: DriveData) => {
    setEditingDrive(drive);
    setEditCompanyName(drive.companyName || "");
    setEditCompanyLogo(drive.companyLogo || "");
    setEditCompanyWebsite(drive.companyWebsite || "");
    setEditRoleTitle(drive.roleTitle || "");
    setEditJobDescription(drive.jobDescription || "");
    setEditLocation(drive.location || "");
    setEditWorkMode((drive.workMode as any) || "ON_SITE");
    setEditModeOfVisit((drive.modeOfVisit as any) || "ON_CAMPUS");
    setEditExternalLink(drive.externalLink || "");
    setEditCtcLpa(drive.ctcLpa !== undefined && drive.ctcLpa !== null ? drive.ctcLpa.toString() : "");
    setEditCtcRange(drive.ctcRange || (drive.ctcLpa ? `${drive.ctcLpa} LPA` : ""));
    setEditStipendPerMonth(drive.stipendPerMonth !== undefined && drive.stipendPerMonth !== null ? drive.stipendPerMonth.toString() : "");
    setEditStipendRange(drive.stipendRange || (drive.stipendPerMonth ? `${drive.stipendPerMonth}` : ""));
    setEditGenderPreference(drive.genderPreference || "Any");
    setEditCustomQuestions(Array.isArray(drive.customQuestions) ? drive.customQuestions : []);
    setEditIsDreamOffer(Boolean(drive.isDreamOffer));
    setEditPptDate(drive.pptDate ? new Date(drive.pptDate).toISOString().split("T")[0] : "");
    setEditPptTime(drive.pptTime || "");
    setEditPptMode(drive.pptMode || "ONLINE");
    setEditPptVenue(drive.pptVenue || "");
    setEditPptMeetingLink(drive.pptMeetingLink || "");
    setEditSector(drive.sector || "IT_PRODUCT");
    setEditMinCgpa(drive.minCgpa !== undefined ? drive.minCgpa.toString() : "6.0");
    setEditMaxBacklogs(drive.maxBacklogs !== undefined ? drive.maxBacklogs.toString() : "0");
    setEditSelectedBranches(drive.eligibleBranches || []);
    setEditEligibleBatches(drive.eligibleBatches || [new Date().getFullYear()]);
    if (drive.deadline) {
      const parts = new Date(drive.deadline).toISOString().split("T");
      setEditDeadline(parts[0]);
      if (parts[1]) setEditDeadlineTime(parts[1].slice(0, 5));
    }
    setEditStatus(drive.status || "PUBLISHED");
    setEditRounds(drive.rounds && drive.rounds.length > 0 ? drive.rounds : [
      { roundNumber: 1, name: "Online Assessment", mode: "ONLINE" },
      { roundNumber: 2, name: "Technical Interview", mode: "VIDEO_CALL" },
    ]);
    setEditAttachmentUrl(drive.attachmentUrl || "");
    setEditAttachmentName(drive.attachmentName || "");
    setEditFeedback(null);
  };

  const handleEditBranchToggle = (branch: string) => {
    setEditSelectedBranches((prev) =>
      prev.includes(branch) ? prev.filter((b) => b !== branch) : [...prev, branch]
    );
  };

  const handleAddEditRound = () => {
    setEditRounds((prev) => [
      ...prev,
      {
        roundNumber: prev.length + 1,
        name: `Round ${prev.length + 1}`,
        mode: "ONLINE",
      },
    ]);
  };

  const handleRemoveEditRound = (idx: number) => {
    setEditRounds((prev) => prev.filter((_, i) => i !== idx).map((r, i) => ({ ...r, roundNumber: i + 1 })));
  };

  const handleEditJdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingEditJd(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "job_descriptions");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (res.ok && json.success) {
        const uploadedUrl = json.fileUrl || json.url || "";
        setEditAttachmentUrl(uploadedUrl);
        setEditAttachmentName(json.filename || file.name);
        toast.success("Job description uploaded successfully.");
      } else {
        toast.error(json.error || "Failed to upload JD document.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to upload file.");
    } finally {
      setIsUploadingEditJd(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingLogo(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "company_logos");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (res.ok && json.success) {
        setCompanyLogo(json.fileUrl || json.url || "");
        toast.success("Company logo uploaded.");
      } else {
        toast.error(json.error || "Failed to upload company photo.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to upload company photo.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleEditLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setIsUploadingEditLogo(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "company_logos");
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (res.ok && json.success) {
        setEditCompanyLogo(json.fileUrl || json.url || "");
        toast.success("Company logo updated.");
      } else {
        toast.error(json.error || "Failed to upload company photo.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to upload company photo.");
    } finally {
      setIsUploadingEditLogo(false);
    }
  };

  const handleSaveEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDrive || !editCompanyName || !editRoleTitle) return;

    if (!isEditCompanyRegistered) {
      setEditFeedback({
        type: "error",
        message: `Cannot update drive: "${editCompanyName}" is not registered in the Companies Directory. Please register the company first.`,
      });
      return;
    }

    setIsSavingEdit(true);
    setEditFeedback(null);

    try {
      const combinedDeadline = editDeadline ? `${editDeadline}T${editDeadlineTime || "23:59"}:00` : undefined;
      
      // Calculate parsed numeric CTC from range or direct value
      let parsedEditCtc = editCtcLpa ? parseFloat(editCtcLpa) : null;
      if (!parsedEditCtc && editCtcRange) {
        const parts = editCtcRange.split("-").map((p) => parseFloat(p.replace(/[^0-9.]/g, "")));
        parsedEditCtc = parts[1] || parts[0] || null;
      }

      const res = await updateDrive(editingDrive.id, {
        companyName: editCompanyName,
        companyLogo: editCompanyLogo?.trim() || undefined,
        companyWebsite: editCompanyWebsite?.trim() || undefined,
        roleTitle: editRoleTitle,
        jobDescription: editJobDescription,
        location: editLocation,
        workMode: editWorkMode,
        modeOfVisit: editModeOfVisit,
        externalLink: editExternalLink?.trim() || null,
        ctcLpa: parsedEditCtc,
        ctcRange: editCtcRange?.trim() || (parsedEditCtc ? `${parsedEditCtc} LPA` : undefined),
        stipendPerMonth: editStipendPerMonth ? parseInt(editStipendPerMonth) : null,
        stipendRange: editStipendRange?.trim() || null,
        genderPreference: editGenderPreference || "Any",
        customQuestions: editCustomQuestions,
        isDreamOffer: editIsDreamOffer,
        pptDate: editPptDate ? new Date(editPptDate).toISOString() : undefined,
        pptTime: editPptTime || undefined,
        pptMode: editPptMode || undefined,
        pptVenue: editPptVenue || undefined,
        pptMeetingLink: editPptMeetingLink || undefined,
        sector: editSector,
        minCgpa: parseFloat(editMinCgpa) || 0,
        maxBacklogs: parseInt(editMaxBacklogs) || 0,
        eligibleBranches: editSelectedBranches.length > 0 ? editSelectedBranches : activeTenant.branches,
        eligibleBatches: editEligibleBatches.length > 0 ? editEligibleBatches : [2025, 2026],
        deadline: combinedDeadline ? new Date(combinedDeadline).toISOString() : undefined,
        status: editStatus,
        attachmentUrl: editAttachmentUrl || undefined,
        attachmentName: editAttachmentName || undefined,
        rounds: editRounds,
      });

      if (res && !res.success) {
        setEditFeedback({ type: "error", message: res.error || "Failed to update placement drive." });
        setIsSavingEdit(false);
        return;
      }

      setEditFeedback({
        type: "success",
        message: `Placement Drive for ${editCompanyName} (${editRoleTitle}) updated successfully!`,
      });

      setTimeout(() => {
        setEditingDrive(null);
        setEditFeedback(null);
      }, 1200);
    } catch (err: any) {
      setEditFeedback({ type: "error", message: err.message || "An unexpected error occurred." });
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDeleteDrive = async () => {
    if (!driveToDelete) return;
    const deleted = driveToDelete;
    deleteDrive(deleted.id);
    if (selectedDriveId === deleted.id) {
      const remaining = drives.filter((d) => d.id !== deleted.id);
      setSelectedDriveId(remaining[0]?.id || null);
    }
    setDriveToDelete(null);
    toast.action(`Drive "${deleted.companyName} (${deleted.roleTitle})" deleted.`, {
      label: "Undo",
      onClick: () => {
        addDrive(deleted);
      },
    });
  };

  const handleAddCustomBatch = () => {
    const val = parseInt(customBatchInput.trim(), 10);
    if (val && val >= 2000 && val <= 2100) {
      if (!availableBatchOptions.includes(val)) {
        setAvailableBatchOptions((prev) => [...prev, val].sort((a, b) => a - b));
      }
      if (!eligibleBatches.includes(val)) {
        setEligibleBatches((prev) => [...prev, val].sort((a, b) => a - b));
      }
      setCustomBatchInput("");
    }
  };

  const handleJdUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingJd(true);
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "job_descriptions");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const text = await res.text();
      let json: any;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error("Server returned an invalid response. Please verify your connection or file format.");
      }

      if (res.ok && json.success) {
        const uploadedUrl = json.fileUrl || json.url || "";
        setAttachmentUrl(uploadedUrl);
        setAttachmentName(json.filename || file.name);
        toast.success("Job description document uploaded.");
      } else {
        toast.error(json.error || "Failed to upload JD document.");
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to upload file.");
    } finally {
      setIsUploadingJd(false);
    }
  };

  // Strictly isolate drives and students to the active campus
  const campusDrives = drives.filter(
    (d) => !activeTenant?.id || activeTenant.id === "default" || d.tenantId === activeTenant.id
  );
  const campusStudents = students.filter(
    (s) => !activeTenant?.id || activeTenant.id === "default" || s.tenantId === activeTenant.id
  );

  const selectedDrive = campusDrives.find((d) => d.id === selectedDriveId) || campusDrives[0];

  // Applications for the selected drive
  const driveApplications = applications.filter((a) => a.driveId === selectedDrive?.id);

  const [activePipelineTab, setActivePipelineTab] = useState<"APPLIED" | "ELIGIBLE_NOT_APPLIED">("APPLIED");
  const [reminderSending, setReminderSending] = useState(false);
  const [reminderMessage, setReminderMessage] = useState<string | null>(null);

  // Eligibility Engine Metrics for Selected Drive
  const evaluatedStudents = campusStudents.map((s) => ({
    ...s,
    evaluation: evaluateEligibility(s, selectedDrive),
  }));
  const eligibleStudents = evaluatedStudents.filter((s) => s.evaluation.isEligible);
  const totalEligible = eligibleStudents.length;
  const appliedStudentIds = driveApplications.map((a) => a.studentId);
  const totalApplied = driveApplications.length;
  const eligibleNotApplied = eligibleStudents.filter((s) => !appliedStudentIds.includes(s.id));
  const totalNotApplied = eligibleNotApplied.length;

  const filteredDriveApplications = driveApplications.filter((app) => {
    if (applicantBranchFilter === "ALL") return true;
    const student = students.find((s) => s.id === app.studentId);
    return student ? matchesBranchFilter(student.branch, applicantBranchFilter) : false;
  });

  const filteredEligibleNotApplied = eligibleNotApplied.filter((s) => {
    if (applicantBranchFilter === "ALL") return true;
    return matchesBranchFilter(s.branch, applicantBranchFilter);
  });

  const handleSendReminder = async (studentIds?: string[]) => {
    if (!selectedDrive || reminderSending) return;
    setReminderSending(true);
    setReminderMessage(null);
    try {
      const res = await fetch("/api/drives/remind", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId: selectedDrive.id,
          studentIds,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to dispatch reminder emails.");
      }
      setReminderMessage(data.message || "Dispatched reminder emails to candidates!");
      setTimeout(() => setReminderMessage(null), 4000);
    } catch (err: any) {
      setReminderMessage(err.message || "Failed to send reminders.");
    } finally {
      setReminderSending(false);
    }
  };

  const handleBranchToggle = (branch: string) => {
    setSelectedBranches((prev) =>
      prev.includes(branch) ? prev.filter((b) => b !== branch) : [...prev, branch]
    );
  };

  const handleAddRound = () => {
    setRounds((prev) => [
      ...prev,
      {
        roundNumber: prev.length + 1,
        name: `Round ${prev.length + 1}`,
        mode: "ONLINE",
      },
    ]);
  };

  const handleRemoveRound = (idx: number) => {
    setRounds((prev) => prev.filter((_, i) => i !== idx).map((r, i) => ({ ...r, roundNumber: i + 1 })));
  };

  const handleCreateDriveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName || !roleTitle || !deadline) return;

    if (!isCompanyRegistered) {
      setDriveFeedback({
        type: "error",
        message: `Cannot post drive: "${companyName}" is not registered in the campus directory. You must register the company first before posting the drive.`,
      });
      return;
    }

    setIsSubmittingDrive(true);
    setDriveFeedback(null);

    try {
      const combinedDeadline = `${deadline}T${deadlineTime || "23:59"}:00`;

      // Calculate parsed numeric CTC from range or direct value
      let parsedNumericCtc = ctcLpa ? parseFloat(ctcLpa) : null;
      if (!parsedNumericCtc && ctcRange) {
        const parts = ctcRange.split("-").map((p) => parseFloat(p.replace(/[^0-9.]/g, "")));
        parsedNumericCtc = parts[1] || parts[0] || null;
      }

      const res = await addDrive({
        tenantId: activeTenant.id,
        companyName,
        companyLogo: companyLogo?.trim() || undefined,
        companyWebsite: companyWebsite?.trim() || undefined,
        roleTitle,
        jobDescription,
        location,
        workMode,
        modeOfVisit,
        externalLink: externalLink?.trim() || undefined,
        ctcLpa: parsedNumericCtc || 10,
        ctcRange: ctcRange?.trim() || (parsedNumericCtc ? `${parsedNumericCtc} LPA` : undefined),
        stipendPerMonth: parseInt(stipendPerMonth) || 0,
        stipendRange: stipendRange?.trim() || undefined,
        genderPreference: genderPreference || "Any",
        customQuestions,
        isCtcConfidential: false,
        pptDate: pptDate ? new Date(pptDate).toISOString() : undefined,
        pptTime: pptTime || undefined,
        pptMode: pptMode || "ONLINE",
        pptVenue: pptVenue || undefined,
        pptMeetingLink: pptMeetingLink || undefined,
        offerTypes: isDreamOffer ? ["FULL_TIME", "DREAM_OFFER"] : ["FULL_TIME"],
        sector,
        isDreamOffer,
        eligibleBranches: selectedBranches.length > 0 ? selectedBranches : activeTenant.branches,
        minCgpa: parseFloat(minCgpa) || 0,
        maxBacklogs: parseInt(maxBacklogs) || 0,
        eligibleBatches: eligibleBatches.length > 0 ? eligibleBatches : [2025, 2026],
        deadline: new Date(combinedDeadline).toISOString(),
        driveDate: deadline,
        attachmentUrl: attachmentUrl || undefined,
        attachmentName: attachmentName || undefined,
        status: "PUBLISHED",
        rounds,
      });

      if (res && !res.success) {
        setDriveFeedback({ type: "error", message: res.error || "Failed to publish placement drive." });
        setIsSubmittingDrive(false);
        return;
      }

      setDriveFeedback({
        type: "success",
        message: `Placement Drive for ${companyName} (${roleTitle}) posted successfully! Eligible students are notified and notice/calendar are updated.`,
      });

      setTimeout(() => {
        setIsCreatingDrive(false);
        setDriveFeedback(null);
        setCompanyName("");
        setRoleTitle("");
        setCompanyLogo("");
        setCompanyWebsite("");
        setJobDescription("");
        setLocation("");
        setWorkMode("ON_SITE");
        setModeOfVisit("ON_CAMPUS");
        setExternalLink("");
        setCtcLpa("");
        setCtcRange("");
        setStipendPerMonth("");
        setStipendRange("");
        setGenderPreference("Any");
        setCustomQuestions([]);
        setPptDate("");
        setPptTime("");
        setPptVenue("");
        setPptMeetingLink("");
        setSelectedBranches([]);
      }, 1500);
    } catch (err: any) {
      setDriveFeedback({ type: "error", message: err.message || "An unexpected error occurred while posting drive." });
    } finally {
      setIsSubmittingDrive(false);
    }
  };

  const [isExportingApplicants, setIsExportingApplicants] = useState(false);

  const downloadApplicantsExcel = async (branch: string = "ALL", multiSheet: boolean = false) => {
    if (!selectedDrive) return;
    setIsExportingApplicants(true);
    setIsDriveExportMenuOpen(false);
    try {
      // 1. Primary: Fetch server-generated Excel workbook from PostgreSQL with 10 mandatory columns
      const queryParams = new URLSearchParams({ driveId: selectedDrive.id });
      if (branch && branch !== "ALL") queryParams.append("branch", branch);
      if (multiSheet) queryParams.append("multiSheet", "true");

      const res = await fetch(`/api/drives/export?${queryParams.toString()}`);
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        const sanitizedCompany = selectedDrive.companyName.replace(/[^a-zA-Z0-9_-]/g, "_");
        const branchSuffix = branch !== "ALL" ? `_${branch.replace(/[^a-zA-Z0-9_-]/g, "_")}` : multiSheet ? "_BranchWise" : "";
        const dateStamp = new Date().toISOString().split("T")[0];
        a.download = `${sanitizedCompany}${branchSuffix}_Applicants_${dateStamp}.xlsx`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => {
          try {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
          } catch {}
        }, 1000);
        toast.success(`Downloaded applicants list for ${selectedDrive.companyName}`);
        return;
      }
      throw new Error("Server export returned status " + res.status);
    } catch (err) {
      console.warn("Server-side export fallback, generating client Excel:", err);
      // 2. Fallback: Client-side Excel workbook generation
      if (multiSheet) {
        await exportDriveApplicantsBranchWiseToExcel(selectedDrive, driveApplications, students);
      } else {
        await exportDriveApplicantsToExcel(selectedDrive, driveApplications, students, branch);
      }
      toast.success(`Exported applicants for ${selectedDrive.companyName}`);
    } finally {
      setIsExportingApplicants(false);
    }
  };

  if (editingDrive) {
    return (
      <div className="space-y-6 max-w-7xl w-full mx-auto pb-28 animate-in fade-in-50 duration-200">
        {/* Top Header & Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-7 rounded-3xl bg-card border border-border shadow-xl">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setEditingDrive(null)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Placement Drives Directory
            </button>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-card border-2 border-primary/20 p-2 flex items-center justify-center shrink-0 shadow-md">
                {editCompanyLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={editCompanyLogo} alt={editCompanyName} className="w-full h-full object-contain" />
                ) : (
                  <Building2 className="w-8 h-8 text-primary" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
                    Edit {editCompanyName || "Placement Drive"}
                  </h1>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wider ${
                    editStatus === "PUBLISHED"
                      ? "bg-primary/10 text-primary border border-primary/20 font-mono"
                      : editStatus === "ONGOING"
                      ? "bg-sky-500/15 text-sky-600 border border-sky-500/30"
                      : "bg-muted text-muted-foreground border border-border"
                  }`}>
                    {editStatus ? String(editStatus).replace(/_/g, " ") : "DRAFT"}
                  </span>
                  {editIsDreamOffer && (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" /> Dream Offer
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Role: <strong className="text-foreground">{editRoleTitle || "Not Specified"}</strong> · Campus: {activeTenant.name}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingDrive(null)}
              disabled={isSavingEdit}
              className="text-xs font-bold rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={(e) => handleSaveEditSubmit(e as any)}
              disabled={isSavingEdit || !isEditCompanyRegistered}
              className="text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-md shadow-primary/25"
            >
              {isSavingEdit ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving Changes...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Save &amp; Update Drive
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Feedback Alert */}
        {editFeedback && (
          <div
            className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-2.5 animate-in fade-in ${
              editFeedback.type === "success"
                ? "bg-primary/10 border-primary/30 text-primary"
                : "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
            }`}
          >
            {editFeedback.type === "success" ? (
              <CheckCircle2 className="w-4.5 h-4.5 shrink-0" />
            ) : (
              <AlertCircle className="w-4.5 h-4.5 shrink-0" />
            )}
            <span>{editFeedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSaveEditSubmit} className="space-y-6">
          {/* Card 1: Organization & Role Specifications */}
          <Card className="border-border/80 shadow-xs rounded-2xl bg-card">
            <CardHeader className="bg-muted/20 border-b border-border/80 p-5">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <CardTitle className="text-sm font-black uppercase tracking-wider text-foreground">
                  1. Organization &amp; Role Details
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Specify the recruiting company, role designation, photo logo, work location, and sector.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Registered Company */}
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="editCompanyName" className="font-semibold text-xs flex items-center gap-1">
                      Registered Company *
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickRegName(editCompanyName.trim());
                        setShowQuickRegisterModal(true);
                      }}
                      className="text-[11px] text-primary hover:underline font-bold flex items-center gap-0.5"
                    >
                      <PlusCircle className="w-3 h-3" /> Quick Register
                    </button>
                  </div>
                  <div className="relative">
                    <Input
                      id="editCompanyName"
                      list="edit-registered-companies-list"
                      placeholder="Select registered company..."
                      value={editCompanyName}
                      onChange={(e) => handleSelectEditCompany(e.target.value)}
                      required
                      className={
                        editCompanyName.trim()
                          ? isEditCompanyRegistered
                            ? "border-primary/50 pr-8 bg-primary/[0.02]"
                            : "border-amber-500/50 pr-8 bg-amber-500/[0.02]"
                          : ""
                      }
                    />
                    <datalist id="edit-registered-companies-list">
                      {registeredCompanies.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.sector ? `${c.sector} · ${c.location || "On-Campus"}` : ""}
                        </option>
                      ))}
                    </datalist>
                    {editCompanyName.trim() && (
                      <div className="absolute right-2.5 top-2.5 pointer-events-none">
                        {isEditCompanyRegistered ? (
                          <CheckCircle2 className="w-4 h-4 text-primary" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                    )}
                  </div>
                  {editCompanyName.trim() && !isEditCompanyRegistered && (
                    <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs space-y-1">
                      <div className="flex items-start gap-1 font-semibold text-[11px]">
                        <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                        <span>&quot;{editCompanyName.trim()}&quot; is not in your campus directory.</span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Role Title */}
                <div className="space-y-1.5">
                  <Label htmlFor="editRoleTitle" className="text-xs font-semibold">Job Role / Designation *</Label>
                  <Input
                    id="editRoleTitle"
                    placeholder="e.g. Software Engineer, Data Scientist"
                    value={editRoleTitle}
                    onChange={(e) => setEditRoleTitle(e.target.value)}
                    required
                    className="text-xs"
                  />
                </div>

                {/* Company Logo Photo Upload */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="editCompanyLogo" className="text-xs font-semibold flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5 text-primary" /> Company Logo / Photo
                    </Label>
                    <label className="cursor-pointer text-[11px] text-primary hover:underline font-bold flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      {isUploadingEditLogo ? "Uploading..." : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEditLogoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0 overflow-hidden font-bold text-xs text-primary shadow-2xs">
                      {editCompanyLogo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={editCompanyLogo}
                          alt="Logo Preview"
                          className="w-full h-full object-contain p-1"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <Input
                      id="editCompanyLogo"
                      placeholder="https://... or click Upload Photo"
                      value={editCompanyLogo}
                      onChange={(e) => setEditCompanyLogo(e.target.value)}
                      className="text-xs"
                    />
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-1.5">
                  <Label htmlFor="editLocation" className="text-xs font-semibold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> Job Location
                  </Label>
                  <Input
                    id="editLocation"
                    placeholder="e.g. Bangalore, Hyderabad / Hybrid"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="text-xs"
                  />
                </div>

                {/* Website */}
                <div className="space-y-1.5">
                  <Label htmlFor="editCompanyWebsite" className="text-xs font-semibold flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-primary" /> Company Website
                  </Label>
                  <Input
                    id="editCompanyWebsite"
                    placeholder="https://company.com"
                    value={editCompanyWebsite}
                    onChange={(e) => setEditCompanyWebsite(e.target.value)}
                    className="text-xs"
                  />
                </div>

                {/* Sector */}
                <div className="space-y-1.5">
                  <Label htmlFor="editSector" className="text-xs font-semibold">Sector / Domain</Label>
                  <select
                    id="editSector"
                    value={editSector}
                    onChange={(e) => setEditSector(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
                  >
                    <option value="IT_PRODUCT">IT Product &amp; SaaS</option>
                    <option value="IT_SERVICES">IT Services &amp; Tech Consulting</option>
                    <option value="CORE_ENGINEERING">Core Engineering</option>
                    <option value="ANALYTICS_DATA_SCIENCE">Analytics &amp; Data Science</option>
                    <option value="FINANCE_FINTECH">Finance &amp; FinTech</option>
                    <option value="MANAGEMENT_CONSULTING">Management Consulting</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Compensation & Offer Classification */}
          <Card className="border-border/80 shadow-xs rounded-2xl bg-card">
            <CardHeader className="bg-muted/20 border-b border-border/80 p-5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <CardTitle className="text-sm font-black uppercase tracking-wider text-foreground">
                  2. Compensation &amp; Offer Classification
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Set the annual CTC package / range (e.g. 8 - 9 LPA) and monthly internship stipend.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="editCtcRange" className="text-xs font-bold">Annual Package CTC / Range *</Label>
                  <Input
                    id="editCtcRange"
                    placeholder="e.g. 8 - 9 LPA or 14.5"
                    value={editCtcRange}
                    onChange={(e) => {
                      setEditCtcRange(e.target.value);
                      const cleaned = e.target.value.replace(/[^0-9.-]/g, "");
                      if (cleaned.includes("-")) {
                        const parts = cleaned.split("-");
                        setEditCtcLpa(parts[1] || parts[0] || "");
                      } else {
                        setEditCtcLpa(cleaned);
                      }
                    }}
                    className="text-xs font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editStipend" className="text-xs font-bold">Monthly Internship Stipend / Range (₹)</Label>
                  <Input
                    id="editStipend"
                    placeholder="e.g. 25,000 - 35,000 / mo or 45000"
                    value={editStipendRange || editStipendPerMonth}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditStipendRange(val);
                      const nums = val
                        .replace(/,/g, "")
                        .split("-")
                        .map((p) => parseInt(p.replace(/[^0-9]/g, "")))
                        .filter((n) => !isNaN(n) && n > 0);
                      setEditStipendPerMonth(nums.length > 0 ? String(nums[nums.length - 1]) : "");
                    }}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editLocation" className="text-xs font-bold">Work Location</Label>
                  <Input
                    id="editLocation"
                    placeholder="e.g. Bangalore, Hyderabad, Pan-India"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editWorkMode" className="text-xs font-bold">Work Mode</Label>
                  <select
                    id="editWorkMode"
                    value={editWorkMode}
                    onChange={(e) => setEditWorkMode(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
                  >
                    <option value="ON_SITE">On-Site / Office</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="REMOTE">Remote / WFH</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editModeOfVisit" className="text-xs font-bold">Mode of Visit</Label>
                  <select
                    id="editModeOfVisit"
                    value={editModeOfVisit}
                    onChange={(e) => setEditModeOfVisit(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
                  >
                    <option value="ON_CAMPUS">On-Campus Visit</option>
                    <option value="VIRTUAL">Virtual / Online</option>
                    <option value="POOL_CAMPUS">Pool Campus</option>
                    <option value="OFF_CAMPUS">Off-Campus</option>
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="editExternalLink" className="text-xs font-bold flex items-center gap-1">
                    <ExternalLink className="w-3.5 h-3.5 text-primary" /> External Application / Registration Link (If Applicable)
                  </Label>
                  <Input
                    id="editExternalLink"
                    type="url"
                    placeholder="https://careers.company.com/job/..."
                    value={editExternalLink}
                    onChange={(e) => setEditExternalLink(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="editDreamOffer"
                    checked={editIsDreamOffer}
                    onChange={(e) => setEditIsDreamOffer(e.target.checked)}
                    className="w-4 h-4 text-primary rounded"
                  />
                  <Label htmlFor="editDreamOffer" className="font-bold text-xs cursor-pointer text-foreground">
                    ✨ Mark as Dream Offer (Quota Exemption)
                  </Label>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pre-Placement Talk (PPT) & Schedule (Direct Placement Calendar Sync) */}
          <Card className="border-primary/30 shadow-xs rounded-2xl bg-card">
            <CardHeader className="bg-primary/5 border-b border-border/80 p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary" />
                  <CardTitle className="text-sm font-black uppercase tracking-wider text-foreground">
                    Pre-Placement Talk (PPT) &amp; Placement Calendar Schedule
                  </CardTitle>
                </div>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-primary/15 text-primary font-extrabold border border-primary/25">
                  ⚡ Auto-Syncs to Placement Calendar
                </span>
              </div>
              <CardDescription className="text-xs">
                Schedule PPT date, time, presentation mode, and venue/link. Updates directly into student &amp; TPO placement calendars.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="editPptDate" className="text-xs font-semibold flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-primary" /> PPT Date
                  </Label>
                  <Input
                    id="editPptDate"
                    type="date"
                    value={editPptDate}
                    onChange={(e) => setEditPptDate(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editPptTime" className="text-xs font-semibold flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-primary" /> PPT Time
                  </Label>
                  <Input
                    id="editPptTime"
                    type="time"
                    value={editPptTime}
                    onChange={(e) => setEditPptTime(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editPptMode" className="text-xs font-semibold">PPT Mode</Label>
                  <select
                    id="editPptMode"
                    value={editPptMode}
                    onChange={(e) => setEditPptMode(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs font-medium"
                  >
                    <option value="ONLINE">Online / Virtual</option>
                    <option value="VIDEO_CALL">Video Conference (Meet / Zoom)</option>
                    <option value="OFFLINE">On-Campus / Auditorium</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editPptVenue" className="text-xs font-semibold">
                    {editPptMode === "OFFLINE" ? "Campus Venue / Hall" : "Meeting Link or Venue"}
                  </Label>
                  <Input
                    id="editPptVenue"
                    placeholder={editPptMode === "OFFLINE" ? "e.g. Main Auditorium" : "e.g. Google Meet Link or Seminar Hall 1"}
                    value={editPptVenue}
                    onChange={(e) => setEditPptVenue(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Publishing Status & Application Deadline */}
          <Card className="border-border/80 shadow-xs rounded-2xl bg-card">
            <CardHeader className="bg-muted/20 border-b border-border/80 p-5">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary" />
                <CardTitle className="text-sm font-black uppercase tracking-wider text-foreground">
                  3. Publishing Status &amp; Timeline
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Control drive availability, registration cutoff date, and application deadline time.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="editStatus" className="text-xs font-semibold">Drive Status</Label>
                  <select
                    id="editStatus"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs font-bold"
                  >
                    <option value="PUBLISHED">Published (Open for Applications)</option>
                    <option value="UPCOMING">Upcoming (Announced)</option>
                    <option value="REGISTRATION_CLOSED">Registration Closed</option>
                    <option value="COMPLETED">Completed / Concluded</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editDeadline" className="flex items-center gap-1 font-semibold text-xs">
                    <Calendar className="w-3.5 h-3.5 text-primary" /> Deadline Date
                  </Label>
                  <Input
                    id="editDeadline"
                    type="date"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editDeadlineTime" className="flex items-center gap-1 font-semibold text-xs">
                    <Clock className="w-3.5 h-3.5 text-primary" /> Deadline Time
                  </Label>
                  <Input
                    id="editDeadlineTime"
                    type="time"
                    value={editDeadlineTime}
                    onChange={(e) => setEditDeadlineTime(e.target.value)}
                    className="text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Candidate Eligibility & Target Batches */}
          <Card className="border-border/80 shadow-xs rounded-2xl bg-card">
            <CardHeader className="bg-muted/20 border-b border-border/80 p-5">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <CardTitle className="text-sm font-black uppercase tracking-wider text-foreground">
                  4. Candidate Eligibility Criteria
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Select permissible branches, cutoff CGPA, active backlog limits, and graduation batches.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {/* Branches Multi-select */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="font-bold text-xs">Eligible Branches (Multi-Select)</Label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditSelectedBranches([...activeTenant.branches])}
                      className="text-[11px] text-primary hover:underline font-bold"
                    >
                      Select All
                    </button>
                    <span className="text-muted-foreground">•</span>
                    <button
                      type="button"
                      onClick={() => setEditSelectedBranches([])}
                      className="text-[11px] text-muted-foreground hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {activeTenant.branches.map((branch) => {
                    const isSelected = editSelectedBranches.includes(branch);
                    return (
                      <button
                        type="button"
                        key={branch}
                        onClick={() => handleEditBranchToggle(branch)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-background text-muted-foreground border-border hover:bg-muted"
                        }`}
                      >
                        {branch}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="editMinCgpa" className="text-xs font-semibold">Minimum CGPA Required</Label>
                  <Input
                    id="editMinCgpa"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 7.0"
                    value={editMinCgpa}
                    onChange={(e) => setEditMinCgpa(e.target.value)}
                    className="text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="editMaxBacklogs" className="text-xs font-semibold">Max Active Backlogs Allowed</Label>
                  <Input
                    id="editMaxBacklogs"
                    type="number"
                    value={editMaxBacklogs}
                    onChange={(e) => setEditMaxBacklogs(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="editGenderPreference" className="text-xs font-semibold">
                    Gender Eligibility Restriction
                  </Label>
                  <select
                    id="editGenderPreference"
                    value={editGenderPreference}
                    onChange={(e) => setEditGenderPreference(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs font-medium"
                  >
                    <option value="Any">Any / All Genders Eligible</option>
                    <option value="Female Only">Female Only (Strictly Restricted)</option>
                    <option value="Male Only">Male Only (Strictly Restricted)</option>
                    <option value="Other">Other</option>
                  </select>
                  <p className="text-[11px] text-muted-foreground">
                    When a specific gender is selected, only students with that matching gender in their profile can apply.
                  </p>
                </div>
              </div>

              {/* Custom Application Questions Builder (Edit) */}
              <div className="space-y-3 pt-4 border-t border-border/70">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="font-bold text-xs flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-primary" /> Custom Application Questions ({editCustomQuestions.length})
                    </Label>
                    <p className="text-[11px] text-muted-foreground">
                      Students must answer these questions when applying to this drive.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setEditCustomQuestions((prev) => [
                        ...prev,
                        { id: `q_${Date.now()}_${prev.length}`, question: "", type: "TEXT", required: true },
                      ])
                    }
                    className="text-xs h-8 gap-1"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Add Question
                  </Button>
                </div>

                {editCustomQuestions.map((q, idx) => (
                  <div key={q.id} className="p-3 rounded-xl bg-muted/30 border border-border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                    <div className="sm:col-span-6 space-y-1">
                      <Input
                        placeholder={`Question #${idx + 1} (e.g. Willing to relocate?)`}
                        value={q.question}
                        onChange={(e) =>
                          setEditCustomQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item))
                          )
                        }
                        className="h-8 text-xs"
                      />
                      {q.type === "SELECT" && (
                        <Input
                          placeholder="Comma-separated options (e.g. Bangalore, Hyderabad, Remote)"
                          value={(q.options || []).join(", ")}
                          onChange={(e) =>
                            setEditCustomQuestions((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                                  : item
                              )
                            )
                          }
                          className="h-7 text-[11px]"
                        />
                      )}
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        value={q.type}
                        onChange={(e) =>
                          setEditCustomQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, type: e.target.value as any } : item))
                          )
                        }
                        className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        <option value="TEXT">Short Text</option>
                        <option value="YES_NO">Yes / No</option>
                        <option value="SELECT">Dropdown Choice</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2 flex items-center gap-1.5 h-8">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) =>
                          setEditCustomQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, required: e.target.checked } : item))
                          )
                        }
                        className="w-3.5 h-3.5 rounded"
                      />
                      <span className="text-[11px] font-medium">Required</span>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditCustomQuestions((prev) => prev.filter((_, i) => i !== idx))}
                        className="h-8 w-8 p-0 text-red-500 hover:bg-red-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Target Batches */}
              <div className="space-y-2 pt-2">
                <Label className="font-bold text-xs">Eligible Graduation Batches</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {availableBatchOptions.map((b) => {
                    const isSel = editEligibleBatches.includes(b);
                    return (
                      <button
                        type="button"
                        key={b}
                        onClick={() => {
                          setEditEligibleBatches((prev) =>
                            isSel ? prev.filter((x) => x !== b) : [...prev, b].sort((x, y) => x - y)
                          );
                        }}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          isSel
                            ? "bg-primary text-primary-foreground border-primary shadow-xs ring-1 ring-primary/40"
                            : "bg-background text-muted-foreground border-border hover:bg-muted"
                        }`}
                      >
                        Class of {b}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 5: Job Description & Attachments */}
          <Card className="border-border/80 shadow-xs rounded-2xl bg-card">
            <CardHeader className="bg-muted/20 border-b border-border/80 p-5">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <CardTitle className="text-sm font-black uppercase tracking-wider text-foreground">
                  5. Job Description &amp; Attachments
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Write detailed job responsibilities and attach official recruitment brochures or JD documents.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="editJobDesc" className="text-xs font-semibold">Detailed Job Description &amp; Responsibilities</Label>
                <textarea
                  id="editJobDesc"
                  rows={5}
                  value={editJobDescription}
                  onChange={(e) => setEditJobDescription(e.target.value)}
                  placeholder="Describe the role requirements, technology stack, responsibilities, and selection parameters..."
                  className="w-full rounded-xl border border-input bg-background p-3.5 text-xs shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring leading-relaxed"
                />
              </div>

              <div className="p-4 rounded-2xl bg-muted/30 border border-border flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <Paperclip className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-foreground block">
                      {editAttachmentName || "Official Job Description (PDF/DOCX)"}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {editAttachmentUrl ? "Document attached & visible to candidates" : "Upload document to attach to drive"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.txt"
                      onChange={handleEditJdUpload}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploadingEditJd}
                      className="text-xs gap-1.5 pointer-events-none h-8 rounded-xl"
                    >
                      <FileUp className="w-3.5 h-3.5" />
                      {isUploadingEditJd ? "Uploading..." : editAttachmentUrl ? "Replace File" : "Upload Document"}
                    </Button>
                  </label>
                  {editAttachmentUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditAttachmentUrl("");
                        setEditAttachmentName("");
                      }}
                      className="text-xs text-muted-foreground hover:text-rose-600 p-1.5 rounded-md hover:bg-rose-500/10 transition-colors"
                      title="Remove attachment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 6: Hiring Process & Assessment Rounds */}
          <Card className="border-border/80 shadow-xs rounded-2xl bg-card">
            <CardHeader className="bg-muted/20 border-b border-border/80 p-5 flex flex-row items-center justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Layers className="w-5 h-5 text-primary" />
                  <CardTitle className="text-sm font-black uppercase tracking-wider text-foreground">
                    6. Hiring Process &amp; Assessment Rounds
                  </CardTitle>
                </div>
                <CardDescription className="text-xs mt-0.5">
                  Configure assessment phases, interview rounds, and evaluation modes.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddEditRound}
                className="h-8 text-xs gap-1 font-semibold rounded-xl"
              >
                + Add Assessment Round
              </Button>
            </CardHeader>
            <CardContent className="p-6 space-y-3">
              {editRounds.map((round, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-3.5 rounded-2xl bg-muted/20 border border-border shadow-2xs"
                >
                  <span className="w-8 h-8 rounded-xl bg-primary/10 text-primary font-black text-xs flex items-center justify-center shrink-0 border border-primary/20">
                    {idx + 1}
                  </span>
                  <Input
                    value={round.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEditRounds((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, name: val } : r))
                      );
                    }}
                    className="h-9 text-xs font-semibold flex-1 rounded-xl"
                    placeholder="Round Title (e.g. Technical Interview)"
                  />
                  <select
                    value={round.mode}
                    onChange={(e) => {
                      const val = e.target.value as any;
                      setEditRounds((prev) =>
                        prev.map((r, i) => (i === idx ? { ...r, mode: val } : r))
                      );
                    }}
                    className="h-9 rounded-xl border border-input bg-background px-3 text-xs font-medium"
                  >
                    <option value="ONLINE">Online Assessment</option>
                    <option value="VIDEO_CALL">Video Call / Virtual</option>
                    <option value="OFFLINE">On-Campus / Offline</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                  {editRounds.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveEditRound(idx)}
                      className="p-2 hover:text-rose-500 text-muted-foreground transition-colors hover:bg-rose-500/10 rounded-xl"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Sticky Bottom Actions Bar */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-card border border-border shadow-xl sticky bottom-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSavingEdit}
              onClick={() => setEditingDrive(null)}
              className="text-xs font-bold rounded-xl"
            >
              Cancel &amp; Return
            </Button>
            <Button
              type="submit"
              disabled={isSavingEdit || !isEditCompanyRegistered}
              className="px-6 gap-2 text-xs font-bold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-md shadow-primary/25"
            >
              {isSavingEdit ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...
                </>
              ) : !isEditCompanyRegistered ? (
                "Register Company First"
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Save &amp; Update Placement Drive
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Quick Register Modal available in edit view */}
        <Dialog open={showQuickRegisterModal} onOpenChange={setShowQuickRegisterModal}>
          <DialogContent className="max-w-md rounded-3xl p-6">
            <DialogHeader>
              <div className="flex items-center gap-3 mb-1">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-black text-foreground">
                    Register New Company
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Register this organization in your campus directory to enable posting placement drives.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {quickRegError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-medium">
                {quickRegError}
              </div>
            )}

            <form onSubmit={handleQuickRegisterSubmit} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label htmlFor="qr-name" className="text-xs font-bold">Company Legal Name *</Label>
                <Input
                  id="qr-name"
                  required
                  placeholder="e.g. Microsoft, Google"
                  value={quickRegName}
                  onChange={(e) => setQuickRegName(e.target.value)}
                  className="text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="qr-web" className="text-xs font-bold">Website</Label>
                <Input
                  id="qr-web"
                  placeholder="https://company.com"
                  value={quickRegWebsite}
                  onChange={(e) => setQuickRegWebsite(e.target.value)}
                  className="text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="qr-logo" className="text-xs font-bold">Logo URL</Label>
                <Input
                  id="qr-logo"
                  placeholder="https://company.com/logo.png"
                  value={quickRegLogo}
                  onChange={(e) => setQuickRegLogo(e.target.value)}
                  className="text-xs rounded-xl"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isQuickRegistering}
                  onClick={() => setShowQuickRegisterModal(false)}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isQuickRegistering || !quickRegName.trim()}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl"
                >
                  {isQuickRegistering ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : "Register & Select"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* PlaceFlow Sub-navigation Header */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="font-bold text-foreground flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5 text-primary" /> Jobs
          </span>
          <span>/</span>
          <span>Campus Recruitment Drives</span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <Link
            href="/admin/partner-network"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Partner Network &amp; TPO Chat
          </Link>
          <Link
            href="/admin/job-stats"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Job Stats
          </Link>
          <Link
            href="/admin/job-inf-jnf"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            INF & JNF
          </Link>
          <Link
            href="/admin/job-activity"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Job Activity
          </Link>
        </div>
      </div>

      {/* Main Header matching PlaceFlow Screenshot */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Jobs</h1>
          <p className="text-sm font-semibold text-primary mt-1">
            {campusDrives.length} Jobs Listed
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <span className="bg-muted/40 text-xs font-semibold px-3 py-2 border-r border-border text-muted-foreground">
              Company Name
            </span>
            <input
              type="text"
              placeholder="Search here..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="px-3 py-2 text-xs bg-transparent outline-hidden w-36 sm:w-56"
            />
            <button className="bg-primary hover:bg-primary/90 text-primary-foreground p-2.5 transition-colors">
              <Search className="w-4 h-4" />
            </button>
          </div>

          <Button
            onClick={() => setIsCreatingDrive(!isCreatingDrive)}
            className="gap-1.5 shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl"
          >
            <PlusCircle className="w-4 h-4" />
            {isCreatingDrive ? "View Drives List" : "+ Create"}
          </Button>
        </div>
      </div>

      {/* PlaceFlow Filter Chips Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <div className="px-3 py-1.5 rounded-full border border-primary/40 bg-primary/10 text-primary font-bold flex items-center gap-1 shrink-0 font-mono">
          <span>Apply By (Desc)</span>
        </div>

        <select
          value={filterBranch}
          onChange={(e) => setFilterBranch(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Branch: All</option>
          {activeTenant.branches.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>

        <select
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Job Type: All</option>
          <option value="FULL_TIME">Full Time</option>
          <option value="INTERNSHIP">Internship</option>
          <option value="HACKATHON">Hackathon</option>
        </select>

        <select
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Job Status: All</option>
          <option value="OPEN">Open For Application</option>
          <option value="CLOSED">Closed For Application</option>
        </select>

        <select
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Batch: All</option>
          <option value="2027">2027</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
        </select>

        <button
          onClick={() => {
            setFilterBranch("ALL");
            setSearchTerm("");
          }}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground font-semibold flex items-center gap-1 shrink-0"
        >
          <Filter className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* CREATE DRIVE FORM MODAL / PANEL */}
      {isCreatingDrive && (
        <Card className="border-primary/40 shadow-lg animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <CardTitle className="text-lg">Create New Placement Drive</CardTitle>
            </div>
            <CardDescription>
              Configure company details, CTC package, multi-branch eligibility rules, and hiring rounds.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            {driveFeedback && (
              <div
                className={`mb-6 p-4 rounded-xl border text-xs font-semibold flex items-center gap-2 animate-in fade-in ${
                  driveFeedback.type === "success"
                    ? "bg-primary/10 border-primary/30 text-primary"
                    : "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                }`}
              >
                {driveFeedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{driveFeedback.message}</span>
              </div>
            )}

            <form onSubmit={handleCreateDriveSubmit} className="space-y-6">
              {/* Basic Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="space-y-1.5 sm:col-span-2 lg:col-span-1">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="companyName" className="font-semibold text-xs flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5 text-primary" /> Registered Company *
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickRegName(companyName.trim());
                        setShowQuickRegisterModal(true);
                      }}
                      className="text-[11px] text-primary hover:underline font-bold flex items-center gap-0.5"
                    >
                      <PlusCircle className="w-3 h-3" /> Register New
                    </button>
                  </div>

                  <div className="relative">
                    <Input
                      id="companyName"
                      list="registered-companies-list"
                      placeholder="Select or type registered company..."
                      value={companyName}
                      onChange={(e) => handleSelectCompany(e.target.value)}
                      required
                      className={
                        companyName.trim()
                          ? isCompanyRegistered
                            ? "border-primary/50 pr-8 bg-primary/[0.02]"
                            : "border-amber-500/50 pr-8 bg-amber-500/[0.02]"
                          : ""
                      }
                    />
                    <datalist id="registered-companies-list">
                      {registeredCompanies.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.sector ? `${c.sector} · ${c.location || "On-Campus"}` : ""}
                        </option>
                      ))}
                    </datalist>
                    {companyName.trim() && (
                      <div className="absolute right-2.5 top-2.5 pointer-events-none">
                        {isCompanyRegistered ? (
                          <CheckCircle2 className="w-4 h-4 text-primary" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-500" />
                        )}
                      </div>
                    )}
                  </div>

                  {/* Registered Company Status Badge or Warning */}
                  {companyName.trim() ? (
                    isCompanyRegistered ? (
                      <p className="text-[11px] text-primary font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Registered company verified in directory
                      </p>
                    ) : (
                      <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-xs space-y-1.5 animate-in fade-in">
                        <div className="flex items-start gap-1.5 font-semibold text-[11px]">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>&quot;{companyName.trim()}&quot; is not registered. You cannot post a drive until this company is registered.</span>
                        </div>
                        <div className="flex items-center gap-2 pt-0.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              setQuickRegName(companyName.trim());
                              setShowQuickRegisterModal(true);
                            }}
                            className="h-6 text-[11px] bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-md px-2 gap-1"
                          >
                            <PlusCircle className="w-3 h-3" /> Register &quot;{companyName.trim()}&quot; Now
                          </Button>
                        </div>
                      </div>
                    )
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Pick a company from {registeredCompanies.length} registered campus partner(s).
                    </p>
                  )}

                  {/* Quick-select chips of existing registered companies */}
                  {registeredCompanies.length > 0 && (
                    <div className="space-y-1 pt-1.5">
                      <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider block">
                        Registered Partners (Click to Select):
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                        {registeredCompanies.map((c) => {
                          const isSelected =
                            companyName.trim().toLowerCase() === c.name.trim().toLowerCase();
                          return (
                            <button
                              type="button"
                              key={c.id}
                              onClick={() => handleSelectCompany(c.name)}
                              className={`text-[11px] px-2.5 py-0.5 rounded-full border transition-all flex items-center gap-1.5 font-medium ${
                                isSelected
                                  ? "bg-primary text-primary-foreground border-primary shadow-xs font-bold"
                                  : "bg-muted/40 hover:bg-muted text-foreground border-border"
                              }`}
                            >
                              <Building2 className="w-3 h-3 text-muted-foreground" />
                              {c.name}
                              {c.tier === "DREAM" && (
                                <span className="text-[9px] text-amber-500 font-bold">✨</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="roleTitle">Job Role / Designation *</Label>
                  <Input
                    id="roleTitle"
                    placeholder="e.g. Software Engineer, AI Research Intern"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="companyLogo" className="text-xs font-semibold flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5 text-primary" /> Company Logo / Photo
                    </Label>
                    <label className="cursor-pointer text-[11px] text-primary hover:underline font-bold flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      {isUploadingLogo ? "Uploading..." : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center shrink-0 overflow-hidden font-bold text-xs text-primary shadow-2xs">
                      {companyLogo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={companyLogo}
                          alt="Logo Preview"
                          className="w-full h-full object-contain p-1"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                    <Input
                      id="companyLogo"
                      placeholder="https://... or click Upload Photo"
                      value={companyLogo}
                      onChange={(e) => setCompanyLogo(e.target.value)}
                      className="text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="location">Work Location</Label>
                  <Input
                    id="location"
                    placeholder="e.g. Bangalore, Hyderabad, Pan-India"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="workMode">Work Mode</Label>
                  <select
                    id="workMode"
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                  >
                    <option value="ON_SITE">On-Site / Office</option>
                    <option value="HYBRID">Hybrid</option>
                    <option value="REMOTE">Remote / WFH</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="modeOfVisit">Mode of Visit</Label>
                  <select
                    id="modeOfVisit"
                    value={modeOfVisit}
                    onChange={(e) => setModeOfVisit(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                  >
                    <option value="ON_CAMPUS">On-Campus Visit</option>
                    <option value="VIRTUAL">Virtual / Online</option>
                    <option value="POOL_CAMPUS">Pool Campus</option>
                    <option value="OFF_CAMPUS">Off-Campus</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="ctcRange">Annual CTC / Range (e.g. 8 - 12 LPA)</Label>
                  <Input
                    id="ctcRange"
                    placeholder="e.g. 8 - 12 LPA or 14.5"
                    value={ctcRange}
                    onChange={(e) => {
                      setCtcRange(e.target.value);
                      const cleaned = e.target.value.replace(/[^0-9.-]/g, "");
                      if (cleaned.includes("-")) {
                        const parts = cleaned.split("-");
                        setCtcLpa(parts[1] || parts[0] || "");
                      } else {
                        setCtcLpa(cleaned);
                      }
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="stipend">Internship Stipend / Range (₹)</Label>
                  <Input
                    id="stipend"
                    placeholder="e.g. 25,000 - 35,000 / mo or 45000"
                    value={stipendRange || stipendPerMonth}
                    onChange={(e) => {
                      const val = e.target.value;
                      setStipendRange(val);
                      const nums = val
                        .replace(/,/g, "")
                        .split("-")
                        .map((p) => parseInt(p.replace(/[^0-9]/g, "")))
                        .filter((n) => !isNaN(n) && n > 0);
                      setStipendPerMonth(nums.length > 0 ? String(nums[nums.length - 1]) : "");
                    }}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="externalLink" className="flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 text-primary" /> External Application / Registration Link (If Applicable)
                  </Label>
                  <Input
                    id="externalLink"
                    type="url"
                    placeholder="https://careers.company.com/apply/..."
                    value={externalLink}
                    onChange={(e) => setExternalLink(e.target.value)}
                  />
                </div>
              </div>

              {/* Pre-Placement Talk (PPT) & Schedule (Direct Placement Calendar Sync) */}
              <div className="p-4 rounded-xl bg-primary/5 border border-primary/25 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <Label className="font-bold text-xs uppercase tracking-wider text-foreground">
                      Pre-Placement Talk (PPT) &amp; Calendar Schedule
                    </Label>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-primary/15 text-primary font-bold border border-primary/25">
                    ⚡ Auto-Syncs to Placement Calendar
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Specify PPT presentation schedule, mode, and hall/link. Automatically scheduled into the Placement Calendar for all students and TPOs.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div className="space-y-1">
                    <Label htmlFor="pptDate" className="text-xs font-semibold">PPT Date</Label>
                    <Input
                      id="pptDate"
                      type="date"
                      value={pptDate}
                      onChange={(e) => setPptDate(e.target.value)}
                      className="text-xs h-8.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pptTime" className="text-xs font-semibold">PPT Time</Label>
                    <Input
                      id="pptTime"
                      type="time"
                      value={pptTime}
                      onChange={(e) => setPptTime(e.target.value)}
                      className="text-xs h-8.5"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pptMode" className="text-xs font-semibold">PPT Mode</Label>
                    <select
                      id="pptMode"
                      value={pptMode}
                      onChange={(e) => setPptMode(e.target.value as any)}
                      className="w-full h-8.5 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs"
                    >
                      <option value="ONLINE">Online / Virtual</option>
                      <option value="VIDEO_CALL">Video Conference</option>
                      <option value="OFFLINE">On-Campus / Auditorium</option>
                      <option value="HYBRID">Hybrid</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="pptVenue" className="text-xs font-semibold">
                      {pptMode === "OFFLINE" ? "Auditorium / Hall" : "Meeting Link / Venue"}
                    </Label>
                    <Input
                      id="pptVenue"
                      placeholder={pptMode === "OFFLINE" ? "e.g. Main Auditorium" : "e.g. Google Meet Link"}
                      value={pptVenue}
                      onChange={(e) => setPptVenue(e.target.value)}
                      className="text-xs h-8.5"
                    />
                  </div>
                </div>
              </div>

              {/* Sector, Deadline & Dream Offer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 rounded-xl bg-muted/40 border border-border">
                <div className="space-y-1.5">
                  <Label htmlFor="sector">Sector / Domain</Label>
                  <select
                    id="sector"
                    value={sector}
                    onChange={(e) => setSector(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                  >
                    <option value="IT_PRODUCT">IT Product & SaaS</option>
                    <option value="IT_SERVICES">IT Services & Tech Consulting</option>
                    <option value="CORE_ENGINEERING">Core Engineering</option>
                    <option value="ANALYTICS_DATA_SCIENCE">Analytics & Data Science</option>
                    <option value="FINANCE_FINTECH">Finance & FinTech</option>
                    <option value="MANAGEMENT_CONSULTING">Management Consulting</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="deadline" className="flex items-center gap-1 font-semibold text-xs">
                    <Calendar className="w-3.5 h-3.5 text-primary" /> Deadline Date *
                  </Label>
                  <Input
                    id="deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="deadlineTime" className="flex items-center gap-1 font-semibold text-xs">
                    <Clock className="w-3.5 h-3.5 text-primary" /> Deadline Time (Auto-Close) *
                  </Label>
                  <Input
                    id="deadlineTime"
                    type="time"
                    value={deadlineTime}
                    onChange={(e) => setDeadlineTime(e.target.value)}
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="dreamOffer"
                    checked={isDreamOffer}
                    onChange={(e) => setIsDreamOffer(e.target.checked)}
                    className="w-4 h-4 text-primary rounded"
                  />
                  <Label htmlFor="dreamOffer" className="font-semibold text-xs cursor-pointer">
                    ✨ Dream Offer (Quota Exemption)
                  </Label>
                </div>
              </div>

              {/* Eligibility Criteria */}
              <div className="space-y-3">
                <Label className="font-bold text-sm">Branch Eligibility (Multi-select)</Label>
                <div className="flex flex-wrap gap-2">
                  {activeTenant.branches.map((branch) => {
                    const isSelected = selectedBranches.includes(branch);
                    return (
                      <button
                        type="button"
                        key={branch}
                        onClick={() => handleBranchToggle(branch)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                          isSelected
                            ? "bg-primary text-primary-foreground border-primary shadow-xs"
                            : "bg-background text-muted-foreground border-border hover:bg-muted"
                        }`}
                      >
                        {branch}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="minCgpa">Minimum CGPA Required</Label>
                    <Input
                      id="minCgpa"
                      type="number"
                      step="0.1"
                      value={minCgpa}
                      onChange={(e) => setMinCgpa(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="maxBacklogs">Max Active Backlogs Allowed</Label>
                    <Input
                      id="maxBacklogs"
                      type="number"
                      value={maxBacklogs}
                      onChange={(e) => setMaxBacklogs(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="genderPreference">Gender Eligibility</Label>
                    <select
                      id="genderPreference"
                      value={genderPreference}
                      onChange={(e) => setGenderPreference(e.target.value)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs"
                    >
                      <option value="Any">Any / All Genders</option>
                      <option value="Female Only">Female Only</option>
                      <option value="Male Only">Male Only</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                {/* Custom Application Questions Builder (Create) */}
                <div className="space-y-3 pt-4 border-t border-border/70">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label className="font-bold text-sm flex items-center gap-1.5">
                        <HelpCircle className="w-4 h-4 text-primary" /> Application Questions ({customQuestions.length})
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        Add custom questions that students must answer while applying for this drive.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setCustomQuestions((prev) => [
                          ...prev,
                          { id: `q_${Date.now()}_${prev.length}`, question: "", type: "TEXT", required: true },
                        ])
                      }
                      className="text-xs gap-1"
                    >
                      <PlusCircle className="w-3.5 h-3.5" /> Add Question
                    </Button>
                  </div>

                  {customQuestions.map((q, idx) => (
                    <div key={q.id} className="p-3 rounded-xl bg-muted/30 border border-border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                      <div className="sm:col-span-6 space-y-1">
                        <Input
                          placeholder={`Question #${idx + 1} (e.g. Are you willing to relocate?)`}
                          value={q.question}
                          onChange={(e) =>
                            setCustomQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, question: e.target.value } : item))
                            )
                          }
                          className="h-8 text-xs"
                        />
                        {q.type === "SELECT" && (
                          <Input
                            placeholder="Comma-separated options (e.g. Bangalore, Hyderabad, Remote)"
                            value={(q.options || []).join(", ")}
                            onChange={(e) =>
                              setCustomQuestions((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, options: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                                    : item
                                )
                              )
                            }
                            className="h-7 text-[11px]"
                          />
                        )}
                      </div>
                      <div className="sm:col-span-3">
                        <select
                          value={q.type}
                          onChange={(e) =>
                            setCustomQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, type: e.target.value as any } : item))
                            )
                          }
                          className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs"
                        >
                          <option value="TEXT">Short Text</option>
                          <option value="YES_NO">Yes / No</option>
                          <option value="SELECT">Dropdown Choice</option>
                        </select>
                      </div>
                      <div className="sm:col-span-2 flex items-center gap-1.5 h-8">
                        <input
                          type="checkbox"
                          checked={q.required}
                          onChange={(e) =>
                            setCustomQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, required: e.target.checked } : item))
                            )
                          }
                          className="w-3.5 h-3.5 rounded"
                        />
                        <span className="text-[11px] font-medium">Required</span>
                      </div>
                      <div className="sm:col-span-1 flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setCustomQuestions((prev) => prev.filter((_, i) => i !== idx))}
                          className="h-8 w-8 p-0 text-red-500 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Eligible Batches (Feature 6) */}
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between">
                    <Label className="font-semibold text-xs">Eligible Graduation Batches</Label>
                    <span className="text-[11px] text-muted-foreground">
                      Selected: {eligibleBatches.length > 0 ? eligibleBatches.map(b => `Class of ${b}`).join(", ") : "All Batches"}
                    </span>
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2">
                    {availableBatchOptions.map((b) => {
                      const isSel = eligibleBatches.includes(b);
                      return (
                        <button
                          type="button"
                          key={b}
                          onClick={() => {
                            setEligibleBatches((prev) =>
                              isSel ? prev.filter((x) => x !== b) : [...prev, b].sort((x, y) => x - y)
                            );
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                            isSel
                              ? "bg-primary text-primary-foreground border-primary shadow-2xs ring-1 ring-primary/40"
                              : "bg-background text-muted-foreground border-border hover:bg-muted"
                          }`}
                        >
                          Class of {b}
                        </button>
                      );
                    })}
                  </div>

                  {/* Add Custom Batch Manually */}
                  <div className="flex items-center gap-2 pt-1 max-w-xs">
                    <Input
                      type="number"
                      placeholder="Add custom batch (e.g. 2028)"
                      value={customBatchInput}
                      onChange={(e) => setCustomBatchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddCustomBatch();
                        }
                      }}
                      className="h-8 text-xs font-mono"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleAddCustomBatch}
                      disabled={!customBatchInput.trim()}
                      className="h-8 text-xs shrink-0 font-medium"
                    >
                      + Add Batch
                    </Button>
                  </div>
                </div>

                {/* JD Document Attachment (Feature 6) */}
                <div className="space-y-1.5 border border-dashed border-border rounded-xl p-4 bg-muted/20">
                  <Label className="font-semibold text-xs flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-primary" /> Official Job Description (JD Attachment)
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    Upload official company recruitment brochure, eligibility guidelines, or JD PDF.
                  </p>
                  <div className="flex items-center gap-3 pt-1">
                    <label className="cursor-pointer">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx"
                        onChange={handleJdUpload}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploadingJd}
                        className="text-xs gap-1.5 pointer-events-none"
                      >
                        <FileUp className="w-3.5 h-3.5" />
                        {isUploadingJd ? "Uploading..." : "Upload JD Attachment"}
                      </Button>
                    </label>
                    {attachmentUrl && (
                      <span className="text-xs text-primary font-semibold flex items-center gap-1 font-mono">
                        <CheckCircle2 className="w-4 h-4" /> {attachmentName || "Attached"}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Hiring Rounds Configurator */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="font-bold text-sm">Hiring Process & Rounds</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddRound}
                    className="text-xs gap-1"
                  >
                    + Add Round
                  </Button>
                </div>

                <div className="space-y-2">
                  {rounds.map((round, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border"
                    >
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <Input
                        value={round.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setRounds((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, name: val } : r))
                          );
                        }}
                        className="h-8 text-sm"
                        placeholder="Round Title"
                      />
                      <select
                        value={round.mode}
                        onChange={(e) => {
                          const val = e.target.value as any;
                          setRounds((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, mode: val } : r))
                          );
                        }}
                        className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                      >
                        <option value="ONLINE">Online Assessment</option>
                        <option value="VIDEO_CALL">Video Call</option>
                        <option value="OFFLINE">On-Campus / Offline</option>
                        <option value="HYBRID">Hybrid</option>
                      </select>
                      {rounds.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRound(idx)}
                          className="p-1 hover:text-red-500 text-muted-foreground transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Job Description */}
              <div className="space-y-1.5">
                <Label htmlFor="jobDesc">Job Description & Responsibilities</Label>
                <textarea
                  id="jobDesc"
                  rows={4}
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Describe the role requirements, technology stack, and expectations..."
                  className="w-full rounded-md border border-input bg-background p-3 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSubmittingDrive}
                  onClick={() => setIsCreatingDrive(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmittingDrive || !isCompanyRegistered}
                  className="gap-2"
                >
                  {isSubmittingDrive ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Publishing Drive...
                    </>
                  ) : !isCompanyRegistered && companyName.trim() ? (
                    "Register Company First to Publish"
                  ) : (
                    "Publish Placement Drive"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* DRIVES LIST & PIPELINE MANAGER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Drives Directory */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
            Active Placement Drives ({campusDrives.length})
          </div>

          <div className="space-y-2.5">
            {campusDrives.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No placement drives found"
                description="There are currently no active placement drives matching your filters. Create your first drive to start receiving applications."
                action={
                  <Button onClick={() => setIsCreatingDrive(true)} size="sm">
                    + Create New Drive
                  </Button>
                }
              />
            ) : (
              campusDrives.map((drive) => {
              const isSelected = selectedDrive?.id === drive.id;
              const appCount = applications.filter((a) => a.driveId === drive.id).length;

              return (
                <div
                  key={drive.id}
                  onClick={() => setSelectedDriveId(drive.id)}
                  className={`p-4 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "bg-primary/5 border-primary shadow-sm ring-1 ring-primary/30"
                      : "bg-card border-border hover:border-primary/40 hover:bg-muted/30"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-muted p-1.5 flex items-center justify-center border border-border shrink-0">
                        {drive.companyLogo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={drive.companyLogo} alt={drive.companyName} className="w-full h-full object-contain" />
                        ) : (
                          <Building2 className="w-5 h-5 text-primary" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-sm text-foreground">{drive.companyName}</span>
                          {drive.isDreamOffer && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                              Dream
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">{drive.roleTitle}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-foreground bg-secondary px-2 py-0.5 rounded-full">
                        ₹{drive.ctcRange || (drive.ctcLpa ? `${drive.ctcLpa} LPA` : "Competitive")}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditModal(drive);
                        }}
                        title="Edit Placement Drive"
                        className="p-1 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDriveToDelete(drive);
                        }}
                        title="Delete Placement Drive"
                        className="p-1 rounded-md text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-border/60 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1 font-medium text-foreground">
                      <Users className="w-3.5 h-3.5 text-primary" /> {appCount} Candidates
                    </span>
                    <span>Min CGPA: <strong>{drive.minCgpa}</strong></span>
                    <span>Deadline: {new Date(drive.deadline).toLocaleDateString()}</span>
                  </div>
                </div>
              );
            }))}
          </div>
        </div>

        {/* Right Column: Candidate Pipeline for Selected Drive */}
        <div className="lg:col-span-7 space-y-4">
          {selectedDrive ? (
            <Card className="shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between pb-3 border-b border-border">
                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-lg font-bold">{selectedDrive.companyName} - Candidate Pipeline</CardTitle>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">
                      {selectedDrive.roleTitle}
                    </span>
                  </div>
                  <CardDescription className="text-xs mt-1">
                    Advance candidates through hiring rounds or mark final selections.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenEditModal(selectedDrive)}
                    className="gap-1.5 text-xs shadow-xs text-primary border-primary/30 hover:bg-primary/10 font-semibold"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-primary" /> Edit Drive
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setBroadcastModalDrive(selectedDrive)}
                    className="gap-1.5 text-xs shadow-xs text-primary border-primary/40 hover:bg-primary/10 font-semibold"
                  >
                    <Radio className="w-3.5 h-3.5 text-primary" /> Broadcast Alert
                  </Button>
                  {/* Download Applicants Dropdown */}
                  <div className="relative">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsDriveExportMenuOpen(!isDriveExportMenuOpen)}
                      disabled={isExportingApplicants}
                      className="gap-1.5 text-xs shadow-xs text-foreground border-border hover:border-primary hover:text-primary font-semibold cursor-pointer"
                    >
                      {isExportingApplicants ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-primary" />
                      )}
                      <span>Download Applicants (.xlsx)</span>
                      <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform ${isDriveExportMenuOpen ? "rotate-180" : ""}`} />
                    </Button>

                    {isDriveExportMenuOpen && (
                      <>
                        <div
                          className="fixed inset-0 z-40"
                          onClick={() => setIsDriveExportMenuOpen(false)}
                        />
                        <div className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-card border border-border shadow-xl p-2 z-50 text-xs space-y-1 animate-in fade-in zoom-in-95 duration-100">
                          <div className="px-2 py-1 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                            Applicants Export ({driveApplications.length} applied)
                          </div>

                          <button
                            type="button"
                            onClick={() => downloadApplicantsExcel(applicantBranchFilter, false)}
                            className="w-full text-left p-2 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors flex items-start gap-2.5 group cursor-pointer"
                          >
                            <FileSpreadsheet className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                            <div>
                              <div className="font-semibold text-foreground group-hover:text-primary">
                                {applicantBranchFilter !== "ALL"
                                  ? `Download ${applicantBranchFilter} Applicants`
                                  : `Download All Applicants (.xlsx)`}
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                Standard 10-column Excel with clickable resumes
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadApplicantsExcel("ALL", true)}
                            className="w-full text-left p-2 rounded-xl hover:bg-primary/10 hover:text-primary transition-colors flex items-start gap-2.5 group cursor-pointer"
                          >
                            <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <div>
                              <div className="font-semibold text-foreground group-hover:text-primary">
                                Branch-Wise Multi-Sheet Workbook
                              </div>
                              <div className="text-[10px] text-muted-foreground">
                                Separate sheet tab per B.Tech &amp; M.Tech branch
                              </div>
                            </div>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDriveToDelete(selectedDrive)}
                    className="gap-1.5 text-xs shadow-xs text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-50 dark:hover:bg-rose-950/20 font-semibold"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" /> Delete Drive
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="p-4 space-y-4">
                {/* Eligibility Engine KPI Summary */}
                <div className="grid grid-cols-3 gap-3 p-3 bg-muted/40 rounded-xl border border-border">
                  <div className="text-center">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      Total Eligible
                    </div>
                    <div className="text-lg font-extrabold text-foreground">{totalEligible}</div>
                    <div className="text-[10px] text-muted-foreground">Satisfy all criteria</div>
                  </div>
                  <div className="text-center border-x border-border/60">
                    <div className="text-[10px] uppercase font-bold text-primary tracking-wider">
                      Total Applied
                    </div>
                    <div className="text-lg font-extrabold text-primary">{totalApplied}</div>
                    <div className="text-[10px] text-muted-foreground">In active pipeline</div>
                  </div>
                  <div className="text-center">
                    <div className="text-[10px] uppercase font-bold text-amber-600 tracking-wider">
                      Total Not Applied
                    </div>
                    <div className="text-lg font-extrabold text-amber-600">{totalNotApplied}</div>
                    <div className="text-[10px] text-muted-foreground">Pending application</div>
                  </div>
                </div>

                {/* Job Posting Full Detail Overview (Feature 6) */}
                <div className="p-3.5 rounded-xl bg-muted/20 border border-border space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold bg-secondary px-2.5 py-0.5 rounded-full text-foreground flex items-center gap-1 text-[11px]">
                        <Clock className="w-3 h-3 text-amber-500" />
                        {(() => {
                          const diff = Math.ceil(
                            (new Date(selectedDrive.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                          );
                          if (diff > 1) return `${diff} Days Left`;
                          if (diff === 1) return "1 Day Left";
                          if (diff === 0) return "Closes Today";
                          return "Expired / Closed";
                        })()}
                      </span>
                      <span className="text-[11px] font-bold text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20 font-mono">
                        ₹{selectedDrive.ctcRange || (selectedDrive.ctcLpa ? `${selectedDrive.ctcLpa} LPA` : "Competitive")}
                      </span>
                      <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {selectedDrive.createdAt ? `Posted on ${new Date(selectedDrive.createdAt).toLocaleDateString()}` : "Active"}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold">
                        {selectedDrive.offerTypes?.join(", ") || "FULL_TIME"}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        Location: <strong>{selectedDrive.location || "Pan-India"}</strong>
                        {selectedDrive.workMode ? ` (${selectedDrive.workMode.replace("_", "-")})` : ""}
                      </span>
                      {selectedDrive.modeOfVisit && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-muted text-foreground font-semibold border border-border">
                          Visit: {selectedDrive.modeOfVisit.replace("_", " ")}
                        </span>
                      )}
                      {(selectedDrive.stipendRange || (selectedDrive.stipendPerMonth ?? 0) > 0) && (
                        <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 font-mono">
                          Stipend: {selectedDrive.stipendRange || `₹${selectedDrive.stipendPerMonth?.toLocaleString()}/mo`}
                        </span>
                      )}
                      {selectedDrive.genderPreference && selectedDrive.genderPreference !== "Any" && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-bold border border-amber-500/30">
                          {selectedDrive.genderPreference}
                        </span>
                      )}
                    </div>

                    {selectedDrive.externalLink && (
                      <a
                        href={selectedDrive.externalLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground border border-border font-bold text-[11px] hover:bg-secondary/80 transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>External Registration Link</span>
                      </a>
                    )}

                    {selectedDrive.attachmentUrl && (
                      <a
                        href={selectedDrive.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/20 font-bold text-[11px] hover:bg-primary/20 transition-colors font-mono"
                      >
                        <Download className="w-3 h-3" />
                        <span>JD: {selectedDrive.attachmentName || "View Document"}</span>
                      </a>
                    )}
                  </div>

                  {/* Pre-Placement Talk Scheduled Highlight */}
                  {selectedDrive.pptDate && (
                    <div className="p-3 rounded-xl bg-primary/10 border border-primary/25 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-primary/20 text-primary flex items-center justify-center shrink-0">
                          <Calendar className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="font-bold text-foreground text-xs flex items-center gap-1.5">
                            <span>Pre-Placement Talk (PPT) Scheduled</span>
                            <span className="text-[10px] px-2 py-0.2 rounded-full bg-primary text-primary-foreground font-semibold">
                              {selectedDrive.pptMode || "ONLINE"}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            📅 {new Date(selectedDrive.pptDate).toLocaleDateString()} {selectedDrive.pptTime ? `at ${selectedDrive.pptTime}` : ""}
                            {selectedDrive.pptVenue ? ` · ${selectedDrive.pptVenue}` : ""}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] text-primary font-bold px-2 py-1 rounded-md bg-card border border-primary/20 shadow-2xs self-start sm:self-auto">
                        Synced to Placement Calendar ✓
                      </span>
                    </div>
                  )}

                  <div>
                    <span className="font-bold text-foreground block mb-0.5">About the Job:</span>
                    <p className="text-muted-foreground leading-relaxed line-clamp-2">
                      {selectedDrive.jobDescription}
                    </p>
                  </div>

                  {/* Structured Hiring Process Stages */}
                  {selectedDrive.rounds && selectedDrive.rounds.length > 0 && (
                    <div className="pt-2 border-t border-border/60">
                      <span className="font-bold text-foreground block mb-1.5">
                        Hiring Process &amp; Stages ({selectedDrive.rounds.length} Rounds):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {selectedDrive.rounds.map((rnd) => (
                          <div
                            key={rnd.roundNumber}
                            className="p-2 rounded-lg bg-card border border-border text-[11px] space-y-0.5"
                          >
                            <div className="font-bold text-foreground truncate">
                              Round {rnd.roundNumber}: {rnd.name}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              Mode: {rnd.mode} {rnd.venue ? `• ${rnd.venue}` : ""}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Company Profile Link & Past Hiring Stats */}
                  {selectedDrive.company && (
                    <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Recruiter: <strong className="text-foreground">{selectedDrive.company.name}</strong></span>
                      <span>Last Year Hires: <strong className="text-primary">{selectedDrive.company.lastYearHires || 0}</strong></span>
                      <span>Past Avg CTC: <strong className="text-foreground">{selectedDrive.company.lastYearAvgCtc ? `₹${selectedDrive.company.lastYearAvgCtc} LPA` : "N/A"}</strong></span>
                    </div>
                  )}
                </div>

                {/* Reminder Feedback Banner */}
                {reminderMessage && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-semibold animate-in fade-in">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{reminderMessage}</span>
                    </div>
                    <button onClick={() => setReminderMessage(null)} className="font-bold hover:opacity-75">
                      ✕
                    </button>
                  </div>
                )}

                {/* Pipeline Tabs */}
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActivePipelineTab("APPLIED")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        activePipelineTab === "APPLIED"
                          ? "bg-primary text-primary-foreground shadow-2xs"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                    >
                      Applied Candidates ({filteredDriveApplications.length}
                      {applicantBranchFilter !== "ALL" ? ` of ${totalApplied}` : ""})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActivePipelineTab("ELIGIBLE_NOT_APPLIED")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        activePipelineTab === "ELIGIBLE_NOT_APPLIED"
                          ? "bg-amber-500 text-white shadow-2xs"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                    >
                      Eligible (Not Applied) ({filteredEligibleNotApplied.length}
                      {applicantBranchFilter !== "ALL" ? ` of ${totalNotApplied}` : ""})
                    </button>
                  </div>

                  {activePipelineTab === "ELIGIBLE_NOT_APPLIED" && filteredEligibleNotApplied.length > 0 && (
                    <Button
                      size="sm"
                      disabled={reminderSending}
                      onClick={() => handleSendReminder(filteredEligibleNotApplied.map((s) => s.id))}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs gap-1.5 h-8 shadow-xs"
                    >
                      {reminderSending ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      Send Reminder to {applicantBranchFilter !== "ALL" ? applicantBranchFilter : "All"} ({filteredEligibleNotApplied.length})
                    </Button>
                  )}
                </div>

                {/* Search & Branch Filter */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder={
                        activePipelineTab === "APPLIED"
                          ? "Search applied candidates by name, roll no..."
                          : "Search eligible unapplied candidates..."
                      }
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-9 text-xs"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0 hidden sm:block" />
                    <select
                      value={applicantBranchFilter}
                      onChange={(e) => setApplicantBranchFilter(e.target.value)}
                      className="h-9 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground shadow-2xs font-medium focus:ring-1 focus:ring-primary focus:outline-hidden min-w-[170px]"
                    >
                      <option value="ALL">All Branches</option>
                      <optgroup label="Degree Level">
                        <option value="DEGREE:BTECH">All B.Tech Branches</option>
                        <option value="DEGREE:MTECH">All M.Tech Branches</option>
                      </optgroup>
                      <optgroup label="B.Tech Branches (Undergraduate)">
                        {BTECH_BRANCHES.map((b) => (
                          <option key={`drive-btech-${b.code}`} value={b.code}>
                            {b.code} - {b.name}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="M.Tech Branches (Postgraduate)">
                        {MTECH_BRANCHES.map((m) => (
                          <option key={`drive-mtech-${m.code}`} value={m.code}>
                            {m.code} - {m.name}
                          </option>
                        ))}
                      </optgroup>
                      {activeTenant.branches && activeTenant.branches.length > 0 && (
                        <optgroup label="Campus Registered Branches">
                          {activeTenant.branches.map((b) => (
                            <option key={`drive-campus-${b}`} value={b}>
                              {b}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>

                    {applicantBranchFilter !== "ALL" && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setApplicantBranchFilter("ALL")}
                        className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground"
                        title="Clear branch filter"
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Active Branch Download Pill */}
                {applicantBranchFilter !== "ALL" && (
                  <div className="flex items-center justify-between p-2 rounded-lg bg-primary/10 border border-primary/20 text-xs">
                    <span className="text-primary font-medium">
                      Showing <strong>{filteredDriveApplications.length}</strong> applicants in <strong>{applicantBranchFilter}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadApplicantsExcel(applicantBranchFilter, false)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary text-primary-foreground font-semibold text-[11px] hover:bg-primary/90 transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3 h-3" />
                      <span>Download {applicantBranchFilter} (.xlsx)</span>
                    </button>
                  </div>
                )}

                {/* TAB 1: Applied Candidates List */}
                {activePipelineTab === "APPLIED" && (
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {filteredDriveApplications.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground text-sm">
                        {driveApplications.length === 0
                          ? "No applications submitted yet for this drive."
                          : `No applicants found matching branch "${applicantBranchFilter}".`}
                      </div>
                    ) : (
                      filteredDriveApplications.map((app) => {
                        const student = students.find((s) => s.id === app.studentId);
                        if (!student) return null;

                        if (
                          searchTerm &&
                          !student.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
                          !student.rollNo.toLowerCase().includes(searchTerm.toLowerCase())
                        ) {
                          return null;
                        }

                        return (
                          <div
                            key={app.id}
                            className="p-3 rounded-xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs hover:border-primary/40 transition-all"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center font-bold text-xs text-primary shrink-0">
                                {student.name.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-sm">{student.name}</span>
                                  <span className="text-[11px] font-mono text-muted-foreground">{student.rollNo}</span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-secondary text-secondary-foreground">
                                    {student.branch}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                                  <span>CGPA: <strong className="text-foreground">{student.cgpa}</strong></span>
                                  <span>•</span>
                                  <span>Backlogs: <strong>{student.activeBacklogs}</strong></span>
                                  <span>•</span>
                                  <span className="text-primary font-mono font-medium">Current: Round {app.currentRound}</span>
                                </div>
                                {app.customAnswers &&
                                  Object.keys(app.customAnswers).length > 0 &&
                                  Array.isArray(selectedDrive.customQuestions) && (
                                    <div className="mt-2 pt-2 border-t border-border/60 space-y-1 text-[11px]">
                                      {selectedDrive.customQuestions.map((q) => {
                                        const ans = app.customAnswers?.[q.id];
                                        if (!ans) return null;
                                        return (
                                          <div key={q.id} className="text-muted-foreground">
                                            <span className="font-semibold text-foreground">{q.question}:</span>{" "}
                                            <span>{ans}</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                              </div>
                            </div>

                            {/* Round Actions */}
                            <div className="flex items-center gap-1.5 self-end sm:self-center">
                              {app.status !== "SELECTED" && app.status !== "REJECTED" ? (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      updateApplicationStatus(
                                        app.id,
                                        "IN_PROGRESS",
                                        Math.min(app.currentRound + 1, selectedDrive.rounds.length || 4)
                                      )
                                    }
                                    className="h-8 text-xs gap-1"
                                  >
                                    Next Round <ChevronRight className="w-3.5 h-3.5" />
                                  </Button>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => updateApplicationStatus(app.id, "SELECTED")}
                                    className="h-8 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Select (Place)
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => updateApplicationStatus(app.id, "REJECTED")}
                                    className="h-8 text-xs text-red-500 hover:bg-red-50 hover:text-red-600"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </Button>
                                </>
                              ) : app.status === "SELECTED" ? (
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="flex items-center gap-1 text-xs font-bold text-primary bg-primary/10 px-2.5 py-1 rounded-full border border-primary/20 font-mono">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Selected / Placed
                                  </span>
                                  {app.offerLetterUrl ? (
                                    <a
                                      href={app.offerLetterUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 px-2.5 py-1 rounded-md border border-primary/20 transition-colors shadow-2xs font-mono"
                                    >
                                      <Download className="w-3.5 h-3.5 text-primary" />
                                      <span>Offer Letter</span>
                                    </a>
                                  ) : (
                                    <span className="text-[11px] text-muted-foreground italic px-1">
                                      No offer letter uploaded yet
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="flex items-center gap-1 text-xs font-bold text-red-500 bg-red-500/10 px-2.5 py-1 rounded-full border border-red-500/20">
                                  <XCircle className="w-3.5 h-3.5" /> Rejected
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}

                {/* TAB 2: Eligible Candidates Who Have NOT Applied Yet */}
                {activePipelineTab === "ELIGIBLE_NOT_APPLIED" && (
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {filteredEligibleNotApplied.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground text-sm space-y-2">
                        <CheckCircle2 className="w-8 h-8 text-primary mx-auto" />
                        <div className="font-semibold text-foreground">
                          {applicantBranchFilter !== "ALL"
                            ? `All eligible ${applicantBranchFilter} candidates have applied!`
                            : "100% Application Conversion!"}
                        </div>
                        <p className="text-xs">
                          {applicantBranchFilter !== "ALL"
                            ? `No unapplied eligible students in ${applicantBranchFilter}.`
                            : `All ${totalEligible} eligible students have applied to this placement drive.`}
                        </p>
                      </div>
                    ) : (
                      filteredEligibleNotApplied
                        .filter((student) => {
                          if (!searchTerm) return true;
                          return (
                            student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            student.rollNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            student.branch.toLowerCase().includes(searchTerm.toLowerCase())
                          );
                        })
                        .map((student) => (
                          <div
                            key={student.id}
                            className="p-3 rounded-xl bg-card border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs hover:border-amber-500/40 transition-all"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-amber-500/10 flex items-center justify-center font-bold text-xs text-amber-600 shrink-0">
                                {student.name.charAt(0)}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-sm">{student.name}</span>
                                  <span className="text-[11px] font-mono text-muted-foreground">{student.rollNo}</span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-secondary text-secondary-foreground">
                                    {student.branch}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded font-semibold bg-primary/10 text-primary border border-primary/20 font-mono">
                                    Eligible
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                                  <span>CGPA: <strong className="text-foreground">{student.cgpa}</strong></span>
                                  <span>•</span>
                                  <span>Batch: <strong>{student.batch}</strong></span>
                                  <span>•</span>
                                  <span>Backlogs: <strong>{student.activeBacklogs}</strong></span>
                                </div>
                              </div>
                            </div>

                            <Button
                              variant="outline"
                              size="sm"
                              disabled={reminderSending}
                              onClick={() => handleSendReminder([student.id])}
                              className="text-xs gap-1.5 border-amber-500/30 text-amber-600 hover:bg-amber-500/10 self-end sm:self-center"
                            >
                              <Mail className="w-3.5 h-3.5" /> Send Reminder
                            </Button>
                          </div>
                        ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="border border-border/80 rounded-2xl bg-card p-6">
              <EmptyState
                icon={Users}
                title="Select a placement drive"
                description="Choose an active drive from the left directory to inspect candidate applications, track rounds, and advance students through the pipeline."
              />
            </div>
          )}
        </div>
      </div>

      {/* Broadcast WhatsApp & Telegram Modal */}
      {broadcastModalDrive && (
        <BroadcastModal
          isOpen={!!broadcastModalDrive}
          onClose={() => setBroadcastModalDrive(null)}
          companyName={broadcastModalDrive.companyName}
          roleTitle={broadcastModalDrive.roleTitle}
          deadline={new Date(broadcastModalDrive.deadline).toLocaleDateString()}
          targetCount={applications.filter((a) => a.driveId === broadcastModalDrive.id).length || students.length}
        />
      )}



      {/* Quick Register Company Modal */}
      <Dialog open={showQuickRegisterModal} onOpenChange={setShowQuickRegisterModal}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-black text-foreground">
                  Register New Company
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Register this organization in your campus directory to enable posting placement drives.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {quickRegError && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{quickRegError}</span>
            </div>
          )}

          <form onSubmit={handleQuickRegisterSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="quickRegName" className="text-xs font-semibold">Company Name *</Label>
              <Input
                id="quickRegName"
                placeholder="e.g. Google, Microsoft, Adobe"
                value={quickRegName}
                onChange={(e) => setQuickRegName(e.target.value)}
                required
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="quickRegSector" className="text-xs font-semibold">Sector / Domain</Label>
                <select
                  id="quickRegSector"
                  value={quickRegSector}
                  onChange={(e) => setQuickRegSector(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
                >
                  <option value="IT_PRODUCT">IT Product & SaaS</option>
                  <option value="IT_SERVICES">IT Services & Tech Consulting</option>
                  <option value="CORE_ENGINEERING">Core Engineering</option>
                  <option value="ANALYTICS_DATA_SCIENCE">Analytics & Data Science</option>
                  <option value="FINANCE_FINTECH">Finance & FinTech</option>
                  <option value="MANAGEMENT_CONSULTING">Management Consulting</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="quickRegTier" className="text-xs font-semibold">Company Tier</Label>
                <select
                  id="quickRegTier"
                  value={quickRegTier}
                  onChange={(e) => setQuickRegTier(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
                >
                  <option value="TIER_1">Tier 1 (Dream / Super Dream)</option>
                  <option value="TIER_2">Tier 2 (Core / Marquee)</option>
                  <option value="TIER_3">Tier 3 (Mass / Regular)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="quickRegWebsite" className="text-xs font-semibold">Official Website</Label>
                <Input
                  id="quickRegWebsite"
                  placeholder="https://..."
                  value={quickRegWebsite}
                  onChange={(e) => setQuickRegWebsite(e.target.value)}
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quickRegLocation" className="text-xs font-semibold">Headquarters / Location</Label>
                <Input
                  id="quickRegLocation"
                  placeholder="e.g. Bangalore, Hyderabad"
                  value={quickRegLocation}
                  onChange={(e) => setQuickRegLocation(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="quickRegLogo" className="text-xs font-semibold">Company Logo URL (Optional)</Label>
              <Input
                id="quickRegLogo"
                placeholder="https://... (SVG / PNG)"
                value={quickRegLogo}
                onChange={(e) => setQuickRegLogo(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isQuickRegistering}
                onClick={() => setShowQuickRegisterModal(false)}
                className="text-xs"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isQuickRegistering || !quickRegName.trim()}
                className="text-xs gap-1.5 bg-primary text-primary-foreground font-bold"
              >
                {isQuickRegistering ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Registering...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Register & Continue
                  </>
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Accessible Confirmation Dialog */}
      <ConfirmDialog
        open={!!driveToDelete}
        onOpenChange={(open) => !open && setDriveToDelete(null)}
        title="Delete Placement Drive"
        itemName={driveToDelete ? `${driveToDelete.companyName} (${driveToDelete.roleTitle})` : undefined}
        description={`Are you sure you want to delete ${driveToDelete?.companyName} (${driveToDelete?.roleTitle})? All student candidate applications for this drive will be archived.`}
        confirmLabel="Delete Drive"
        onConfirm={handleConfirmDeleteDrive}
      />
    </div>
  );
}

export default function DrivesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading Placement Drives...</div>}>
      <DrivesContent />
    </Suspense>
  );
}
