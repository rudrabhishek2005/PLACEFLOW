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

  const defaultPolicyTiers = [
    {
      tier: "Tier 1 · Super Dream",
      ctcRange: "Above ₹15.00 LPA",
      stipendMin: "₹50,000 / month",
      maxOffers: 1,
      upgradeRule: "Can apply even if placed in Tier 2 or Tier 3 (subject to 200% CTC jump)",
      color: "border-amber-500/30 bg-amber-500/5 text-amber-600",
    },
    {
      tier: "Tier 2 · Dream",
      ctcRange: "₹8.00 LPA to ₹15.00 LPA",
      stipendMin: "₹25,000 / month",
      maxOffers: 1,
      upgradeRule: "Can apply if placed in Tier 3 Core with a minimum 50% package enhancement",
      color: "border-indigo-500/30 bg-indigo-500/5 text-indigo-600",
    },
    {
      tier: "Tier 3 · Core & Mass",
      ctcRange: "Up to ₹8.00 LPA",
      stipendMin: "₹15,000 / month",
      maxOffers: 1,
      upgradeRule: "Initial campus offer benchmark. Upon selection, barred from other Tier 3 drives.",
      color: "border-emerald-500/30 bg-emerald-500/5 text-emerald-600",
    },
  ];

  React.useEffect(() => {
    fetch("/api/policies")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          if (json.data.tiers?.length > 0) setTiers(json.data.tiers);
          if (json.data.rules) setRules(json.data.rules);
        }
      })
      .catch((e) => console.error("Could not load policies:", e));
  }, []);

  const activePolicyTiers = tiers.length > 0 ? tiers : defaultPolicyTiers;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-amber-500/10 via-indigo-500/5 to-background border border-amber-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-600 text-white shadow-md">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Institutional Placement Policies</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Official guidelines, CTC tier bands, upgrade criteria, and regulations for {activeTenant.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> Academic Year 2026-27 Approved
          </span>
        </div>
      </div>

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-border pb-2 overflow-x-auto">
        {[
          { id: "TIERS", label: "Placement Tier Bands", icon: Award },
          { id: "DREAM", label: "Dream & Upgrade Rules", icon: Sparkles },
          { id: "ELIGIBILITY", label: "Academic & Arrears Rules", icon: Scale },
          { id: "CONDUCT", label: "Code of Conduct & Penalties", icon: AlertTriangle },
        ].map((t) => {
          const Icon = t.icon;
          const isSelected = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                isSelected
                  ? "bg-primary text-primary-foreground shadow-xs"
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {activePolicyTiers.map((p, idx) => (
              <Card key={idx} className={`rounded-2xl border ${p.color} shadow-xs`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base font-black">{p.tier}</CardTitle>
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-background/80 border border-border">
                      Max {p.maxOffers} Offer
                    </span>
                  </div>
                  <CardDescription className="text-xl font-extrabold text-foreground mt-1">
                    {p.ctcRange}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="p-2.5 rounded-lg bg-background/70 border border-border">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                      Min Internship Stipend
                    </span>
                    <span className="font-semibold text-foreground">{p.stipendMin}</span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                      Upgrade Policy
                    </span>
                    <p className="text-muted-foreground leading-relaxed">{p.upgradeRule}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick Summary Note */}
          <div className="p-4 rounded-xl bg-card border border-border text-xs space-y-1.5">
            <h4 className="font-bold flex items-center gap-1.5 text-foreground">
              <BookOpen className="w-4 h-4 text-primary" /> Multi-Offer Maximum Rule
            </h4>
            <p className="text-muted-foreground leading-relaxed text-[11px]">
              Every student is permitted a maximum of <strong>{activeTenant.maxOffersAllowed || 2} job offers</strong> in total during the campus placement season. Once the second offer is accepted, the candidate's PlaceFlow profile will be automatically frozen for the remainder of the drive calendar.
            </p>
          </div>
        </div>
      )}

      {/* Tab 2: Dream & Upgrade Rules */}
      {activeTab === "DREAM" && (
        <Card className="rounded-2xl border-border shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" /> Dream Offer Policy Guidelines
            </CardTitle>
            <CardDescription className="text-xs">
              Rules governing candidates seeking package enhancements after securing a primary offer.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
            <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-2">
              <h4 className="font-bold text-foreground text-sm">200% CTC Enhancement Multiplier (2x Rule)</h4>
              <p>
                A candidate holding an offer from a Tier 2 or Tier 3 company can only register for a subsequent Tier 1 Super Dream drive if the newly announced CTC is at least <strong>200% (double)</strong> of their existing offer package.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" /> Permitted Scenarios
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px]">
                  <li>Placed in Tier 3 (₹6 LPA) $\rightarrow$ Can apply for Tier 1 (₹18+ LPA).</li>
                  <li>Holding an unpaid internship $\rightarrow$ Can apply for any paid full-time role.</li>
                  <li>Holding a Tier 2 offer $\rightarrow$ Can apply for International dream drives.</li>
                </ul>
              </div>

              <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-rose-700 dark:text-rose-400">
                  <XCircle className="w-4 h-4" /> Prohibited Scenarios
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px]">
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
        <Card className="rounded-2xl border-border shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Scale className="w-5 h-5 text-indigo-600" /> Academic Standing & Backlog Regulations
            </CardTitle>
            <CardDescription className="text-xs">
              Requirements for semester marks, CGPA verification, and backlog standing.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs leading-relaxed text-muted-foreground">
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1">
                <span className="font-bold text-foreground block">Verified CGPA Audit Trail</span>
                <p>
                  Only CGPAs backed by official grade sheet proofs uploaded and approved by the Placement Verification Officer in PlaceFlow are submitted to recruiters. Manual tampering or false declaration results in immediate suspension.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1">
                <span className="font-bold text-foreground block">Current Active Arrears</span>
                <p>
                  Candidates with active (standing) backlogs are eligible exclusively for companies that explicitly permit arrears in their job criteria description. Clearing a backlog updates eligibility instantaneously upon verification.
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-border bg-card space-y-1">
                <span className="font-bold text-foreground block">History of Arrears</span>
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
        <Card className="rounded-2xl border-border shadow-xs">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" /> Disciplinary Regulations & Drive Freeze Policy
            </CardTitle>
            <CardDescription className="text-xs">
              Penalties for unexcused absenteeism and non-compliance with recruitment procedures.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <div className="p-4 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-2">
              <span className="font-bold text-rose-700 dark:text-rose-400 block">Absenteeism During Active Drives</span>
              <p>
                Students who register for a company drive and fail to attend the online assessment or interview round without prior formal written intimation (at least 24 hours prior) will face:
              </p>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-rose-900/80 dark:text-rose-200">
                <li><strong>First Offense:</strong> 14-day debarment from all upcoming campus recruitment drives.</li>
                <li><strong>Second Offense:</strong> Complete de-registration from the university placement portal for the entire semester.</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-border bg-muted/40 space-y-1">
              <span className="font-bold text-foreground block">Direct Recruiter Contact Prohibition</span>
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
