"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Upload,
  FileText,
  CheckCircle2,
  Repeat,
  GraduationCap,
  Grid,
  Shield,
  Users,
  UserCheck,
  ChevronRight,
  Sparkles,
  Settings,
  Layers,
  Building2,
  Check,
  Plus,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

export default function AdminConfigsPage() {
  const { activeTenant, students, drives } = useAppState();

  // Active submodal for settings
  const [activeConfigModal, setActiveConfigModal] = useState<string | null>(null);

  // Eligibility Rules State
  const [eligibilityRules, setEligibilityRules] = useState({
    defaultMinCgpa: 6.0,
    maxActiveBacklogs: 0,
    allowHistoryOfBacklogs: true,
    maxGapYears: 1,
    requireResumeVerification: true,
    requireDepartmentalNoc: false,
  });

  // Cycles State
  const [placementCycles, setPlacementCycles] = useState([
    { id: "c1", name: "Campus Placements 2026–27", cohort: "2027 Batch", status: "Active (Current)" },
    { id: "c2", name: "Summer Internships 2026", cohort: "2027 Batch", status: "Active" },
    { id: "c3", name: "Campus Placements 2025–26", cohort: "2026 Batch", status: "Archived" },
  ]);

  // Roles & Permissions state derived dynamically
  const rolesList = [
    { name: "Super Admin", count: 1, description: "Full system administration and multi-tenant provisioning" },
    { name: "Training & Placement Officer (TPO)", count: 1, description: "Manage campus drives, recruiters, and offers" },
    { name: "Student Candidates", count: students.length, description: "Enrolled campus candidates with verified academic records" },
    { name: "Placement Drives", count: drives.length, description: "Registered placement drives and internship openings" },
  ];

  const configCards = [
    {
      id: "bulk-upload",
      title: "Bulk Upload",
      description: "Batch import students, historical offers, company rosters via CSV or Excel",
      icon: Upload,
      href: "/admin/students?action=import",
    },
    {
      id: "policies",
      title: "Policies",
      description: "Placement policy definitions, Dream/Tier rules, offer acceptance regulations",
      icon: FileText,
      href: "/admin/policies",
    },
    {
      id: "eligibility",
      title: "Eligibility",
      description: "Automated cutoff rules, backlog limits, branch mapping, gap year limits",
      icon: CheckCircle2,
      action: () => setActiveConfigModal("eligibility"),
    },
    {
      id: "cycles",
      title: "Cycles",
      description: "Manage placement seasons, internship drives, and active academic cohorts",
      icon: Repeat,
      action: () => setActiveConfigModal("cycles"),
    },
    {
      id: "colleges",
      title: "Colleges",
      description: "Campus affiliations, affiliated schools, departmental branches & centers",
      icon: GraduationCap,
      action: () => setActiveConfigModal("colleges"),
    },
    {
      id: "skill-matrix",
      title: "Skill matrix",
      description: "Institutional skill taxonomies, verification weights, and profile scores",
      icon: Grid,
      href: "/admin/skills-matrix",
    },
  ];

  const accessCards = [
    {
      id: "permissions",
      title: "Permissions",
      description: "Granular access toggles across TPO staff, coordinators, and students",
      icon: Shield,
      action: () => setActiveConfigModal("permissions"),
    },
    {
      id: "roles",
      title: "Roles",
      description: "System role definitions and responsibility scopes",
      icon: Users,
      action: () => setActiveConfigModal("roles"),
    },
    {
      id: "users",
      title: "Users",
      description: "Staff, recruiter, and coordinator directory with credential management",
      icon: UserCheck,
      action: () => setActiveConfigModal("users"),
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Header matching Haveloc Screenshot */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
          Configs
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          Manage your system configurations and settings for {activeTenant.name}.
        </p>
      </div>

      {/* Grid 1: System Configurations matching Haveloc Screenshot */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {configCards.map((card) => {
            const Icon = card.icon;
            const content = (
              <div className="p-6 rounded-2xl border border-border/80 bg-card hover:bg-muted/30 hover:border-emerald-500/50 hover:shadow-sm transition-all duration-200 flex flex-col items-center text-center group cursor-pointer h-full">
                <div className="w-12 h-12 rounded-2xl bg-muted/70 group-hover:bg-emerald-500/10 flex items-center justify-center mb-3 text-muted-foreground group-hover:text-emerald-600 transition-colors">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-sm text-foreground group-hover:text-emerald-600 transition-colors">
                  {card.title}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                  {card.description}
                </p>
              </div>
            );

            if (card.href) {
              return (
                <Link key={card.id} href={card.href} className="block">
                  {content}
                </Link>
              );
            }

            return (
              <div key={card.id} onClick={card.action} className="block">
                {content}
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 2: Access Management matching Haveloc Screenshot */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold tracking-tight text-foreground">Access Management</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {accessCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                onClick={card.action}
                className="p-6 rounded-2xl border border-border/80 bg-card hover:bg-muted/30 hover:border-emerald-500/50 hover:shadow-sm transition-all duration-200 flex flex-col items-center text-center group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-2xl bg-muted/70 group-hover:bg-emerald-500/10 flex items-center justify-center mb-3 text-muted-foreground group-hover:text-emerald-600 transition-colors">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-sm text-foreground group-hover:text-emerald-600 transition-colors">
                  {card.title}
                </h3>
                <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Eligibility Dialog */}
      <Dialog open={activeConfigModal === "eligibility"} onOpenChange={(open) => !open && setActiveConfigModal(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Automated Eligibility Rules Engine
            </DialogTitle>
            <DialogDescription className="text-xs">
              System-wide default filters enforced during job applications and shortlisting.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold block mb-1 text-foreground">Default Min CGPA</label>
                <input
                  type="number"
                  step="0.1"
                  value={eligibilityRules.defaultMinCgpa}
                  onChange={(e) =>
                    setEligibilityRules({ ...eligibilityRules, defaultMinCgpa: Number(e.target.value) })
                  }
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>

              <div>
                <label className="font-semibold block mb-1 text-foreground">Max Active Backlogs</label>
                <input
                  type="number"
                  value={eligibilityRules.maxActiveBacklogs}
                  onChange={(e) =>
                    setEligibilityRules({ ...eligibilityRules, maxActiveBacklogs: Number(e.target.value) })
                  }
                  className="w-full bg-card border border-border rounded-xl p-2 text-xs outline-hidden"
                />
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligibilityRules.allowHistoryOfBacklogs}
                  onChange={(e) =>
                    setEligibilityRules({ ...eligibilityRules, allowHistoryOfBacklogs: e.target.checked })
                  }
                  className="rounded text-primary focus:ring-0"
                />
                <span className="font-medium text-foreground">
                  Allow students with cleared historical backlogs
                </span>
              </label>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={eligibilityRules.requireResumeVerification}
                  onChange={(e) =>
                    setEligibilityRules({ ...eligibilityRules, requireResumeVerification: e.target.checked })
                  }
                  className="rounded text-primary focus:ring-0"
                />
                <span className="font-medium text-foreground">
                  Enforce TPO resume approval before candidate can apply
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button size="sm" onClick={() => setActiveConfigModal(null)} className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold">
              Save Rules
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Cycles Dialog */}
      <Dialog open={activeConfigModal === "cycles"} onOpenChange={(open) => !open && setActiveConfigModal(null)}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Repeat className="w-4 h-4 text-emerald-600" /> Placement Cycles Management
            </DialogTitle>
            <DialogDescription className="text-xs">
              Academic placement seasons and graduation cohorts.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            {placementCycles.map((c) => (
              <div key={c.id} className="p-3 rounded-xl border border-border bg-muted/30 flex items-center justify-between">
                <div>
                  <div className="font-bold text-foreground text-sm">{c.name}</div>
                  <div className="text-muted-foreground text-[11px]">{c.cohort}</div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    c.status.includes("Active")
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {c.status}
                </span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button size="sm" onClick={() => setActiveConfigModal(null)} className="rounded-xl text-xs">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Roles & Users Dialog */}
      <Dialog
        open={activeConfigModal === "roles" || activeConfigModal === "permissions" || activeConfigModal === "users"}
        onOpenChange={(open) => !open && setActiveConfigModal(null)}
      >
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" /> Roles & Access Control
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configured roles and capability permissions for {activeTenant.name}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            {rolesList.map((r, idx) => (
              <div key={idx} className="p-3 rounded-xl border border-border bg-card space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground text-sm">{r.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                    {r.count} Assigned
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">{r.description}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button size="sm" onClick={() => setActiveConfigModal(null)} className="rounded-xl text-xs">
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
