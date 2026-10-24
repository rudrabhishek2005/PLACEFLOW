"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Briefcase,
  Search,
  Filter,
  Columns,
  Download,
  Plus,
  ExternalLink,
  ChevronDown,
  Building2,
  TrendingUp,
  Award,
  Layers,
  Sparkles,
  MoreVertical,
  CheckCircle2,
  FileSpreadsheet,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface JobStatItem {
  id: string;
  batchPassedOutYears: number;
  companyName: string;
  jobRoles: string;
  jobTitle: string;
  branches: string[];
  salaryLpa: number;
  stipendPerMonth?: number;
  jobType: "Full Time" | "Intern" | "Intern Leads to Full Time" | "Hackathon";
  jobStatus: "Open For Applications" | "Closed For Applications" | "Draft";
  policyCategory: "Super Dream" | "Dream" | "Regular" | "Open Dream";
  lastModified: string;
  applicantsCount: number;
  shortlistedCount: number;
  offersReleased: number;
}

export default function JobStatsPage() {
  const { drives, applications } = useAppState();
  const [searchQuery, setSearchQuery] = useState("");
  const [jobTypeFilter, setJobTypeFilter] = useState("ALL");
  const [jobStatusFilter, setJobStatusFilter] = useState("ALL");
  const [policyFilter, setPolicyFilter] = useState("ALL");
  const [batchFilter, setBatchFilter] = useState("ALL");

  const items: JobStatItem[] = useMemo(() => {
    return drives.map((d) => {
      const driveApps = applications.filter((a) => a.driveId === d.id);
      const shortlisted = driveApps.filter(
        (a) => a.status === "SHORTLISTED" || a.status === "IN_PROGRESS" || a.status === "SELECTED"
      ).length;
      const offers = driveApps.filter((a) => a.status === "SELECTED").length;
      const isIntern = d.offerTypes?.includes("INTERNSHIP");

      return {
        id: d.id,
        batchPassedOutYears: d.eligibleBatches?.[0] || 2026,
        companyName: d.companyName,
        jobRoles: d.roleTitle,
        jobTitle: `${d.companyName} - ${d.roleTitle}`,
        branches: d.eligibleBranches || [],
        salaryLpa: d.ctcLpa || 0,
        stipendPerMonth: d.stipendPerMonth || undefined,
        jobType: isIntern ? "Intern" : "Full Time",
        jobStatus:
          d.status === "PUBLISHED"
            ? "Open For Applications"
            : d.status === "DRAFT"
            ? "Draft"
            : "Closed For Applications",
        policyCategory: d.isDreamOffer ? "Dream" : (d.ctcLpa && d.ctcLpa >= 15) ? "Super Dream" : "Regular",
        lastModified: d.createdAt ? new Date(d.createdAt).toLocaleDateString() : "Active",
        applicantsCount: driveApps.length || d.totalApplicants || 0,
        shortlistedCount: shortlisted,
        offersReleased: offers,
      };
    });
  }, [drives, applications]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (jobTypeFilter !== "ALL" && item.jobType !== jobTypeFilter) return false;
      if (jobStatusFilter !== "ALL" && item.jobStatus !== jobStatusFilter) return false;
      if (policyFilter !== "ALL" && item.policyCategory !== policyFilter) return false;
      if (batchFilter !== "ALL" && item.batchPassedOutYears.toString() !== batchFilter) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.companyName.toLowerCase().includes(q) ||
        item.jobTitle.toLowerCase().includes(q) ||
        item.jobRoles.toLowerCase().includes(q)
      );
    });
  }, [items, jobTypeFilter, jobStatusFilter, policyFilter, batchFilter, searchQuery]);

  // Export to Excel / CSV
  const handleExport = () => {
    const csvContent =
      "data:text/csv;charset=utf-8," +
      [
        "Batch,Company,Role,Job Title,Salary (LPA),Stipend,Status,Policy Tier,Applicants,Offers",
        ...filteredItems.map(
          (j) =>
            `"${j.batchPassedOutYears}","${j.companyName}","${j.jobRoles}","${j.jobTitle}","${j.salaryLpa}","${j.stipendPerMonth || 0}","${j.jobStatus}","${j.policyCategory}","${j.applicantsCount}","${j.offersReleased}"`
        ),
      ].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `job_stats_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Header & Breadcrumbs matching Haveloc */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/admin/drives" className="hover:text-primary transition-colors flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" /> Jobs
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">Job Stats & Analytics</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/job-inf-jnf"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            INF & JNF Approvals
          </Link>
          <Link
            href="/admin/job-activity"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Job Activity
          </Link>
        </div>
      </div>

      {/* Main Title & Search Layout matching Haveloc Screenshot */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Job stats</h1>
          <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
            {filteredItems.length} Jobs Listed across active cohorts
          </p>
        </div>

        {/* Search Bar & Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="flex items-center rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <span className="bg-muted/40 text-xs font-semibold px-3 py-2 border-r border-border text-muted-foreground">
              Company Name
            </span>
            <input
              type="text"
              placeholder="Search here..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-2 text-xs bg-transparent outline-hidden w-44 sm:w-60"
            />
            <button className="bg-emerald-600 hover:bg-emerald-700 text-white p-2.5 transition-colors">
              <Search className="w-4 h-4" />
            </button>
          </div>

          <Button variant="outline" size="sm" onClick={handleExport} className="text-xs rounded-xl border-border">
            <Columns className="w-3.5 h-3.5 mr-1" /> Columns
          </Button>

          <Link href="/admin/drives?action=new">
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs rounded-xl font-bold">
              <Plus className="w-4 h-4 mr-1" /> Create
            </Button>
          </Link>

          <button
            onClick={handleExport}
            className="p-2 rounded-xl border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shadow-2xs"
            title="Download CSV"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter Chips Bar matching Haveloc Screenshot */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <div className="px-3 py-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1 shrink-0">
          <span>Last modified (Desc)</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </div>

        <select
          value={jobTypeFilter}
          onChange={(e) => setJobTypeFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Job Type: All</option>
          <option value="Full Time">Full Time</option>
          <option value="Intern Leads to Full Time">Intern Leads to FTE</option>
          <option value="Intern">Internship</option>
          <option value="Hackathon">Hackathon</option>
        </select>

        <select
          value={jobStatusFilter}
          onChange={(e) => setJobStatusFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Job Status: All</option>
          <option value="Open For Applications">Open For Applications</option>
          <option value="Closed For Applications">Closed For Applications</option>
        </select>

        <select
          value={policyFilter}
          onChange={(e) => setPolicyFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Policy Category: All</option>
          <option value="Super Dream">Super Dream (&ge; 14 LPA)</option>
          <option value="Dream">Dream (8–14 LPA)</option>
          <option value="Regular">Regular (&lt; 8 LPA)</option>
        </select>

        <select
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground outline-hidden font-semibold shrink-0 cursor-pointer"
        >
          <option value="ALL">Batch: All</option>
          <option value="2027">2027</option>
          <option value="2026">2026</option>
          <option value="2025">2025</option>
        </select>

        <button
          onClick={() => {
            setJobTypeFilter("ALL");
            setJobStatusFilter("ALL");
            setPolicyFilter("ALL");
            setBatchFilter("ALL");
            setSearchQuery("");
          }}
          className="px-3 py-1.5 rounded-full border border-border bg-card text-muted-foreground hover:text-foreground font-semibold flex items-center gap-1 shrink-0"
        >
          <Filter className="w-3.5 h-3.5" /> Filter
        </button>
      </div>

      {/* High Density Table matching Haveloc Screenshot */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/40 border-b border-border text-muted-foreground font-bold text-[11px]">
              <tr>
                <th className="py-3.5 px-4">Batch Passed Out Years</th>
                <th className="py-3.5 px-4">Company Name</th>
                <th className="py-3.5 px-4">Job Roles</th>
                <th className="py-3.5 px-4">Job Title</th>
                <th className="py-3.5 px-4">Branches</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-muted-foreground text-xs">
                    <Building2 className="w-8 h-8 mx-auto text-muted-foreground opacity-40 mb-2" />
                    No placement drives or cohort stats recorded yet.
                  </td>
                </tr>
              ) : (
                filteredItems.map((j) => (
                <tr key={j.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-4 px-4 font-bold text-foreground">{j.batchPassedOutYears}</td>

                  <td className="py-4 px-4 font-bold text-foreground">{j.companyName}</td>

                  <td className="py-4 px-4 text-muted-foreground font-medium">{j.jobRoles}</td>

                  <td className="py-4 px-4">
                    <Link
                      href={`/admin/drives?selected=${j.id}`}
                      className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline leading-snug line-clamp-2"
                    >
                      {j.jobTitle}
                    </Link>
                    <div className="flex items-center gap-2 mt-1 text-[10px]">
                      <span className="font-bold text-foreground">{j.salaryLpa} LPA</span>
                      <span>&bull;</span>
                      <span
                        className={`px-1.5 py-0.2 rounded font-bold uppercase ${
                          j.policyCategory === "Super Dream"
                            ? "bg-purple-500/10 text-purple-600"
                            : j.policyCategory === "Dream"
                            ? "bg-blue-500/10 text-blue-600"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {j.policyCategory}
                      </span>
                    </div>
                  </td>

                  <td className="py-4 px-4 text-muted-foreground text-[11px] max-w-xs truncate">
                    {j.branches.join(", ")}
                  </td>

                  <td className="py-4 px-4 text-right">
                    <button className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
