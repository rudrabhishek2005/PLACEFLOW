"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import {
  ShieldCheck,
  Award,
  Sparkles,
  AlertTriangle,
  Scale,
  FileText,
  CheckCircle2,
  XCircle,
  HelpCircle,
  BookOpen,
  ArrowRight,
  TrendingUp,
  DollarSign,
  Briefcase,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function StudentPoliciesPage() {
  const { activeTenant } = useAppState();
  const [activeTab, setActiveTab] = useState<"TIERS" | "DREAM" | "ELIGIBILITY" | "CONDUCT">("TIERS");
  const [tiers, setTiers] = useState<any[]>([]);
  const [rules, setRules] = useState<any>({
    maxOffersAllowed: 2,
    dreamUpgradeMultiplierPercent: 200,
  });

  React.useEffect(() => {
    fetch("/api/policies")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          if (json.data.tiers) setTiers(json.data.tiers);
          if (json.data.rules) setRules(json.data.rules);
        }
      })
      .catch((e) => console.error("Could not load policies:", e));
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-900/30 via-indigo-900/20 to-card border border-amber-500/20 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-72 h-72 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-xs font-bold shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Campus Recruitment Guidelines</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Institutional Placement Policies
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Official regulations, CTC compensation brackets, 2x upgrade eligibility criteria, and code of conduct approved for {activeTenant.name}.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold px-3.5 py-2 rounded-2xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-2 shadow-2xs">
              <CheckCircle2 className="w-4 h-4" /> AY 2026-27 Approved
            </span>
          </div>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border/80 pb-3 overflow-x-auto">
        {[
          { id: "TIERS", label: "CTC Tier Bands", icon: Award },
          { id: "DREAM", label: "Dream & Upgrade 2x Rules", icon: Sparkles },
          { id: "ELIGIBILITY", label: "Academic Standing & Arrears", icon: Scale },
          { id: "CONDUCT", label: "Disciplinary Code & Penalties", icon: AlertTriangle },
        ].map((t) => {
          const Icon = t.icon;
          const isSelected = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold transition-all whitespace-nowrap ${
                isSelected
                  ? "bg-primary text-primary-foreground shadow-md scale-[1.02]"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Tier Bands Table */}
      {activeTab === "TIERS" && (
        <div className="space-y-5">
          {tiers.length === 0 ? (
            <div className="p-16 text-center rounded-3xl border border-dashed border-border bg-card/40 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
                <Award className="w-6 h-6 opacity-60" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">No tier bands configured yet</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Official CTC salary bands and upgrade criteria will be published by the Placement Cell once active.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {tiers.map((p, idx) => (
                <Card key={idx} className={`rounded-3xl border ${p.color || "border-border/80"} shadow-lg bg-card/90 overflow-hidden hover:scale-[1.01] transition-transform`}>
                  <CardHeader className="pb-3 border-b border-border/60">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base font-black text-foreground">{p.tier}</CardTitle>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md bg-background border border-border">
                        Max {p.maxOffers} Offer
                      </span>
                    </div>
                    <CardDescription className="text-2xl font-black text-foreground mt-2">
                      {p.ctcRange}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4 text-xs">
                    <div className="p-3 rounded-2xl bg-muted/50 border border-border/80 flex items-center justify-between">
                      <span className="text-[11px] font-bold text-muted-foreground">
                        Min Internship Stipend
                      </span>
                      <span className="font-extrabold text-foreground">{p.stipendMin}</span>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                        Upgrade Criteria
                      </span>
                      <p className="text-muted-foreground leading-relaxed text-[11px]">{p.upgradeRule}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Quick Summary Note */}
          <div className="p-5 rounded-3xl bg-card border border-border text-xs space-y-2 shadow-xs">
            <h4 className="font-bold flex items-center gap-2 text-foreground text-sm">
              <BookOpen className="w-4 h-4 text-primary" /> Institutional Multi-Offer Ceiling
            </h4>
            <p className="text-muted-foreground leading-relaxed text-xs">
              Every eligible student is permitted a maximum of <strong>{activeTenant.maxOffersAllowed || 2} job offers</strong> in total during the campus placement season. Once the second offer is accepted, the candidate's PlaceFlow profile will be automatically frozen for the remainder of the drive calendar.
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Dream & Upgrade Rules */}
      {activeTab === "DREAM" && (
        <Card className="rounded-3xl border-border shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-black flex items-center gap-2 text-foreground">
              <Sparkles className="w-5 h-5 text-indigo-600" /> Dream Offer Policy Guidelines
            </CardTitle>
            <CardDescription className="text-xs">
              Rules governing candidates seeking package enhancements after securing a primary offer.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5 text-xs leading-relaxed text-muted-foreground">
            <div className="p-5 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-card border border-indigo-500/20 space-y-2">
              <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-indigo-600" /> 200% CTC Enhancement Multiplier (2x Rule)
              </h4>
              <p>
                A candidate holding an offer from a Tier 2 or Tier 3 company can only register for a subsequent Tier 1 Super Dream drive if the newly announced CTC is at least <strong>200% (double)</strong> of their existing offer package.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 space-y-2">
                <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                  <CheckCircle2 className="w-4 h-4" /> Permitted Scenarios
                </div>
                <ul className="list-disc list-inside space-y-1.5 text-xs">
                  <li>Placed in Tier 3 (₹6 LPA) $\rightarrow$ Can apply for Tier 1 (₹18+ LPA).</li>
                  <li>Holding an unpaid internship $\rightarrow$ Can apply for any paid full-time role.</li>
                  <li>Holding a Tier 2 offer $\rightarrow$ Can apply for International dream drives.</li>
                </ul>
              </div>

              <div className="p-5 rounded-2xl border border-rose-500/20 bg-rose-500/5 space-y-2">
                <div className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-400 text-sm">
                  <XCircle className="w-4 h-4" /> Prohibited Scenarios
                </div>
                <ul className="list-disc list-inside space-y-1.5 text-xs">
                  <li>Lateral jumps within the same tier (e.g. ₹10 LPA to ₹11 LPA).</li>
                  <li>Applying after exhausting the 2-offer university ceiling.</li>
                  <li>Withdrawing from an accepted offer without TPO committee sanction.</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab 3: Academic & Arrears Rules */}
      {activeTab === "ELIGIBILITY" && (
        <Card className="rounded-3xl border-border shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-black flex items-center gap-2 text-foreground">
              <Scale className="w-5 h-5 text-indigo-600" /> Academic Standing &amp; Backlog Regulations
            </CardTitle>
            <CardDescription className="text-xs">
              Requirements for semester marks, CGPA verification, and backlog standing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
            <div className="space-y-3">
              <div className="p-4 rounded-2xl border border-border bg-card space-y-1 shadow-2xs">
                <span className="font-bold text-foreground block text-sm">Verified CGPA Audit Trail</span>
                <p>
                  Only CGPAs backed by official grade sheet proofs uploaded and approved by the Placement Verification Officer in PlaceFlow are submitted to recruiters. Manual tampering or false declaration results in immediate suspension.
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-border bg-card space-y-1 shadow-2xs">
                <span className="font-bold text-foreground block text-sm">Current Active Arrears</span>
                <p>
                  Candidates with active (standing) backlogs are eligible exclusively for companies that explicitly permit arrears in their job criteria description. Clearing a backlog updates eligibility instantaneously upon verification.
                </p>
              </div>

              <div className="p-4 rounded-2xl border border-border bg-card space-y-1 shadow-2xs">
                <span className="font-bold text-foreground block text-sm">History of Arrears</span>
                <p>
                  Several Tier 1 corporations mandate zero history of arrears throughout the academic curriculum (10th, 12th, and all semesters of undergraduate studies).
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tab 4: Code of Conduct & Penalties */}
      {activeTab === "CONDUCT" && (
        <Card className="rounded-3xl border-border shadow-md">
          <CardHeader>
            <CardTitle className="text-lg font-black flex items-center gap-2 text-foreground">
              <AlertTriangle className="w-5 h-5 text-rose-600" /> Disciplinary Regulations &amp; Drive Freeze Policy
            </CardTitle>
            <CardDescription className="text-xs">
              Penalties for unexcused absenteeism and non-compliance with recruitment procedures.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
            <div className="p-5 rounded-2xl border border-rose-500/20 bg-rose-500/5 space-y-2">
              <span className="font-bold text-rose-700 dark:text-rose-400 block text-sm">Absenteeism During Active Drives</span>
              <p>
                Students who register for a company drive and fail to attend the online assessment or interview round without prior formal written intimation (at least 24 hours prior) will face:
              </p>
              <ul className="list-disc list-inside space-y-1.5 text-xs text-rose-900/80 dark:text-rose-200">
                <li><strong>First Offense:</strong> 14-day debarment from all upcoming campus recruitment drives.</li>
                <li><strong>Second Offense:</strong> Complete de-registration from the university placement portal for the entire semester.</li>
              </ul>
            </div>

            <div className="p-4 rounded-2xl border border-border bg-muted/40 space-y-1">
              <span className="font-bold text-foreground block text-sm">Direct Recruiter Contact Prohibition</span>
              <p>
                Candidates are strictly forbidden from contacting company HRs or executives directly on social media (LinkedIn, email) regarding interview questions or status inquiries without routing via the Placement Cell.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
