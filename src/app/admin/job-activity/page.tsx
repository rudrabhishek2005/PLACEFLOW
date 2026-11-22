"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  History,
  FileSpreadsheet,
  FileText,
  Search,
  Calendar,
  Filter,
  CheckCircle2,
  Clock,
  ArrowRight,
  Briefcase,
  User,
  Building2,
  ChevronRight,
  Sparkles,
  Download,
  AlertTriangle,
  Award,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface JobActivityEvent {
  id: string;
  timestamp: string;
  companyName: string;
  jobTitle: string;
  actorName: string;
  actorRole: "TPO Officer" | "Placement Coordinator" | "Recruiter";
  actionType:
    | "STATUS_CHANGE"
    | "SHORTLIST_ANNOUNCED"
    | "OFFER_RELEASED"
    | "CRITERIA_MODIFIED"
    | "NOTICE_DISPATCHED"
    | "INTERVIEW_SCHEDULED";
  summary: string;
  details: string;
}

export default function JobActivityPage() {
  const { drives, applications } = useAppState();

  const activities: JobActivityEvent[] = useMemo(() => {
    const list: JobActivityEvent[] = [];

    drives.forEach((d) => {
      list.push({
        id: `drive-${d.id}`,
        timestamp: d.createdAt ? new Date(d.createdAt).toLocaleString() : "Recently",
        companyName: d.companyName,
        jobTitle: d.roleTitle,
        actorName: "Campus Placement Cell",
        actorRole: "TPO Officer",
        actionType: "STATUS_CHANGE",
        summary: `Published Campus Recruitment Drive (${d.roleTitle})`,
        details: `Drive configured with package of ₹${d.ctcLpa || 0} LPA. Eligible branches: ${d.eligibleBranches?.join(", ") || "All"}.`,
      });
    });

    applications.forEach((a) => {
      if (a.status === "SELECTED") {
        list.push({
          id: `offer-${a.id}`,
          timestamp: a.appliedAt ? new Date(a.appliedAt).toLocaleString() : "Recently",
          companyName: a.drive?.companyName || "Partner Recruiter",
          jobTitle: a.drive?.roleTitle || "Graduate Trainee",
          actorName: "Campus Placement Cell",
          actorRole: "TPO Officer",
          actionType: "OFFER_RELEASED",
          summary: `Offer Letter Released for ${a.student?.name || "Student"}`,
          details: `Candidate selected under ${a.drive?.isDreamOffer ? "Dream Tier" : "Standard Tier"} policy.`,
        });
      }
    });

    return list;
  }, [drives, applications]);
  const [fromDate, setFromDate] = useState(() => new Date(Date.now() - 90 * 86400000).toISOString().split("T")[0]);
  const [toDate, setToDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [selectedJob, setSelectedJob] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredActivities = useMemo(() => {
    return activities.filter((act) => {
      if (selectedJob !== "ALL" && act.companyName !== selectedJob) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        act.companyName.toLowerCase().includes(q) ||
        act.jobTitle.toLowerCase().includes(q) ||
        act.actorName.toLowerCase().includes(q) ||
        act.summary.toLowerCase().includes(q) ||
        act.details.toLowerCase().includes(q)
      );
    });
  }, [activities, selectedJob, searchQuery]);

  const handleExportExcel = () => {
    const csv =
      "data:text/csv;charset=utf-8," +
      [
        "Timestamp,Company,Job Title,Operator,Action Type,Summary,Details",
        ...filteredActivities.map(
          (a) =>
            `"${a.timestamp}","${a.companyName}","${a.jobTitle}","${a.actorName}","${a.actionType}","${a.summary}","${a.details}"`
        ),
      ].join("\n");
    const encoded = encodeURI(csv);
    const link = document.createElement("a");
    link.href = encoded;
    link.download = `job_activity_audit_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPdf = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Breadcrumb */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/admin/drives" className="hover:text-primary transition-colors flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" /> Jobs
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">Job Activity & Audit Trail</span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/job-inf-jnf"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            INF & JNF Approvals
          </Link>
          <Link
            href="/admin/job-stats"
            className="text-xs px-2.5 py-1 rounded-lg border border-border bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            Job Stats
          </Link>
        </div>
      </div>

      {/* Header and Excel/PDF Export Buttons matching PlaceFlow Screenshot */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Job activity</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Changes across jobs in your college &mdash; edits, status moves, and hiring steps.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportExcel}
            className="text-xs font-semibold rounded-xl border-border hover:bg-muted"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1 text-primary" /> Excel
          </Button>

          <Button
            size="sm"
            onClick={handleExportPdf}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs rounded-xl"
          >
            <FileText className="w-3.5 h-3.5 mr-1" /> PDF
          </Button>
        </div>
      </div>

      {/* Date Pickers & Job Selector Card matching PlaceFlow Screenshot */}
      <div className="p-4 rounded-2xl bg-card border border-border/80 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              From
            </label>
            <div className="relative">
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              To
            </label>
            <div className="relative">
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-1">
              Job (optional)
            </label>
            <select
              value={selectedJob}
              onChange={(e) => setSelectedJob(e.target.value)}
              className="w-full bg-muted/40 border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-hidden cursor-pointer"
            >
              <option value="ALL">All jobs in college</option>
              {drives.map((d) => (
                <option key={d.id} value={d.companyName}>
                  {d.companyName} ({d.roleTitle})
                </option>
              ))}
            </select>
          </div>

          <div>
            <Button className="w-full bg-foreground hover:bg-foreground/90 text-background font-bold text-xs rounded-xl shadow-xs">
              Apply filters
            </Button>
          </div>
        </div>

        {/* Search Bar matching PlaceFlow Screenshot */}
        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search company, job, user, or message..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-muted/40 border border-border rounded-xl pl-9 pr-4 py-2 text-xs outline-hidden"
            />
          </div>
          <span className="text-xs text-muted-foreground font-mono shrink-0">
            {filteredActivities.length} events logged
          </span>
        </div>
      </div>

      {/* Activity Timeline List */}
      <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden divide-y divide-border/60">
        {filteredActivities.length === 0 ? (
          <div className="p-12 text-center text-muted-foreground text-xs">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No audit events found for selected criteria.
          </div>
        ) : (
          filteredActivities.map((act) => (
            <div key={act.id} className="p-4 sm:p-5 hover:bg-muted/30 transition-colors space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-extrabold text-sm text-foreground">{act.companyName}</span>
                  <span className="text-xs text-muted-foreground">&bull; {act.jobTitle}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
                      act.actionType === "OFFER_RELEASED"
                        ? "bg-primary/10 text-primary border-primary/20 font-mono"
                        : act.actionType === "SHORTLIST_ANNOUNCED"
                        ? "bg-primary/10 text-primary border-primary/20 font-mono"
                        : act.actionType === "INTERVIEW_SCHEDULED"
                        ? "bg-blue-500/10 text-blue-600 border-blue-500/20"
                        : "bg-muted text-muted-foreground border-border"
                    }`}
                  >
                    {act.actionType.replace(/_/g, " ")}
                  </span>
                </div>

                <span className="text-xs text-muted-foreground font-mono">{act.timestamp}</span>
              </div>

              <div className="font-bold text-xs text-foreground">{act.summary}</div>
              <div className="text-xs text-muted-foreground leading-relaxed">{act.details}</div>

              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                <User className="w-3 h-3 text-primary" />
                <span>
                  Action performed by <strong className="text-foreground">{act.actorName}</strong> ({act.actorRole})
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
