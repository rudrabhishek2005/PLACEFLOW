"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Building2,
  Search,
  ExternalLink,
  MapPin,
  Briefcase,
  Users,
  GraduationCap,
  Sparkles,
  TrendingUp,
  Award,
  ChevronRight,
  Filter,
  CheckCircle2,
  ArrowRight,
  Compass,
  DollarSign,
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
import { EmptyState } from "@/components/ui/empty-state";

interface CompanyProfile {
  id: string;
  name: string;
  logoUrl?: string | null;
  website?: string;
  sector: string;
  tier: "TIER_1_SUPER_DREAM" | "TIER_2_DREAM" | "TIER_3_CORE";
  description: string;
  location: string;
  avgCtcLpa: number;
  lastYearHires: number;
}

export default function StudentCompaniesPage() {
  const { drives, activeTenant } = useAppState();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState("ALL");
  const [selectedTier, setSelectedTier] = useState("ALL");
  const [selectedCompany, setSelectedCompany] = useState<CompanyProfile | null>(null);

  const [companies, setCompanies] = useState<CompanyProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  React.useEffect(() => {
    fetch(`/api/companies?tenantId=${activeTenant.id}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.success && Array.isArray(json.data) && json.data.length > 0) {
          setCompanies(
            json.data.map((c: any) => ({
              id: c.id,
              name: c.name,
              logoUrl: c.logoUrl || null,
              website: c.website || "#",
              sector: c.sector || "IT_PRODUCT",
              tier: (c.tier === "TIER_1" ? "TIER_1_SUPER_DREAM" : c.tier === "TIER_2" ? "TIER_2_DREAM" : "TIER_3_CORE") as any,
              description: c.description || `${c.name} campus recruiting partner.`,
              location: c.location || "On-Campus",
              avgCtcLpa: c.lastYearAvgCtc || 0,
              lastYearHires: c.lastYearHires || 0,
            }))
          );
        } else if (drives && drives.length > 0) {
          const uniqueNames = Array.from(new Set(drives.map((d) => d.companyName)));
          const derived = uniqueNames.map((name, idx) => {
            const drive = drives.find((d) => d.companyName === name)!;
            return {
              id: `comp_drive_${idx}`,
              name: drive.companyName,
              logoUrl: drive.companyLogo || null,
              website: drive.companyWebsite || "#",
              sector: drive.sector || "IT_PRODUCT",
              tier: ((drive.ctcLpa || 0) >= 15 ? "TIER_1_SUPER_DREAM" : (drive.ctcLpa || 0) >= 8 ? "TIER_2_DREAM" : "TIER_3_CORE") as any,
              description: drive.jobDescription ? drive.jobDescription.slice(0, 160) + "..." : `${drive.companyName} visiting recruiter.`,
              location: drive.location || "On-Campus",
              avgCtcLpa: drive.ctcLpa || 0,
              lastYearHires: 0,
            };
          });
          setCompanies(derived);
        } else {
          setCompanies([]);
        }
      })
      .catch(() => {
        setCompanies([]);
      })
      .finally(() => setIsLoading(false));
  }, [activeTenant.id, drives]);

  const filteredCompanies = companies.filter((c) => {
    const matchesSearch =
      !searchQuery.trim() ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.location.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesSector = selectedSector === "ALL" || c.sector === selectedSector;
    const matchesTier = selectedTier === "ALL" || c.tier === selectedTier;

    return matchesSearch && matchesSector && matchesTier;
  });

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case "TIER_1_SUPER_DREAM":
        return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
      case "TIER_2_DREAM":
        return "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30";
      default:
        return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
    }
  };

  const formatTierLabel = (tier: string) => {
    switch (tier) {
      case "TIER_1_SUPER_DREAM":
        return "Super Dream (>15 LPA)";
      case "TIER_2_DREAM":
        return "Dream (8-15 LPA)";
      default:
        return "Core (<8 LPA)";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Visual Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900/40 via-purple-900/20 to-card border border-indigo-500/20 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 text-xs font-bold shadow-2xs">
              <Compass className="w-3.5 h-3.5" />
              <span>Campus Recruiter Directory</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Partner Recruiting Companies
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Explore participating campus recruiters, historical hiring statistics, CTC compensation benchmarks, and direct links to active drives for {activeTenant.name}.
            </p>
          </div>

          {/* Quick Search Input */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search companies, sector, city..."
              className="pl-10 h-10 text-xs rounded-xl bg-background/80 border-border/80 focus-visible:ring-indigo-500 backdrop-blur-md shadow-xs"
            />
          </div>
        </div>
      </div>

      {/* Filter Tabs Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-3 rounded-2xl bg-card/60 border border-border/70 backdrop-blur-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-2 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Sector:
          </span>
          {[
            { id: "ALL", label: "All Sectors" },
            { id: "IT_PRODUCT", label: "Product & SaaS" },
            { id: "CORE_ENGINEERING", label: "Core Engg" },
            { id: "FINANCE_FINTECH", label: "FinTech" },
            { id: "MANAGEMENT_CONSULTING", label: "Consulting" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSector(s.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedSector === s.id
                  ? "bg-primary text-primary-foreground shadow-xs font-bold"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 border-t sm:border-t-0 pt-2 sm:pt-0 border-border/50">
          <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-2">Tier:</span>
          {[
            { id: "ALL", label: "All" },
            { id: "TIER_1_SUPER_DREAM", label: "✨ Super Dream" },
            { id: "TIER_2_DREAM", label: "🚀 Dream" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTier(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                selectedTier === t.id
                  ? "bg-foreground text-background shadow-xs font-bold"
                  : "hover:bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Companies Grid */}
      {filteredCompanies.length === 0 ? (
        <div className="py-12">
          <EmptyState
            icon={Building2}
            title="No Recruiting Companies Found"
            description="No recruiters match your search or tier filter. Registered campus recruiting partners will appear here automatically."
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedSector("ALL");
                  setSelectedTier("ALL");
                }}
                className="rounded-xl text-xs gap-1.5"
              >
                Reset Company Filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCompanies.map((comp) => (
            <div
              key={comp.id}
              onClick={() => setSelectedCompany(comp)}
              className="group p-5.5 rounded-3xl border border-border/80 bg-card hover:border-primary/50 hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col justify-between space-y-4 hover:-translate-y-1"
            >
              <div className="space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="w-13 h-13 rounded-2xl bg-card border border-border p-2.5 flex items-center justify-center shrink-0 shadow-xs">
                    {comp.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={comp.logoUrl}
                        alt={comp.name}
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <Building2 className="w-6 h-6 text-primary" />
                    )}
                  </div>

                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-lg border ${getTierBadge(
                      comp.tier
                    )}`}
                  >
                    {formatTierLabel(comp.tier)}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-extrabold group-hover:text-primary transition-colors flex items-center gap-1.5 text-foreground">
                    {comp.name}
                  </h3>
                  <span className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-primary" /> {comp.location}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {comp.description}
                </p>
              </div>

              {/* Bottom Stats Footer */}
              <div className="pt-3.5 border-t border-border/70 flex items-center justify-between text-xs">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Avg Package
                  </span>
                  <span className="font-extrabold text-foreground text-sm">₹{comp.avgCtcLpa} LPA</span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                    Campus Hires
                  </span>
                  <span className="font-extrabold text-indigo-600 dark:text-indigo-400 text-sm">
                    {comp.lastYearHires > 0 ? `${comp.lastYearHires} Offers` : "Visiting"}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Company Details Modal */}
      <Dialog open={!!selectedCompany} onOpenChange={() => setSelectedCompany(null)}>
        {selectedCompany && (
          <DialogContent className="max-w-lg rounded-3xl p-6 sm:p-7">
            <DialogHeader>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-card border border-border p-3 flex items-center justify-center shrink-0 shadow-md">
                  {selectedCompany.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedCompany.logoUrl}
                      alt={selectedCompany.name}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <Building2 className="w-8 h-8 text-primary" />
                  )}
                </div>
                <div>
                  <DialogTitle className="text-xl font-black text-foreground">{selectedCompany.name}</DialogTitle>
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md border inline-block mt-1.5 ${getTierBadge(
                      selectedCompany.tier
                    )}`}
                  >
                    {formatTierLabel(selectedCompany.tier)}
                  </span>
                </div>
              </div>
            </DialogHeader>

            <div className="py-4 space-y-4 text-xs">
              <div className="space-y-1.5">
                <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                  About Company
                </h4>
                <p className="text-muted-foreground leading-relaxed">{selectedCompany.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-muted/40 border border-border">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Headquarters / Work Mode
                  </span>
                  <span className="font-semibold text-foreground">{selectedCompany.location}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Official Portal
                  </span>
                  <a
                    href={selectedCompany.website}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary font-semibold hover:underline flex items-center gap-1"
                  >
                    Visit Website <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-card border border-indigo-500/20 flex items-center justify-between">
                <div>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 block text-sm">Active Campus Drives</span>
                  <span className="text-muted-foreground text-[11px]">Check eligibility and submit 1-click application</span>
                </div>
                <Link href="/student/drives">
                  <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 shadow-md rounded-xl">
                    View Drives <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setSelectedCompany(null)} className="rounded-xl">
                Close
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
