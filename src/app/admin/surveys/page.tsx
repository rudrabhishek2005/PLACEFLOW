"use client";

import React, { useState, useEffect } from "react";
import { useAppState } from "@/lib/store-context";
import {
  ClipboardCheck,
  PlusCircle,
  Trash2,
  Edit3,
  Star,
  Users,
  CheckCircle2,
  Clock,
  Building2,
  MessageSquare,
  Search,
  Filter,
  Eye,
  ToggleLeft,
  ToggleRight,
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

interface SurveyResponse {
  id: string;
  studentName: string;
  studentRollNo: string;
  ratings: Record<number, number>;
  feedback: string;
  submittedAt: string;
}

interface SurveyItem {
  id: string;
  title: string;
  category: "MANDATORY" | "DRIVE_FEEDBACK" | "INSTITUTIONAL";
  companyName?: string;
  status: "ACTIVE" | "CLOSED";
  deadline: string;
  questionsCount: number;
  description: string;
  createdAt: string;
  responsesCount: number;
  averageRating: number;
  responses: SurveyResponse[];
}

export default function AdminSurveysPage() {
  const { activeTenant, drives } = useAppState();
  const [surveys, setSurveys] = useState<SurveyItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Create Modal
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    category: "DRIVE_FEEDBACK" as SurveyItem["category"],
    companyName: "",
    deadline: "30 Nov 2026",
    questionsCount: "4",
    description: "",
  });

  // Responses Viewer Modal
  const [selectedSurveyForResponses, setSelectedSurveyForResponses] = useState<SurveyItem | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const fetchSurveys = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/surveys");
      const json = await res.json();
      if (json.success) {
        setSurveys(json.data || []);
      }
    } catch (e) {
      console.error("Failed to load surveys:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSurveys();
  }, []);

  const [surveyToDelete, setSurveyToDelete] = useState<SurveyItem | null>(null);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentData = { ...formData };
    const tempId = `temp-survey-${Date.now()}`;
    const optimisticSurvey: SurveyItem = {
      id: tempId,
      title: currentData.title,
      category: currentData.category,
      companyName: currentData.companyName,
      deadline: currentData.deadline,
      questionsCount: parseInt(currentData.questionsCount) || 4,
      status: "ACTIVE",
      description: currentData.description,
      createdAt: new Date().toISOString(),
      responsesCount: 0,
      averageRating: 5.0,
      responses: [],
    };

    // Instant optimistic close and append
    setSurveys((prev) => [optimisticSurvey, ...prev]);
    setIsCreateOpen(false);
    setFormData({
      title: "",
      category: "DRIVE_FEEDBACK",
      companyName: "",
      deadline: "30 Nov 2026",
      questionsCount: "4",
      description: "",
    });
    toast.success("Survey published to student portal!");

    try {
      const res = await fetch("/api/surveys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(currentData),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setSurveys((prev) =>
          prev.map((s) => (s.id === tempId ? { ...s, ...json.data } : s))
        );
      } else {
        setSurveys((prev) => prev.filter((s) => s.id !== tempId));
        toast.error(json.error || "Failed to publish survey.");
      }
    } catch (e: any) {
      setSurveys((prev) => prev.filter((s) => s.id !== tempId));
      toast.error(e.message || "Network error publishing survey.");
    }
  };

  const handleExecuteDeleteSurvey = (survey: SurveyItem) => {
    const deleted = survey;
    // Optimistic remove
    setSurveys((prev) => prev.filter((s) => s.id !== deleted.id));

    let isUndone = false;
    toast.action(`Survey "${deleted.title}" deleted.`, {
      label: "Undo",
      onClick: () => {
        isUndone = true;
        setSurveys((prev) => [deleted, ...prev]);
      },
    });

    setTimeout(async () => {
      if (isUndone) return;
      try {
        const res = await fetch(`/api/surveys?id=${deleted.id}`, { method: "DELETE" });
        if (!res.ok) {
          setSurveys((prev) => [deleted, ...prev]);
          toast.error("Failed to delete survey from server.");
        }
      } catch {
        setSurveys((prev) => [deleted, ...prev]);
        toast.error("Network error deleting survey.");
      }
    }, 1500);
  };

  const toggleSurveyStatus = async (survey: SurveyItem) => {
    const updatedStatus = survey.status === "ACTIVE" ? "CLOSED" : "ACTIVE";
    // Instant optimistic toggle
    setSurveys((prev) =>
      prev.map((s) => (s.id === survey.id ? { ...s, status: updatedStatus } : s))
    );
    toast.info(updatedStatus === "ACTIVE" ? "Survey reopened." : "Survey closed.");

    try {
      const res = await fetch("/api/surveys", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: survey.id,
          status: updatedStatus,
        }),
      });
      if (!res.ok) {
        // Rollback
        setSurveys((prev) =>
          prev.map((s) => (s.id === survey.id ? { ...s, status: survey.status } : s))
        );
        toast.error("Failed to update status on server.");
      }
    } catch {
      setSurveys((prev) =>
        prev.map((s) => (s.id === survey.id ? { ...s, status: survey.status } : s))
      );
      toast.error("Network error updating survey status.");
    }
  };

  const filteredSurveys = surveys.filter((s) => {
    const matchesCat = categoryFilter === "ALL" || s.category === categoryFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.companyName && s.companyName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  // Calculate genuine overall average satisfaction across all responses
  const allRatings: number[] = [];
  surveys.forEach((s) => {
    s.responses?.forEach((r) => {
      Object.values(r.ratings || {}).forEach((val) => {
        const num = Number(val);
        if (!isNaN(num) && num > 0) {
          allRatings.push(num);
        }
      });
    });
  });

  const genuineAvgSatisfaction =
    allRatings.length > 0
      ? (allRatings.reduce((sum, val) => sum + val, 0) / allRatings.length).toFixed(1)
      : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-teal-600/10 via-indigo-600/5 to-background border border-teal-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-600 text-white shadow-md">
              <ClipboardCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Surveys &amp; Candidate Feedback Desk</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Launch candidate preparation surveys, evaluate interview round difficulty, and review real student feedback.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={() => setIsCreateOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 text-white text-xs gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" /> Create New Survey
          </Button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> {feedbackMsg}
          </span>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Stats Counter */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Active Surveys</span>
            <div className="text-2xl font-black text-teal-600">
              {surveys.filter((s) => s.status === "ACTIVE").length}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Responses</span>
            <div className="text-2xl font-black text-foreground">
              {surveys.reduce((acc, s) => acc + (s.responsesCount || s.responses?.length || 0), 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Avg Satisfaction</span>
            <div className="text-2xl font-black text-amber-500 flex items-center gap-1">
              {genuineAvgSatisfaction ? (
                <>
                  {genuineAvgSatisfaction} <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                </>
              ) : (
                <span className="text-muted-foreground text-sm font-bold">No Ratings Yet</span>
              )}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Mandatory Audits</span>
            <div className="text-2xl font-black text-rose-600">
              {surveys.filter((s) => s.category === "MANDATORY").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {[
            { id: "ALL", label: "All Surveys" },
            { id: "MANDATORY", label: "Mandatory Audits" },
            { id: "DRIVE_FEEDBACK", label: "Drive Experiences" },
            { id: "INSTITUTIONAL", label: "Campus Infrastructure" },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${categoryFilter === cat.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
                }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search surveys..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      {/* Surveys List */}
      <div className="space-y-3">
        {filteredSurveys.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={ClipboardCheck}
              title="No Surveys Created"
              description="No feedback surveys, candidate experience audits, or institutional questionnaires are active. Launch a survey to collect student feedback."
              action={
                <Button size="sm" onClick={() => setIsCreateOpen(true)} className="rounded-xl text-xs gap-1.5 shadow-md">
                  <PlusCircle className="w-4 h-4" /> Launch First Survey
                </Button>
              }
            />
          </div>
        ) : (
          filteredSurveys.map((survey) => (
            <div
              key={survey.id}
              className="p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/40 hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${survey.category === "MANDATORY"
                        ? "bg-rose-500/10 text-rose-600 border-rose-500/20"
                        : "bg-teal-500/10 text-teal-600 border-teal-500/20"
                      }`}
                  >
                    {survey.category}
                  </span>

                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${survey.status === "ACTIVE"
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                        : "bg-slate-500/10 text-slate-600 border-slate-500/20"
                      }`}
                  >
                    {survey.status}
                  </span>

                  {survey.companyName && (
                    <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> {survey.companyName}
                    </span>
                  )}

                  <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3" /> Deadline: {survey.deadline}
                  </span>
                </div>

                <h3 className="font-bold text-base text-foreground">{survey.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                  {survey.description}
                </p>

                <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground pt-1">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-primary" /> {survey.responsesCount} Candidate(s) Responded
                  </span>
                  <span className="flex items-center gap-1 text-amber-600 font-bold">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />{" "}
                    {survey.responsesCount > 0 && survey.averageRating > 0
                      ? `${survey.averageRating} / 5.0 Rating`
                      : "No ratings yet"}
                  </span>
                </div>
              </div>

              {/* Action Buttons for Campus Placement Officer */}
              <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSelectedSurveyForResponses(survey)}
                  className="text-xs gap-1.5"
                  title="View Candidate Feedback & Responses"
                >
                  <Eye className="w-3.5 h-3.5 text-teal-600" />
                  <span>Responses ({survey.responses?.length || 0})</span>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => toggleSurveyStatus(survey)}
                  className="text-xs gap-1"
                  title="Toggle Survey Active/Closed"
                >
                  {survey.status === "ACTIVE" ? "Close" : "Reopen"}
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setSurveyToDelete(survey)}
                  className="text-xs gap-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-500/20 cursor-pointer"
                  title="Delete survey"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Delete</span>
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Responses Dialog Modal */}
      <Dialog
        open={!!selectedSurveyForResponses}
        onOpenChange={() => setSelectedSurveyForResponses(null)}
      >
        {selectedSurveyForResponses && (
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-600 border border-teal-500/20">
                  {selectedSurveyForResponses.category}
                </span>
                <span className="text-xs font-bold text-amber-500 flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> {selectedSurveyForResponses.averageRating} / 5.0
                </span>
              </div>
              <DialogTitle className="text-base font-bold">
                {selectedSurveyForResponses.title}
              </DialogTitle>
              <DialogDescription className="text-xs">
                Candidate submissions and qualitative feedback received ({selectedSurveyForResponses.responsesCount} total).
              </DialogDescription>
            </DialogHeader>

            <div className="py-3 space-y-3 text-xs">
              {(!selectedSurveyForResponses.responses || selectedSurveyForResponses.responses.length === 0) ? (
                <div className="p-8 text-center text-muted-foreground rounded-xl border border-dashed border-border">
                  No written student feedback submitted yet for this survey.
                </div>
              ) : (
                selectedSurveyForResponses.responses.map((resp) => (
                  <div key={resp.id} className="p-4 rounded-xl border border-border bg-muted/20 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-foreground flex items-center gap-2">
                        {resp.studentName}
                        <span className="text-[11px] font-mono text-muted-foreground">({resp.studentRollNo})</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {new Date(resp.submittedAt).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      {Object.entries(resp.ratings || {}).map(([qKey, starVal]) => (
                        <span key={qKey} className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          Q{qKey}: <span className="text-amber-500 font-bold">{starVal}★</span>
                        </span>
                      ))}
                    </div>

                    {resp.feedback && (
                      <p className="text-xs text-muted-foreground leading-relaxed italic bg-background/60 p-2.5 rounded-lg border border-border">
                        "{resp.feedback}"
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </DialogContent>
        )}
      </Dialog>

      {/* Create Survey Dialog Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">Publish New Student Survey</DialogTitle>
            <DialogDescription className="text-xs">
              Collect structured ratings and written feedback from students.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Survey Title *</label>
              <Input
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Cisco Technical Assessment Experience Survey"
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Survey Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs"
                >
                  <option value="DRIVE_FEEDBACK">Drive Experience</option>
                  <option value="MANDATORY">Mandatory Readiness Audit</option>
                  <option value="INSTITUTIONAL">Institutional Infrastructure</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Target Company (Optional)</label>
                <Input
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="e.g. Google, Cisco"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Submission Deadline</label>
                <Input
                  required
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  placeholder="e.g. 15 Nov 2026"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Number of Questions</label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={formData.questionsCount}
                  onChange={(e) => setFormData({ ...formData, questionsCount: e.target.value })}
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Survey Briefing / Description *</label>
              <textarea
                required
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Explain the purpose of the evaluation form to students..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsCreateOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                size="sm"
                className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5"
              >
                Publish Survey
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Accessible Confirmation Dialog */}
      <ConfirmDialog
        open={!!surveyToDelete}
        onOpenChange={(open) => !open && setSurveyToDelete(null)}
        title="Delete Survey"
        itemName={surveyToDelete?.title}
        description={`Are you sure you want to permanently delete survey "${surveyToDelete?.title}"? All responses gathered for this survey will be archived.`}
        confirmLabel="Delete Survey"
        onConfirm={() => {
          if (surveyToDelete) handleExecuteDeleteSurvey(surveyToDelete);
        }}
      />
    </div>
  );
}
