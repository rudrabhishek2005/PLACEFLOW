"use client";

import React, { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  X,
  Loader2,
  TrendingUp,
  Cpu,
  Layers,
  Brain,
  MessageSquare,
  ArrowRight,
  RefreshCw,
  Lightbulb,
  FileText,
} from "lucide-react";
import { AtsScoreResult } from "@/lib/ats-scanner";

interface AtsScoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  driveId?: string;
  studentId?: string;
  roleTitle: string;
  companyName: string;
  jobDescription: string;
  studentSkills: string[];
  resumeName?: string | null;
  resumeUrl?: string | null;
}

export function AtsScoreModal({
  isOpen,
  onClose,
  driveId,
  studentId,
  roleTitle,
  companyName,
  jobDescription,
  studentSkills,
  resumeName,
  resumeUrl,
}: AtsScoreModalProps) {
  const [result, setResult] = useState<AtsScoreResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "keywords" | "suggestions">("overview");

  const fetchScore = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/ai/resume-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId,
          studentId,
          customRoleTitle: roleTitle,
          customJobDescription: jobDescription,
          customSkills: studentSkills,
          resumeName,
          resumeUrl,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setResult(data.data);
      }
    } catch (e) {
      console.error("Failed to compute ATS score:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchScore();
    }
  }, [isOpen, driveId, studentId, roleTitle]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl border-border shadow-2xl animate-in zoom-in-95 max-h-[90vh] flex flex-col overflow-hidden bg-card">
        {/* Header */}
        <CardHeader className="bg-primary/5 border-b border-border/80 p-5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-2xs">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  AI ATS Resume & JD Matcher
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                    Live Analyzer
                  </span>
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Target: <strong className="text-foreground">{roleTitle}</strong> at{" "}
                  <strong className="text-foreground">{companyName}</strong>
                </CardDescription>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
              <X className="w-4 h-4" />
            </Button>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-2 mt-4 pt-1">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "overview"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              Match Overview
            </button>
            <button
              onClick={() => setActiveTab("keywords")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "keywords"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              Keyword Analysis ({result ? result.matchedKeywords.length : 0}/{result ? result.allExtractedJdKeywords.length : 0})
            </button>
            <button
              onClick={() => setActiveTab("suggestions")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                activeTab === "suggestions"
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              AI Optimization Tips ({result ? result.suggestions.length : 0})
            </button>
          </div>
        </CardHeader>

        {/* Modal Body */}
        <CardContent className="p-6 overflow-y-auto space-y-6 flex-1">
          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
              <p className="text-xs font-semibold">Analyzing resume skills against Job Description requirements...</p>
            </div>
          ) : result ? (
            <>
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* Top Score Summary Banner */}
                  <div className="p-5 rounded-2xl bg-muted/40 border border-border flex flex-col sm:flex-row items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                      {/* Circular Gauge / Badge */}
                      <div className="relative w-20 h-20 rounded-full flex items-center justify-center shrink-0 border-4 border-primary/20 bg-background shadow-xs">
                        <div className="text-center">
                          <span className="text-2xl font-black text-foreground">{result.score}%</span>
                          <div className="text-[10px] font-extrabold uppercase text-primary -mt-1">
                            Grade {result.grade}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              result.score >= 80
                                ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                : result.score >= 60
                                ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                                : "bg-red-500/10 text-red-600 border border-red-500/20"
                            }`}
                          >
                            {result.score >= 80 ? "High Match Candidate" : result.score >= 60 ? "Moderate Match" : "Skill Gap Identified"}
                          </span>
                        </div>
                        <p className="text-xs text-foreground font-semibold mt-1.5 leading-relaxed">
                          {result.verdict}
                        </p>
                      </div>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={fetchScore}
                      className="text-xs gap-1.5 shadow-2xs shrink-0"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Re-Scan Profile
                    </Button>
                  </div>

                  {/* Scanned Uploaded Resume Status Banner */}
                  <div className="p-3.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-500/20">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[11px] text-muted-foreground">Scanned Student Resume:</div>
                        <div className="font-semibold text-foreground truncate max-w-[280px] sm:max-w-[360px]">
                          {resumeName || "Uploaded_Student_Resume.pdf"}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-600 text-[10px] font-bold border border-emerald-500/20 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" /> Scanned for ATS
                    </span>
                  </div>

                  {/* Category Breakdown Bars */}
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                      Screening Breakdown by Category
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="p-3.5 rounded-xl bg-card border border-border shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold flex items-center gap-1.5">
                            <Cpu className="w-3.5 h-3.5 text-primary" /> Technical Skills
                          </span>
                          <span className="font-mono font-bold">{result.categoryScores.technicalSkills}%</span>
                        </div>
                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all duration-500"
                            style={{ width: `${result.categoryScores.technicalSkills}%` }}
                          />
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-card border border-border shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5 text-indigo-500" /> Frameworks & Tools
                          </span>
                          <span className="font-mono font-bold">{result.categoryScores.frameworksAndTools}%</span>
                        </div>
                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                            style={{ width: `${result.categoryScores.frameworksAndTools}%` }}
                          />
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-card border border-border shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold flex items-center gap-1.5">
                            <Brain className="w-3.5 h-3.5 text-emerald-500" /> CS Foundations & DSA
                          </span>
                          <span className="font-mono font-bold">{result.categoryScores.coreFoundations}%</span>
                        </div>
                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                            style={{ width: `${result.categoryScores.coreFoundations}%` }}
                          />
                        </div>
                      </div>

                      <div className="p-3.5 rounded-xl bg-card border border-border shadow-2xs space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-amber-500" /> Soft Skills & Communication
                          </span>
                          <span className="font-mono font-bold">{result.categoryScores.softSkills}%</span>
                        </div>
                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full transition-all duration-500"
                            style={{ width: `${result.categoryScores.softSkills}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "keywords" && (
                <div className="space-y-6">
                  {/* Matched Keywords */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-emerald-600 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" /> Matched In Your Profile ({result.matchedKeywords.length})
                      </h4>
                      <span className="text-[11px] text-muted-foreground">Found in verified skills or resume</span>
                    </div>

                    {result.matchedKeywords.length === 0 ? (
                      <p className="text-xs text-muted-foreground italic p-3 rounded-lg bg-muted/30">
                        No direct keyword overlap detected. Add skills matching this Job Description.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {result.matchedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20 shadow-2xs uppercase"
                          >
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Missing Keywords */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-amber-600 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4" /> High-Value Keywords Missing from Profile ({result.missingKeywords.length})
                      </h4>
                      <span className="text-[11px] text-muted-foreground">Add to resume before applying</span>
                    </div>

                    {result.missingKeywords.length === 0 ? (
                      <p className="text-xs text-emerald-600 font-semibold p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                        🎉 Outstanding! You have covered all high-priority keywords extracted from this JD.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {result.missingKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20 uppercase"
                          >
                            + {kw}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "suggestions" && (
                <div className="space-y-3.5">
                  <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                    <Lightbulb className="w-4 h-4 text-amber-500" /> AI Resume Optimization Recommendations
                  </h4>

                  <div className="space-y-2.5">
                    {result.suggestions.map((tip, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-xl bg-muted/40 border border-border text-xs flex items-start gap-3 shadow-2xs"
                      >
                        <div className="w-5 h-5 rounded-full bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-[11px]">
                          {idx + 1}
                        </div>
                        <p className="text-foreground leading-relaxed font-medium">{tip}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="py-12 text-center text-xs text-muted-foreground">
              Unable to analyze resume at this moment.
            </div>
          )}
        </CardContent>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-muted/20 flex items-center justify-between shrink-0">
          <span className="text-[11px] text-muted-foreground">
            PlaceFlow ATS Algorithm matches recruiter search filters
          </span>
          <Button size="sm" onClick={onClose} className="text-xs">
            Close Scanner
          </Button>
        </div>
      </Card>
    </div>
  );
}
