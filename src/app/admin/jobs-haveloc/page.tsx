"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Globe,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Search,
  Filter,
  Sparkles,
  Building2,
  Award,
  ChevronRight,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface NetworkJob {
  id: string;
  companyName: string;
  roleTitle: string;
  networkTier: "National Consortium" | "Partner Pool" | "Exclusive Campus";
  ctcLpa: number;
  stipend?: number;
  applyDeadline: string;
  eligibleBatches: number[];
  eligibleBranches: string[];
  enabledForCampus: boolean;
  description: string;
}

const PARTNER_JOBS: NetworkJob[] = [];

export default function JobsHavelocPage() {
  const [jobs, setJobs] = useState<NetworkJob[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_partner_jobs");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return PARTNER_JOBS;
  });
  const [searchQuery, setSearchQuery] = useState("");

  const toggleEnable = (id: string) => {
    setJobs((prev) => {
      const updated = prev.map((j) => (j.id === id ? { ...j, enabledForCampus: !j.enabledForCampus } : j));
      if (typeof window !== "undefined") {
        localStorage.setItem("placeflow_partner_jobs", JSON.stringify(updated));
      }
      return updated;
    });
  };

  const filtered = jobs.filter((j) =>
    j.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    j.roleTitle.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/admin/drives" className="hover:text-primary transition-colors flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" /> Jobs
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">Haveloc Partner Network Postings</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Globe className="w-7 h-7 text-primary" /> Haveloc Partner Jobs
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            National and consortium opportunities curated across partner universities. Enable with 1-click for your campus.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search partner drives..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-card border border-border rounded-xl pl-9 pr-4 py-2 text-xs outline-hidden"
            />
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-16 text-center text-muted-foreground text-xs border border-dashed border-border rounded-2xl bg-card">
          <Globe className="w-10 h-10 mx-auto mb-2 opacity-30 text-primary" />
          <h3 className="font-bold text-sm text-foreground">No Consortium Postings Active</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Nationwide pooled recruitment opportunities enabled for your university will be listed here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((j) => (
          <div
            key={j.id}
            className={`p-5 rounded-2xl border transition-all space-y-3 bg-card ${
              j.enabledForCampus
                ? "border-primary/50 shadow-sm"
                : "border-border/80 hover:border-border"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  {j.networkTier}
                </span>
                <h3 className="font-extrabold text-base text-foreground mt-1.5">{j.companyName}</h3>
                <p className="text-xs font-semibold text-muted-foreground">{j.roleTitle}</p>
              </div>

              <div className="text-right">
                <span className="font-extrabold text-base text-foreground font-mono">{j.ctcLpa} LPA</span>
                {j.stipend && (
                  <div className="text-[10px] text-primary font-bold font-mono">
                    ₹{j.stipend.toLocaleString()} / mo
                  </div>
                )}
              </div>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {j.description}
            </p>

            <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
              <span className="text-[11px] text-muted-foreground">
                Apply Before: <strong className="text-foreground">{j.applyDeadline}</strong>
              </span>

              <Button
                size="sm"
                onClick={() => toggleEnable(j.id)}
                className={`text-xs rounded-xl font-bold h-8 px-3.5 transition-all ${
                  j.enabledForCampus
                    ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {j.enabledForCampus ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active for Campus
                  </>
                ) : (
                  "Enable for Students"
                )}
              </Button>
            </div>
          </div>
        ))}
        </div>
      )}
    </div>
  );
}
