"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAppState } from "@/lib/store-context";
import {
  HelpCircle,
  MessageSquare,
  Send,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Building2,
  User,
  BadgeCheck,
  Globe,
  Lock,
  ChevronRight,
  Filter,
  Loader2,
  Trash2,
  Mail,
  GraduationCap,
  Sparkles,
  Phone,
  BookOpen,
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

interface EnquiryItem {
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
  student: {
    id: string;
    name: string;
    email: string;
    studentProfile?: {
      rollNo: string;
      branch: string;
      batch: number;
      cgpa?: number;
      phone?: string;
    };
  };
  drive?: {
    id: string;
    companyName: string;
    roleTitle: string;
  } | null;
}

export default function AdminEnquiriesPage() {
  const { activeTenant } = useAppState();

  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("PENDING");
  const [filterCategory, setFilterCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Reply Modal State
  const [replyingItem, setReplyingItem] = useState<EnquiryItem | null>(null);
  const [replyAnswer, setReplyAnswer] = useState("");
  const [publishFaq, setPublishFaq] = useState(false);
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  const [enquiryToDelete, setEnquiryToDelete] = useState<EnquiryItem | null>(null);

  const fetchEnquiries = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/enquiries");
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setEnquiries(json.data);
      }
    } catch (err) {
      console.error("Failed to load enquiries for admin:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEnquiries();
  }, [fetchEnquiries]);

  const handleOpenReplyModal = (item: EnquiryItem) => {
    setReplyingItem(item);
    setReplyAnswer(item.answer || "");
    setPublishFaq(Boolean(item.isPublic));
    setReplyError(null);
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyingItem || !replyAnswer.trim()) {
      setReplyError("Please enter an answer before submitting.");
      return;
    }

    const targetId = replyingItem.id;
    const answerText = replyAnswer.trim();
    const isPub = publishFaq;
    const studentName = replyingItem.student.name;

    // Instant optimistic update and modal close
    setEnquiries((prev) =>
      prev.map((e) =>
        e.id === targetId ? { ...e, answer: answerText, status: "RESOLVED", isPublic: isPub } : e
      )
    );
    setReplyingItem(null);
    toast.success(`Official answer sent to ${studentName}!`);

    try {
      const res = await fetch("/api/enquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: targetId,
          answer: answerText,
          status: "RESOLVED",
          isPublic: isPub,
        }),
      });
      if (!res.ok) {
        toast.error("Failed to sync answer to server.");
      }
    } catch {
      toast.error("Network error saving answer.");
    }
  };

  const handleExecuteDelete = (item: EnquiryItem) => {
    const deleted = item;
    // Optimistic remove
    setEnquiries((prev) => prev.filter((e) => e.id !== deleted.id));
    if (replyingItem?.id === deleted.id) setReplyingItem(null);

    let isUndone = false;
    toast.action("Enquiry deleted.", {
      label: "Undo",
      onClick: () => {
        isUndone = true;
        setEnquiries((prev) => [deleted, ...prev]);
      },
    });

    setTimeout(async () => {
      if (isUndone) return;
      try {
        const res = await fetch(`/api/enquiries?id=${deleted.id}`, { method: "DELETE" });
        if (!res.ok) {
          setEnquiries((prev) => [deleted, ...prev]);
          toast.error("Failed to delete enquiry from database.");
        }
      } catch {
        setEnquiries((prev) => [deleted, ...prev]);
        toast.error("Network error while deleting enquiry.");
      }
    }, 1500);
  };

  const filteredEnquiries = enquiries.filter((item) => {
    const matchesStatus =
      filterStatus === "ALL" ||
      (filterStatus === "PENDING" && item.status !== "RESOLVED") ||
      (filterStatus === "RESOLVED" && item.status === "RESOLVED");

    const matchesCategory = filterCategory === "ALL" || item.category === filterCategory;

    const matchesSearch =
      !searchQuery.trim() ||
      item.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.student.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.student.studentProfile?.rollNo &&
        item.student.studentProfile.rollNo.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.drive && item.drive.companyName.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesStatus && matchesCategory && matchesSearch;
  });

  const totalCount = enquiries.length;
  const pendingCount = enquiries.filter((e) => e.status !== "RESOLVED").length;
  const resolvedCount = enquiries.filter((e) => e.status === "RESOLVED").length;
  const faqCount = enquiries.filter((e) => e.isPublic).length;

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
      {/* Dynamic Header */}
      <div className="relative overflow-hidden rounded-3xl p-5 sm:p-7 bg-gradient-to-br from-primary/15 via-card to-indigo-500/10 border border-primary/25 shadow-xl backdrop-blur-xl">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-primary/15 text-primary border border-primary/25 shadow-xs">
              <HelpCircle className="w-3.5 h-3.5" /> Placement Officer Helpdesk Desk
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Student Placement Enquiries
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Review and answer student inquiries for <strong>{activeTenant.name}</strong>. Answers are automatically emailed to students.
            </p>
          </div>

          <Button
            onClick={fetchEnquiries}
            variant="outline"
            size="sm"
            className="text-xs font-bold rounded-xl self-start sm:self-auto bg-card"
          >
            Refresh Enquiries
          </Button>
        </div>
      </div>

      {/* Banner Feedback */}
      {bannerMessage && (
        <div
          className={`p-4 rounded-2xl text-xs font-semibold flex items-center justify-between shadow-xs ${
            bannerMessage.type === "success"
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20"
              : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20"
          }`}
        >
          <span>{bannerMessage.text}</span>
          <button onClick={() => setBannerMessage(null)} className="text-xs underline font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="glow-card border-border/80 shadow-xs rounded-2xl bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              Pending Action
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <Clock className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-black text-amber-600 dark:text-amber-400">{pendingCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Awaiting TPO reply</p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/80 shadow-xs rounded-2xl bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              Answered / Resolved
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">{resolvedCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Successfully resolved</p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/80 shadow-xs rounded-2xl bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              Total Enquiries
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <MessageSquare className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-black text-foreground">{totalCount}</div>
            <p className="text-xs text-muted-foreground mt-1">From campus students</p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/80 shadow-xs rounded-2xl bg-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-4">
            <CardTitle className="text-xs font-extrabold text-muted-foreground uppercase tracking-wider">
              Published FAQs
            </CardTitle>
            <div className="w-8 h-8 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold">
              <BookOpen className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-3xl font-black text-indigo-600 dark:text-indigo-400">{faqCount}</div>
            <p className="text-xs text-muted-foreground mt-1">Campus knowledgebase</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="shadow-xs border-border/80 rounded-2xl bg-card/90">
        <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by student name, roll number, email, question text, or company..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 h-9 text-xs rounded-xl"
            />
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs font-semibold"
            >
              <option value="PENDING">🟡 Pending Response ({pendingCount})</option>
              <option value="RESOLVED">🟢 Answered ({resolvedCount})</option>
              <option value="ALL">All Enquiries ({totalCount})</option>
            </select>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Categories</option>
              <option value="ELIGIBILITY">Eligibility Criteria</option>
              <option value="SCHEDULE">Interview Schedule</option>
              <option value="POLICY">Placement Policy</option>
              <option value="RESUME">Resume &amp; Marksheet</option>
              <option value="TECHNICAL">Technical Issue</option>
              <option value="GENERAL">General Query</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Enquiries List */}
      {loading ? (
        <div className="text-center py-16">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-xs text-muted-foreground mt-2 font-medium">Loading student enquiries...</p>
        </div>
      ) : filteredEnquiries.length === 0 ? (
        <div className="py-12">
          <EmptyState
            icon={MessageSquare}
            title={filterStatus === "PENDING" ? "All Caught Up!" : "No Enquiries Found"}
            description={
              filterStatus === "PENDING"
                ? "There are currently no pending student placement queries requiring your review or response."
                : "No student queries match the selected category or search filters."
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEnquiries.map((item) => {
            const isResolved = item.status === "RESOLVED";
            return (
              <Card
                key={item.id}
                className="glow-card border-border/80 hover:border-primary/50 shadow-xs rounded-2xl transition-all duration-200 overflow-hidden"
              >
                <CardContent className="p-5 space-y-4">
                  {/* Top Bar: Student Info + Status */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-black text-sm shrink-0 border border-primary/20">
                        {item.student.name.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-extrabold text-sm text-foreground">{item.student.name}</span>
                          <span className="px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-mono text-[11px] font-bold">
                            {item.student.studentProfile?.rollNo || "N/A"}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            ({item.student.studentProfile?.branch || "CSE"} • Batch {item.student.studentProfile?.batch || 2025})
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-3">
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" /> {item.student.email}
                          </span>
                          {item.student.studentProfile?.cgpa !== undefined && (
                            <span>CGPA: <strong>{item.student.studentProfile.cgpa.toFixed(2)}</strong></span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${getCategoryColor(
                          item.category
                        )}`}
                      >
                        {item.category}
                      </span>

                      {isResolved ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                          <CheckCircle2 className="w-3 h-3" /> Answered
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                          <Clock className="w-3 h-3 animate-spin" /> Pending Response
                        </span>
                      )}

                      {item.isPublic && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 text-indigo-600 border border-indigo-500/30">
                          <Globe className="w-3 h-3" /> FAQ
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Enquiry Subject & Question */}
                  <div className="space-y-1.5">
                    <h3 className="font-extrabold text-sm sm:text-base text-foreground tracking-tight">
                      {item.subject}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line bg-muted/30 p-3 rounded-xl border border-border/60">
                      {item.question}
                    </p>
                  </div>

                  {/* Linked Drive if any */}
                  {item.drive && (
                    <div className="p-2.5 rounded-xl bg-card border border-border/80 flex items-center gap-2 text-xs">
                      <Building2 className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-muted-foreground">Related Company Drive:</span>
                      <strong className="text-foreground">{item.drive.companyName}</strong>
                      <span className="text-muted-foreground">({item.drive.roleTitle})</span>
                    </div>
                  )}

                  {/* Official Answer if Resolved */}
                  {isResolved && item.answer && (
                    <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                          <BadgeCheck className="w-4 h-4 text-emerald-600" />
                          <span>Official Response by {item.answeredBy || "Campus Placement Officer"}</span>
                        </span>
                        {item.answeredAt && (
                          <span className="text-[11px] text-muted-foreground font-mono">
                            {new Date(item.answeredAt).toLocaleString()}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-foreground leading-relaxed whitespace-pre-line">
                        {item.answer}
                      </p>
                    </div>
                  )}

                  {/* Bottom Actions Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <span className="text-[11px] text-muted-foreground">
                      Submitted on {new Date(item.createdAt).toLocaleString()}
                    </span>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => handleOpenReplyModal(item)}
                        className={`text-xs font-extrabold rounded-xl gap-1.5 shadow-xs ${
                          isResolved
                            ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                            : "bg-primary hover:bg-primary/90 text-primary-foreground shadow-primary/25"
                        }`}
                      >
                        <Send className="w-3.5 h-3.5" />
                        {isResolved ? "Edit Official Answer" : "Reply to Student →"}
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEnquiryToDelete(item);
                        }}
                        className="text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 rounded-xl cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TPO REPLY & ANSWER MODAL */}
      {/* ========================================================================= */}
      {replyingItem && (
        <Dialog open={Boolean(replyingItem)} onOpenChange={() => setReplyingItem(null)}>
          <DialogContent className="sm:max-w-xl p-0 overflow-hidden rounded-3xl border-border/80">
            <form onSubmit={handleSendReply}>
              <DialogHeader className="p-5 sm:p-6 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent border-b border-border">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/20 text-primary flex items-center justify-center font-bold">
                    <Send className="w-5 h-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-black text-foreground">
                      Answer Student Placement Enquiry
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground">
                      Reply to {replyingItem.student.name} ({replyingItem.student.studentProfile?.rollNo || "N/A"}).
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="p-5 sm:p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                {replyError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-600 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{replyError}</span>
                  </div>
                )}

                {/* Original Question Context */}
                <div className="p-3.5 rounded-xl bg-muted/40 border border-border/80 space-y-1 text-xs">
                  <div className="font-extrabold text-foreground">{replyingItem.subject}</div>
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-line">
                    &ldquo;{replyingItem.question}&rdquo;
                  </p>
                </div>

                {/* Answer Textarea */}
                <div className="space-y-1.5">
                  <label className="text-xs font-extrabold text-foreground">
                    Official Placement Cell Response <span className="text-rose-500">*</span>
                  </label>
                  <Textarea
                    placeholder="Provide a clear, official response with instructions, dates, or policy guidelines for the student..."
                    value={replyAnswer}
                    onChange={(e) => setReplyAnswer(e.target.value)}
                    rows={5}
                    className="text-xs rounded-xl resize-none"
                    required
                  />
                </div>

                {/* FAQ Toggle */}
                <div className="p-3 rounded-xl bg-card border border-border/80 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-extrabold text-foreground flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-primary" /> Publish as Campus Placement FAQ
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Makes this Q&amp;A visible in the student knowledgebase for all students in {activeTenant.name}.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={publishFaq}
                    onChange={(e) => setPublishFaq(e.target.checked)}
                    className="w-4 h-4 accent-primary rounded cursor-pointer shrink-0"
                  />
                </div>

                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <Mail className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>
                    Submitting this response immediately dispatches an email notification to <strong>{replyingItem.student.email}</strong>.
                  </span>
                </div>
              </div>

              <DialogFooter className="p-4 sm:p-5 bg-muted/30 border-t border-border flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReplyingItem(null)}
                  disabled={submittingReply}
                  className="text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submittingReply}
                  className="gap-1.5 text-xs font-extrabold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/25"
                >
                  {submittingReply ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Send Official Answer
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      {/* Accessible Confirmation Dialog */}
      <ConfirmDialog
        open={!!enquiryToDelete}
        onOpenChange={(open) => !open && setEnquiryToDelete(null)}
        title="Delete Enquiry"
        itemName={enquiryToDelete?.subject}
        description={`Are you sure you want to permanently delete enquiry "${enquiryToDelete?.subject}" from student ${enquiryToDelete?.student.name}? This action cannot be undone.`}
        confirmLabel="Delete Enquiry"
        onConfirm={() => {
          if (enquiryToDelete) handleExecuteDelete(enquiryToDelete);
        }}
      />
    </div>
  );
}
