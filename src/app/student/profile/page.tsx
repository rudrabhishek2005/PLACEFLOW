"use client";

import React, { useState } from "react";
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
} from "lucide-react";

export default function StudentProfilePage() {
  const { activeStudent, updateStudentProfile } = useAppState();

  const [name, setName] = useState(activeStudent.name);
  const [cgpa, setCgpa] = useState(activeStudent.cgpa.toString());
  const [activeBacklogs, setActiveBacklogs] = useState(activeStudent.activeBacklogs.toString());
  const [skills, setSkills] = useState<string[]>(activeStudent.skills || []);
  const [newSkill, setNewSkill] = useState("");
  const [linkedInUrl, setLinkedInUrl] = useState(activeStudent.linkedInUrl || "");
  const [githubUrl, setGithubUrl] = useState(activeStudent.githubUrl || "");
  const [resumeName, setResumeName] = useState(activeStudent.resumeName || "");
  const [isSaved, setIsSaved] = useState(false);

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
    updateStudentProfile(activeStudent.id, {
      name,
      cgpa: parseFloat(cgpa) || 0.0,
      activeBacklogs: parseInt(activeBacklogs) || 0,
      skills,
      linkedInUrl,
      githubUrl,
      resumeName,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleResumeSimulatedUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setResumeName(e.target.files[0].name);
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

              <div className="space-y-1.5">
                <Label htmlFor="cgpa">Current Cumulative CGPA</Label>
                <Input
                  id="cgpa"
                  type="number"
                  step="0.01"
                  value={cgpa}
                  onChange={(e) => setCgpa(e.target.value)}
                  required
                />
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

        {/* Resume Management */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-600" />
              <CardTitle className="text-base">Verified Placement Resume (PDF)</CardTitle>
            </div>
            <CardDescription className="text-xs">
              This document is automatically attached whenever you submit a 1-click drive application.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 rounded-xl bg-muted/40 border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center font-bold text-xs shrink-0 border border-red-500/20">
                  PDF
                </div>
                <div>
                  <div className="font-semibold text-sm text-foreground">{resumeName}</div>
                  <div className="text-xs text-muted-foreground">Standard 1-Page Tech Resume (1.2 MB)</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label className="cursor-pointer">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-input bg-background hover:bg-muted text-xs font-medium transition-colors shadow-2xs">
                    <Upload className="w-3.5 h-3.5 text-primary" /> Replace Resume PDF
                  </span>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={handleResumeSimulatedUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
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
    </div>
  );
}
