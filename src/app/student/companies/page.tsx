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

interface CompanyProfile {
  id: string;
  name: string;
  logoUrl?: string;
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
              logoUrl: c.logoUrl || "/placeholder.svg",
              website: c.website || "#",
              sector: c.sector || "IT_PRODUCT",
              tier: (c.tier === "TIER_1" ? "TIER_1_SUPER_DREAM" : c.tier === "TIER_2" ? "TIER_2_DREAM" : "TIER_3_CORE") as any,
              description: c.description || `${c.name} campus recruiting partner.`,
              location: c.location || "On-Campus",
              avgCtcLpa: c.lastYearAvgCtc || 10.0,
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
              logoUrl: drive.companyLogo || "/placeholder.svg",
              website: drive.companyWebsite || "#",
              sector: drive.sector || "IT_PRODUCT",
              tier: ((drive.ctcLpa || 0) >= 15 ? "TIER_1_SUPER_DREAM" : (drive.ctcLpa || 0) >= 8 ? "TIER_2_DREAM" : "TIER_3_CORE") as any,
              description: drive.jobDescription ? drive.jobDescription.slice(0, 160) + "..." : `${drive.companyName} visiting recruiter.`,
              location: drive.location || "Campus",
              avgCtcLpa: drive.ctcLpa || 10.0,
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
        return "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30";
      case "TIER_2_DREAM":
        return "bg-indigo-500/15 text-indigo-600 border-indigo-500/30";
      default:
        return "bg-emerald-500/15 text-emerald-600 border-emerald-500/30";
    }
  };

  const formatTierLabel = (tier: string) => {
    switch (tier) {
      case "TIER_1_SUPER_DREAM":
        return "Tier 1 · Super Dream (>15 LPA)";
      case "TIER_2_DREAM":
        return "Tier 2 · Dream (8-15 LPA)";
      default:
        return "Tier 3 · Core (<8 LPA)";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-indigo-500/5 to-background border border-emerald-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-emerald-600 text-white shadow-md">
              <Building2 className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Visiting Companies Directory</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Explore {companies.length} recruiting partners, past hiring statistics, CTC package distributions, and open drives.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search companies by name or city..."
              className="pl-9 bg-background/80"
            />
          </div>
        </div>
      </div>

      {/* Filter Chips Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> Sector:
          </span>
          {[
            { id: "ALL", label: "All Sectors" },
            { id: "IT_PRODUCT", label: "Product" },
            { id: "CORE_ENGINEERING", label: "Core Engg" },
            { id: "FINANCE_FINTECH", label: "FinTech" },
            { id: "MANAGEMENT_CONSULTING", label: "Consulting" },
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setSelectedSector(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedSector === s.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground uppercase">Tier:</span>
          {[
            { id: "ALL", label: "All Tiers" },
            { id: "TIER_1_SUPER_DREAM", label: "Super Dream" },
            { id: "TIER_2_DREAM", label: "Dream" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedTier(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                selectedTier === t.id
                  ? "bg-foreground text-background shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Companies Grid */}
      {filteredCompanies.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card space-y-2">
          <Building2 className="w-8 h-8 text-muted-foreground mx-auto opacity-50" />
          <p className="text-sm font-semibold text-foreground">No recruiting partner companies registered yet.</p>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            Companies visiting your campus will appear here automatically when drives are posted or companies are registered.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCompanies.map((comp) => (
          <div
            key={comp.id}
            onClick={() => setSelectedCompany(comp)}
            className="group p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/40 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-xl bg-white border border-border p-2 flex items-center justify-center shrink-0 shadow-xs">
                  <img
                    src={comp.logoUrl}
                    alt={comp.name}
                    className="w-full h-full object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/file.svg";
                    }}
                  />
                </div>

                <span
                  className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${getTierBadge(
                    comp.tier
                  )}`}
                >
                  {comp.tier.replace(/_/g, " ")}
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold group-hover:text-primary transition-colors flex items-center gap-1.5">
                  {comp.name}
                </h3>
                <span className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                  <MapPin className="w-3 h-3 text-primary" /> {comp.location}
                </span>
              </div>

              <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {comp.description}
              </p>
            </div>

            {/* Bottom Stats Footer */}
            <div className="pt-3 border-t border-border/60 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Avg Package
                </span>
                <span className="font-extrabold text-foreground">{comp.avgCtcLpa} LPA</span>
              </div>

              <div className="text-right">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">
                  Last Season Hires
                </span>
                <span className="font-extrabold text-indigo-600">{comp.lastYearHires} Offers</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}

      {/* Company Details Modal */}
      <Dialog open={!!selectedCompany} onOpenChange={() => setSelectedCompany(null)}>
        {selectedCompany && (
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-white border border-border p-2 flex items-center justify-center shrink-0 shadow-xs">
                  <img
                    src={selectedCompany.logoUrl}
                    alt={selectedCompany.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black">{selectedCompany.name}</DialogTitle>
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border inline-block mt-1 ${getTierBadge(
                      selectedCompany.tier
                    )}`}
                  >
                    {formatTierLabel(selectedCompany.tier)}
                  </span>
                </div>
              </div>
            </DialogHeader>

            <div className="py-4 space-y-4 text-xs">
              <div className="space-y-1">
                <h4 className="font-bold text-foreground uppercase tracking-wider text-[11px]">
                  About Company
                </h4>
                <p className="text-muted-foreground leading-relaxed">{selectedCompany.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-muted/40 border border-border">
                <div>
                  <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                    Primary Office Locations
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

              <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between">
                <div>
                  <span className="font-bold text-indigo-600 block">Active Campus Drives</span>
                  <span className="text-muted-foreground">Check eligibility and submit application</span>
                </div>
                <Link href="/student/drives">
                  <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1">
                    View Drives <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setSelectedCompany(null)}>
                Close
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
