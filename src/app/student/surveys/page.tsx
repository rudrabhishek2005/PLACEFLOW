"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import {
  ClipboardCheck,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Star,
  Send,
  Building2,
  FileText,
  Filter,
  Check,
  Sparkles,
  ArrowRight,
  MessageSquare,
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

interface SurveyItem {
  id: string;
  title: string;
  category: "MANDATORY" | "DRIVE_FEEDBACK" | "INSTITUTIONAL";
  companyName?: string;
  status: "PENDING" | "COMPLETED";
  deadline: string;
  questionsCount: number;
  description: string;
}

export default function StudentSurveysPage() {
  const { activeStudent, activeTenant } = useAppState();
  const [filterStatus, setFilterStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSurvey, setActiveSurvey] = useState<SurveyItem | null>(null);
  const [surveys, setSurveys] = useState<SurveyItem[]>([]);

  // Survey responses form state
  const [ratings, setRatings] = useState<Record<number, number>>({ 1: 5, 2: 4, 3: 5 });
  const [feedbackText, setFeedbackText] = useState("");
  const [submittedSurveys, setSubmittedSurveys] = useState<Record<string, boolean>>({});

  const fetchSurveys = () => {
    fetch("/api/surveys")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setSurveys(
            json.data.map((s: any) => ({
              ...s,
              status: (submittedSurveys[s.id] ? "COMPLETED" : "PENDING") as "PENDING" | "COMPLETED",
            }))
          );
        }
      })
      .catch((e) => console.error("Could not fetch surveys:", e));
  };

  React.useEffect(() => {
    fetchSurveys();
  }, [submittedSurveys]);

  const filteredSurveys = surveys.filter((s) => {
    const matchesFilter =
      filterStatus === "ALL" ||
      (filterStatus === "MANDATORY" && s.category === "MANDATORY") ||
      (filterStatus === "PENDING" && s.status === "PENDING") ||
      (filterStatus === "COMPLETED" && s.status === "COMPLETED");

    const matchesSearch =
      !searchQuery.trim() ||
      s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (s.companyName && s.companyName.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesFilter && matchesSearch;
  });

  const handleRatingChange = (qIndex: number, starValue: number) => {
    setRatings((prev) => ({ ...prev, [qIndex]: starValue }));
  };

  const handleSubmitSurvey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSurvey) return;

    try {
      await fetch("/api/surveys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SUBMIT_RESPONSE",
          surveyId: activeSurvey.id,
          studentName: activeStudent.name,
          studentRollNo: activeStudent.rollNo,
          ratings,
          feedback: feedbackText,
        }),
      });
    } catch {
      // Continue even if network error
    }

    setSubmittedSurveys((prev) => ({ ...prev, [activeSurvey.id]: true }));
    setActiveSurvey(null);
    setFeedbackText("");
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900/40 via-indigo-900/20 to-card border border-teal-500/20 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-72 h-72 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-12 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/30 text-xs font-bold shadow-2xs">
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Feedback &amp; Quality Audits</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Placement Surveys &amp; Evaluation
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Official interview experience reviews, assessment platform quality audits, and recruiter feedback questionnaires.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search surveys..."
              className="pl-10 h-10 text-xs rounded-xl bg-background/80 border-border/80 focus-visible:ring-teal-500 backdrop-blur-md shadow-xs"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[
          { id: "ALL", label: "All Surveys" },
          { id: "MANDATORY", label: "⚠️ Mandatory Forms" },
          { id: "PENDING", label: "⏳ Pending Response" },
          { id: "COMPLETED", label: "✓ Completed" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterStatus(f.id)}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap ${
              filterStatus === f.id
                ? "bg-primary text-primary-foreground shadow-md scale-[1.02]"
                : "bg-card border border-border/80 text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Surveys List */}
      <div className="space-y-3.5">
        {filteredSurveys.length === 0 ? (
          <div className="p-16 text-center rounded-3xl border border-dashed border-border bg-card/40 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <ClipboardCheck className="w-6 h-6 opacity-60" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">No active surveys found</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Evaluation forms, drive experience surveys, and institutional questionnaires will appear here once published.
              </p>
            </div>
          </div>
        ) : (
          filteredSurveys.map((survey) => {
            const isCompleted = survey.status === "COMPLETED";
            return (
              <div
                key={survey.id}
                className="p-5 sm:p-6 rounded-3xl border border-border/80 bg-card hover:border-teal-500/40 hover:shadow-xl transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    {survey.category === "MANDATORY" && (
                      <span className="text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                        Mandatory
                      </span>
                    )}
                    {survey.companyName && (
                      <span className="text-xs font-bold text-foreground flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md">
                        <Building2 className="w-3.5 h-3.5 text-teal-600" /> {survey.companyName}
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono">
                      <Clock className="w-3.5 h-3.5" /> Deadline: {survey.deadline}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-foreground leading-snug">{survey.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                    {survey.description}
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-3">
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-bold shadow-2xs">
                      <CheckCircle2 className="w-4 h-4" /> Completed
                    </span>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => setActiveSurvey(survey)}
                      className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold gap-1.5 rounded-xl shadow-md"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" /> Start Survey
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Survey Interactive Modal */}
      <Dialog open={!!activeSurvey} onOpenChange={() => setActiveSurvey(null)}>
        {activeSurvey && (
          <DialogContent className="max-w-lg rounded-3xl p-6 sm:p-7">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1.5">
                {activeSurvey.category === "MANDATORY" && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md bg-rose-500/15 text-rose-600 border border-rose-500/30">
                    Mandatory Audit
                  </span>
                )}
                {activeSurvey.companyName && (
                  <span className="text-xs font-bold text-foreground">
                    {activeSurvey.companyName}
                  </span>
                )}
              </div>
              <DialogTitle className="text-xl font-black text-foreground">{activeSurvey.title}</DialogTitle>
              <DialogDescription className="text-xs">
                Your responses remain confidential and help improve future placement sessions.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmitSurvey} className="py-4 space-y-4 text-xs">
              {/* Question 1: Rating */}
              <div className="p-4 rounded-2xl border border-border bg-card space-y-2 shadow-2xs">
                <span className="font-bold text-foreground block">
                  1. Overall satisfaction with the assessment environment &amp; test instructions:
                </span>
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => handleRatingChange(1, star)}
                      className="p-1 hover:scale-115 transition-transform"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= (ratings[1] || 5)
                            ? "fill-amber-400 text-amber-500"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-[11px] font-bold text-muted-foreground ml-2">
                    {ratings[1] || 5} / 5 Stars
                  </span>
                </div>
              </div>

              {/* Question 2: Technical Rigor */}
              <div className="p-4 rounded-2xl border border-border bg-card space-y-2 shadow-2xs">
                <span className="font-bold text-foreground block">
                  2. Was the syllabus coverage fair and aligned with university training?
                </span>
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => handleRatingChange(2, star)}
                      className="p-1 hover:scale-115 transition-transform"
                    >
                      <Star
                        className={`w-5 h-5 ${
                          star <= (ratings[2] || 4)
                            ? "fill-amber-400 text-amber-500"
                            : "text-muted-foreground/30"
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-[11px] font-bold text-muted-foreground ml-2">
                    {ratings[2] || 4} / 5 Stars
                  </span>
                </div>
              </div>

              {/* Question 3: Qualitative Feedback */}
              <div className="space-y-1.5">
                <label className="font-bold text-foreground block">
                  3. Key suggestions or technical challenges experienced (Optional):
                </label>
                <textarea
                  value={feedbackText}
                  onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFeedbackText(e.target.value)}
                  placeholder="Share details on compiler issues, question clarity, or interview round feedback..."
                  className="w-full rounded-2xl border border-input bg-background/80 px-3.5 py-2.5 text-xs shadow-2xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[90px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setActiveSurvey(null)} className="rounded-xl">
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5 text-xs font-bold rounded-xl shadow-md">
                  <Send className="w-3.5 h-3.5" /> Submit Response
                </Button>
              </div>
            </form>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
