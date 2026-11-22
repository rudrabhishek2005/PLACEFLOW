"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Download,
  Award,
  FileSpreadsheet,
  TrendingUp,
  GraduationCap,
  Briefcase,
  Building2,
  CheckCircle2,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Layers,
} from "lucide-react";
import { TenantLogo } from "@/components/tenant-logo";
import { PlacementReportModal } from "@/components/placement-report-modal";
import { toast } from "@/components/ui/toast";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from "recharts";

export default function AnalyticsReportsPage() {
  const { activeTenant, students, drives } = useAppState();
  const [isPlacementReportModalOpen, setIsPlacementReportModalOpen] = useState(false);

  // Strictly isolate data to active campus
  const campusStudents = students.filter(
    (s) => !activeTenant?.id || activeTenant.id === "default" || s.tenantId === activeTenant.id
  );
  const campusDrives = drives.filter(
    (d) => !activeTenant?.id || activeTenant.id === "default" || d.tenantId === activeTenant.id
  );

  // Compute real branch-wise stats from actual campus student data
  const branchMap: Record<string, { total: number; placed: number; totalPkg: number }> = {};
  campusStudents.forEach((s) => {
    if (!branchMap[s.branch]) branchMap[s.branch] = { total: 0, placed: 0, totalPkg: 0 };
    branchMap[s.branch].total++;
    if (s.isPlaced) {
      branchMap[s.branch].placed++;
      branchMap[s.branch].totalPkg += s.placedPackageLpa || 0;
    }
  });

  const branchData = Object.entries(branchMap).map(([branch, { total, placed, totalPkg }]) => {
    const rate = total > 0 ? `${Math.round((placed / total) * 100)}%` : "0%";
    const avgCtc = placed > 0 ? `${(totalPkg / placed).toFixed(1)} LPA` : "—";
    return { branch, total, placed, rate, avgCtc };
  });

  // Compute real salary band distribution from placed campus students
  const bands = [
    { band: "> 25 LPA (Super Dream)", min: 25, max: Infinity, fill: "#2563EB", count: 0 },
    { band: "15 - 25 LPA (Dream)", min: 15, max: 25, fill: "#0284C7", count: 0 },
    { band: "8 - 15 LPA (Core/Product)", min: 8, max: 15, fill: "#10B981", count: 0 },
    { band: "< 8 LPA (Mass/General)", min: 0, max: 8, fill: "#F59E0B", count: 0 },
  ];
  campusStudents.forEach((s) => {
    if (s.isPlaced && s.placedPackageLpa) {
      const pkg = s.placedPackageLpa;
      for (const band of bands) {
        if (pkg > band.min && pkg <= band.max) {
          band.count++;
          break;
        }
      }
    }
  });
  const salaryBands = bands.filter((b) => b.count > 0);

  // Summary stats
  const placedStudents = campusStudents.filter((s) => s.isPlaced);
  const totalStudents = campusStudents.length;
  const placementRate = totalStudents > 0 ? Math.round((placedStudents.length / totalStudents) * 100) : 0;
  const avgPackage =
    placedStudents.length > 0
      ? (placedStudents.reduce((sum, s) => sum + (s.placedPackageLpa || 0), 0) / placedStudents.length).toFixed(1)
      : null;
  const highestPackage =
    placedStudents.length > 0
      ? Math.max(...placedStudents.map((s) => s.placedPackageLpa || 0))
      : null;
  const top10Count = Math.max(1, Math.round(placedStudents.length * 0.1));
  const sortedByPkg = [...placedStudents].sort((a, b) => (b.placedPackageLpa || 0) - (a.placedPackageLpa || 0));
  const top10Avg =
    sortedByPkg.length > 0
      ? (sortedByPkg.slice(0, top10Count).reduce((sum, s) => sum + (s.placedPackageLpa || 0), 0) / top10Count).toFixed(1)
      : null;

  const exportNaacReport = () => {
    if (branchData.length === 0) {
      toast.error("No data available to export.");
      return;
    }
    const rows = [
      ["Branch / Discipline", "Total Intake", "Students Placed", "Placement Percentage", "Average Package (LPA)"],
      ...branchData.map((b) => [b.branch, b.total.toString(), b.placed.toString(), b.rate, b.avgCtc]),
    ];
    const csvContent = "data:text/csv;charset=utf-8," + rows.map((e) => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `NAAC_Placement_Report_${activeTenant.subdomain}_${new Date().getFullYear()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in-50 duration-300">
      {/* ── Executive Page Header Banner ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-6 sm:p-7 rounded-3xl bg-card border border-border shadow-xs">
        <div className="flex items-start sm:items-center gap-4">
          <TenantLogo
            name={activeTenant.name}
            logoUrl={activeTenant.logoUrl}
            primaryColor={activeTenant.primaryColor}
            size="lg"
            className="shadow-md shrink-0"
          />
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold text-sm sm:text-base text-foreground tracking-tight">
                {activeTenant.name}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                Accreditation Analytics
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Placement Performance &amp; Reports
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
              Audit-ready NAAC Criterion 5.2.1 tables, salary histograms, and real-time branch placement distributions.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            onClick={exportNaacReport}
            className="h-10 text-xs font-bold gap-2 rounded-xl border-border shadow-2xs"
          >
            <Download className="w-4 h-4 text-primary" />
            <span>Export NAAC CSV</span>
          </Button>

          <Button
            onClick={() => setIsPlacementReportModalOpen(true)}
            className="h-10 text-xs font-bold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Generate Official Report</span>
          </Button>
        </div>
      </div>

      {/* ── 4 Executive KPI Metric Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Placement Rate */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Placement Conversion
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-black font-mono text-emerald-600 dark:text-emerald-400">
              {placementRate}%
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              <span className="font-bold text-foreground font-mono">{placedStudents.length}</span> of{" "}
              <span className="font-mono">{totalStudents}</span> students placed
            </p>
          </CardContent>
        </Card>

        {/* Highest Package */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Highest On-Campus Offer
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold">
              <Award className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-black font-mono text-foreground">
              {highestPackage ? `₹${highestPackage} LPA` : "—"}
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              Tier-1 Super Dream offer
            </p>
          </CardContent>
        </Card>

        {/* Mean Package */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Average CTC (Cohort)
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
              <TrendingUp className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-black font-mono text-foreground">
              {avgPackage ? `₹${avgPackage} LPA` : "—"}
            </div>
            <p className="text-xs text-muted-foreground font-medium">
              Top 10% Avg: <span className="font-bold text-foreground font-mono">{top10Avg ? `₹${top10Avg} LPA` : "—"}</span>
            </p>
          </CardContent>
        </Card>

        {/* Total Campus Drives */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Campus Drives
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <Briefcase className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-black font-mono text-foreground">{campusDrives.length}</div>
            <p className="text-xs text-muted-foreground font-medium">
              Recruitment partner events
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── Visual Charts & Data Matrices ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CTC Distribution */}
        <Card className="rounded-3xl border border-border shadow-xs overflow-hidden">
          <CardHeader className="p-6 border-b border-border bg-card">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  CTC Salary Band Histogram
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Distribution of confirmed offers across compensation brackets
                </CardDescription>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-muted text-muted-foreground border border-border">
                {placedStudents.length} Placed Students
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-6">
            {salaryBands.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salaryBands} layout="vertical" margin={{ top: 10, right: 30, left: 30, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} opacity={0.3} />
                    <XAxis type="number" tickLine={false} axisLine={false} fontSize={11} />
                    <YAxis dataKey="band" type="category" tickLine={false} axisLine={false} fontSize={11} width={150} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderColor: "var(--border)",
                        borderRadius: "12px",
                        fontSize: "12px",
                        boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                      }}
                    />
                    <Bar dataKey="count" name="Offers" radius={[0, 6, 6, 0]}>
                      {salaryBands.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex flex-col items-center justify-center text-muted-foreground text-sm space-y-2">
                <FileSpreadsheet className="w-8 h-8 opacity-40" />
                <span>No confirmed placement offers recorded yet.</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Branch-wise Success Table */}
        <Card className="rounded-3xl border border-border shadow-xs overflow-hidden">
          <CardHeader className="p-6 border-b border-border bg-card">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  Discipline Placement Matrix
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground">
                  Official NAAC Criterion 5.2.1 &amp; NIRF Audit Table
                </CardDescription>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                Audited
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {branchData.length > 0 ? (
              <div className="overflow-x-auto max-h-[300px]">
                <table className="w-full text-xs text-left">
                  <thead className="bg-muted/50 text-muted-foreground font-semibold border-b border-border uppercase tracking-wider text-[10px] sticky top-0">
                    <tr>
                      <th className="py-3 px-4">Discipline</th>
                      <th className="py-3 px-3 text-center">Intake</th>
                      <th className="py-3 px-3 text-center">Placed</th>
                      <th className="py-3 px-3 text-center">Placement %</th>
                      <th className="py-3 px-4 text-right">Avg CTC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {branchData.map((row) => (
                      <tr key={row.branch} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 font-bold text-foreground">{row.branch}</td>
                        <td className="py-3 px-3 text-center font-mono text-muted-foreground">{row.total}</td>
                        <td className="py-3 px-3 text-center font-mono font-bold text-primary">{row.placed}</td>
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            {row.rate}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-foreground">{row.avgCtc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground text-sm">
                No student records found for this campus.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Feature 9: Placement Report Download Modal */}
      <PlacementReportModal
        isOpen={isPlacementReportModalOpen}
        onClose={() => setIsPlacementReportModalOpen(false)}
        currentTenantId={activeTenant.id}
        branches={activeTenant.branches || ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"]}
        companies={Array.from(new Set(drives.map((d) => d.companyName).filter(Boolean))).sort()}
        userRole="COLLEGE_ADMIN"
      />
    </div>
  );
}
