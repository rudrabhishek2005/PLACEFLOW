"use client";

import React from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { TenantLogo } from "@/components/tenant-logo";
import {
  Users,
  GraduationCap,
  Briefcase,
  Award,
  ArrowUpRight,
  PlusCircle,
  FileSpreadsheet,
  Clock,
  Sparkles,
  Building2,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export default function CollegeAdminDashboard() {
  const { activeTenant, drives, students, applications } = useAppState();

  // Strictly isolate data to active campus
  const campusStudents = students.filter(
    (s) => !activeTenant?.id || activeTenant.id === "default" || s.tenantId === activeTenant.id
  );
  const campusDrives = drives.filter(
    (d) => !activeTenant?.id || activeTenant.id === "default" || d.tenantId === activeTenant.id
  );

  const totalStudents = campusStudents.length;
  const placedStudents = campusStudents.filter((s) => s.isPlaced).length;
  const placementRate = totalStudents > 0 ? Math.round((placedStudents / totalStudents) * 100) : 0;
  const activeDrivesCount = campusDrives.filter((d) => d.status === "PUBLISHED" || d.status === "ONGOING").length;

  // Compute real branch data from actual campus students
  const branchMap: Record<string, { total: number; placed: number }> = {};
  campusStudents.forEach((s) => {
    if (!branchMap[s.branch]) branchMap[s.branch] = { total: 0, placed: 0 };
    branchMap[s.branch].total++;
    if (s.isPlaced) branchMap[s.branch].placed++;
  });
  const branchData = Object.entries(branchMap).map(([branch, { total, placed }]) => ({
    branch,
    total,
    placed,
  }));

  // Compute real sector distribution from actual campus drives
  const sectorMap: Record<string, number> = {};
  campusDrives.forEach((d) => {
    const label = d.sector
      .replace(/_/g, " ")
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());
    sectorMap[label] = (sectorMap[label] || 0) + 1;
  });
  const SECTOR_COLORS = ["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#8b5cf6", "#ef4444"];
  const sectorDistribution = Object.entries(sectorMap).map(([name, value], i) => ({
    name,
    value,
    color: SECTOR_COLORS[i % SECTOR_COLORS.length],
  }));

  // Drives closing within 7 days
  const now = new Date();
  const sevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const closingSoon = campusDrives.filter((d) => {
    const deadline = new Date(d.deadline);
    return deadline > now && deadline <= sevenDays;
  }).length;

  const highestPkg = campusStudents.reduce((max, s) => Math.max(max, s.placedPackageLpa || 0), 0) || activeTenant?.highestPackageLpa || 0;
  const avgPkg =
    placedStudents > 0
      ? Math.round((campusStudents.reduce((sum, s) => sum + (s.placedPackageLpa || 0), 0) / placedStudents) * 10) / 10
      : (activeTenant?.avgPackageLpa || 0);

  const [pendingCgpaCount, setPendingCgpaCount] = React.useState(0);

  React.useEffect(() => {
    if (activeTenant?.id) {
      fetch(`/api/students/cgpa-request?tenantId=${activeTenant.id}&status=PENDING`)
        .then((res) => res.json())
        .then((data) => {
          if (data.success && Array.isArray(data.data)) {
            setPendingCgpaCount(data.data.length);
          }
        })
        .catch(() => {});
    }
  }, [activeTenant?.id]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in-50 duration-300">
      {/* Pending CGPA Requests Alert Banner */}
      {pendingCgpaCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-xs sm:text-sm">
                Action Required: {pendingCgpaCount} Student CGPA Update Request(s)
              </div>
              <div className="text-[11px] text-muted-foreground">
                Students have submitted official mark sheets and transcripts awaiting verification.
              </div>
            </div>
          </div>
          <Link href="/admin/cgpa-requests">
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 rounded-xl shadow-xs">
              Review Marksheets
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      )}

      {/* Welcome Executive Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 sm:p-7 rounded-3xl bg-card border border-border/80 shadow-sm relative overflow-hidden">
        <div className="flex items-start sm:items-center gap-4 relative z-10">
          <TenantLogo
            name={activeTenant.name}
            logoUrl={activeTenant.logoUrl}
            primaryColor={activeTenant.primaryColor}
            size="xl"
            className="ring-1 ring-border shadow-xs"
          />
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Training &amp; Placement Office Console
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">
              {activeTenant.name}
            </h1>
            <p className="text-xs text-muted-foreground mt-1 font-mono flex items-center gap-1.5">
              <span>Tenant: {activeTenant.subdomain}.placeflow.in</span>
              <span>•</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Active Cycle 2026-27</span>
            </p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-2.5 relative z-10">
          <Link href="/admin/students?action=import">
            <Button variant="outline" size="sm" className="gap-2 text-xs font-bold rounded-xl shadow-2xs">
              <FileSpreadsheet className="w-3.5 h-3.5 text-primary" />
              Onboard Roster CSV
            </Button>
          </Link>
          <Link href="/admin/drives?action=new">
            <Button size="sm" className="gap-2 text-xs font-extrabold rounded-xl shadow-sm shadow-primary/25">
              <PlusCircle className="w-3.5 h-3.5" />
              Post Campus Drive
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl hover:border-primary/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">
              Enrolled Students
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Users className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono text-foreground">{totalStudents}</div>
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
              {placedStudents > 0 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  {placedStudents} placed successfully
                </span>
              ) : (
                "No placements recorded"
              )}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl hover:border-primary/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">
              Placement Conversion
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <GraduationCap className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono text-foreground">{placementRate}%</div>
            <p className="text-xs text-muted-foreground mt-2">
              <span className="font-bold text-foreground font-mono">{placedStudents}</span> of {totalStudents} batch candidates
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl hover:border-primary/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">
              Active Drives
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono text-foreground">{activeDrivesCount}</div>
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
              {closingSoon > 0 ? (
                <span className="text-amber-600 dark:text-amber-400 font-bold">{closingSoon} closing this week</span>
              ) : (
                "None closing this week"
              )}
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border/80 shadow-xs bg-card rounded-2xl hover:border-primary/40 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">
              Highest Campus Offer
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Award className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-2xl sm:text-3xl font-black tracking-tight font-mono text-foreground">
              {highestPkg > 0 ? `₹${highestPkg} LPA` : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Batch Average: <span className="font-extrabold text-foreground font-mono">{avgPkg > 0 ? `₹${avgPkg} LPA` : "—"}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
        {/* Branch-wise Placement Bar Chart */}
        <Card className="lg:col-span-4 shadow-xs border-border/80 rounded-3xl bg-card">
          <CardHeader className="p-5 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-extrabold">Branch-wise Placement Statistics</CardTitle>
                <CardDescription className="text-xs">Placed vs Total eligible students across engineering branches</CardDescription>
              </div>
              <Link href="/admin/analytics" className="text-xs text-primary font-bold flex items-center gap-1 hover:underline">
                Full Analytics <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            {branchData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={branchData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="branch" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis tickLine={false} axisLine={false} fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#18181b", borderRadius: "12px", border: "1px solid #27272a", color: "#fff", fontSize: "12px" }}
                    />
                    <Bar dataKey="total" name="Total Students" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="placed" name="Placed" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                No student data available yet. <Link href="/admin/students?action=import" className="ml-1 text-primary hover:underline font-bold">Onboard students</Link> to view analytics.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sector Distribution Pie */}
        <Card className="lg:col-span-3 shadow-xs border-border/80 rounded-3xl bg-card">
          <CardHeader className="p-5 pb-3">
            <CardTitle className="text-base font-extrabold">Offer Sector Breakdown</CardTitle>
            <CardDescription className="text-xs">Distribution of active recruiting company industries</CardDescription>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            {sectorDistribution.length > 0 ? (
              <>
                <div className="h-52 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sectorDistribution}
                        innerRadius={50}
                        outerRadius={75}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {sectorDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: "#18181b", borderRadius: "12px", border: "1px solid #27272a", color: "#fff", fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 text-xs text-muted-foreground">
                  {sectorDistribution.map((s) => (
                    <div key={s.name} className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-muted/40 border border-border/60">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                      <span className="font-medium text-[11px]">{s.name} ({s.value})</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="h-52 flex items-center justify-center text-muted-foreground text-sm">
                No drives created yet.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Active Drives List */}
      <Card className="shadow-xs border-border/80 rounded-3xl bg-card overflow-hidden">
        <CardHeader className="p-5 pb-3 border-b border-border/60 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-extrabold">Active &amp; Ongoing Campus Placement Drives</CardTitle>
            <CardDescription className="text-xs">Live company recruitments, interview timelines, and applicant pools</CardDescription>
          </div>
          <Link href="/admin/drives" className="text-xs text-primary font-bold hover:underline flex items-center gap-1">
            All Drives <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          {drives.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground text-sm">
              No placement drives created yet.{" "}
              <Link href="/admin/drives?action=new" className="text-primary hover:underline font-bold">Post the first campus drive</Link>.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {drives.slice(0, 5).map((drive) => (
                <div key={drive.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 first:pt-4 last:pb-2">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-card border border-border/80 p-2 flex items-center justify-center shrink-0 shadow-2xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={drive.companyLogo || "/file.svg"} alt={drive.companyName} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).src = "/file.svg"; }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-sm text-foreground">{drive.companyName}</span>
                        {drive.isDreamOffer && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                            ✨ Dream Offer
                          </span>
                        )}
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold border border-primary/20">
                          {drive.roleTitle}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1 font-mono">
                        <span>CTC: <strong className="text-primary font-bold">₹{drive.ctcLpa || "—"} LPA</strong></span>
                        <span>•</span>
                        <span>Min CGPA: <strong>{drive.minCgpa}</strong></span>
                        <span>•</span>
                        <span>Cutoff: <strong>{new Date(drive.deadline).toLocaleDateString()}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:self-center shrink-0">
                    <div className="text-right font-mono">
                      <div className="text-xs font-bold text-foreground">{drive.totalApplicants || 0} Applicants</div>
                      <div className="text-[10px] text-muted-foreground">{drive.location}</div>
                    </div>
                    <Link href={`/admin/drives?driveId=${drive.id}`}>
                      <Button variant="outline" size="sm" className="text-xs font-bold rounded-xl shadow-2xs">
                        Applicants &amp; Export →
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
