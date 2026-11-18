"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  FileText,
  Sparkles,
  Download,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Building2,
  Briefcase,
  GraduationCap,
  Code,
  Award,
  Link as LinkIcon,
  Mail,
  Phone,
  Printer,
  ChevronRight,
  Layers,
  Wand2,
  RefreshCw,
  Eye,
  Sliders,
  Check,
  Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";

interface ProjectItem {
  id: string;
  title: string;
  techStack: string[];
  liveUrl?: string;
  githubUrl?: string;
  bullets: string[];
}

interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location?: string;
  duration: string;
  bullets: string[];
}

export default function ResumeBuilderPage() {
  const { activeStudent, activeTenant, drives, updateStudentProfile, refreshData } = useAppState();

  // Resume State
  const studentAny = activeStudent as any;
  const [personalInfo, setPersonalInfo] = useState({
    name: activeStudent?.name || "",
    email: activeStudent?.email || "",
    phone: studentAny?.phone || "",
    rollNo: activeStudent?.rollNo || "",
    branch: activeStudent?.branch || "",
    college: activeTenant?.name || "",
    cgpa: activeStudent?.cgpa || 0,
    tenthPercent: activeStudent?.tenthPercentage || 0,
    twelfthPercent: activeStudent?.twelfthPercentage || 0,
    linkedIn: activeStudent?.linkedInUrl || "",
    github: activeStudent?.githubUrl || "",
    portfolio: studentAny?.portfolioUrl || "",
  });

  const [skills, setSkills] = useState<string[]>(
    activeStudent?.skills && activeStudent.skills.length > 0
      ? activeStudent.skills
      : []
  );
  const [newSkillInput, setNewSkillInput] = useState("");

  const [experiences, setExperiences] = useState<ExperienceItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [achievements, setAchievements] = useState<string[]>([]);
  const [newAchievementInput, setNewAchievementInput] = useState("");

  // Editor Tabs State
  const [activeTab, setActiveTab] = useState<"INFO" | "SKILLS" | "EXP" | "PROJ" | "ACHIEVEMENTS" | "TAILOR">("TAILOR");

  // AI JD Tailor State
  const [selectedDriveId, setSelectedDriveId] = useState<string>(drives[0]?.id || "");
  const [isTailoring, setIsTailoring] = useState(false);
  const [tailorResult, setTailorResult] = useState<{
    companyName: string;
    roleTitle: string;
    atsScore: number;
    matchedKeywords: string[];
    missingKeywords: string[];
    suggestedBullets: string[];
    recommendations: string[];
  } | null>(null);

  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const [itemToDelete, setItemToDelete] = useState<{
    type: "experience" | "project";
    id: string;
    name: string;
  } | null>(null);

  const handleConfirmDelete = () => {
    if (!itemToDelete) return;
    const target = itemToDelete;
    setItemToDelete(null);

    if (target.type === "experience") {
      const prev = [...experiences];
      setExperiences((current) => current.filter((e) => e.id !== target.id));
      toast.action(`Removed "${target.name}"`, {
        label: "Undo",
        onClick: () => {
          setExperiences(prev);
          toast.info("Restored experience");
        },
      });
    } else if (target.type === "project") {
      const prev = [...projects];
      setProjects((current) => current.filter((p) => p.id !== target.id));
      toast.action(`Removed "${target.name}"`, {
        label: "Undo",
        onClick: () => {
          setProjects(prev);
          toast.info("Restored project");
        },
      });
    }
  };

  // Trigger AI JD analysis
  const runAiTailor = async (driveId: string) => {
    if (!driveId) return;
    setIsTailoring(true);
    try {
      const res = await fetch("/api/ai/resume-tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driveId,
          resumeData: {
            skills,
            experience: experiences,
            projects,
          },
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setTailorResult(data.data);
      }
    } catch (err) {
      console.error("AI Tailor error:", err);
    } finally {
      setIsTailoring(false);
    }
  };

  useEffect(() => {
    if (selectedDriveId) {
      runAiTailor(selectedDriveId);
    }
  }, [selectedDriveId]);

  const handleAddSkill = (skillText?: string) => {
    const toAdd = (skillText || newSkillInput).trim();
    if (!toAdd) return;
    if (!skills.includes(toAdd)) {
      setSkills((prev) => [...prev, toAdd]);
    }
    setNewSkillInput("");
  };

  const handleRemoveSkill = (skill: string) => {
    const prev = [...skills];
    setSkills((current) => current.filter((s) => s !== skill));
    toast.action(`Removed "${skill}"`, {
      label: "Undo",
      onClick: () => {
        setSkills(prev);
        toast.info(`Restored "${skill}"`);
      },
    });
  };

  const handleInjectAllMissingKeywords = () => {
    if (!tailorResult?.missingKeywords) return;
    const newItems = tailorResult.missingKeywords.filter((k) => !skills.includes(k));
    setSkills((prev) => [...prev, ...newItems]);
    // Refresh tailoring score
    setTimeout(() => {
      runAiTailor(selectedDriveId);
    }, 400);
  };

  const handleAddAchievement = () => {
    if (!newAchievementInput.trim()) return;
    setAchievements((prev) => [...prev, newAchievementInput.trim()]);
    setNewAchievementInput("");
  };

  const handleAddExperience = () => {
    setExperiences((prev) => [
      ...prev,
      {
        id: `exp-${Date.now()}`,
        role: "",
        company: "",
        location: "",
        duration: "",
        bullets: [""],
      },
    ]);
  };

  const handleAddProject = () => {
    setProjects((prev) => [
      ...prev,
      {
        id: `proj-${Date.now()}`,
        title: "",
        techStack: [],
        bullets: [""],
      },
    ]);
  };

  const handleSaveToProfile = async () => {
    try {
      await updateStudentProfile(activeStudent.id, {
        skills,
        cgpa: personalInfo.cgpa,
        linkedInUrl: personalInfo.linkedIn,
        githubUrl: personalInfo.github,
      });
      await refreshData();
      setSaveSuccessMessage("Resume and verified skills synced to your Placement Profile!");
      setTimeout(() => setSaveSuccessMessage(null), 3000);
    } catch (err) {
      console.error("Failed to save profile:", err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-300">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-3xl p-5 sm:p-7 bg-gradient-to-br from-primary/15 via-card to-emerald-500/10 border border-primary/25 shadow-xl backdrop-blur-xl print:hidden">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-primary/15 text-primary border border-primary/25 shadow-xs">
              <Sparkles className="w-3.5 h-3.5" /> Harvard-Standard ATS Resume Builder &amp; Tailor
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              AI Resume Studio &amp; 1-Click JD Tailor
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
              Craft an ATS-optimized, single-page resume engineered for campus placements. Tailor keywords automatically against live company Job Descriptions.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              onClick={handleSaveToProfile}
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs font-bold rounded-xl border-emerald-500/30 text-emerald-600 hover:bg-emerald-500/10 shadow-xs"
            >
              <Save className="w-4 h-4" /> Save to Profile
            </Button>
            <Button
              onClick={handlePrint}
              size="sm"
              className="gap-1.5 text-xs font-extrabold rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25"
            >
              <Printer className="w-4 h-4" /> Download / Print PDF
            </Button>
          </div>
        </div>
      </div>

      {saveSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-2 print:hidden shadow-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{saveSuccessMessage}</span>
        </div>
      )}

      {/* Main Split-Pane Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ========================================================================= */}
        {/* LEFT PANE: EDITOR & AI TAILOR TOOLKIT (5 COLS) */}
        {/* ========================================================================= */}
        <div className="lg:col-span-5 space-y-4 print:hidden">
          {/* Navigation Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border scrollbar-none">
            <button
              onClick={() => setActiveTab("TAILOR")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 shrink-0 ${
                activeTab === "TAILOR"
                  ? "bg-amber-500 text-white shadow-md shadow-amber-500/20"
                  : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" /> 🤖 1-Click JD Tailor
            </button>
            <button
              onClick={() => setActiveTab("INFO")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeTab === "INFO" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Header
            </button>
            <button
              onClick={() => setActiveTab("SKILLS")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeTab === "SKILLS" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Skills ({skills.length})
            </button>
            <button
              onClick={() => setActiveTab("EXP")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeTab === "EXP" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Experience
            </button>
            <button
              onClick={() => setActiveTab("PROJ")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeTab === "PROJ" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Projects
            </button>
            <button
              onClick={() => setActiveTab("ACHIEVEMENTS")}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 ${
                activeTab === "ACHIEVEMENTS" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              Honors
            </button>
          </div>

          {/* TAB 1: 1-CLICK AI JD TAILOR */}
          {activeTab === "TAILOR" && (
            <Card className="border-amber-500/30 bg-gradient-to-b from-amber-500/5 via-card to-card rounded-2xl shadow-sm">
              <CardHeader className="p-4 pb-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wand2 className="w-4 h-4 text-amber-500" />
                    <CardTitle className="text-sm font-extrabold text-foreground">Target Company JD Tailor</CardTitle>
                  </div>
                  {isTailoring && <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />}
                </div>
              </CardHeader>
              <CardContent className="p-4 pt-1 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground">Select Placement Drive to Match:</label>
                  <select
                    value={selectedDriveId}
                    onChange={(e) => setSelectedDriveId(e.target.value)}
                    className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs font-semibold shadow-xs"
                  >
                    {drives.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.companyName} — {d.roleTitle} (₹{d.ctcLpa || 12} LPA)
                      </option>
                    ))}
                  </select>
                </div>

                {tailorResult && (
                  <div className="space-y-3.5 pt-2 border-t border-border">
                    {/* Score Bar */}
                    <div className="p-3.5 rounded-xl bg-card border border-border flex items-center justify-between shadow-2xs">
                      <div>
                        <div className="text-[11px] uppercase font-bold text-muted-foreground tracking-wider">
                          ATS Match Score
                        </div>
                        <div className="text-xl font-black text-foreground mt-0.5">
                          {tailorResult.atsScore} / 100
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                          tailorResult.atsScore >= 80
                            ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                            : tailorResult.atsScore >= 65
                            ? "bg-amber-500/15 text-amber-600 border border-amber-500/30"
                            : "bg-rose-500/15 text-rose-600 border border-rose-500/30"
                        }`}
                      >
                        {tailorResult.atsScore >= 80 ? "Grade A+ • Strong Match" : "Moderate Match"}
                      </span>
                    </div>

                    {/* Missing Keywords Action Box */}
                    {tailorResult.missingKeywords.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                            <AlertCircle className="w-3.5 h-3.5" /> Missing JD Keywords ({tailorResult.missingKeywords.length})
                          </span>
                          <Button
                            size="sm"
                            onClick={handleInjectAllMissingKeywords}
                            className="h-7 text-[11px] font-extrabold bg-amber-500 hover:bg-amber-600 text-white rounded-lg shadow-2xs"
                          >
                            + Add All to Skills
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {tailorResult.missingKeywords.map((kw, i) => (
                            <button
                              key={i}
                              onClick={() => handleAddSkill(kw)}
                              className="px-2 py-0.5 rounded-md bg-card border border-amber-500/40 text-[10px] font-bold text-foreground hover:bg-amber-500/20 transition-colors"
                            >
                              + {kw}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Matched Keywords */}
                    <div>
                      <div className="text-[11px] font-bold text-muted-foreground mb-1.5">Matched JD Keywords:</div>
                      <div className="flex flex-wrap gap-1.5">
                        {tailorResult.matchedKeywords.map((kw, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1"
                          >
                            <Check className="w-2.5 h-2.5" /> {kw}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* AI Generated Impact Bullets */}
                    <div className="space-y-2">
                      <div className="text-[11px] font-bold text-muted-foreground flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-primary" /> Recommended High-Impact Bullet Points:
                      </div>
                      <div className="space-y-1.5">
                        {tailorResult.suggestedBullets.slice(0, 2).map((bullet, i) => (
                          <div
                            key={i}
                            className="p-2.5 rounded-lg bg-muted/40 border border-border/70 text-[11px] text-foreground leading-relaxed flex items-start justify-between gap-2"
                          >
                            <span>• {bullet}</span>
                            <button
                              onClick={() => {
                                setProjects((prev) => {
                                  const updated = [...prev];
                                  if (updated[0]) updated[0].bullets.push(bullet);
                                  return updated;
                                });
                              }}
                              title="Add to Project 1"
                              className="text-[10px] font-bold text-primary hover:underline shrink-0"
                            >
                              + Use
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* TAB 2: PERSONAL & CONTACT INFO */}
          {activeTab === "INFO" && (
            <Card className="rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-extrabold">Header &amp; Contact Details</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">Full Name</label>
                    <Input
                      value={personalInfo.name}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, name: e.target.value })}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">Roll Number</label>
                    <Input
                      value={personalInfo.rollNo}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, rollNo: e.target.value })}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">Email</label>
                    <Input
                      value={personalInfo.email}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, email: e.target.value })}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">Phone</label>
                    <Input
                      value={personalInfo.phone}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, phone: e.target.value })}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">CGPA</label>
                    <Input
                      type="number"
                      step="0.01"
                      value={personalInfo.cgpa}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, cgpa: parseFloat(e.target.value) || 0 })}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">12th %</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={personalInfo.twelfthPercent}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, twelfthPercent: parseFloat(e.target.value) || 0 })}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">10th %</label>
                    <Input
                      type="number"
                      step="0.1"
                      value={personalInfo.tenthPercent}
                      onChange={(e) => setPersonalInfo({ ...personalInfo, tenthPercent: parseFloat(e.target.value) || 0 })}
                      className="h-8 text-xs rounded-lg"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">LinkedIn URL</label>
                  <Input
                    value={personalInfo.linkedIn}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, linkedIn: e.target.value })}
                    className="h-8 text-xs rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-muted-foreground">GitHub URL</label>
                  <Input
                    value={personalInfo.github}
                    onChange={(e) => setPersonalInfo({ ...personalInfo, github: e.target.value })}
                    className="h-8 text-xs rounded-lg"
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 3: SKILLS */}
          {activeTab === "SKILLS" && (
            <Card className="rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-extrabold">Technical Skills &amp; Competencies</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add a new skill (e.g. Docker, Redis, Kubernetes)..."
                    value={newSkillInput}
                    onChange={(e) => setNewSkillInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddSkill()}
                    className="h-8 text-xs rounded-lg"
                  />
                  <Button size="sm" onClick={() => handleAddSkill()} className="h-8 text-xs rounded-lg">
                    Add
                  </Button>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {skills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/20 text-xs font-semibold"
                    >
                      <span>{skill}</span>
                      <button
                        onClick={() => handleRemoveSkill(skill)}
                        className="text-muted-foreground hover:text-rose-500"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* TAB 4: EXPERIENCE */}
          {activeTab === "EXP" && (
            <Card className="rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-extrabold">Internship &amp; Work Experience</CardTitle>
                <Button
                  size="sm"
                  onClick={handleAddExperience}
                  className="h-7 text-xs font-bold gap-1 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Experience
                </Button>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {experiences.length === 0 ? (
                  <div className="p-6 text-center rounded-xl border border-dashed border-border bg-muted/20 space-y-2">
                    <Briefcase className="w-6 h-6 mx-auto text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      No experience listed yet. Click "+ Add Experience" to include your internships or roles.
                    </p>
                  </div>
                ) : (
                  experiences.map((exp, expIdx) => (
                    <div key={exp.id} className="p-3.5 rounded-xl bg-muted/30 border border-border/80 space-y-2.5 relative">
                      <div className="flex items-center justify-between pb-1">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Role #{expIdx + 1}
                        </span>
                        <button
                          onClick={() =>
                            setItemToDelete({
                              type: "experience",
                              id: exp.id,
                              name: exp.role || exp.company || `Role #${expIdx + 1}`,
                            })
                          }
                          className="text-muted-foreground hover:text-rose-500 p-1"
                          title="Remove experience"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Role Title"
                          value={exp.role}
                          onChange={(e) => {
                            const updated = [...experiences];
                            updated[expIdx].role = e.target.value;
                            setExperiences(updated);
                          }}
                          className="h-8 text-xs rounded-lg"
                        />
                        <Input
                          placeholder="Company Name"
                          value={exp.company}
                          onChange={(e) => {
                            const updated = [...experiences];
                            updated[expIdx].company = e.target.value;
                            setExperiences(updated);
                          }}
                          className="h-8 text-xs rounded-lg"
                        />
                      </div>
                      <Input
                        placeholder="Duration (e.g. May 2024 – July 2024)"
                        value={exp.duration}
                        onChange={(e) => {
                          const updated = [...experiences];
                          updated[expIdx].duration = e.target.value;
                          setExperiences(updated);
                        }}
                        className="h-8 text-xs rounded-lg"
                      />
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-muted-foreground">Bullet Points (1 per line):</div>
                        <Textarea
                          rows={3}
                          value={exp.bullets.join("\n")}
                          onChange={(e) => {
                            const updated = [...experiences];
                            updated[expIdx].bullets = e.target.value.split("\n").filter((b) => b.trim() !== "");
                            setExperiences(updated);
                          }}
                          className="text-xs rounded-lg resize-none"
                        />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {/* TAB 5: PROJECTS */}
          {activeTab === "PROJ" && (
            <Card className="rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-extrabold">Technical Projects</CardTitle>
                <Button
                  size="sm"
                  onClick={handleAddProject}
                  className="h-7 text-xs font-bold gap-1 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Project
                </Button>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {projects.length === 0 ? (
                  <div className="p-6 text-center rounded-xl border border-dashed border-border bg-muted/20 space-y-2">
                    <Code className="w-6 h-6 mx-auto text-muted-foreground" />
                    <p className="text-xs text-muted-foreground">
                      No projects added yet. Click "+ Add Project" to highlight your work.
                    </p>
                  </div>
                ) : (
                  projects.map((proj, pIdx) => (
                    <div key={proj.id} className="p-3.5 rounded-xl bg-muted/30 border border-border/80 space-y-2.5 relative">
                      <div className="flex items-center justify-between pb-1">
                        <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                          Project #{pIdx + 1}
                        </span>
                        <button
                          onClick={() =>
                            setItemToDelete({
                              type: "project",
                              id: proj.id,
                              name: proj.title || `Project #${pIdx + 1}`,
                            })
                          }
                          className="text-muted-foreground hover:text-rose-500 p-1"
                          title="Remove project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <Input
                        placeholder="Project Title"
                        value={proj.title}
                        onChange={(e) => {
                          const updated = [...projects];
                          updated[pIdx].title = e.target.value;
                          setProjects(updated);
                        }}
                        className="h-8 text-xs rounded-lg"
                      />
                      <Input
                        placeholder="Tech Stack (comma separated)"
                        value={proj.techStack.join(", ")}
                        onChange={(e) => {
                          const updated = [...projects];
                          updated[pIdx].techStack = e.target.value.split(",").map((s) => s.trim());
                          setProjects(updated);
                        }}
                        className="h-8 text-xs rounded-lg"
                      />
                      <div className="space-y-1.5">
                        <div className="text-[11px] font-bold text-muted-foreground">Bullet Points (1 per line):</div>
                        <Textarea
                          rows={3}
                          value={proj.bullets.join("\n")}
                          onChange={(e) => {
                            const updated = [...projects];
                            updated[pIdx].bullets = e.target.value.split("\n").filter((b) => b.trim() !== "");
                            setProjects(updated);
                          }}
                          className="text-xs rounded-lg resize-none"
                        />
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          )}

          {/* TAB 6: HONORS & ACHIEVEMENTS */}
          {activeTab === "ACHIEVEMENTS" && (
            <Card className="rounded-2xl shadow-xs">
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm font-extrabold">Achievements &amp; Certifications</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-3">
                <div className="flex gap-2">
                  <Input
                    placeholder="Add honor/certification (e.g. AWS Certified, Hackathon Winner)..."
                    value={newAchievementInput}
                    onChange={(e) => setNewAchievementInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddAchievement()}
                    className="h-8 text-xs rounded-lg"
                  />
                  <Button size="sm" onClick={handleAddAchievement} className="h-8 text-xs rounded-lg">
                    Add
                  </Button>
                </div>
                <div className="space-y-1.5 pt-2">
                  {achievements.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-lg bg-muted/40 border border-border/80 text-xs flex items-center justify-between">
                      <span>• {item}</span>
                      <button
                        onClick={() => setAchievements((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-muted-foreground hover:text-rose-500"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* ========================================================================= */}
        {/* RIGHT PANE: LIVE HARVARD-ATS RESUME PREVIEW (7 COLS / FULL PRINT) */}
        {/* ========================================================================= */}
        <div className="lg:col-span-7">
          <div className="bg-white text-black p-8 sm:p-10 rounded-2xl border border-border shadow-2xl min-h-[900px] font-serif leading-relaxed text-[13px] print:m-0 print:p-0 print:border-none print:shadow-none print:w-full">
            {/* Header */}
            <div className="text-center border-b border-black pb-3 space-y-1">
              <h1 className="text-2xl font-bold uppercase tracking-wide font-sans">{personalInfo.name}</h1>
              <div className="text-[12px] text-gray-700 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <span>{personalInfo.email}</span>
                <span>•</span>
                <span>{personalInfo.phone}</span>
                <span>•</span>
                <span>Roll: {personalInfo.rollNo}</span>
              </div>
              <div className="text-[11px] text-gray-600 flex flex-wrap items-center justify-center gap-x-3">
                {personalInfo.linkedIn && <span>LinkedIn: {personalInfo.linkedIn.replace("https://", "")}</span>}
                {personalInfo.github && <span>• GitHub: {personalInfo.github.replace("https://", "")}</span>}
              </div>
            </div>

            {/* Education Section */}
            <div className="mt-4 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 font-sans">
                Education
              </h2>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{personalInfo.college}</span>
                  <span>Class of {activeStudent?.batch || 2025}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-800">
                  <span>Bachelor of Technology in {personalInfo.branch}</span>
                  <span className="font-bold">CGPA: {personalInfo.cgpa.toFixed(2)} / 10.0</span>
                </div>
                <div className="text-[11px] text-gray-600">
                  Senior Secondary (12th): {personalInfo.twelfthPercent.toFixed(1)}% &nbsp;|&nbsp; Secondary (10th): {personalInfo.tenthPercent.toFixed(1)}%
                </div>
              </div>
            </div>

            {/* Technical Skills Section */}
            <div className="mt-4 space-y-1.5">
              <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 font-sans">
                Technical Skills
              </h2>
              <div className="text-xs text-gray-900 leading-normal">
                <p><strong>Core Languages &amp; Frameworks:</strong> {skills.slice(0, 8).join(", ")}</p>
                {skills.length > 8 && (
                  <p className="mt-0.5"><strong>Tools, Databases &amp; Cloud:</strong> {skills.slice(8).join(", ")}</p>
                )}
              </div>
            </div>

            {/* Experience Section */}
            {experiences.length > 0 && (
              <div className="mt-4 space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 font-sans">
                  Work Experience
                </h2>
                {experiences.map((exp) => (
                  <div key={exp.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold">{exp.role} — <span className="font-semibold">{exp.company}</span></span>
                      <span className="text-gray-700 italic">{exp.duration}</span>
                    </div>
                    <ul className="list-disc list-outside pl-4 text-xs space-y-0.5 text-gray-800">
                      {exp.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {/* Projects Section */}
            {projects.length > 0 && (
              <div className="mt-4 space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 font-sans">
                  Key Technical Projects
                </h2>
                {projects.map((proj) => (
                  <div key={proj.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>
                        {proj.title} <span className="font-normal text-gray-600">| {proj.techStack.join(", ")}</span>
                      </span>
                    </div>
                    <ul className="list-disc list-outside pl-4 text-xs space-y-0.5 text-gray-800">
                      {proj.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {/* Honors & Achievements */}
            {achievements.length > 0 && (
              <div className="mt-4 space-y-1.5">
                <h2 className="text-xs font-bold uppercase tracking-wider border-b border-black pb-0.5 font-sans">
                  Achievements &amp; Leadership
                </h2>
                <ul className="list-disc list-outside pl-4 text-xs space-y-0.5 text-gray-800">
                  {achievements.map((ach, i) => (
                    <li key={i}>{ach}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CONFIRM DELETE DIALOG */}
      <ConfirmDialog
        open={!!itemToDelete}
        onOpenChange={(open) => !open && setItemToDelete(null)}
        title={itemToDelete?.type === "experience" ? "Delete Experience Entry?" : "Delete Project Entry?"}
        description={
          itemToDelete
            ? `Are you sure you want to remove "${itemToDelete.name}" from your resume? This action cannot be undone.`
            : ""
        }
        confirmText="Delete"
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
