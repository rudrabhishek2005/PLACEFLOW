"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Briefcase,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  FileText,
  DollarSign,
  Calendar,
  Eye,
  Plus,
  ArrowRight,
  Download,
  AlertCircle,
  Send,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Check,
  X,
  Layers,
  GraduationCap,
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

export interface JobNotificationForm {
  id: string;
  formType: "JNF" | "INF"; // JNF: Full-time Job, INF: Internship
  companyName: string;
  companyWebsite: string;
  jobTitle: string;
  roleCategory: string; // Software Engineering, Data Science, Core Engineering, Product
  jobLocation: string;
  ctcLpa: number; // in LPA
  stipendPerMonth?: number; // for INF
  bondMonths: number; // 0 if none
  eligibleBranches: string[];
  minCgpa: number;
  maxBacklogs: number;
  targetBatch: number;
  selectionRounds: string[]; // e.g. ["Resume Screening", "Online Assessment", "Technical Interview", "HR Round"]
  submissionDate: string;
  status: "AWAITING_APPROVAL" | "APPROVED" | "REJECTED";
  recruiterName: string;
  recruiterEmail: string;
  recruiterPhone: string;
  jobDescription: string;
  rejectionReason?: string;
}

const INITIAL_JNFS: JobNotificationForm[] = [];

export default function JobInfJnfPage() {
  const { addDrive } = useAppState();

  const [forms, setForms] = useState<JobNotificationForm[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_inf_jnf_forms");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("placeflow_inf_jnf_forms", JSON.stringify(forms));
    }
  }, [forms]);
  const [activeTab, setActiveTab] = useState<"ALL" | "AWAITING_APPROVAL" | "APPROVED" | "REJECTED">("ALL");
  const [searchField, setSearchField] = useState<"jobTitle" | "companyName" | "roleCategory">("jobTitle");
  const [searchQuery, setSearchQuery] = useState("");
  const [pageSize, setPageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);

  // Modal State for Review
  const [selectedForm, setSelectedForm] = useState<JobNotificationForm | null>(null);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isNewJnfOpen, setIsNewJnfOpen] = useState(false);
  const [rejectionModalForm, setRejectionModalForm] = useState<JobNotificationForm | null>(null);
  const [rejectionText, setRejectionText] = useState("");

  // New JNF Draft form state
  const [newJnf, setNewJnf] = useState<Partial<JobNotificationForm>>({
    formType: "JNF",
    companyName: "",
    jobTitle: "",
    roleCategory: "Software Engineering",
    ctcLpa: 8.0,
    minCgpa: 7.0,
    targetBatch: 2027,
    bondMonths: 0,
    jobLocation: "Bangalore",
    recruiterName: "",
    recruiterEmail: "",
    recruiterPhone: "",
    jobDescription: "",
    selectionRounds: ["Online Test", "Technical Interview", "HR Round"],
    eligibleBranches: ["CSE", "AI&DS", "ECE"],
  });

  // Filtered forms
  const filteredForms = useMemo(() => {
    return forms.filter((f) => {
      // Tab filter
      if (activeTab === "AWAITING_APPROVAL" && f.status !== "AWAITING_APPROVAL") return false;
      if (activeTab === "APPROVED" && f.status !== "APPROVED") return false;
      if (activeTab === "REJECTED" && f.status !== "REJECTED") return false;

      // Search query filter
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      if (searchField === "jobTitle") {
        return f.jobTitle.toLowerCase().includes(q);
      } else if (searchField === "companyName") {
        return f.companyName.toLowerCase().includes(q);
      } else {
        return f.roleCategory.toLowerCase().includes(q);
      }
    });
  }, [forms, activeTab, searchField, searchQuery]);

  // Counts
  const counts = useMemo(() => {
    return {
      all: forms.length,
      awaiting: forms.filter((f) => f.status === "AWAITING_APPROVAL").length,
      approved: forms.filter((f) => f.status === "APPROVED").length,
      rejected: forms.filter((f) => f.status === "REJECTED").length,
    };
  }, [forms]);

  // Handle Approve
  const handleApprove = async (form: JobNotificationForm) => {
    // 1. Update form status in local list
    setForms((prev) =>
      prev.map((item) => (item.id === form.id ? { ...item, status: "APPROVED" } : item))
    );

    // 2. Add as a live placement drive in Placeflow
    try {
      await addDrive({
        companyName: form.companyName,
        title: form.jobTitle,
        role: form.roleCategory,
        ctcLpa: form.ctcLpa,
        stipendPerMonth: form.stipendPerMonth || 0,
        minCgpa: form.minCgpa,
        eligibleBranches: form.eligibleBranches,
        batch: form.targetBatch,
        description: form.jobDescription,
        status: "UPCOMING",
        rounds: form.selectionRounds.map((r, idx) => ({
          name: r,
          type: idx === 0 ? "ASSESSMENT" : "INTERVIEW",
          roundNumber: idx + 1,
        })),
      });
    } catch {
      // ignore
    }

    if (selectedForm?.id === form.id) {
      setSelectedForm((prev) => (prev ? { ...prev, status: "APPROVED" } : null));
    }
  };

  // Handle Reject
  const handleReject = (reason: string) => {
    if (!rejectionModalForm) return;
    setForms((prev) =>
      prev.map((item) =>
        item.id === rejectionModalForm.id
          ? { ...item, status: "REJECTED", rejectionReason: reason }
          : item
      )
    );
    if (selectedForm?.id === rejectionModalForm.id) {
      setSelectedForm((prev) => (prev ? { ...prev, status: "REJECTED", rejectionReason: reason } : null));
    }
    setRejectionModalForm(null);
    setRejectionText("");
  };

  // Handle New Submission
  const handleCreateJnf = () => {
    if (!newJnf.companyName || !newJnf.jobTitle) return;
    const created: JobNotificationForm = {
      id: `jnf-${Date.now()}`,
      formType: newJnf.formType || "JNF",
      companyName: newJnf.companyName || "New Company",
      companyWebsite: newJnf.companyWebsite || "https://example.com",
      jobTitle: newJnf.jobTitle || "Role Title",
      roleCategory: newJnf.roleCategory || "Software Engineering",
      jobLocation: newJnf.jobLocation || "Bangalore",
      ctcLpa: Number(newJnf.ctcLpa) || 6.0,
      stipendPerMonth: Number(newJnf.stipendPerMonth) || 0,
      bondMonths: Number(newJnf.bondMonths) || 0,
      eligibleBranches: newJnf.eligibleBranches || ["CSE", "AI&DS"],
      minCgpa: Number(newJnf.minCgpa) || 6.0,
      maxBacklogs: Number(newJnf.maxBacklogs) || 0,
      targetBatch: Number(newJnf.targetBatch) || 2027,
      selectionRounds: newJnf.selectionRounds || ["Technical Interview", "HR Round"],
      submissionDate: new Date().toISOString().split("T")[0],
      status: "AWAITING_APPROVAL",
      recruiterName: newJnf.recruiterName || "Recruiter",
      recruiterEmail: newJnf.recruiterEmail || "recruiter@company.com",
      recruiterPhone: newJnf.recruiterPhone || "+91 90000 00000",
      jobDescription: newJnf.jobDescription || "Job responsibilities and requirements.",
    };

    setForms((prev) => [created, ...prev]);
    setIsNewJnfOpen(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Breadcrumb & Haveloc Module Links */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/admin/drives" className="hover:text-primary transition-colors flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" /> Jobs
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">INF & JNF Requests</span>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/jobs-haveloc"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Partner Network
          </Link>
          <Link
            href="/admin/job-stats"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Job Stats
          </Link>
          <Link
            href="/admin/job-activity"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Job Activity
          </Link>
        </div>
      </div>

      {/* Main Header & Actions matching Haveloc Screenshot */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">INF & JNF</h1>
          <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
            {counts.awaiting} Requests Awaiting Approval &bull; {counts.all} Total Intake Submissions
          </p>
        </div>

        {/* Search Bar matching Haveloc Layout */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <select
              value={searchField}
              onChange={(e) => setSearchField(e.target.value as any)}
              className="bg-muted/40 text-xs font-semibold px-3 py-2 border-r border-border outline-hidden cursor-pointer"
            >
              <option value="jobTitle">Job Title</option>
              <option value="companyName">Company</option>
              <option value="roleCategory">Domain</option>
            </select>
            <input
              type="text"
              placeholder="Search here..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-2 text-xs bg-transparent outline-hidden w-44 sm:w-60"
            />
            <button className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 transition-colors">
              <Search className="w-4 h-4" />
            </button>
          </div>

          <Button
            onClick={() => setIsNewJnfOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs"
          >
            <Plus className="w-4 h-4 mr-1.5" /> Submit Intake Form
          </Button>
        </div>
      </div>

      {/* Filter Tabs matching Haveloc Pill Buttons */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab("ALL")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
            activeTab === "ALL"
              ? "bg-foreground text-background shadow-xs"
              : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          All ({counts.all})
        </button>

        <button
          onClick={() => setActiveTab("AWAITING_APPROVAL")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === "AWAITING_APPROVAL"
              ? "bg-amber-500 text-white shadow-xs"
              : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Awaiting Approval ({counts.awaiting})
        </button>

        <button
          onClick={() => setActiveTab("APPROVED")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === "APPROVED"
              ? "bg-emerald-600 text-white shadow-xs"
              : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Approved ({counts.approved})
        </button>

        <button
          onClick={() => setActiveTab("REJECTED")}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 ${
            activeTab === "REJECTED"
              ? "bg-rose-600 text-white shadow-xs"
              : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-muted"
          }`}
        >
          <XCircle className="w-3.5 h-3.5" />
          Rejected ({counts.rejected})
        </button>
      </div>

      {/* Requests Table & Cards */}
      <div className="rounded-2xl border border-border/80 bg-card shadow-xs overflow-hidden">
        {filteredForms.length === 0 ? (
          <div className="text-center py-16 px-4">
            <div className="w-16 h-16 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto mb-3 text-muted-foreground">
              <Briefcase className="w-8 h-8 opacity-40" />
            </div>
            <h3 className="font-bold text-foreground text-base">No job requests found</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
              No INF or JNF hiring submissions match your current filter. When recruiters submit intake forms, they appear here for TPO verification.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveTab("ALL");
                setSearchQuery("");
              }}
              className="mt-4 text-xs rounded-xl"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/40 border-b border-border text-muted-foreground uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Company & Job Title</th>
                  <th className="py-3.5 px-4">Compensation</th>
                  <th className="py-3.5 px-4">Batch & Eligibility</th>
                  <th className="py-3.5 px-4">Submission Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredForms.map((f) => (
                  <tr key={f.id} className="hover:bg-muted/30 transition-colors group">
                    <td className="py-3.5 px-4 font-bold">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
                          f.formType === "JNF"
                            ? "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20"
                            : "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20"
                        }`}
                      >
                        {f.formType}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-foreground text-sm leading-snug">{f.companyName}</div>
                      <div className="text-muted-foreground line-clamp-1 mt-0.5 font-medium">{f.jobTitle}</div>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                        <span className="bg-muted px-1.5 py-0.2 rounded text-[10px]">{f.roleCategory}</span>
                        <span>&bull;</span>
                        <span>{f.jobLocation}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-medium">
                      <div className="font-bold text-foreground text-sm">{f.ctcLpa} LPA</div>
                      {f.stipendPerMonth && f.stipendPerMonth > 0 ? (
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400">
                          ₹{f.stipendPerMonth.toLocaleString()} / mo stipend
                        </div>
                      ) : (
                        <div className="text-[11px] text-muted-foreground">Full Time FTE</div>
                      )}
                      {f.bondMonths > 0 ? (
                        <span className="text-[10px] text-amber-600 font-semibold">
                          {f.bondMonths} mo service bond
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">No Service Bond</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-bold text-foreground">Batch {f.targetBatch}</div>
                      <div className="text-[11px] text-muted-foreground">Min CGPA: {f.minCgpa}</div>
                      <div className="text-[10px] text-muted-foreground truncate max-w-[180px]">
                        {f.eligibleBranches.join(", ")}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-muted-foreground font-mono text-[11px]">
                      {f.submissionDate}
                    </td>

                    <td className="py-3.5 px-4">
                      {f.status === "AWAITING_APPROVAL" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                          Awaiting Approval
                        </span>
                      )}
                      {f.status === "APPROVED" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Approved
                        </span>
                      )}
                      {f.status === "REJECTED" && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                          Rejected
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setSelectedForm(f);
                            setIsReviewOpen(true);
                          }}
                          className="text-xs h-7 px-2.5 rounded-lg border-border hover:bg-muted"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" /> Review
                        </Button>

                        {f.status === "AWAITING_APPROVAL" && (
                          <>
                            <Button
                              size="sm"
                              onClick={() => handleApprove(f)}
                              className="text-xs h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                            >
                              <Check className="w-3.5 h-3.5 mr-1" /> Approve
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setRejectionModalForm(f)}
                              className="text-xs h-7 px-2 rounded-lg text-rose-600 hover:bg-rose-500/10 hover:text-rose-700"
                            >
                              <X className="w-3.5 h-3.5" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Footer Pagination matching Haveloc Screenshot */}
        <div className="p-3 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground bg-muted/20">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="bg-card border border-border rounded-lg px-2 py-1 text-xs text-foreground font-semibold"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>Per page</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 transition-colors"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 text-xs font-semibold text-foreground">Page 1 of 1</span>
            <button
              disabled
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              disabled
              className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 transition-colors"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Review & Approve Modal */}
      <Dialog open={isReviewOpen} onOpenChange={setIsReviewOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl">
          {selectedForm && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                      selectedForm.formType === "JNF"
                        ? "bg-purple-500/10 text-purple-600 border-purple-500/20"
                        : "bg-blue-500/10 text-blue-600 border-blue-500/20"
                    }`}
                  >
                    {selectedForm.formType} &bull; Intake Review
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">Submitted: {selectedForm.submissionDate}</span>
                </div>
                <DialogTitle className="text-xl font-bold">{selectedForm.companyName}</DialogTitle>
                <DialogDescription className="text-sm font-semibold text-foreground">
                  {selectedForm.jobTitle}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2 text-xs">
                {/* Status Alert Banner */}
                {selectedForm.status === "AWAITING_APPROVAL" && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 shrink-0 text-amber-500" />
                      <span>This intake request is awaiting TPO approval to be converted into an official campus drive.</span>
                    </div>
                  </div>
                )}
                {selectedForm.status === "APPROVED" && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
                    <span>Approved & active campus placement drive created in Placeflow.</span>
                  </div>
                )}
                {selectedForm.status === "REJECTED" && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-700 dark:text-rose-300 space-y-1">
                    <div className="flex items-center gap-2 font-bold">
                      <XCircle className="w-4 h-4 shrink-0 text-rose-500" />
                      <span>Intake request was rejected.</span>
                    </div>
                    {selectedForm.rejectionReason && (
                      <p className="text-[11px] pl-6 text-rose-600 dark:text-rose-400">
                        Reason: {selectedForm.rejectionReason}
                      </p>
                    )}
                  </div>
                )}

                {/* Compensation & Contract Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-xl bg-muted/40 border border-border/70">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground">CTC Package</div>
                    <div className="text-base font-extrabold text-foreground mt-0.5">{selectedForm.ctcLpa} LPA</div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/40 border border-border/70">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground">Monthly Stipend</div>
                    <div className="text-base font-extrabold text-foreground mt-0.5">
                      {selectedForm.stipendPerMonth ? `₹${selectedForm.stipendPerMonth.toLocaleString()}` : "N/A"}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/40 border border-border/70">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground">Min CGPA</div>
                    <div className="text-base font-extrabold text-foreground mt-0.5">{selectedForm.minCgpa}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/40 border border-border/70">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground">Service Bond</div>
                    <div className="text-base font-extrabold text-foreground mt-0.5">
                      {selectedForm.bondMonths > 0 ? `${selectedForm.bondMonths} Months` : "None"}
                    </div>
                  </div>
                </div>

                {/* Job Description */}
                <div className="space-y-1">
                  <div className="font-bold text-foreground text-xs uppercase tracking-wider">Job Description & Responsibilities</div>
                  <div className="p-3 rounded-xl bg-card border border-border text-muted-foreground leading-relaxed whitespace-pre-line text-xs">
                    {selectedForm.jobDescription}
                  </div>
                </div>

                {/* Eligible Branches & Target Cohort */}
                <div className="space-y-1">
                  <div className="font-bold text-foreground text-xs uppercase tracking-wider">Eligible Branches (Batch {selectedForm.targetBatch})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedForm.eligibleBranches.map((b) => (
                      <span key={b} className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs font-semibold">
                        {b}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Selection Process Stages */}
                <div className="space-y-1.5">
                  <div className="font-bold text-foreground text-xs uppercase tracking-wider">Selection Process Workflow</div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedForm.selectionRounds.map((round, idx) => (
                      <React.Fragment key={idx}>
                        <div className="px-3 py-1.5 rounded-lg bg-muted/60 border border-border font-medium flex items-center gap-1.5">
                          <span className="w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                            {idx + 1}
                          </span>
                          <span>{round}</span>
                        </div>
                        {idx < selectedForm.selectionRounds.length - 1 && (
                          <ArrowRight className="w-3.5 h-3.5 text-muted-foreground" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                {/* Recruiter Contact Information */}
                <div className="p-3 rounded-xl bg-muted/30 border border-border space-y-1">
                  <div className="font-bold text-foreground text-xs uppercase tracking-wider">Company Recruiter Contact</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-muted-foreground">
                    <div>
                      <span className="font-semibold text-foreground">Name: </span>
                      {selectedForm.recruiterName}
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">Email: </span>
                      <a href={`mailto:${selectedForm.recruiterEmail}`} className="text-primary hover:underline">
                        {selectedForm.recruiterEmail}
                      </a>
                    </div>
                    <div>
                      <span className="font-semibold text-foreground">Phone: </span>
                      {selectedForm.recruiterPhone}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center justify-between pt-4 border-t border-border mt-2">
                <Button variant="outline" size="sm" onClick={() => setIsReviewOpen(false)} className="rounded-xl text-xs">
                  Close
                </Button>

                {selectedForm.status === "AWAITING_APPROVAL" && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setIsReviewOpen(false);
                        setRejectionModalForm(selectedForm);
                      }}
                      className="rounded-xl text-xs text-rose-600 hover:bg-rose-500/10 border-rose-500/30"
                    >
                      Reject with Feedback
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => {
                        handleApprove(selectedForm);
                      }}
                      className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    >
                      <Check className="w-3.5 h-3.5 mr-1.5" /> Approve & Launch Drive
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject with feedback dialog */}
      <Dialog open={!!rejectionModalForm} onOpenChange={(open) => !open && setRejectionModalForm(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-rose-600 flex items-center gap-1.5">
              <AlertCircle className="w-5 h-5" /> Reject Intake Request
            </DialogTitle>
            <DialogDescription className="text-xs">
              Provide specific feedback to {rejectionModalForm?.companyName}. The recruiter will be notified with your feedback and suggested adjustments.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div>
              <label className="font-semibold text-foreground block mb-1">Rejection Rationale / Required Changes</label>
              <textarea
                rows={3}
                placeholder="e.g., Dates clash with university semester exams; Minimum CTC does not satisfy campus Dream Tier criteria; Bond clauses require committee clearance..."
                value={rejectionText}
                onChange={(e) => setRejectionText(e.target.value)}
                className="w-full rounded-xl border border-border p-2.5 bg-background text-xs outline-hidden focus:ring-1 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" size="sm" onClick={() => setRejectionModalForm(null)} className="rounded-xl text-xs">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => handleReject(rejectionText || "Does not meet current placement cell guidelines.")}
              className="rounded-xl text-xs bg-rose-600 hover:bg-rose-700 text-white font-bold"
            >
              Confirm Rejection
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Submit New JNF Form Dialog */}
      <Dialog open={isNewJnfOpen} onOpenChange={setIsNewJnfOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Submit New Placement Intake Form</DialogTitle>
            <DialogDescription className="text-xs">
              Recruiter intake form (INF for Internships, JNF for Full-Time Employment).
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3.5 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1 text-foreground">Form Type</label>
                <select
                  value={newJnf.formType}
                  onChange={(e) => setNewJnf({ ...newJnf, formType: e.target.value as any })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                >
                  <option value="JNF">JNF (Job Notification Form - FTE)</option>
                  <option value="INF">INF (Internship Notification Form)</option>
                </select>
              </div>
              <div>
                <label className="font-semibold block mb-1 text-foreground">Target Batch</label>
                <input
                  type="number"
                  value={newJnf.targetBatch}
                  onChange={(e) => setNewJnf({ ...newJnf, targetBatch: Number(e.target.value) })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1 text-foreground">Company Name</label>
                <input
                  type="text"
                  placeholder="e.g. Microsoft India"
                  value={newJnf.companyName}
                  onChange={(e) => setNewJnf({ ...newJnf, companyName: e.target.value })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1 text-foreground">Job Title / Designation</label>
                <input
                  type="text"
                  placeholder="e.g. SDE 1 - Cloud Infrastructure"
                  value={newJnf.jobTitle}
                  onChange={(e) => setNewJnf({ ...newJnf, jobTitle: e.target.value })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1 text-foreground">CTC Package (LPA)</label>
                <input
                  type="number"
                  step="0.5"
                  value={newJnf.ctcLpa}
                  onChange={(e) => setNewJnf({ ...newJnf, ctcLpa: Number(e.target.value) })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1 text-foreground">Monthly Stipend (₹)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={newJnf.stipendPerMonth}
                  onChange={(e) => setNewJnf({ ...newJnf, stipendPerMonth: Number(e.target.value) })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1 text-foreground">Min CGPA</label>
                <input
                  type="number"
                  step="0.1"
                  value={newJnf.minCgpa}
                  onChange={(e) => setNewJnf({ ...newJnf, minCgpa: Number(e.target.value) })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold block mb-1 text-foreground">Job Description</label>
              <textarea
                rows={3}
                placeholder="Overview of duties, technical stack, qualifications..."
                value={newJnf.jobDescription}
                onChange={(e) => setNewJnf({ ...newJnf, jobDescription: e.target.value })}
                className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold block mb-1 text-foreground">Recruiter Name</label>
                <input
                  type="text"
                  placeholder="Primary HR contact"
                  value={newJnf.recruiterName}
                  onChange={(e) => setNewJnf({ ...newJnf, recruiterName: e.target.value })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1 text-foreground">Recruiter Email</label>
                <input
                  type="email"
                  placeholder="hr@company.com"
                  value={newJnf.recruiterEmail}
                  onChange={(e) => setNewJnf({ ...newJnf, recruiterEmail: e.target.value })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1 text-foreground">Phone Number</label>
                <input
                  type="text"
                  placeholder="+91..."
                  value={newJnf.recruiterPhone}
                  onChange={(e) => setNewJnf({ ...newJnf, recruiterPhone: e.target.value })}
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button variant="outline" size="sm" onClick={() => setIsNewJnfOpen(false)} className="rounded-xl text-xs">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateJnf}
              className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
            >
              Submit Intake Form
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
