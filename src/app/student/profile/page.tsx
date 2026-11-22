"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  User,
  GraduationCap,
  FileText,
  Upload,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  Globe,
  Link2,
  Code2,
  Lock,
  Clock,
  AlertCircle,
  FileCheck,
  XCircle,
  Loader2,
  ExternalLink,
  Download,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  Mail,
  Send,
  Sparkles,
  Sun,
  Phone,
  BookOpen,
  School,
  Building,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { secureFetch } from "@/lib/api-client";
import { downloadFile } from "@/lib/download";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { BTECH_BRANCHES, MTECH_BRANCHES } from "@/lib/branches";

export default function StudentProfilePage() {
  const { activeStudent, updateStudentProfile, refreshData } = useAppState();

  const [name, setName] = useState(activeStudent.name);
  const [phone, setPhone] = useState(activeStudent.phone || "");
  const [branch, setBranch] = useState(activeStudent.branch || "CSE");
  const [activeBacklogs, setActiveBacklogs] = useState(activeStudent.activeBacklogs.toString());
  
  // 10th Standard Academic Details
  const [tenthPercentage, setTenthPercentage] = useState(
    activeStudent.tenthPercentage !== null && activeStudent.tenthPercentage !== undefined
      ? activeStudent.tenthPercentage.toString()
      : ""
  );
  const [tenthSchool, setTenthSchool] = useState(activeStudent.tenthSchool || "");
  const [tenthBoard, setTenthBoard] = useState(activeStudent.tenthBoard || "");
  const [tenthPassingYear, setTenthPassingYear] = useState(
    activeStudent.tenthPassingYear ? activeStudent.tenthPassingYear.toString() : ""
  );

  // 12th / Intermediate Academic Details
  const [twelfthPercentage, setTwelfthPercentage] = useState(
    activeStudent.twelfthPercentage !== null && activeStudent.twelfthPercentage !== undefined
      ? activeStudent.twelfthPercentage.toString()
      : ""
  );
  const [twelfthCollege, setTwelfthCollege] = useState(activeStudent.twelfthCollege || "");
  const [twelfthBoard, setTwelfthBoard] = useState(activeStudent.twelfthBoard || "");
  const [twelfthPassingYear, setTwelfthPassingYear] = useState(
    activeStudent.twelfthPassingYear ? activeStudent.twelfthPassingYear.toString() : ""
  );

  const [skills, setSkills] = useState<string[]>(activeStudent.skills || []);
  const [newSkill, setNewSkill] = useState("");
  const [linkedInUrl, setLinkedInUrl] = useState(activeStudent.linkedInUrl || "");
  const [githubUrl, setGithubUrl] = useState(activeStudent.githubUrl || "");
  const [resumeName, setResumeName] = useState(activeStudent.resumeName || "");
  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});
  const [saveFeedback, setSaveFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isUploadingResume, setIsUploadingResume] = useState(false);

  // Sync state whenever activeStudent is loaded or re-fetched from database
  useEffect(() => {
    if (activeStudent) {
      setName(activeStudent.name || "");
      setPhone(activeStudent.phone || "");
      setBranch(activeStudent.branch || "CSE");
      setActiveBacklogs(activeStudent.activeBacklogs !== undefined ? activeStudent.activeBacklogs.toString() : "0");
      setTenthPercentage(
        activeStudent.tenthPercentage !== null && activeStudent.tenthPercentage !== undefined
          ? activeStudent.tenthPercentage.toString()
          : ""
      );
      setTenthSchool(activeStudent.tenthSchool || "");
      setTenthBoard(activeStudent.tenthBoard || "");
      setTenthPassingYear(activeStudent.tenthPassingYear ? activeStudent.tenthPassingYear.toString() : "");
      setTwelfthPercentage(
        activeStudent.twelfthPercentage !== null && activeStudent.twelfthPercentage !== undefined
          ? activeStudent.twelfthPercentage.toString()
          : ""
      );
      setTwelfthCollege(activeStudent.twelfthCollege || "");
      setTwelfthBoard(activeStudent.twelfthBoard || "");
      setTwelfthPassingYear(activeStudent.twelfthPassingYear ? activeStudent.twelfthPassingYear.toString() : "");
      setSkills(activeStudent.skills || []);
      setLinkedInUrl(activeStudent.linkedInUrl || "");
      setGithubUrl(activeStudent.githubUrl || "");
      setResumeName(activeStudent.resumeName || "");
      if (activeStudent.resumeName) {
        setResumes([
          {
            id: "res_1",
            name: activeStudent.resumeName,
            url: activeStudent.resumeUrl || undefined,
            isDefault: true,
            uploadedAt: "Default Resume",
          },
        ]);
      }
    }
  }, [
    activeStudent.id,
    activeStudent.name,
    activeStudent.phone,
    activeStudent.branch,
    activeStudent.tenthPercentage,
    activeStudent.tenthSchool,
    activeStudent.tenthBoard,
    activeStudent.tenthPassingYear,
    activeStudent.twelfthPercentage,
    activeStudent.twelfthCollege,
    activeStudent.twelfthBoard,
    activeStudent.twelfthPassingYear,
    activeStudent.cgpa,
    activeStudent.resumeUrl,
    activeStudent.resumeName,
  ]);

  // Multi-resume state matching PlaceFlow multi-resume manager
  interface StudentResumeItem {
    id: string;
    name: string;
    url?: string;
    isDefault: boolean;
    uploadedAt: string;
  }

  const [resumes, setResumes] = useState<StudentResumeItem[]>(() => {
    if (activeStudent.resumeName) {
      return [
        {
          id: "res_1",
          name: activeStudent.resumeName,
          url: activeStudent.resumeUrl || undefined,
          isDefault: true,
          uploadedAt: "Default Resume",
        },
      ];
    }
    return [];
  });


  // Password Change & Forgot Password states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Forgot Password email dispatch states
  const [isSendingResetEmail, setIsSendingResetEmail] = useState(false);
  const [resetEmailFeedback, setResetEmailFeedback] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [resumeToDelete, setResumeToDelete] = useState<{ id: string; name: string } | null>(null);

  // Password criteria checks (NIST SP 800-63B standard: 12+ chars, uppercase, lowercase, digit, special)
  const hasMinLength = newPassword.length >= 12;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>_~-]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const isPasswordFormValid =
    currentPassword.length > 0 &&
    hasMinLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    hasSpecial &&
    passwordsMatch;

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPasswordFormValid || isUpdatingPassword) return;

    setIsUpdatingPassword(true);
    setPasswordFeedback(null);

    try {
      const res = await secureFetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
          email: activeStudent.email,
          userId: activeStudent.id,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update password.");
      }

      setPasswordFeedback({
        text: "Your password has been changed successfully! All other active sessions across devices have been securely revoked.",
        type: "success",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setPasswordFeedback({ text: err.message || "Failed to update password.", type: "error" });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendForgotPasswordEmail = async () => {
    if (isSendingResetEmail) return;
    setIsSendingResetEmail(true);
    setResetEmailFeedback(null);

    try {
      const res = await secureFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: activeStudent.email,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to dispatch password reset email.");
      }

      setResetEmailFeedback({
        text: `A password reset link has been dispatched to ${activeStudent.email}. Please check your inbox. The link is single-use and valid for 15 minutes.`,
        type: "success",
      });
    } catch (err: any) {
      setResetEmailFeedback({ text: err.message || "Failed to send reset link.", type: "error" });
    } finally {
      setIsSendingResetEmail(false);
    }
  };

  // CGPA Update Request states
  const [cgpaRequests, setCgpaRequests] = useState<any[]>([]);
  const [showCgpaModal, setShowCgpaModal] = useState(false);
  const [requestedCgpa, setRequestedCgpa] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [cgpaMessage, setCgpaMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const fetchCgpaRequests = useCallback(async () => {
    try {
      const res = await fetch(`/api/students/cgpa-request?studentId=${activeStudent.id}`, {
        headers: { "x-placeflow-role": "STUDENT" },
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setCgpaRequests(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch CGPA requests:", err);
    }
  }, [activeStudent.id]);

  useEffect(() => {
    fetchCgpaRequests();
  }, [fetchCgpaRequests]);

  const pendingRequest = cgpaRequests.find((r) => r.status === "PENDING");
  const lastRequest = cgpaRequests[0];

  const handleAddSkill = () => {
    if (!newSkill.trim()) return;
    if (!skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const handleRemoveSkill = (skill: string) => {
    const prevSkills = [...skills];
    setSkills((prev) => prev.filter((s) => s !== skill));
    toast.action(`Removed skill "${skill}"`, {
      label: "Undo",
      onClick: () => {
        setSkills(prevSkills);
        toast.info(`Restored "${skill}"`);
      },
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSaveFeedback(null);

    const errors: { [key: string]: string } = {};

    // 10th Percentage validation
    if (tenthPercentage.trim() !== "") {
      const p10 = parseFloat(tenthPercentage);
      if (isNaN(p10) || p10 < 0 || p10 > 100) {
        errors.tenthPercentage = "10th Percentage must be a valid number between 0.00% and 100.00%";
      }
    }

    // 12th / Intermediate Percentage validation
    if (twelfthPercentage.trim() !== "") {
      const p12 = parseFloat(twelfthPercentage);
      if (isNaN(p12) || p12 < 0 || p12 > 100) {
        errors.twelfthPercentage = "12th / Intermediate Percentage must be a valid number between 0.00% and 100.00%";
      }
    }

    // Passing Years validation
    if (tenthPassingYear.trim() !== "") {
      const y10 = parseInt(tenthPassingYear, 10);
      if (isNaN(y10) || y10 < 1990 || y10 > 2035) {
        errors.tenthPassingYear = "Please enter a valid 4-digit passing year.";
      }
    }

    if (twelfthPassingYear.trim() !== "") {
      const y12 = parseInt(twelfthPassingYear, 10);
      if (isNaN(y12) || y12 < 1990 || y12 > 2035) {
        errors.twelfthPassingYear = "Please enter a valid 4-digit passing year.";
      }
    }

    // Phone / Mobile number validation
    if (phone.trim() !== "") {
      const cleanPhone = phone.replace(/[\s\-\(\)\+]/g, "");
      if (cleanPhone.length < 10 || cleanPhone.length > 15 || !/^\d+$/.test(cleanPhone)) {
        errors.phone = "Please enter a valid 10-digit mobile number.";
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setSaveFeedback({ type: "error", text: "Please review the highlighted fields." });
      return;
    }

    setIsSaving(true);
    try {
      await updateStudentProfile(activeStudent.id, {
        name: name.trim(),
        branch: branch.trim(),
        phone: phone.trim() || null,
        activeBacklogs: parseInt(activeBacklogs) || 0,
        tenthPercentage: tenthPercentage.trim() !== "" ? parseFloat(tenthPercentage) : null,
        tenthSchool: tenthSchool.trim() || null,
        tenthBoard: tenthBoard.trim() || null,
        tenthPassingYear: tenthPassingYear.trim() !== "" ? parseInt(tenthPassingYear, 10) : null,
        twelfthPercentage: twelfthPercentage.trim() !== "" ? parseFloat(twelfthPercentage) : null,
        twelfthCollege: twelfthCollege.trim() || null,
        twelfthBoard: twelfthBoard.trim() || null,
        twelfthPassingYear: twelfthPassingYear.trim() !== "" ? parseInt(twelfthPassingYear, 10) : null,
        skills,
        linkedInUrl: linkedInUrl.trim() || null,
        githubUrl: githubUrl.trim() || null,
        resumeName,
      });

      setIsSaved(true);
      setSaveFeedback({
        type: "success",
        text: "Student Profile & Academic Information saved successfully in PostgreSQL!",
      });
      toast.success("Profile saved successfully");
      setTimeout(() => setIsSaved(false), 3000);
    } catch (err: any) {
      setSaveFeedback({ type: "error", text: err.message || "Failed to update profile." });
      toast.error("Failed to save profile");
    } finally {
      setIsSaving(false);
    }
  };

  const handleResumeAdd = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploadingResume(true);

      const reader = new FileReader();
      reader.onload = async (event) => {
        const dataUri = event.target?.result as string;

        const newRes: StudentResumeItem = {
          id: `res_${Date.now()}`,
          name: file.name,
          url: dataUri,
          isDefault: true,
          uploadedAt: "Just now",
        };

        setResumes((prev) => [newRes, ...prev.map((r) => ({ ...r, isDefault: false }))]);
        setResumeName(file.name);

        try {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("folder", "resumes");

          const res = await fetch("/api/upload", {
            method: "POST",
            body: formData,
          });
          const data = await res.json();
          const effectiveUrl = data.success && data.url ? data.url : dataUri;

          await updateStudentProfile(activeStudent.id, {
            resumeName: file.name,
            resumeUrl: effectiveUrl,
          });
        } catch (err) {
          console.warn("Using local Data URI fallback for resume:", err);
          await updateStudentProfile(activeStudent.id, {
            resumeName: file.name,
            resumeUrl: dataUri,
          });
        } finally {
          setIsUploadingResume(false);
        }
      };

      reader.readAsDataURL(file);
    }
  };

  const handleSetDefaultResume = async (id: string) => {
    setResumes((prev) =>
      prev.map((r) => ({ ...r, isDefault: r.id === id }))
    );
    const chosen = resumes.find((r) => r.id === id);
    if (chosen) {
      setResumeName(chosen.name);
      await updateStudentProfile(activeStudent.id, {
        resumeName: chosen.name,
        resumeUrl: chosen.url || activeStudent.resumeUrl,
      });
    }
  };

  const handleDeleteResume = (id: string, name: string) => {
    if (resumes.length <= 1) return;
    setResumeToDelete({ id, name });
  };

  const handleConfirmDeleteResume = () => {
    if (!resumeToDelete) return;
    const target = resumeToDelete;
    setResumeToDelete(null);

    const prevResumes = [...resumes];
    setResumes((prev) => prev.filter((r) => r.id !== target.id));

    toast.action(`Removed ${target.name}`, {
      label: "Undo",
      onClick: () => {
        setResumes(prevResumes);
        toast.info(`Restored ${target.name}`);
      },
    });
  };

  const handleCgpaRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingRequest || isUploading) return;

    const numCgpa = parseFloat(requestedCgpa);
    if (isNaN(numCgpa) || numCgpa < 0 || numCgpa > 10) {
      setCgpaMessage({ text: "Please enter a valid CGPA between 0.00 and 10.00.", type: "error" });
      return;
    }

    if (!proofFile) {
      setCgpaMessage({ text: "Please upload your official mark sheet or transcript as proof.", type: "error" });
      return;
    }

    setIsUploading(true);
    setCgpaMessage(null);

    try {
      // 1. Upload proof file to /api/upload
      const formData = new FormData();
      formData.append("file", proofFile);
      formData.append("folder", "cgpa_proofs");

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadText = await uploadRes.text();
      let uploadData: any;
      try {
        uploadData = JSON.parse(uploadText);
      } catch {
        throw new Error("Server returned an invalid response during proof upload.");
      }

      const proofUrl = uploadData.fileUrl || uploadData.url;
      if (!uploadRes.ok || !uploadData.success || !proofUrl) {
        throw new Error(uploadData.error || "Failed to upload proof document.");
      }

      // 2. Submit CGPA update request
      const reqRes = await fetch("/api/students/cgpa-request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-placeflow-role": "STUDENT",
        },
        body: JSON.stringify({
          studentId: activeStudent.id,
          requestedCgpa: numCgpa,
          proofUrl: proofUrl,
          proofName: proofFile.name,
        }),
      });

      const reqData = await reqRes.json();
      if (!reqRes.ok || !reqData.success) {
        throw new Error(reqData.error || "Failed to submit request.");
      }

      setCgpaMessage({
        text: "CGPA update request submitted successfully! Awaiting placement cell verification.",
        type: "success",
      });

      setRequestedCgpa("");
      setProofFile(null);
      await fetchCgpaRequests();
      await refreshData();
    } catch (err: any) {
      setCgpaMessage({ text: err.message || "An error occurred.", type: "error" });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16 animate-in fade-in-50 duration-300">
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-card border border-border/80 shadow-sm">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-mono font-bold shadow-2xs">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Academic Identity &amp; Placement Record</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Placement Profile &amp; Academic Credentials
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-medium max-w-2xl leading-relaxed">
            Maintain your verified 10th %, 12th %, B.Tech CGPA, contact details, and resumes. These details are directly synchronized with company drives and TPO recruitment exports.
          </p>
        </div>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {saveFeedback && (
          <div
            className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-start gap-3 animate-in fade-in ${
              saveFeedback.type === "success"
                ? "bg-primary/10 border-primary/20 text-primary font-medium"
                : "bg-destructive/10 border-destructive/20 text-destructive font-medium"
            }`}
          >
            {saveFeedback.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 text-primary mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 text-destructive mt-0.5" />
            )}
            <div className="space-y-0.5">
              <span className="font-bold">{saveFeedback.type === "success" ? "Saved Successfully" : "Validation Error"}</span>
              <p className="text-xs opacity-90">{saveFeedback.text}</p>
            </div>
          </div>
        )}

        {/* 1. Personal & Contact Information */}
        <Card className="shadow-xs border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              <CardTitle className="text-base font-bold">Personal & Contact Information</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Recruiters and placement coordinators contact you using these primary details.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-xs font-semibold">
                  Full Name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter full name"
                  required
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rollNo" className="text-xs font-semibold">
                  University Roll / Reg No.
                </Label>
                <Input
                  id="rollNo"
                  value={activeStudent.rollNo}
                  disabled
                  className="bg-muted font-mono text-xs cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-semibold">
                  Institutional Email ID
                </Label>
                <Input
                  id="email"
                  value={activeStudent.email}
                  disabled
                  className="bg-muted text-xs cursor-not-allowed"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="phone" className="text-xs font-semibold flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-primary" /> Mobile Number <span className="text-destructive">*</span>
                  </span>
                  <span className="text-[10px] text-muted-foreground font-mono">10 digits</span>
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="e.g. 9876543210"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (fieldErrors.phone) {
                      setFieldErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.phone;
                        return copy;
                      });
                    }
                  }}
                  className={`text-xs ${fieldErrors.phone ? "border-destructive focus-visible:ring-destructive" : ""}`}
                />
                {fieldErrors.phone && (
                  <p className="text-[11px] text-destructive font-medium">{fieldErrors.phone}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 2. Academic Information (10th, 12th & B.Tech) */}
        <Card className="shadow-xs border-border">
          <CardHeader className="pb-3 border-b border-border/50 bg-muted/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                <div>
                  <CardTitle className="text-base font-bold">Academic Information & Eligibility Records</CardTitle>
                  <CardDescription className="text-xs">
                    Entered 10th %, 12th %, and B.Tech CGPA are exported directly into company applicants Excel spreadsheets.
                  </CardDescription>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 self-start sm:self-auto">
                <Sparkles className="w-3 h-3" /> TPO Export Synchronized
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 pt-5">
            {/* SUBSECTION A: 10th Standard Details */}
            <div className="space-y-3 p-4 rounded-2xl bg-muted/30 border border-border/60">
              <div className="flex items-center justify-between pb-1 border-b border-border/40">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wider">
                  <School className="w-4 h-4 text-primary" /> 10th Standard (Secondary Education)
                </div>
                <span className="text-[10px] font-semibold text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20">
                  Required for Screening
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="tenthPercentage" className="text-xs font-semibold">
                    10th Percentage (%) <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="tenthPercentage"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="e.g. 91.50"
                      value={tenthPercentage}
                      onChange={(e) => {
                        setTenthPercentage(e.target.value);
                        if (fieldErrors.tenthPercentage) {
                          setFieldErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.tenthPercentage;
                            return copy;
                          });
                        }
                      }}
                      className={`text-xs pr-8 font-semibold ${
                        fieldErrors.tenthPercentage ? "border-destructive focus-visible:ring-destructive" : ""
                      }`}
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-bold">%</span>
                  </div>
                  {fieldErrors.tenthPercentage && (
                    <p className="text-[11px] text-destructive font-medium">{fieldErrors.tenthPercentage}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tenthSchool" className="text-xs font-semibold">
                    School Name <span className="text-[10px] text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="tenthSchool"
                    placeholder="e.g. Kendriya Vidyalaya"
                    value={tenthSchool}
                    onChange={(e) => setTenthSchool(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tenthBoard" className="text-xs font-semibold">
                    Board Name <span className="text-[10px] text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="tenthBoard"
                    placeholder="e.g. CBSE, ICSE, State Board"
                    value={tenthBoard}
                    onChange={(e) => setTenthBoard(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="tenthPassingYear" className="text-xs font-semibold">
                    Passing Year <span className="text-[10px] text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="tenthPassingYear"
                    type="number"
                    placeholder="e.g. 2019"
                    value={tenthPassingYear}
                    onChange={(e) => {
                      setTenthPassingYear(e.target.value);
                      if (fieldErrors.tenthPassingYear) {
                        setFieldErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.tenthPassingYear;
                          return copy;
                        });
                      }
                    }}
                    className={`text-xs ${
                      fieldErrors.tenthPassingYear ? "border-destructive focus-visible:ring-destructive" : ""
                    }`}
                  />
                  {fieldErrors.tenthPassingYear && (
                    <p className="text-[11px] text-destructive font-medium">{fieldErrors.tenthPassingYear}</p>
                  )}
                </div>
              </div>
            </div>

            {/* SUBSECTION B: 12th / Intermediate Details */}
            <div className="space-y-3 p-4 rounded-2xl bg-muted/30 border border-border/60">
              <div className="flex items-center justify-between pb-1 border-b border-border/40">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wider">
                  <Building className="w-4 h-4 text-primary" /> 12th / Intermediate / Diploma (Higher Secondary)
                </div>
                <span className="text-[10px] font-semibold text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20">
                  Required for Screening
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                <div className="space-y-1.5">
                  <Label htmlFor="twelfthPercentage" className="text-xs font-semibold">
                    12th / Inter Percentage (%) <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="twelfthPercentage"
                      type="number"
                      step="0.01"
                      min="0"
                      max="100"
                      placeholder="e.g. 89.20"
                      value={twelfthPercentage}
                      onChange={(e) => {
                        setTwelfthPercentage(e.target.value);
                        if (fieldErrors.twelfthPercentage) {
                          setFieldErrors((prev) => {
                            const copy = { ...prev };
                            delete copy.twelfthPercentage;
                            return copy;
                          });
                        }
                      }}
                      className={`text-xs pr-8 font-semibold ${
                        fieldErrors.twelfthPercentage ? "border-destructive focus-visible:ring-destructive" : ""
                      }`}
                    />
                    <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-bold">%</span>
                  </div>
                  {fieldErrors.twelfthPercentage && (
                    <p className="text-[11px] text-destructive font-medium">{fieldErrors.twelfthPercentage}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="twelfthCollege" className="text-xs font-semibold">
                    College / Junior College Name <span className="text-[10px] text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="twelfthCollege"
                    placeholder="e.g. Narayana Junior College"
                    value={twelfthCollege}
                    onChange={(e) => setTwelfthCollege(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="twelfthBoard" className="text-xs font-semibold">
                    Board Name <span className="text-[10px] text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="twelfthBoard"
                    placeholder="e.g. State Board, CBSE, ISC"
                    value={twelfthBoard}
                    onChange={(e) => setTwelfthBoard(e.target.value)}
                    className="text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="twelfthPassingYear" className="text-xs font-semibold">
                    Passing Year <span className="text-[10px] text-muted-foreground font-normal">(Optional)</span>
                  </Label>
                  <Input
                    id="twelfthPassingYear"
                    type="number"
                    placeholder="e.g. 2021"
                    value={twelfthPassingYear}
                    onChange={(e) => {
                      setTwelfthPassingYear(e.target.value);
                      if (fieldErrors.twelfthPassingYear) {
                        setFieldErrors((prev) => {
                          const copy = { ...prev };
                          delete copy.twelfthPassingYear;
                          return copy;
                        });
                      }
                    }}
                    className={`text-xs ${
                      fieldErrors.twelfthPassingYear ? "border-destructive focus-visible:ring-destructive" : ""
                    }`}
                  />
                  {fieldErrors.twelfthPassingYear && (
                    <p className="text-[11px] text-destructive font-medium">{fieldErrors.twelfthPassingYear}</p>
                  )}
                </div>
              </div>
            </div>

            {/* SUBSECTION C: B.Tech Details */}
            <div className="space-y-3 p-4 rounded-2xl bg-muted/30 border border-border/60">
              <div className="flex items-center justify-between pb-1 border-b border-border/40">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground uppercase tracking-wider">
                  <BookOpen className="w-4 h-4 text-primary" /> B.Tech Program & Cumulative Score
                </div>
                <span className="text-[10px] font-semibold text-muted-foreground">
                  Managed by University Academic Cell
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
                {/* CGPA Field - Verified / Locked with Request Modal */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="cgpa" className="flex items-center gap-1.5 text-xs font-semibold">
                      <span>B.Tech CGPA</span>
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20 flex items-center gap-1">
                        <Lock className="w-2.5 h-2.5" /> Locked
                      </span>
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setCgpaMessage(null);
                        setShowCgpaModal(true);
                      }}
                      className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      Request Update
                    </button>
                  </div>
                  <Input
                    id="cgpa"
                    type="text"
                    value={activeStudent.cgpa > 0 ? activeStudent.cgpa.toFixed(2) : "0.00"}
                    disabled
                    className="bg-muted font-extrabold text-foreground cursor-not-allowed text-xs"
                  />
                  {pendingRequest ? (
                    <div className="text-[11px] text-amber-500 font-medium flex items-center gap-1 animate-pulse">
                      <Clock className="w-3 h-3 shrink-0" />
                      Requested {pendingRequest.requestedCgpa.toFixed(2)} is pending
                    </div>
                  ) : lastRequest && lastRequest.status === "APPROVED" ? (
                    <div className="text-[11px] text-primary font-medium flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 shrink-0 text-primary" />
                      CGPA {lastRequest.requestedCgpa.toFixed(2)} approved
                    </div>
                  ) : lastRequest && lastRequest.status === "REJECTED" ? (
                    <div className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                      <XCircle className="w-3 h-3 shrink-0" />
                      Request rejected: {lastRequest.rejectionReason || "Verification failed"}
                    </div>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="branch" className="text-xs font-semibold flex items-center justify-between">
                    <span>Branch / Specialization</span>
                    <span className="text-[10px] text-muted-foreground font-normal">Select your engineering program</span>
                  </Label>
                  <select
                    id="branch"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-xs focus:outline-none focus:ring-1 focus:ring-ring font-medium"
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
                    {branch &&
                      !BTECH_BRANCHES.some((b) => b.code === branch) &&
                      !MTECH_BRANCHES.some((b) => b.code === branch) && (
                        <optgroup label="Other / Custom Branch">
                          <option value={branch}>{branch}</option>
                        </optgroup>
                      )}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="batch" className="text-xs font-semibold">
                    Graduation Year / Batch
                  </Label>
                  <Input
                    id="batch"
                    value={activeStudent.batch ? `Class of ${activeStudent.batch}` : "Class of 2026"}
                    disabled
                    className="bg-muted font-bold text-xs cursor-not-allowed"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="backlogs" className="text-xs font-semibold">
                    Active Backlogs Count
                  </Label>
                  <Input
                    id="backlogs"
                    type="number"
                    min="0"
                    value={activeBacklogs}
                    onChange={(e) => setActiveBacklogs(e.target.value)}
                    required
                    className="text-xs font-semibold"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Skills & Technical Tags */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Technical Skills & Expertise</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Recruiters filter candidate cohorts by key skills and frameworks.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. Next.js, PyTorch, Docker, Kubernetes"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                className="text-xs"
              />
              <Button type="button" variant="outline" onClick={handleAddSkill} className="text-xs gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Skill
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-primary/10 text-primary border border-primary/20"
                >
                  {skill}
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Resume Management - Multi-Resume Library */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-primary" />
                <CardTitle className="text-base">Placement Resumes Library</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`/api/students/resume?studentId=${activeStudent.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-background hover:bg-muted text-xs font-semibold text-foreground transition-colors shadow-xs"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-primary" /> Test Public Resume Link
                </a>
                <label className="cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold transition-all shadow-xs">
                    <Plus className="w-3.5 h-3.5" /> Upload PDF Resume
                  </span>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleResumeAdd}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <CardDescription className="text-xs">
              Manage tailored resumes. Your default resume is automatically attached to 1-click company applications and exported as a verified public link for TPOs.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {resumes.length === 0 ? (
              <div className="p-8 text-center border rounded-xl border-dashed bg-muted/20 space-y-1.5">
                <FileText className="w-8 h-8 mx-auto text-muted-foreground opacity-40 mb-1" />
                <p className="text-xs font-semibold text-foreground">No Resumes Uploaded Yet</p>
                <p className="text-[11px] text-muted-foreground">
                  Click &apos;Upload PDF Resume&apos; above to attach your official placement resume.
                </p>
              </div>
            ) : (
              resumes.map((res) => (
                <div
                  key={res.id}
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${res.isDefault
                    ? "bg-primary/5 border-primary/30"
                    : "bg-muted/30 border-border"
                    }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 border border-red-500/20">
                      PDF
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">{res.name}</span>
                        {res.isDefault && (
                          <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/30">
                            Default
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-muted-foreground">{res.uploadedAt}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {!res.isDefault && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSetDefaultResume(res.id)}
                        className="text-xs h-8"
                      >
                        Make Default
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => downloadFile(res.url || activeStudent.resumeUrl, res.name || `${activeStudent.name}_Resume.pdf`)}
                      className="text-xs h-8 gap-1.5 font-semibold text-primary border-primary/30 hover:bg-primary/10"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </Button>
                    {resumes.length > 1 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteResume(res.id, res.name || "Resume")}
                        className="text-xs h-8 text-rose-600 hover:text-rose-700 hover:bg-rose-500/10"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Social & Portfolio Links */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Professional Profiles & Social Links</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="linkedin" className="flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-blue-600" /> LinkedIn Profile URL
                </Label>
                <Input
                  id="linkedin"
                  placeholder="https://linkedin.com/in/username"
                  value={linkedInUrl}
                  onChange={(e) => setLinkedInUrl(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="github" className="flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-foreground" /> GitHub Profile URL
                </Label>
                <Input
                  id="github"
                  placeholder="https://github.com/username"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {isSaved && (
            <span className="flex items-center gap-1.5 text-xs font-bold text-primary animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-primary" /> Profile & Academic Metrics Saved!
            </span>
          )}
          <Button
            type="submit"
            disabled={isSaving}
            className="gap-1.5 shadow-sm bg-primary hover:bg-primary/90 text-primary-foreground font-bold cursor-pointer"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Profile Changes
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Account Security & Password Management Card */}
      <Card className="shadow-xs border-border">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-amber-500" />
              <div>
                <CardTitle className="text-base">Account Security & Password Management</CardTitle>
                <CardDescription className="text-xs">
                  Change your password or request a secure email reset link if you forgot your credentials.
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-primary/10 text-primary border border-primary/20">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" /> Token Rotation Active
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Password Feedback Alert */}
          {passwordFeedback && (
            <div
              className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 animate-in fade-in ${passwordFeedback.type === "success"
                ? "bg-primary/10 border-primary/20 text-primary font-semibold"
                : "bg-destructive/10 border-destructive/20 text-destructive font-medium"
                }`}
            >
              {passwordFeedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{passwordFeedback.text}</span>
            </div>
          )}

          {/* Change Password Form */}
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Current Password */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="currentPassword" className="text-xs font-semibold">
                    Current Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmailFeedback(null);
                      setShowForgotPasswordModal(true);
                    }}
                    className="text-[11px] font-semibold text-primary hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Input
                    id="currentPassword"
                    type={showCurrent ? "text" : "password"}
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="pr-9 text-xs"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent(!showCurrent)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground"
                  >
                    {showCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div className="space-y-1.5">
                <Label htmlFor="newPassword" className="text-xs font-semibold">
                  New Password
                </Label>
                <div className="relative">
                  <Input
                    id="newPassword"
                    type={showNew ? "text" : "password"}
                    placeholder="Enter new 12+ char password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="pr-9 text-xs"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew(!showNew)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground"
                  >
                    {showNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Confirm New Password */}
              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword" className="text-xs font-semibold">
                  Confirm Password
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="pr-9 text-xs"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-muted-foreground hover:text-foreground"
                  >
                    {showConfirm ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Live Criteria Badges (NIST Standard) */}
            <div className="p-3 bg-muted/40 rounded-xl border border-border/60 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                NIST SP 800-63B Password Policy
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  {hasMinLength ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                  )}
                  <span className={hasMinLength ? "text-foreground font-medium" : "text-muted-foreground"}>
                    Min 12 characters
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {hasUppercase ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                  )}
                  <span className={hasUppercase ? "text-foreground font-medium" : "text-muted-foreground"}>
                    1 uppercase (A-Z)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {hasLowercase ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                  )}
                  <span className={hasLowercase ? "text-foreground font-medium" : "text-muted-foreground"}>
                    1 lowercase (a-z)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {hasNumber ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                  )}
                  <span className={hasNumber ? "text-foreground font-medium" : "text-muted-foreground"}>
                    1 digit (0-9)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {hasSpecial ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                  )}
                  <span className={hasSpecial ? "text-foreground font-medium" : "text-muted-foreground"}>
                    1 special (!@#$...)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {passwordsMatch ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-muted-foreground/60" />
                  )}
                  <span className={passwordsMatch ? "text-foreground font-medium" : "text-muted-foreground"}>
                    Passwords match
                  </span>
                </div>
              </div>
            </div>

            {/* Submit & Forgot Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Lock className="w-3 h-3 text-muted-foreground" />
                Changing password immediately revokes all other active device sessions.
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setResetEmailFeedback(null);
                    setShowForgotPasswordModal(true);
                  }}
                  className="text-xs h-8 gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-primary" /> Reset via Email
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!isPasswordFormValid || isUpdatingPassword}
                  className="text-xs h-8 gap-1.5 bg-primary text-primary-foreground"
                >
                  {isUpdatingPassword ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Updating...
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5" /> Update Password
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Interface Theme & Lighting Preference */}
      <Card className="shadow-xs border-border/80">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Sun className="w-5 h-5 text-primary" />
            <CardTitle className="text-base">Theme &amp; Visual Appearance</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Personalize your portal lighting mode. Switch between Dark, Light, or follow your operating system.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-muted/40 border border-border">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-foreground">Active Interface Mode</div>
              <div className="text-xs text-muted-foreground">
                Your preference is securely stored and applied across all student dashboard tools.
              </div>
            </div>
            <ThemeToggle variant="segmented" />
          </div>
        </CardContent>
      </Card>

      {/* Forgot Password Reset Modal */}
      {showForgotPasswordModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-foreground">Forgot Your Password?</h3>
                  <p className="text-xs text-muted-foreground">
                    Request a single-use password reset link via college email
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowForgotPasswordModal(false)}
                className="text-muted-foreground hover:text-foreground p-1 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {resetEmailFeedback && (
              <div
                className={`p-3.5 rounded-xl border text-xs flex items-center gap-2.5 ${resetEmailFeedback.type === "success"
                  ? "bg-primary/10 border-primary/20 text-primary font-semibold"
                  : "bg-destructive/10 border-destructive/20 text-destructive font-medium"
                  }`}
              >
                {resetEmailFeedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{resetEmailFeedback.text}</span>
              </div>
            )}

            <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2 text-xs text-muted-foreground">
              <p>
                A password reset token will be securely dispatched to your registered college email address:
              </p>
              <div className="font-mono font-bold text-sm text-foreground bg-background p-2 rounded-lg border border-border/80">
                {activeStudent.email}
              </div>
              <p className="text-[11px] leading-relaxed pt-1">
                For security reasons, the link will expire after <strong>15 minutes</strong> and can only be used once.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowForgotPasswordModal(false)}
                disabled={isSendingResetEmail}
              >
                Close
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleSendForgotPasswordEmail}
                disabled={isSendingResetEmail}
                className="bg-primary text-primary-foreground gap-1.5"
              >
                {isSendingResetEmail ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Dispatching Link...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" /> Dispatch Reset Link
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* CGPA Update Request Modal */}
      {showCgpaModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-foreground">Request CGPA Update</h3>
                  <p className="text-xs text-muted-foreground">
                    Submit verified transcript / mark sheet proof to the placement cell
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCgpaModal(false)}
                className="text-muted-foreground hover:text-foreground p-1 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {cgpaMessage && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${cgpaMessage.type === "success"
                  ? "bg-primary/10 border-primary/20 text-primary font-semibold"
                  : "bg-destructive/10 border-destructive/20 text-destructive"
                  }`}
              >
                {cgpaMessage.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{cgpaMessage.text}</span>
              </div>
            )}

            {pendingRequest ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 space-y-2 text-xs">
                <div className="font-bold flex items-center gap-1.5 text-sm">
                  <Clock className="w-4 h-4 text-amber-600" /> Request Pending Verification
                </div>
                <p>
                  You already have a pending CGPA update request for <strong>{pendingRequest.requestedCgpa.toFixed(2)}</strong>.
                  You cannot submit another request until your current request is reviewed by your campus placement administrator.
                </p>
                <div className="pt-1 text-[11px] text-muted-foreground">
                  Submitted on {new Date(pendingRequest.createdAt).toLocaleDateString()}
                </div>
              </div>
            ) : (
              <form onSubmit={handleCgpaRequestSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold text-muted-foreground">Current CGPA</Label>
                    <div className="p-2.5 bg-muted rounded-xl text-sm font-bold text-foreground">
                      {activeStudent.cgpa > 0 ? activeStudent.cgpa.toFixed(2) : "0.00"}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="reqCgpa" className="text-xs font-semibold text-foreground">
                      New Requested CGPA *
                    </Label>
                    <Input
                      id="reqCgpa"
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      required
                      placeholder="e.g. 8.75"
                      value={requestedCgpa}
                      onChange={(e) => setRequestedCgpa(e.target.value)}
                      className="text-sm font-bold"
                    />
                  </div>
                </div>

                {/* Proof Document Upload */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold text-foreground flex items-center justify-between">
                    <span>Official Proof Document (PDF or Image) *</span>
                    <span className="text-[10px] text-muted-foreground">Mandatory</span>
                  </Label>
                  <div className="border-2 border-dashed border-border rounded-xl p-4 text-center hover:bg-muted/40 transition-colors">
                    <input
                      type="file"
                      id="proofUpload"
                      required
                      accept=".pdf,image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setProofFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <label htmlFor="proofUpload" className="cursor-pointer space-y-1 block">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center mx-auto mb-1">
                        <Upload className="w-4 h-4" />
                      </div>
                      {proofFile ? (
                        <div className="text-xs font-semibold text-primary flex items-center justify-center gap-1">
                          <FileCheck className="w-3.5 h-3.5 text-primary" />
                          {proofFile.name} ({(proofFile.size / 1024).toFixed(0)} KB)
                        </div>
                      ) : (
                        <>
                          <div className="text-xs font-semibold text-foreground">Click to upload transcript proof</div>
                          <div className="text-[10px] text-muted-foreground">PDF, PNG, JPG up to 10MB</div>
                        </>
                      )}
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowCgpaModal(false)}
                    disabled={isUploading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isUploading || !requestedCgpa || !proofFile}
                    className="bg-primary text-primary-foreground gap-1.5"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                      </>
                    ) : (
                      <>
                        <FileCheck className="w-3.5 h-3.5" /> Submit for Approval
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* DELETE RESUME CONFIRMATION DIALOG */}
      <ConfirmDialog
        open={!!resumeToDelete}
        onOpenChange={(open) => !open && setResumeToDelete(null)}
        title="Delete Resume File?"
        description={
          resumeToDelete
            ? `Are you sure you want to delete "${resumeToDelete.name}"? This action cannot be undone.`
            : ""
        }
        confirmText="Delete"
        onConfirm={handleConfirmDeleteResume}
      />
    </div>
  );
}
