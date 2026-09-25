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
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-teal-500/10 via-indigo-500/5 to-background border border-teal-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-600 text-white shadow-md">
              <ClipboardCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Placement Surveys & Feedback</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Official evaluation forms, candidate experience reviews, and recruiter feedback surveys.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search surveys..."
              className="pl-9 bg-background/80"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[
          { id: "ALL", label: "All Surveys" },
          { id: "MANDATORY", label: "Mandatory Forms" },
          { id: "PENDING", label: "Pending Response" },
          { id: "COMPLETED", label: "Completed" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilterStatus(f.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              filterStatus === f.id
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-card border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Surveys List */}
      <div className="space-y-3">
        {filteredSurveys.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-2">
            <ClipboardCheck className="w-8 h-8 text-muted-foreground mx-auto opacity-50" />
            <p className="text-sm font-semibold text-foreground">No active surveys found.</p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Evaluation forms, drive experience surveys, and institutional questionnaires will appear here once published.
            </p>
          </div>
        ) : (
          filteredSurveys.map((survey) => {
          const isCompleted = survey.status === "COMPLETED";
          return (
            <div
              key={survey.id}
              className="p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {survey.category === "MANDATORY" && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30">
                      Mandatory
                    </span>
                  )}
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
              </div>

              <div className="shrink-0 flex items-center gap-3">
                {isCompleted ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" /> Response Submitted
                  </span>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setActiveSurvey(survey)}
                    className="bg-teal-600 hover:bg-teal-700 text-white text-xs gap-1.5 shadow-sm"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" /> Start Survey
                  </Button>
                )}
              </div>
            </div>
          );
        }))}
      </div>

      {/* Survey Interactive Modal */}
      <Dialog open={!!activeSurvey} onOpenChange={() => setActiveSurvey(null)}>
        {activeSurvey && (
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                {activeSurvey.category === "MANDATORY" && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 border border-rose-500/30">
                    Mandatory Audit
                  </span>
                )}
                {activeSurvey.companyName && (
                  <span className="text-xs font-bold text-muted-foreground">
                    {activeSurvey.companyName}
                  </span>
                )}
              </div>
              <DialogTitle className="text-lg font-bold">{activeSurvey.title}</DialogTitle>
              <DialogDescription className="text-xs">
                Your responses remain confidential and help improve future placement sessions.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSubmitSurvey} className="py-4 space-y-4 text-xs">
              {/* Question 1: Rating */}
              <div className="p-3.5 rounded-xl border border-border bg-card space-y-2">
                <span className="font-bold text-foreground block">
                  1. Overall satisfaction with the assessment environment & test instructions:
                </span>
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => handleRatingChange(1, star)}
                      className="p-1 hover:scale-110 transition-transform"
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
                  <span className="text-[11px] font-semibold text-muted-foreground ml-2">
                    {ratings[1] || 5} / 5 Stars
                  </span>
                </div>
              </div>

              {/* Question 2: Technical Rigor */}
              <div className="p-3.5 rounded-xl border border-border bg-card space-y-2">
                <span className="font-bold text-foreground block">
                  2. Was the syllabus coverage fair and aligned with university training?
                </span>
                <div className="flex items-center gap-1.5 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      onClick={() => handleRatingChange(2, star)}
                      className="p-1 hover:scale-110 transition-transform"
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
                  <span className="text-[11px] font-semibold text-muted-foreground ml-2">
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
                  className="w-full rounded-xl border border-input bg-background/80 px-3 py-2 text-xs shadow-2xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-h-[90px]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setActiveSurvey(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5 text-xs">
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
