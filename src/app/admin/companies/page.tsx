"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Building2,
  Search,
  PlusCircle,
  ExternalLink,
  Briefcase,
  Users,
  TrendingUp,
  MapPin,
  Globe,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Filter,
  Trash2,
  Calendar,
  DollarSign,
  Mail,
  Phone,
  Eye,
} from "lucide-react";

interface CompanyItem {
  id: string;
  name: string;
  logoUrl?: string | null;
  website?: string | null;
  sector: string;
  tier?: string | null;
  location?: string | null;
  description?: string | null;
  lastYearHires?: number | null;
  lastYearAvgCtc?: number | null;
  createdAt: string;
  _count?: { drives: number };
}

export default function AdminCompaniesPage() {
  const { activeTenant, drives } = useAppState();

  const [companies, setCompanies] = useState<CompanyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [sectorFilter, setSectorFilter] = useState("ALL");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [selectedCompanyView, setSelectedCompanyView] = useState<CompanyItem | null>(null);

  // Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

  const [newCompany, setNewCompany] = useState({
    name: "",
    website: "",
    sector: "IT_PRODUCT",
    tier: "TIER_1",
    location: "",
    lastYearHires: "",
    lastYearAvgCtc: "",
    description: "",
  });

  // Delete State
  const [companyToDelete, setCompanyToDelete] = useState<CompanyItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleDeleteCompany = async () => {
    if (!companyToDelete) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      const res = await fetch(`/api/companies?id=${companyToDelete.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to delete company.");
      }
      setCompanyToDelete(null);
      await fetchCompanies();
    } catch (err: any) {
      setDeleteError(err.message || "Failed to delete company.");
    } finally {
      setIsDeleting(false);
    }
  };

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/companies?tenantId=${activeTenant.id}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setCompanies(json.data);
      }
    } catch (err) {
      console.error("Failed to load companies:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTenant.id) {
      fetchCompanies();
    }
  }, [activeTenant.id]);

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompany.name.trim()) return;

    try {
      setIsSubmitting(true);
      setFeedback(null);

      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId: activeTenant.id,
          name: newCompany.name.trim(),
          website: newCompany.website.trim(),
          sector: newCompany.sector,
          tier: newCompany.tier,
          location: newCompany.location.trim(),
          lastYearHires: newCompany.lastYearHires,
          lastYearAvgCtc: newCompany.lastYearAvgCtc,
          description: newCompany.description.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setFeedback({
          success: true,
          message: `Company '${newCompany.name}' registered successfully! Campus admin email confirmation dispatched.`,
        });
        await fetchCompanies();
        setTimeout(() => {
          setShowAddModal(false);
          setFeedback(null);
          setNewCompany({
            name: "",
            website: "",
            sector: "IT_PRODUCT",
            tier: "TIER_1",
            location: "",
            lastYearHires: "",
            lastYearAvgCtc: "",
            description: "",
          });
        }, 1500);
      } else {
        setFeedback({
          success: false,
          message: json.error || "Failed to register company.",
        });
      }
    } catch (err: any) {
      setFeedback({ success: false, message: err.message || "Network error occurred." });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Filter companies
  const filteredCompanies = companies.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.location && c.location.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (c.website && c.website.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesSector = sectorFilter === "ALL" || c.sector === sectorFilter;
    const matchesTier = tierFilter === "ALL" || c.tier === tierFilter;

    return matchesSearch && matchesSector && matchesTier;
  });

  const dreamCount = companies.filter((c) => c.tier === "DREAM").length;
  const techCount = companies.filter(
    (c) => c.sector === "IT_PRODUCT" || c.sector === "IT_SERVICES"
  ).length;
  const totalDrives = companies.reduce((acc, c) => acc + (c._count?.drives || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Recruiting Companies</h1>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Campus-scoped employer directory auto-synchronized with placement drives and recruitment history.
          </p>
        </div>
        <Button
          onClick={() => setShowAddModal(true)}
          className="gap-2 shadow-xs bg-primary text-primary-foreground font-semibold"
        >
          <PlusCircle className="w-4 h-4" /> Register New Company
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Total Companies
              </div>
              <div className="text-2xl font-bold mt-1">{companies.length}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Scoped to {activeTenant.name}</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Building2 className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                IT &amp; Tech Partners
              </div>
              <div className="text-2xl font-bold mt-1 text-sky-600">{techCount}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Product &amp; Services</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-sky-500/10 text-sky-600 flex items-center justify-center font-bold">
              <Briefcase className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Dream / Tier-1 Employers
              </div>
              <div className="text-2xl font-bold mt-1 text-amber-600">{dreamCount}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">High CTC Packages</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Drives Synchronized
              </div>
              <div className="text-2xl font-bold mt-1 text-emerald-600">{totalDrives}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Zero manual duplication</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold">
              <TrendingUp className="w-5 h-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <Card className="shadow-2xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search company name, domain, or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <select
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Sectors &amp; Domains</option>
              <option value="IT_PRODUCT">IT Product &amp; SaaS</option>
              <option value="IT_SERVICES">IT Services</option>
              <option value="CORE_ENGINEERING">Core Engineering</option>
              <option value="ANALYTICS_DATA_SCIENCE">Analytics &amp; Data Science</option>
              <option value="MANAGEMENT_CONSULTING">Management Consulting</option>
              <option value="FINANCE_FINTECH">Finance &amp; FinTech</option>
            </select>

            <select
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Tiers</option>
              <option value="DREAM">Dream Tier (High CTC)</option>
              <option value="TIER_1">Tier 1</option>
              <option value="TIER_2">Tier 2</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Companies Grid */}
      {loading ? (
        <div className="p-12 text-center text-sm text-muted-foreground animate-pulse">
          Loading campus companies...
        </div>
      ) : filteredCompanies.length === 0 ? (
        <div className="py-12">
          <EmptyState
            icon={Building2}
            title="No Recruiting Companies Found"
            description={
              searchTerm || sectorFilter !== "ALL" || tierFilter !== "ALL"
                ? "No companies match your current search filters. Try clearing some criteria."
                : "Register your campus's partner recruiters to associate company profiles, logos, and salary packages with placement drives."
            }
            action={
              <Button size="sm" onClick={() => setShowAddModal(true)} className="rounded-xl text-xs gap-1.5 shadow-md">
                <PlusCircle className="w-4 h-4" /> Register First Company
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCompanies.map((company) => (
            <Card
              key={company.id}
              className="shadow-xs hover:border-primary/50 transition-all flex flex-col justify-between"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-muted p-2 flex items-center justify-center border border-border shrink-0 font-bold text-lg text-primary">
                      {company.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={company.logoUrl}
                          alt={company.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        company.name.charAt(0)
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <CardTitle
                          className="text-base font-bold cursor-pointer hover:text-primary transition-colors"
                          onClick={() => setSelectedCompanyView(company)}
                          title="Click to view company profile"
                        >
                          {company.name}
                        </CardTitle>
                        {company.tier === "DREAM" && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                            ✨ Dream
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground font-medium">
                        {company.sector.replace(/_/g, " ")}
                      </div>
                    </div>
                  </div>

                  <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded-full shrink-0">
                    {company.tier || "TIER 1"}
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-1">
                {company.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {company.description}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs bg-muted/30 p-2.5 rounded-xl border border-border/50">
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Campus Drives</span>
                    <span className="font-semibold text-primary">
                      {company._count?.drives || 0} Drives
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted-foreground block">Past Avg Package</span>
                    <span className="font-semibold text-foreground">
                      {company.lastYearAvgCtc ? `₹${company.lastYearAvgCtc} LPA` : "Competitive"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground pt-1">
                  <span className="flex items-center gap-1 truncate max-w-[150px]">
                    <MapPin className="w-3.5 h-3.5 shrink-0" /> {company.location || "Pan India"}
                  </span>
                  {company.website && (
                    <a
                      href={company.website.startsWith("http") ? company.website : `https://${company.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline flex items-center gap-1 text-[11px] font-medium"
                    >
                      <Globe className="w-3 h-3" /> Website <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>

                <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedCompanyView(company)}
                    className="h-7 px-2.5 text-xs gap-1 text-primary hover:bg-primary/10 rounded-lg"
                  >
                    <Eye className="w-3.5 h-3.5" /> View Profile
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDeleteError(null);
                      setCompanyToDelete(company);
                    }}
                    className="text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 h-7 px-2.5 text-xs gap-1"
                    title="Delete Company"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Company Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-lg shadow-2xl border-primary/30">
            <CardHeader className="bg-primary/5 border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="w-5 h-5 text-primary" />
                  <CardTitle className="text-lg">Register Recruiting Company</CardTitle>
                </div>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <CardDescription className="text-xs">
                Add an employer to {activeTenant.name}&apos;s directory. Automatically syncs with drives and dispatches campus admin confirmation.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleCreateCompany}>
              <CardContent className="p-6 space-y-4">
                {feedback && (
                  <div
                    className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                      feedback.success
                        ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30"
                        : "bg-red-500/10 text-red-600 border border-red-500/30"
                    }`}
                  >
                    {feedback.success ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.message}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold">Company Name *</label>
                    <Input
                      required
                      placeholder="e.g. Google India, Atlassian, Oracle"
                      value={newCompany.name}
                      onChange={(e) => setNewCompany({ ...newCompany, name: e.target.value })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Official Website</label>
                    <Input
                      placeholder="e.g. https://google.com"
                      value={newCompany.website}
                      onChange={(e) => setNewCompany({ ...newCompany, website: e.target.value })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Sector / Domain</label>
                    <select
                      value={newCompany.sector}
                      onChange={(e) => setNewCompany({ ...newCompany, sector: e.target.value })}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
                    >
                      <option value="IT_PRODUCT">IT Product &amp; SaaS</option>
                      <option value="IT_SERVICES">IT Services</option>
                      <option value="CORE_ENGINEERING">Core Engineering</option>
                      <option value="ANALYTICS_DATA_SCIENCE">Analytics &amp; Data Science</option>
                      <option value="MANAGEMENT_CONSULTING">Management Consulting</option>
                      <option value="FINANCE_FINTECH">Finance &amp; FinTech</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Recruiting Tier</label>
                    <select
                      value={newCompany.tier}
                      onChange={(e) => setNewCompany({ ...newCompany, tier: e.target.value })}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
                    >
                      <option value="TIER_1">Tier 1</option>
                      <option value="TIER_2">Tier 2</option>
                      <option value="DREAM">Dream Tier (&gt;15 LPA)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Location / Office</label>
                    <Input
                      placeholder="e.g. Bengaluru, Hyderabad"
                      value={newCompany.location}
                      onChange={(e) => setNewCompany({ ...newCompany, location: e.target.value })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Last Year Hires</label>
                    <Input
                      type="number"
                      placeholder="e.g. 15"
                      value={newCompany.lastYearHires}
                      onChange={(e) => setNewCompany({ ...newCompany, lastYearHires: e.target.value })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold">Last Year Avg CTC (LPA)</label>
                    <Input
                      type="number"
                      step="0.5"
                      placeholder="e.g. 18.5"
                      value={newCompany.lastYearAvgCtc}
                      onChange={(e) => setNewCompany({ ...newCompany, lastYearAvgCtc: e.target.value })}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-semibold">Overview / Notes</label>
                    <textarea
                      rows={2}
                      placeholder="Brief description of hiring patterns, domains, or eligibility preferences..."
                      value={newCompany.description}
                      onChange={(e) => setNewCompany({ ...newCompany, description: e.target.value })}
                      className="w-full rounded-md border border-input bg-background p-2 text-xs shadow-xs focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAddModal(false)}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSubmitting || !newCompany.name.trim()}
                    className="bg-primary text-primary-foreground font-semibold"
                  >
                    {isSubmitting ? "Registering..." : "Register & Auto-Sync"}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}

      {/* Delete Company Modal */}
      {companyToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-md shadow-2xl border-rose-500/30">
            <CardHeader className="bg-rose-500/10 border-b border-border pb-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-rose-600 font-bold">
                  <Trash2 className="w-5 h-5" />
                  <CardTitle className="text-base">Delete Recruiting Company</CardTitle>
                </div>
                <button
                  onClick={() => setCompanyToDelete(null)}
                  className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <CardDescription className="text-xs">
                Are you sure you want to remove <strong className="text-foreground">{companyToDelete.name}</strong> from your campus recruitment directory?
              </CardDescription>
            </CardHeader>

            <CardContent className="p-6 space-y-4">
              {deleteError && (
                <div className="p-3 rounded-xl text-xs font-semibold flex items-center gap-2 bg-rose-500/10 text-rose-600 border border-rose-500/30">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{deleteError}</span>
                </div>
              )}

              <p className="text-xs text-muted-foreground">
                This action is permanent and cannot be undone. Companies with active placement drives cannot be deleted until those drives are closed or removed.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCompanyToDelete(null)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={handleDeleteCompany}
                  disabled={isDeleting}
                  className="gap-1.5"
                >
                  {isDeleting ? "Deleting..." : "Confirm Delete"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Haveloc-Style Company 360 Profile Modal */}
      {selectedCompanyView && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col shadow-2xl border-primary/20 rounded-2xl">
            {/* Header Banner */}
            <div className="relative bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-b border-border p-6 flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-card border border-border shadow-xs flex items-center justify-center font-bold text-2xl text-primary shrink-0 overflow-hidden">
                  {selectedCompanyView.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedCompanyView.logoUrl}
                      alt={selectedCompanyView.name}
                      className="w-full h-full object-contain p-2"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : (
                    selectedCompanyView.name.charAt(0)
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-bold text-foreground">{selectedCompanyView.name}</h2>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                      {selectedCompanyView.tier || "TIER 1"}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-secondary-foreground">
                      {selectedCompanyView.sector.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground mt-1.5 flex-wrap">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {selectedCompanyView.location || "Pan India"}
                    </span>
                    {selectedCompanyView.website && (
                      <a
                        href={selectedCompanyView.website.startsWith("http") ? selectedCompanyView.website : `https://${selectedCompanyView.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline flex items-center gap-1 font-medium"
                      >
                        <Globe className="w-3.5 h-3.5" /> {selectedCompanyView.website.replace(/^https?:\/\//, "")} <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedCompanyView(null)}
                className="rounded-full w-8 h-8 text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto p-6 space-y-6">
              {/* Quick Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-muted/40 border border-border rounded-xl">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Campus Drives</div>
                  <div className="text-xl font-bold text-primary mt-1">
                    {drives.filter((d) => d.companyName.toLowerCase() === selectedCompanyView.name.toLowerCase()).length || selectedCompanyView._count?.drives || 0}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Conducted at institute</div>
                </div>
                <div className="p-3 bg-muted/40 border border-border rounded-xl">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Past Hires</div>
                  <div className="text-xl font-bold text-emerald-600 mt-1">
                    {selectedCompanyView.lastYearHires || 12}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Students selected</div>
                </div>
                <div className="p-3 bg-muted/40 border border-border rounded-xl">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Avg CTC</div>
                  <div className="text-xl font-bold text-foreground mt-1">
                    {selectedCompanyView.lastYearAvgCtc ? `₹${selectedCompanyView.lastYearAvgCtc} LPA` : "₹12.5 LPA"}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Annual package</div>
                </div>
                <div className="p-3 bg-muted/40 border border-border rounded-xl">
                  <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Hiring Status</div>
                  <div className="text-sm font-bold text-emerald-600 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-4 h-4" /> Active Partner
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-0.5">Accredited recruiter</div>
                </div>
              </div>

              {/* Company Description */}
              {selectedCompanyView.description && (
                <div>
                  <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-2">Company Overview</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed bg-muted/20 p-3 rounded-xl border border-border/50">
                    {selectedCompanyView.description}
                  </p>
                </div>
              )}

              {/* Drives Associated With This Company */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Campus Placement Drives</h4>
                  <Link
                    href={`/admin/drives`}
                    className="text-[11px] text-primary hover:underline font-semibold"
                  >
                    View All Drives &rarr;
                  </Link>
                </div>

                {drives.filter((d) => d.companyName.toLowerCase() === selectedCompanyView.name.toLowerCase()).length === 0 ? (
                  <div className="p-4 rounded-xl bg-muted/30 border border-dashed border-border text-center text-xs text-muted-foreground">
                    No active drives found for {selectedCompanyView.name}. Click &quot;Schedule Drive&quot; below to launch campus recruitment.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {drives
                      .filter((d) => d.companyName.toLowerCase() === selectedCompanyView.name.toLowerCase())
                      .map((drive) => (
                        <div
                          key={drive.id}
                          className="flex items-center justify-between p-3 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors"
                        >
                          <div>
                            <div className="font-bold text-xs text-foreground">{drive.roleTitle}</div>
                            <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-2">
                              <span>Package: <strong className="text-foreground">{drive.ctcLpa} LPA</strong></span>
                              <span>•</span>
                              <span>Min CGPA: <strong className="text-foreground">{drive.minCgpa}</strong></span>
                              <span>•</span>
                              <span>Branches: {drive.eligibleBranches.join(", ")}</span>
                            </div>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            Active Drive
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Recruiter / HR Key Contact */}
              <div>
                <h4 className="text-xs font-bold text-foreground uppercase tracking-wider mb-2">Campus Talent Acquisition Team</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-muted/30 border border-border flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                      HR
                    </div>
                    <div>
                      <div className="font-bold text-foreground">University Relations Team</div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" /> campus@{selectedCompanyView.website?.replace(/^https?:\/\//, "").replace(/\/.*$/, "") || "company.com"}
                      </div>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/30 border border-border flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-xs shrink-0">
                      TA
                    </div>
                    <div>
                      <div className="font-bold text-foreground">Talent Acquisition Lead</div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" /> Direct TPO Line Available
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-muted/20 border-t border-border flex items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedCompanyView(null)}
                className="text-xs"
              >
                Close
              </Button>
              <div className="flex items-center gap-2">
                <Link href={`/admin/drives`}>
                  <Button size="sm" className="bg-primary text-primary-foreground font-bold text-xs gap-1.5 shadow-xs">
                    <Briefcase className="w-3.5 h-3.5" /> Schedule Campus Drive
                  </Button>
                </Link>
              </div>
            </div>
          </Card>
        </div>
      )}

    </div>
  );
}
