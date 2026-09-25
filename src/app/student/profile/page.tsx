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
} from "lucide-react";

export default function StudentProfilePage() {
  const { activeStudent, updateStudentProfile, refreshData } = useAppState();

  const [name, setName] = useState(activeStudent.name);
  const [activeBacklogs, setActiveBacklogs] = useState(activeStudent.activeBacklogs.toString());
  const [skills, setSkills] = useState<string[]>(activeStudent.skills || []);
  const [newSkill, setNewSkill] = useState("");
  const [linkedInUrl, setLinkedInUrl] = useState(activeStudent.linkedInUrl || "");
  const [githubUrl, setGithubUrl] = useState(activeStudent.githubUrl || "");
  const [resumeName, setResumeName] = useState(activeStudent.resumeName || "");
  const [isSaved, setIsSaved] = useState(false);

  // Multi-resume state matching Haveloc multi-resume manager
  interface StudentResumeItem {
    id: string;
    name: string;
    isDefault: boolean;
    uploadedAt: string;
  }

  const [resumes, setResumes] = useState<StudentResumeItem[]>(() => {
    if (activeStudent.resumeName) {
      return [
        {
          id: "res_1",
          name: activeStudent.resumeName,
          isDefault: true,
          uploadedAt: "Default Resume",
        },
      ];
    }
    return [];
  });


  // CGPA Update Request states
  const [cgpaRequests, setCgpaRequests] = useState<any[]>([]);
  const [showCgpaModal, setShowCgpaModal] = useState(false);
  const [requestedCgpa, setRequestedCgpa] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [cgpaMessage, setCgpaMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const fetchCgpaRequests = useCallback(async () => {
    try {
      const res = await fetch(`/api/students/cgpa-request?studentId=${activeStudent.id}`);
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
    setSkills(skills.filter((s) => s !== skill));
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    // Student can update their details, but CANNOT update CGPA directly
    updateStudentProfile(activeStudent.id, {
      name,
      activeBacklogs: parseInt(activeBacklogs) || 0,
      skills,
      linkedInUrl,
      githubUrl,
      resumeName,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleResumeAdd = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const newRes: StudentResumeItem = {
        id: `res_${Date.now()}`,
        name: file.name,
        isDefault: resumes.length === 0,
        uploadedAt: "Just now",
      };
      setResumes((prev) => [...prev, newRes]);
      setResumeName(file.name);
    }
  };

  const handleSetDefaultResume = (id: string) => {
    setResumes((prev) =>
      prev.map((r) => ({ ...r, isDefault: r.id === id }))
    );
    const chosen = resumes.find((r) => r.id === id);
    if (chosen) setResumeName(chosen.name);
  };

  const handleDeleteResume = (id: string) => {
    if (resumes.length <= 1) return;
    setResumes((prev) => prev.filter((r) => r.id !== id));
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
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok || !uploadData.success || !uploadData.fileUrl) {
        throw new Error(uploadData.error || "Failed to upload proof document.");
      }

      // 2. Submit CGPA update request
      const reqRes = await fetch("/api/students/cgpa-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId: activeStudent.id,
          requestedCgpa: numCgpa,
          proofUrl: uploadData.fileUrl,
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
    <div className="max-w-4xl space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Placement Profile & Credentials</h1>
        <p className="text-sm text-muted-foreground">
          Keep your academic metrics, skills, and resume updated for automated company drive screening.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* Personal & Academic Overview */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Personal & Academic Details</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Verified records managed by your college placement cell.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="rollNo">University Roll No</Label>
                <Input
                  id="rollNo"
                  value={activeStudent.rollNo}
                  disabled
                  className="bg-muted font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="branch">Academic Branch</Label>
                <Input
                  id="branch"
                  value={activeStudent.branch}
                  disabled
                  className="bg-muted font-bold text-xs"
                />
              </div>

              {/* CGPA Field - Locked with Update Request action */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cgpa" className="flex items-center gap-1.5">
                    <span>Cumulative CGPA</span>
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
                    className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1"
                  >
                    Request Update
                  </button>
                </div>
                <Input
                  id="cgpa"
                  type="text"
                  value={activeStudent.cgpa > 0 ? activeStudent.cgpa.toFixed(2) : "0.00"}
                  disabled
                  className="bg-muted font-extrabold text-foreground cursor-not-allowed"
                />
                {pendingRequest ? (
                  <div className="text-[11px] text-amber-600 font-medium flex items-center gap-1 animate-pulse">
                    <Clock className="w-3 h-3 shrink-0" />
                    Requested update to {pendingRequest.requestedCgpa.toFixed(2)} is pending review
                  </div>
                ) : lastRequest && lastRequest.status === "APPROVED" ? (
                  <div className="text-[11px] text-emerald-600 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    Last update to {lastRequest.requestedCgpa.toFixed(2)} approved
                  </div>
                ) : lastRequest && lastRequest.status === "REJECTED" ? (
                  <div className="text-[11px] text-rose-500 font-medium flex items-center gap-1">
                    <XCircle className="w-3 h-3 shrink-0" />
                    Last request rejected: {lastRequest.rejectionReason || "Verification failed"}
                  </div>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="backlogs">Active Backlogs Count</Label>
                <Input
                  id="backlogs"
                  type="number"
                  value={activeBacklogs}
                  onChange={(e) => setActiveBacklogs(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">College Email ID</Label>
                <Input
                  id="email"
                  value={activeStudent.email}
                  disabled
                  className="bg-muted text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Skills & Technical Tags */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-indigo-600" />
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
                <FileText className="w-5 h-5 text-emerald-600" />
                <CardTitle className="text-base">Placement Resumes Library</CardTitle>
              </div>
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
            <CardDescription className="text-xs">
              Manage tailored resumes. Your marked default resume is automatically attached during 1-click campus applications.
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
                  className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                    res.isDefault
                      ? "bg-emerald-500/5 border-emerald-500/30"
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
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 border border-emerald-500/30">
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
                      variant="ghost"
                      onClick={() => window.open(activeStudent.resumeUrl || "#", "_blank")}
                      className="text-xs h-8 gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </Button>
                    {resumes.length > 1 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteResume(res.id)}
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
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" /> Profile Updated!
            </span>
          )}
          <Button type="submit" className="gap-1.5 shadow-sm bg-emerald-600 hover:bg-emerald-700 text-white">
            <Save className="w-4 h-4" /> Save Profile Changes
          </Button>
        </div>
      </form>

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
                className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                  cgpaMessage.type === "success"
                    ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 font-semibold"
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
                          <FileCheck className="w-3.5 h-3.5 text-emerald-600" />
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
    </div>
  );
}
