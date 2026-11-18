"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  HelpCircle,
  MessageSquare,
  Send,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  Building2,
  Briefcase,
  User,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  BookOpen,
  Calendar,
  Layers,
  ChevronRight,
  Info,
  BadgeCheck,
  Lock,
  Tag,
  Loader2,
  Trash2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";

interface Enquiry {
  id: string;
  subject: string;
  category: string;
  question: string;
  priority: string;
  driveId?: string | null;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED";
  answer?: string | null;
  answeredBy?: string | null;
  answeredAt?: string | null;
  isPublic: boolean;
  createdAt: string;
  student?: {
    name: string;
    email: string;
    studentProfile?: {
      rollNo: string;
      branch: string;
      batch: number;
    };
  };
  drive?: {
    id: string;
    companyName: string;
    roleTitle: string;
  } | null;
}

export default function StudentEnquiriesPage() {
  const { activeTenant, activeStudent, drives } = useAppState();
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [faqList, setFaqList] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"MY_QUESTIONS" | "FAQS">("MY_QUESTIONS");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Ask Modal State
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [askForm, setAskForm] = useState({
    subject: "",
    category: "GENERAL",
    question: "",
    priority: "NORMAL",
    driveId: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Detail Modal State
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  // Confirm Delete State
  const [enquiryToDelete, setEnquiryToDelete] = useState<Enquiry | null>(null);

  useEffect(() => {
    fetchEnquiries();
    fetchFaqs();
  }, []);

  const fetchEnquiries = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/enquiries?scope=my");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setEnquiries(json.data);
      }
    } catch (err) {
      console.error("Failed to load student enquiries:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFaqs = async () => {
    try {
      const res = await fetch("/api/enquiries?scope=faqs");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setFaqList(json.data);
      }
    } catch (err) {
      console.error("Failed to load FAQs:", err);
    }
  };

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!askForm.subject.trim() || !askForm.question.trim()) {
      setFormError("Please enter both a subject and your question details.");
      return;
    }

    const payload = { ...askForm };
    const tempId = `temp-${Date.now()}`;
    const optimisticEnquiry: Enquiry = {
      id: tempId,
      subject: payload.subject,
      question: payload.question,
      category: payload.category,
      priority: payload.priority,
      status: "OPEN",
      isPublic: false,
      createdAt: new Date().toISOString(),
      drive: payload.driveId ? drives.find((d) => d.id === payload.driveId) : null,
    };

    // Instant optimistic close and append
    setEnquiries((prev) => [optimisticEnquiry, ...prev]);
    setIsAskModalOpen(false);
    setAskForm({
      subject: "",
      category: "GENERAL",
      question: "",
      priority: "NORMAL",
      driveId: "",
    });
    toast.success("Enquiry submitted to Placement Cell!");

    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setEnquiries((prev) =>
          prev.map((item) => (item.id === tempId ? { ...item, ...data.data } : item))
        );
      } else {
        // Rollback
        setEnquiries((prev) => prev.filter((item) => item.id !== tempId));
        toast.error(data.error || "Failed to submit enquiry.");
      }
    } catch (err: any) {
      setEnquiries((prev) => prev.filter((item) => item.id !== tempId));
      toast.error(err.message || "Failed to submit enquiry.");
    }
  };

  const handleExecuteDelete = (item: Enquiry) => {
    const deleted = item;
    // Optimistically remove instantly
    setEnquiries((prev) => prev.filter((e) => e.id !== deleted.id));
    if (selectedEnquiry?.id === deleted.id) setSelectedEnquiry(null);

    let isUndone = false;
    toast.action("Enquiry deleted.", {
      label: "Undo",
      onClick: () => {
        isUndone = true;
        setEnquiries((prev) => [deleted, ...prev]);
      },
    });

    // Run delete on server in background
    setTimeout(async () => {
      if (isUndone) return;
      try {
        const res = await fetch(`/api/enquiries?id=${deleted.id}`, { method: "DELETE" });
        if (!res.ok) {
          // Server error, roll back
          setEnquiries((prev) => [deleted, ...prev]);
          toast.error("Failed to delete enquiry from server.");
        }
      } catch {
        setEnquiries((prev) => [deleted, ...prev]);
        toast.error("Network error while deleting enquiry.");
      }
    }, 1500);
  };

  const filteredEnquiries = enquiries.filter((item) => {
    const matchesStatus =
      statusFilter === "ALL" ||
      (statusFilter === "ANSWERED" && item.status === "RESOLVED") ||
      (statusFilter === "PENDING" && item.status !== "RESOLVED");

    const matchesCategory = categoryFilter === "ALL" || item.category === categoryFilter;

    const matchesSearch =
      !searchQuery.trim() ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.answer && item.answer.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.drive && item.drive.companyName.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesCategory && matchesSearch;
  });

  const filteredFaqs = faqList.filter((item) => {
    const matchesCategory = categoryFilter === "ALL" || item.category === categoryFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.answer && item.answer.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case "ELIGIBILITY":
        return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20";
      case "SCHEDULE":
        return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20";
      case "POLICY":
        return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20";
      case "RESUME":
        return "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20";
      case "TECHNICAL":
        return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20";
      default:
        return "bg-primary/10 text-primary border-primary/20";
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      {/* Dynamic Header & Ask CTA Banner */}
      <div className="relative overflow-hidden rounded-3xl p-5 sm:p-7 bg-gradient-to-br from-primary/15 via-card to-indigo-500/10 border border-primary/25 shadow-xl backdrop-blur-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-primary/15 text-primary border border-primary/25 shadow-xs">
              <HelpCircle className="w-3.5 h-3.5" /> Official TPO Placement Helpdesk
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Placement Enquiry &amp; Support Desk
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Have questions regarding company drive schedules, offer policies, eligibility criteria, or interview guidelines?
              Post your query directly to the <strong>Campus Placement Officer (TPO)</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Button
              onClick={() => setIsAskModalOpen(true)}
              className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-extrabold text-xs px-5 py-3 rounded-2xl shadow-lg shadow-primary/25 hover:scale-[1.02] transition-all"
            >
              <Plus className="w-4 h-4" /> Ask Placement Officer
            </Button>
          </div>
        </div>
      </div>

      {/* Main Tabs (My Questions vs Campus FAQs) */}
      <div className="flex items-center justify-between border-b border-border pb-2 gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("MY_QUESTIONS")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 ${
              activeTab === "MY_QUESTIONS"
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>My Enquiries ({enquiries.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("FAQS")}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-2 ${
              activeTab === "FAQS"
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Campus Placement FAQs ({faqList.length})</span>
          </button>
        </div>

        {/* Quick Stats Indicator */}
        <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
            <span>{enquiries.filter((e) => e.status === "RESOLVED").length} Answered</span>
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
            <span>{enquiries.filter((e) => e.status !== "RESOLVED").length} Pending TPO</span>
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card className="shadow-xs border-border/80 rounded-2xl bg-card/90">
        <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by subject, keywords, company, or answer text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            {activeTab === "MY_QUESTIONS" && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="ANSWERED">🟢 Answered by TPO</option>
                <option value="PENDING">🟡 Pending Response</option>
              </select>
            )}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Categories</option>
              <option value="ELIGIBILITY">Eligibility Criteria</option>
              <option value="SCHEDULE">Interview Schedule</option>
              <option value="POLICY">Placement Policy</option>
              <option value="RESUME">Resume &amp; Marks</option>
              <option value="TECHNICAL">Technical Issue</option>
              <option value="GENERAL">General Enquiry</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* List of Enquiries or FAQs */}
      {activeTab === "MY_QUESTIONS" ? (
        filteredEnquiries.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={MessageSquare}
              title="No Placement Enquiries Found"
              description={
                searchQuery || statusFilter !== "ALL" || categoryFilter !== "ALL"
                  ? "No enquiries match your current filters. Try resetting the search or category filter."
                  : "You haven't posted any questions to the Placement Cell yet. Have doubts regarding drives, policies, or marks? Ask your TPO below."
              }
              action={
                <Button
                  size="sm"
                  onClick={() => setIsAskModalOpen(true)}
                  className="gap-2 text-xs font-bold rounded-xl shadow-md"
                >
                  <Plus className="w-4 h-4" /> Ask Placement Officer
                </Button>
              }
            />
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredEnquiries.map((item) => {
              const isResolved = item.status === "RESOLVED";
              return (
                <Card
                  key={item.id}
                  onClick={() => setSelectedEnquiry(item)}
                  className="glow-card border-border/80 hover:border-primary/50 shadow-xs hover:shadow-md rounded-2xl cursor-pointer transition-all duration-200 overflow-hidden"
                >
                  <CardContent className="p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getCategoryColor(
                              item.category
                            )}`}
                          >
                            {item.category}
                          </span>

                          {item.drive && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-muted text-foreground border border-border flex items-center gap-1">
                              <Building2 className="w-3 h-3 text-primary" /> {item.drive.companyName}
                            </span>
                          )}

                          {isResolved ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Answered by Placement Officer
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                              <Clock className="w-3 h-3 animate-spin" /> Pending Response
                            </span>
                          )}
                        </div>

                        <h3 className="font-extrabold text-sm sm:text-base text-foreground tracking-tight hover:text-primary transition-colors">
                          {item.subject}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEnquiryToDelete(item);
                          }}
                          title="Delete Enquiry"
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.question}
                    </p>

                    {/* Official Answer Box Preview if Resolved */}
                    {isResolved && item.answer && (
                      <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5 animate-in fade-in-50">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-extrabold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                            <BadgeCheck className="w-4 h-4 text-emerald-600" />
                            <span>Response from {item.answeredBy || "Campus Placement Officer"}</span>
                          </span>
                          {item.answeredAt && (
                            <span className="text-[11px] text-muted-foreground font-mono">
                              {new Date(item.answeredAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-foreground/90 font-medium line-clamp-3 leading-relaxed">
                          {item.answer}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/60">
                      <span>Submitted on {new Date(item.createdAt).toLocaleString()}</span>
                      <span className="text-primary font-bold flex items-center gap-1 hover:underline">
                        View Full Thread <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )
      ) : (
        /* FAQs / Knowledgebase Tab */
        filteredFaqs.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={BookOpen}
              title="No FAQs Published Yet"
              description="Official institutional Q&As published by the Placement Officer will appear here for all students to review."
            />
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredFaqs.map((faq) => (
              <Card key={faq.id} className="border-border/80 rounded-2xl shadow-xs overflow-hidden">
                <CardHeader className="p-4 sm:p-5 pb-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getCategoryColor(
                        faq.category
                      )}`}
                    >
                      {faq.category}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      Published on {new Date(faq.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <CardTitle className="text-sm sm:text-base font-extrabold text-foreground">
                    {faq.subject}
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 sm:p-5 pt-0 space-y-3">
                  <div className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-xl border border-border/60">
                    <strong className="text-foreground font-semibold">Q: </strong>
                    {faq.question}
                  </div>
                  <div className="p-3.5 rounded-xl bg-primary/10 border border-primary/20 space-y-1">
                    <div className="text-[11px] font-extrabold text-primary flex items-center gap-1.5">
                      <BadgeCheck className="w-4 h-4" />
                      <span>Official Placement Cell Answer:</span>
                    </div>
                    <p className="text-xs text-foreground leading-relaxed whitespace-pre-line font-medium">
                      {faq.answer}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      )}

      {/* ========================================================================= */}
      {/* ASK ENQUIRY MODAL */}
      {/* ========================================================================= */}
      <Dialog open={isAskModalOpen} onOpenChange={setIsAskModalOpen}>
        <DialogContent className="sm:max-w-xl p-0 overflow-hidden rounded-3xl border-border/80">
          <form onSubmit={handleAskSubmit}>
            <DialogHeader className="p-5 sm:p-6 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center font-bold">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-black text-foreground">
                    Ask Campus Placement Officer
                  </DialogTitle>
                  <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                    Submit your query to {activeTenant.name} Placement Cell.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-600 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              {formSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-600 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{formSuccess}</span>
                </div>
              )}

              {/* Subject */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-foreground">
                  Enquiry Subject / Topic <span className="text-rose-500">*</span>
                </label>
                <Input
                  placeholder="e.g., Eligibility clarification for Google Drive / PPT timing"
                  value={askForm.subject}
                  onChange={(e) => setAskForm({ ...askForm, subject: e.target.value })}
                  className="h-9 text-xs rounded-xl"
                  required
                />
              </div>

              {/* Category & Priority Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-foreground">Category</label>
                  <select
                    value={askForm.category}
                    onChange={(e) => setAskForm({ ...askForm, category: e.target.value })}
                    className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                  >
                    <option value="GENERAL">General Placement Query</option>
                    <option value="ELIGIBILITY">Eligibility &amp; Cutoffs</option>
                    <option value="SCHEDULE">Interview &amp; PPT Schedule</option>
                    <option value="POLICY">Placement Policy &amp; Offers</option>
                    <option value="RESUME">Resume &amp; Marksheet Verification</option>
                    <option value="TECHNICAL">Portal / Technical Issue</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-foreground">Related Company Drive (Optional)</label>
                  <select
                    value={askForm.driveId}
                    onChange={(e) => setAskForm({ ...askForm, driveId: e.target.value })}
                    className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
                  >
                    <option value="">None / General Inquiry</option>
                    {drives.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.companyName} ({d.roleTitle})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Question Text */}
              <div className="space-y-1.5">
                <label className="text-xs font-extrabold text-foreground">
                  Your Detailed Question / Request <span className="text-rose-500">*</span>
                </label>
                <Textarea
                  placeholder="Clearly describe your question or issue with relevant details (roll number, company name, specific round, etc.)..."
                  value={askForm.question}
                  onChange={(e) => setAskForm({ ...askForm, question: e.target.value })}
                  rows={4}
                  className="text-xs rounded-xl resize-none"
                  required
                />
              </div>

              <div className="p-3 rounded-xl bg-muted/40 border border-border/70 text-[11px] text-muted-foreground flex items-center gap-2">
                <Info className="w-4 h-4 text-primary shrink-0" />
                <span>
                  The placement cell is notified immediately. You will receive an automated email response as soon as answered.
                </span>
              </div>
            </div>

            <DialogFooter className="p-4 sm:p-5 bg-muted/30 border-t border-border flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsAskModalOpen(false)}
                disabled={submitting}
                className="text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="gap-1.5 text-xs font-extrabold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/25"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" /> Submit Enquiry
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ========================================================================= */}
      {/* VIEW ENQUIRY DETAILS MODAL */}
      {/* ========================================================================= */}
      {selectedEnquiry && (
        <Dialog open={Boolean(selectedEnquiry)} onOpenChange={() => setSelectedEnquiry(null)}>
          <DialogContent className="sm:max-w-2xl p-0 overflow-hidden rounded-3xl border-border/80">
            <DialogHeader className="p-5 sm:p-6 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent border-b border-border">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getCategoryColor(
                        selectedEnquiry.category
                      )}`}
                    >
                      {selectedEnquiry.category}
                    </span>
                    {selectedEnquiry.status === "RESOLVED" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                        <CheckCircle2 className="w-3 h-3" /> Answered
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                        <Clock className="w-3 h-3" /> Awaiting Placement Cell Answer
                      </span>
                    )}
                  </div>
                  <DialogTitle className="text-lg font-black text-foreground">
                    {selectedEnquiry.subject}
                  </DialogTitle>
                </div>
              </div>
            </DialogHeader>

            <div className="p-5 sm:p-6 space-y-5 max-h-[70vh] overflow-y-auto">
              {/* Question Section */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-extrabold text-foreground flex items-center gap-1.5">
                    <User className="w-4 h-4 text-primary" /> My Submitted Question
                  </span>
                  <span>{new Date(selectedEnquiry.createdAt).toLocaleString()}</span>
                </div>
                <div className="p-4 rounded-2xl bg-muted/40 border border-border/80 text-xs text-foreground leading-relaxed whitespace-pre-line">
                  {selectedEnquiry.question}
                </div>
              </div>

              {/* Related Drive If Any */}
              {selectedEnquiry.drive && (
                <div className="p-3.5 rounded-xl bg-card border border-border/80 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    <div>
                      <div className="font-bold text-foreground">{selectedEnquiry.drive.companyName}</div>
                      <div className="text-[11px] text-muted-foreground">{selectedEnquiry.drive.roleTitle}</div>
                    </div>
                  </div>
                  <Link href="/student/drives">
                    <Button size="sm" variant="outline" className="text-[11px] h-7 rounded-lg">
                      View Drive
                    </Button>
                  </Link>
                </div>
              )}

              {/* Official Answer Section */}
              {selectedEnquiry.status === "RESOLVED" && selectedEnquiry.answer ? (
                <div className="p-5 rounded-2xl bg-emerald-500/10 border-2 border-emerald-500/30 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-600 flex items-center justify-center font-bold">
                        <BadgeCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-extrabold text-emerald-800 dark:text-emerald-300">
                          {selectedEnquiry.answeredBy || "Campus Placement Officer"}
                        </div>
                        <div className="text-[10px] text-muted-foreground">Placement Cell Official</div>
                      </div>
                    </div>
                    {selectedEnquiry.answeredAt && (
                      <span className="text-[11px] text-muted-foreground font-mono">
                        {new Date(selectedEnquiry.answeredAt).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="text-xs sm:text-sm text-foreground leading-relaxed whitespace-pre-line pt-2 border-t border-emerald-500/20">
                    {selectedEnquiry.answer}
                  </div>
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center space-y-1.5">
                  <Clock className="w-6 h-6 text-amber-600 mx-auto animate-pulse" />
                  <div className="text-xs font-bold text-foreground">Waiting for TPO Response</div>
                  <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                    Your query has been assigned to the Campus Placement Officer. You will receive an email as soon as they reply.
                  </p>
                </div>
              )}
            </div>

            <DialogFooter className="p-4 sm:p-5 bg-muted/30 border-t border-border flex items-center justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedEnquiry(null)}
                className="text-xs rounded-xl"
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Accessible Confirmation Dialog */}
      <ConfirmDialog
        open={!!enquiryToDelete}
        onOpenChange={(open) => !open && setEnquiryToDelete(null)}
        title="Delete Student Enquiry"
        itemName={enquiryToDelete?.subject}
        description={`Are you sure you want to delete your enquiry "${enquiryToDelete?.subject}"? This action cannot be undone.`}
        confirmLabel="Delete Enquiry"
        onConfirm={() => {
          if (enquiryToDelete) handleExecuteDelete(enquiryToDelete);
        }}
      />
    </div>
  );
}
