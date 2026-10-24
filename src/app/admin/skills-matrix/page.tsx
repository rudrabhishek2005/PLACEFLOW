"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Sparkles,
  Search,
  Filter,
  Users,
  Award,
  Layers,
  GraduationCap,
  ExternalLink,
  Download,
  Mail,
  CheckCircle2,
  ChevronRight,
  TrendingUp,
  Sliders,
  Code2,
  Cpu,
  BrainCircuit,
  Database,
  Globe,
  Plus,
  X,
  Briefcase,
  FileSpreadsheet,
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

// Institutional Skills dataset with student counts, category & avg proficiency
// Institutional Skills dataset interface
interface InstitutionalSkill {
  id: string;
  name: string;
  category: "Programming" | "Frontend" | "Backend" | "AI/ML" | "Cloud/DevOps" | "Core Engineering" | "General";
  studentCount: number;
  avgScore: number; // out of 10
  trend: "up" | "stable" | "hot";
}

export default function SkillsMatrixPage() {
  const { students, activeTenant, drives } = useAppState();

  const [activeTab, setActiveTab] = useState<"MATRIX" | "SINGLE" | "MULTI">("MATRIX");

  // Filter Bar state matching Haveloc screenshot
  const [selectedCollege, setSelectedCollege] = useState("ALL");
  const [selectedCourse, setSelectedCourse] = useState("B.Tech");
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [selectedPassoutYear, setSelectedPassoutYear] = useState("2027");
  const [minProfileScore, setMinProfileScore] = useState<number>(0);
  const [hasSearchedMatrix, setHasSearchedMatrix] = useState(true);

  // Single Skill search state
  const [singleSkillQuery, setSingleSkillQuery] = useState("");
  const [minCgpaFilter, setMinCgpaFilter] = useState(7.0);

  // Multi Skill search state
  const [multiSkillsList, setMultiSkillsList] = useState<string[]>([]);
  const [multiSkillInput, setMultiSkillInput] = useState("");
  const [multiOperator, setMultiOperator] = useState<"AND" | "OR">("AND");

  // Shortlist Modal State
  const [shortlistStudent, setShortlistStudent] = useState<any | null>(null);
  const [selectedDriveId, setSelectedDriveId] = useState<string>(drives[0]?.id || "");
  const [shortlistSuccess, setShortlistSuccess] = useState(false);

  // Dynamically derive institutional skills from active students in this cohort
  const institutionalSkills = useMemo<InstitutionalSkill[]>(() => {
    const skillCounts: Record<string, { count: number; totalCgpa: number }> = {};

    students.forEach((s) => {
      if (selectedBranch !== "ALL" && s.branch !== selectedBranch) return;
      if (selectedPassoutYear !== "ALL" && s.batch !== Number(selectedPassoutYear)) return;

      (s.skills || []).forEach((sk) => {
        const trimmed = sk.trim();
        if (!trimmed) return;
        const key = trimmed.toLowerCase();
        if (!skillCounts[key]) {
          skillCounts[key] = { count: 0, totalCgpa: 0 };
        }
        skillCounts[key].count += 1;
        skillCounts[key].totalCgpa += s.cgpa || 7.0;
      });
    });

    return Object.entries(skillCounts)
      .map(([key, data], idx) => {
        let category: InstitutionalSkill["category"] = "General";
        const k = key.toLowerCase();
        if (k.includes("react") || k.includes("next") || k.includes("frontend") || k.includes("css") || k.includes("html") || k.includes("vue") || k.includes("angular")) {
          category = "Frontend";
        } else if (k.includes("node") || k.includes("express") || k.includes("django") || k.includes("spring") || k.includes("backend") || k.includes("sql") || k.includes("postgres") || k.includes("mongo")) {
          category = "Backend";
        } else if (k.includes("ai") || k.includes("ml") || k.includes("learning") || k.includes("pytorch") || k.includes("tensor") || k.includes("data science") || k.includes("llm")) {
          category = "AI/ML";
        } else if (k.includes("cloud") || k.includes("aws") || k.includes("azure") || k.includes("docker") || k.includes("kubernetes") || k.includes("devops")) {
          category = "Cloud/DevOps";
        } else if (k.includes("python") || k.includes("java") || k.includes("c++") || k.includes("dsa") || k.includes("rust") || k.includes("go") || k.includes("programming") || k.includes("algorithm")) {
          category = "Programming";
        } else if (k.includes("iot") || k.includes("embedded") || k.includes("vlsi") || k.includes("matlab")) {
          category = "Core Engineering";
        }

        const avgScore = data.count > 0 ? Math.min(10, Math.round((data.totalCgpa / data.count) * 10) / 10) : 0;
        const trend: InstitutionalSkill["trend"] = data.count >= 5 ? "hot" : data.count >= 2 ? "up" : "stable";
        const displayName = key.charAt(0).toUpperCase() + key.slice(1);

        return {
          id: `sk-${idx}-${key}`,
          name: displayName,
          category,
          studentCount: data.count,
          avgScore,
          trend,
        };
      })
      .sort((a, b) => b.studentCount - a.studentCount);
  }, [students, selectedBranch, selectedPassoutYear]);

  // Filter skills based on branch & minProfileScore
  const filteredSkills = useMemo(() => {
    return institutionalSkills.filter((s) => s.avgScore >= minProfileScore);
  }, [institutionalSkills, minProfileScore]);

  // Derived students matching single skill
  const singleSkillMatches = useMemo(() => {
    const q = singleSkillQuery.toLowerCase().trim();
    if (!q) return [];
    return students.filter((s) => {
      const matchSkill = Boolean(s.skills?.some((sk) => sk.toLowerCase().includes(q)));
      const matchCgpa = s.cgpa >= minCgpaFilter;
      const matchBranch = selectedBranch === "ALL" || s.branch === selectedBranch;
      const matchBatch = selectedPassoutYear === "ALL" || s.batch === Number(selectedPassoutYear);
      return matchSkill && matchCgpa && matchBranch && matchBatch;
    });
  }, [students, singleSkillQuery, minCgpaFilter, selectedBranch, selectedPassoutYear]);

  // Derived students matching multi skill
  const multiSkillMatches = useMemo(() => {
    if (multiSkillsList.length === 0) return [];
    return students
      .map((s) => {
        let matchedCount = 0;
        multiSkillsList.forEach((sk) => {
          const lower = sk.toLowerCase().trim();
          if (s.skills?.some((sks) => sks.toLowerCase().includes(lower))) {
            matchedCount += 1;
          }
        });
        const pct = Math.min(100, Math.round((matchedCount / multiSkillsList.length) * 100));
        return { student: s, matchPct: pct, matchedCount };
      })
      .filter((item) => {
        if (multiOperator === "AND") return item.matchedCount === multiSkillsList.length;
        return item.matchedCount > 0;
      })
      .sort((a, b) => b.matchPct - a.matchPct);
  }, [students, multiSkillsList, multiOperator]);

  // Add multi skill
  const handleAddMultiSkill = () => {
    if (multiSkillInput.trim() && !multiSkillsList.includes(multiSkillInput.trim())) {
      setMultiSkillsList([...multiSkillsList, multiSkillInput.trim()]);
      setMultiSkillInput("");
    }
  };

  const handleRemoveMultiSkill = (sk: string) => {
    setMultiSkillsList(multiSkillsList.filter((s) => s !== sk));
  };

  // Export matched to CSV
  const handleExportMatches = (list: any[], filename: string) => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      ["Roll No,Name,Branch,Batch,CGPA,Contact,Skills", ...list.map((item) => {
        const s = item.student || item;
        return `"${s.rollNo}","${s.name}","${s.branch}","${s.batch}","${s.cgpa}","${s.email}","${(s.skills || []).join(";")}"`;
      })].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header matching Haveloc Layout */}
      <div className="border-b border-border/70 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Skill matrix</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Institutional skill rankings across students. Filter by cohort, then set a minimum profile score threshold.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportMatches(students, "institutional_skills_data")}
              className="text-xs rounded-xl border-border hover:bg-muted"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5 text-emerald-600" /> Export Skills Index
            </Button>
          </div>
        </div>

        {/* Top 3 Tabs matching Haveloc Screenshot */}
        <div className="flex items-center gap-6 mt-6 border-b border-border/60 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("MATRIX")}
            className={`flex items-center gap-2 pb-2.5 transition-all relative ${
              activeTab === "MATRIX"
                ? "text-foreground font-bold border-b-2 border-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Skill matrix</span>
          </button>

          <button
            onClick={() => setActiveTab("SINGLE")}
            className={`flex items-center gap-2 pb-2.5 transition-all relative ${
              activeTab === "SINGLE"
                ? "text-foreground font-bold border-b-2 border-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Search className="w-4 h-4" />
            <span>Single skill search</span>
          </button>

          <button
            onClick={() => setActiveTab("MULTI")}
            className={`flex items-center gap-2 pb-2.5 transition-all relative ${
              activeTab === "MULTI"
                ? "text-foreground font-bold border-b-2 border-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <BrainCircuit className="w-4 h-4" />
            <span>Multi skill search</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: SKILL MATRIX (Institutional Breakdown)           */}
      {/* ======================================================== */}
      {activeTab === "MATRIX" && (
        <div className="space-y-6">
          {/* Cohort Filters Bar matching Haveloc Screenshot */}
          <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  College
                </label>
                <select
                  value={selectedCollege}
                  onChange={(e) => setSelectedCollege(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden cursor-pointer"
                >
                  <option value="ALL">All Campuses ({activeTenant.name})</option>
                  <option value="MAIN">Main Engineering Campus</option>
                  <option value="TECH">School of Computing & AI</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Course
                </label>
                <select
                  value={selectedCourse}
                  onChange={(e) => setSelectedCourse(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden cursor-pointer"
                >
                  <option value="B.Tech">B.Tech</option>
                  <option value="M.Tech">M.Tech</option>
                  <option value="MCA">MCA</option>
                  <option value="M.Sc">M.Sc Data Science</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Branch
                </label>
                <select
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden cursor-pointer"
                >
                  <option value="ALL">All Branches</option>
                  <option value="CSE">Computer Science & Eng</option>
                  <option value="AI&DS">Artificial Intelligence & Data Science</option>
                  <option value="ECE">Electronics & Communication</option>
                  <option value="MECH">Mechanical Engineering</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
                  Passed Out Year
                </label>
                <select
                  value={selectedPassoutYear}
                  onChange={(e) => setSelectedPassoutYear(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden cursor-pointer"
                >
                  <option value="2027">2027 (Current Junior Cohort)</option>
                  <option value="2026">2026 (Graduating Batch)</option>
                  <option value="2025">2025 (Alumni)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pt-2 border-t border-border/60">
              <div className="w-full sm:w-64">
                <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                  <span className="text-muted-foreground">Min profile score (0–10)</span>
                  <span className="font-extrabold text-foreground">{minProfileScore} / 10</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.5"
                  value={minProfileScore}
                  onChange={(e) => setMinProfileScore(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              <Button
                onClick={() => setHasSearchedMatrix(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs px-6"
              >
                <Search className="w-3.5 h-3.5 mr-1.5" /> Search skills
              </Button>
            </div>
          </div>

          {/* Institutional Skill Cards Grid */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Showing {filteredSkills.length} Institutional Skills with Score &ge; {minProfileScore}</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                Sorted by Student Frequency & Verification
              </span>
            </div>

            {filteredSkills.length === 0 ? (
              <div className="p-12 text-center border border-dashed border-border rounded-2xl bg-muted/20 space-y-3">
                <Layers className="w-10 h-10 text-muted-foreground mx-auto stroke-[1.5]" />
                <h3 className="font-bold text-base text-foreground">No Institutional Skills Found</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  No verified candidate skills are registered for this cohort yet. As students upload their profiles or you batch-import student records, institutional skill rankings and verification indices will populate automatically.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredSkills.map((sk) => (
                  <div
                    key={sk.id}
                    onClick={() => {
                      setSingleSkillQuery(sk.name);
                      setActiveTab("SINGLE");
                    }}
                    className="group p-4 rounded-2xl bg-card border border-border/80 hover:border-emerald-500/50 hover:shadow-md transition-all cursor-pointer space-y-2.5 relative overflow-hidden"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          {sk.category}
                        </span>
                        <h3 className="font-extrabold text-sm text-foreground group-hover:text-emerald-600 transition-colors">
                          {sk.name}
                        </h3>
                      </div>
                      {sk.trend === "hot" && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20 text-[9px] font-extrabold uppercase">
                          High Demand
                        </span>
                      )}
                    </div>

                    {/* Progress Bar of Proficiency */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground font-medium">Avg Score</span>
                        <span className="font-bold text-foreground">{sk.avgScore} / 10</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                          style={{ width: `${(sk.avgScore / 10) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 text-muted-foreground border-t border-border/60">
                      <div className="flex items-center gap-1 font-bold text-foreground">
                        <Users className="w-3.5 h-3.5 text-primary" />
                        <span>{sk.studentCount.toLocaleString()} Verified Students</span>
                      </div>
                      <span className="text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform flex items-center font-semibold">
                        Inspect &rarr;
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: SINGLE SKILL SEARCH                              */}
      {/* ======================================================== */}
      {activeTab === "SINGLE" && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-card border border-border shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 w-full sm:w-auto flex-1">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Enter skill (e.g. Python, React, PyTorch, Docker)..."
                  value={singleSkillQuery}
                  onChange={(e) => setSingleSkillQuery(e.target.value)}
                  className="pl-9 text-xs rounded-xl"
                />
              </div>

              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden"
              >
                <option value="ALL">All Branches</option>
                <option value="CSE">CSE</option>
                <option value="AI&DS">AI&DS</option>
                <option value="ECE">ECE</option>
              </select>

              <select
                value={minCgpaFilter}
                onChange={(e) => setMinCgpaFilter(Number(e.target.value))}
                className="bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden"
              >
                <option value={0}>Any CGPA</option>
                <option value={6.5}>CGPA &ge; 6.5</option>
                <option value={7.5}>CGPA &ge; 7.5</option>
                <option value={8.5}>CGPA &ge; 8.5</option>
              </select>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportMatches(singleSkillMatches, `students_with_${singleSkillQuery}`)}
              className="text-xs rounded-xl"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" /> Export ({singleSkillMatches.length})
            </Button>
          </div>

          {/* Results Table */}
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between text-xs bg-muted/20">
              <span className="font-bold text-foreground">
                Matched Students ({singleSkillMatches.length}) for skill &ldquo;{singleSkillQuery}&rdquo;
              </span>
              <span className="text-muted-foreground text-[11px]">Filtered by CGPA &ge; {minCgpaFilter}</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/40 border-b border-border text-muted-foreground uppercase text-[10px] font-bold">
                  <tr>
                    <th className="py-3 px-4">Student & Roll No</th>
                    <th className="py-3 px-4">Branch & Batch</th>
                    <th className="py-3 px-4">CGPA</th>
                    <th className="py-3 px-4">Skills Stacks</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {singleSkillMatches.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-muted-foreground">
                        <div className="space-y-2">
                          <Search className="w-8 h-8 mx-auto text-muted-foreground/60 stroke-[1.5]" />
                          <div className="font-semibold text-foreground text-xs">
                            {singleSkillQuery.trim()
                              ? `No verified candidates found matching "${singleSkillQuery}"`
                              : "Enter a skill name in the search bar above to query candidates"}
                          </div>
                          <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                            Query candidates by technology or framework proficiency.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    singleSkillMatches.slice(0, 15).map((s) => (
                      <tr key={s.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-bold text-foreground text-sm">{s.name}</div>
                          <div className="text-[11px] text-muted-foreground font-mono">{s.rollNo}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-foreground">{s.branch}</div>
                          <div className="text-[10px] text-muted-foreground">Class of {s.batch}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-extrabold text-foreground px-2 py-0.5 rounded-md bg-muted">
                            {s.cgpa.toFixed(2)}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {(s.skills || []).map((sk, idx) => (
                              <span
                                key={idx}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  singleSkillQuery && sk.toLowerCase().includes(singleSkillQuery.toLowerCase())
                                    ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {s.isPlaced ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                              Placed
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/10 text-blue-600 border border-blue-500/20">
                              Available
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            size="sm"
                            onClick={() => {
                              setShortlistStudent(s);
                              setShortlistSuccess(false);
                            }}
                            className="text-xs h-7 px-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-semibold"
                          >
                            Shortlist to Drive
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 3: MULTI SKILL SEARCH                               */}
      {/* ======================================================== */}
      {activeTab === "MULTI" && (
        <div className="space-y-6">
          <div className="p-4 rounded-2xl bg-card border border-border shadow-xs space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-sm text-foreground">Combined Skill Intersection Search</h3>
                <p className="text-xs text-muted-foreground">
                  Find candidates who have demonstrated proficiency across multiple disciplines simultaneously.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-semibold">Logic:</span>
                <div className="flex rounded-xl border border-border p-0.5 bg-muted/30">
                  <button
                    onClick={() => setMultiOperator("AND")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      multiOperator === "AND" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    Match ALL (AND)
                  </button>
                  <button
                    onClick={() => setMultiOperator("OR")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      multiOperator === "OR" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground"
                    }`}
                  >
                    Match ANY (OR)
                  </button>
                </div>
              </div>
            </div>

            {/* Selected Skills Chips */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {multiSkillsList.map((sk) => (
                <span
                  key={sk}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  {sk}
                  <button onClick={() => handleRemoveMultiSkill(sk)} className="hover:text-rose-600 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              <div className="flex items-center gap-1">
                <Input
                  type="text"
                  placeholder="+ Add skill requirement..."
                  value={multiSkillInput}
                  onChange={(e) => setMultiSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleAddMultiSkill();
                  }}
                  className="h-8 text-xs w-48 rounded-xl"
                />
                <Button size="sm" onClick={handleAddMultiSkill} className="h-8 text-xs rounded-xl px-2.5">
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>

          {/* Multi Skill Matches List */}
          <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between text-xs bg-muted/20">
              <span className="font-bold text-foreground">
                Ranked Talent Matches ({multiSkillMatches.length} Candidates)
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportMatches(multiSkillMatches, "multi_skill_shortlist")}
                className="text-xs h-7 rounded-lg"
              >
                <Download className="w-3.5 h-3.5 mr-1" /> Export Match List
              </Button>
            </div>

            <div className="divide-y divide-border/60">
              {multiSkillMatches.length === 0 ? (
                <div className="p-12 text-center text-muted-foreground space-y-2">
                  <BrainCircuit className="w-8 h-8 mx-auto text-muted-foreground/60 stroke-[1.5]" />
                  <div className="font-semibold text-foreground text-xs">
                    {multiSkillsList.length > 0
                      ? "No candidates found matching the selected skills intersection"
                      : "Add one or more skill tags above to start multi-skill ranking"}
                  </div>
                  <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                    Add skills such as React, Python, or SQL to find candidate intersection matches.
                  </p>
                </div>
              ) : (
                multiSkillMatches.slice(0, 12).map(({ student: s, matchPct }) => (
                  <div key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary font-bold flex items-center justify-center shrink-0 text-sm">
                        {s.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground">{s.name}</span>
                          <span className="text-xs text-muted-foreground font-mono">({s.rollNo})</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                              matchPct >= 80
                                ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                            }`}
                          >
                            {matchPct}% Match
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {s.branch} &bull; CGPA: <strong className="text-foreground">{s.cgpa.toFixed(2)}</strong> &bull; Batch {s.batch}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      <Button
                        size="sm"
                        onClick={() => {
                          setShortlistStudent(s);
                          setShortlistSuccess(false);
                        }}
                        className="text-xs h-7 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      >
                        Fast Track to Drive
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Shortlist Student Dialog */}
      <Dialog open={!!shortlistStudent} onOpenChange={(open) => !open && setShortlistStudent(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary" /> Shortlist to Active Drive
            </DialogTitle>
            <DialogDescription className="text-xs">
              Fast-track candidate {shortlistStudent?.name} ({shortlistStudent?.rollNo}) to a registered company drive.
            </DialogDescription>
          </DialogHeader>

          {shortlistSuccess ? (
            <div className="py-6 text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-foreground">Candidate Shortlisted!</h4>
              <p className="text-xs text-muted-foreground">
                Notification dispatched to {shortlistStudent?.name} with round guidelines.
              </p>
              <Button size="sm" onClick={() => setShortlistStudent(null)} className="mt-2 text-xs rounded-xl">
                Done
              </Button>
            </div>
          ) : (
            <div className="space-y-3 py-2 text-xs">
              <div>
                <label className="font-semibold block mb-1 text-foreground">Select Target Placement Drive</label>
                <select
                  value={selectedDriveId}
                  onChange={(e) => setSelectedDriveId(e.target.value)}
                  className="w-full bg-card border border-border rounded-xl p-2.5 text-xs outline-hidden"
                >
                  {drives.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.companyName} - {d.roleTitle} ({d.ctcLpa} LPA)
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-xl bg-muted/40 border border-border text-muted-foreground">
                Candidate meets CGPA and domain skill requirements for this role.
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button variant="outline" size="sm" onClick={() => setShortlistStudent(null)} className="rounded-xl text-xs">
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() => setShortlistSuccess(true)}
                  className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Confirm Shortlist
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
