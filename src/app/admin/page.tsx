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
    <div className="space-y-6">
      {/* Pending CGPA Requests Alert Banner */}
      {pendingCgpaCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 shadow-2xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-xs sm:text-sm">
                Action Required: {pendingCgpaCount} Student CGPA Update Request(s)
              </div>
              <div className="text-[11px] text-muted-foreground">
                Students have submitted official mark sheets and transcripts awaiting verification.
              </div>
            </div>
          </div>
          <Link href="/admin/cgpa-requests">
            <Button size="sm" className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs gap-1 shadow-xs">
              Review Requests
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>
      )}

      {/* Welcome Hero Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 sm:p-7 rounded-2xl bg-gradient-to-br from-card via-card to-primary/5 border border-primary/20 shadow-sm relative overflow-hidden">
        {/* Background Ambient Glow */}
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-12 w-48 h-48 rounded-full bg-cyan-500/10 blur-3xl pointer-events-none" />

        <div className="flex items-start sm:items-center gap-4.5 relative z-10">
          <TenantLogo
            name={activeTenant.name}
            logoUrl={activeTenant.logoUrl}
            primaryColor={activeTenant.primaryColor}
            size="xl"
            className="ring-2 ring-primary/20 shadow-md"
          />
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-0.5 rounded-full border border-primary/20 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Placement Officer Command Center
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-foreground">
              {activeTenant.name}
            </h1>
            <p className="text-xs text-muted-foreground mt-1 font-mono flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-primary/60 inline-block" />
              Workspace: {activeTenant.subdomain}.placeflow.in
            </p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3 relative z-10">
          <Link href="/admin/students?action=import">
            <Button variant="outline" className="gap-2 shadow-2xs text-xs font-semibold hover:border-emerald-500/50 transition-all hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Bulk Onboard CSV
            </Button>
          </Link>
          <Link href="/admin/drives?action=new">
            <Button className="gap-2 shadow-md shadow-primary/20 text-xs font-semibold bg-primary hover:bg-primary/90 transition-all hover:scale-[1.02]">
              <PlusCircle className="w-4 h-4" />
              Create Drive
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5">
        <Card className="glow-card border-border/80 border-t-4 border-t-primary hover:border-primary/50 transition-all shadow-sm bg-card/95 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Total Students
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold shadow-2xs">
              <Users className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-foreground">{totalStudents}</div>
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
              {placedStudents > 0 ? (
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                  {placedStudents} placed so far
                </span>
              ) : (
                "No placements recorded yet"
              )}
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/80 border-t-4 border-t-emerald-500 hover:border-emerald-500/50 transition-all shadow-sm bg-card/95 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Placement Rate
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold shadow-2xs">
              <GraduationCap className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-emerald-600 dark:text-emerald-400">{placementRate}%</div>
            <p className="text-xs text-muted-foreground mt-2">
              <span className="font-bold text-foreground">{placedStudents}</span> of {totalStudents} batch students placed
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/80 border-t-4 border-t-indigo-500 hover:border-indigo-500/50 transition-all shadow-sm bg-card/95 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Active Drives
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center font-bold shadow-2xs">
              <Briefcase className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-indigo-600 dark:text-indigo-400">{activeDrivesCount}</div>
            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              {closingSoon > 0 ? (
                <span className="text-amber-600 font-semibold">{closingSoon} closing this week</span>
              ) : (
                "None closing soon"
              )}
            </p>
          </CardContent>
        </Card>

        <Card className="glow-card border-border/80 border-t-4 border-t-amber-500 hover:border-amber-500/50 transition-all shadow-sm bg-card/95 backdrop-blur-md rounded-2xl">
          <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Highest Package
            </CardTitle>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center font-bold shadow-2xs">
              <Award className="w-4.5 h-4.5" />
            </div>
          </CardHeader>
          <CardContent className="p-5 pt-0">
            <div className="text-3xl font-black tracking-tight text-foreground">
              {highestPkg > 0 ? `₹${highestPkg} LPA` : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Average: <span className="font-bold text-foreground font-mono">{avgPkg > 0 ? `₹${avgPkg} LPA` : "—"}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-7 gap-6">
        {/* Branch-wise Placement Bar Chart */}
        <Card className="lg:col-span-4 shadow-xs">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold">Branch-wise Placement Statistics</CardTitle>
                <CardDescription>Placed vs Total eligible students across branches</CardDescription>
              </div>
              <Link href="/admin/analytics" className="text-xs text-primary font-medium flex items-center gap-1 hover:underline">
                Full Report <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {branchData.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={branchData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="branch" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip
                      contentStyle={{ backgroundColor: "#18181b", borderRadius: "8px", border: "none", color: "#fff", fontSize: "12px" }}
                    />
                    <Bar dataKey="total" name="Total Students" fill="#e2e8f0" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="placed" name="Placed" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                No student data available yet. <Link href="/admin/students?action=import" className="ml-1 text-primary hover:underline">Onboard students</Link> to see analytics.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sector Distribution Pie */}
        <Card className="lg:col-span-3 shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold">Offer Sector Breakdown</CardTitle>
            <CardDescription>Distribution of active hiring domains</CardDescription>
          </CardHeader>
          <CardContent>
            {sectorDistribution.length > 0 ? (
              <>
                <div className="h-52 w-full flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={sectorDistribution}
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {sectorDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: "#18181b", borderRadius: "8px", border: "none", color: "#fff", fontSize: "12px" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-xs text-muted-foreground">
                  {sectorDistribution.map((s) => (
                    <div key={s.name} className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: s.color }} />
                      <span>{s.name} ({s.value})</span>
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
      <Card className="shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base font-bold">Active & Ongoing Placement Drives</CardTitle>
            <CardDescription>Live company interview schedules and applicant count</CardDescription>
          </div>
          <Link href="/admin/drives" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
            View All Drives <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {drives.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground text-sm">
              No placement drives created yet.{" "}
              <Link href="/admin/drives?action=new" className="text-primary hover:underline">Create the first drive</Link>.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {drives.slice(0, 4).map((drive) => (
                <div key={drive.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-muted p-1.5 flex items-center justify-center border border-border shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={drive.companyLogo || "/file.svg"} alt={drive.companyName} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).src = "/file.svg"; }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{drive.companyName}</span>
                        {drive.isDreamOffer && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                            ✨ Dream Offer
                          </span>
                        )}
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">
                          {drive.roleTitle}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground mt-1">
                        <span>Package: <strong className="text-foreground">₹{drive.ctcLpa || "—"} LPA</strong></span>
                        <span>•</span>
                        <span>Min CGPA: <strong>{drive.minCgpa}</strong></span>
                        <span>•</span>
                        <span>Branches: <strong>{drive.eligibleBranches.join(", ") || "All"}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:self-center">
                    <div className="text-right">
                      <div className="text-xs font-semibold text-foreground">{drive.totalApplicants || 0} Applicants</div>
                      <div className="text-[11px] text-muted-foreground">Deadline: {new Date(drive.deadline).toLocaleDateString()}</div>
                    </div>
                    <Link href={`/admin/drives?driveId=${drive.id}`}>
                      <Button variant="outline" size="sm" className="text-xs">
                        Manage Candidates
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
