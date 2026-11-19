"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Download,
  Award,
  FileSpreadsheet,
} from "lucide-react";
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
    { band: "> 25 LPA (Super Dream)", min: 25, max: Infinity, fill: "#4f46e5", count: 0 },
    { band: "15 - 25 LPA (Dream)", min: 15, max: 25, fill: "#06b6d4", count: 0 },
    { band: "8 - 15 LPA (Core/Product)", min: 8, max: 15, fill: "#10b981", count: 0 },
    { band: "< 8 LPA (Mass/General)", min: 0, max: 8, fill: "#f59e0b", count: 0 },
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
  const avgPackage = placedStudents.length > 0
    ? (placedStudents.reduce((sum, s) => sum + (s.placedPackageLpa || 0), 0) / placedStudents.length).toFixed(1)
    : null;
  const highestPackage = placedStudents.length > 0
    ? Math.max(...placedStudents.map((s) => s.placedPackageLpa || 0))
    : null;
  const top10Count = Math.max(1, Math.round(placedStudents.length * 0.1));
  const sortedByPkg = [...placedStudents].sort((a, b) => (b.placedPackageLpa || 0) - (a.placedPackageLpa || 0));
  const top10Avg = sortedByPkg.length > 0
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
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Placement Performance &amp; Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Campus placement reports, CTC salary histograms, and branch-level performance matrices.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            onClick={() => setIsPlacementReportModalOpen(true)}
            className="gap-2 shadow-sm bg-primary hover:opacity-90 text-primary-foreground font-semibold"
          >
            <FileSpreadsheet className="w-4 h-4" /> Download Placement Report
          </Button>
          <Button
            variant="outline"
            onClick={exportNaacReport}
            className="gap-2 shadow-sm"
          >
            <Download className="w-4 h-4" /> Export Analytics (CSV)
          </Button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="shadow-2xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Mean CTC Package
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {avgPackage ? `₹${avgPackage} LPA` : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Top 10% Average:{" "}
              <strong className="text-foreground">
                {top10Avg ? `₹${top10Avg} LPA` : "—"}
              </strong>
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Highest On-Campus Offer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary font-mono">
              {highestPackage ? `₹${highestPackage} LPA` : "—"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              International / Domestic Tier-1
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-2xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Campus Placement Drives
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{campusDrives.length}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Active &amp; published placement drives
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CTC Distribution */}
        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="text-base font-bold">CTC Salary Band Distribution</CardTitle>
            <CardDescription>Number of offers across salary brackets</CardDescription>
          </CardHeader>
          <CardContent>
            {salaryBands.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salaryBands} layout="vertical" margin={{ top: 10, right: 20, left: 40, bottom: 0 }}>
                    <XAxis type="number" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis dataKey="band" type="category" tickLine={false} axisLine={false} fontSize={11} width={130} />
                    <Tooltip contentStyle={{ backgroundColor: "#18181b", borderRadius: "8px", border: "none", color: "#fff", fontSize: "12px" }} />
                    <Bar dataKey="count" name="Offers" radius={[0, 4, 4, 0]}>
                      {salaryBands.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground text-sm">
                No placement data available yet.
              </div>
            )}
          </CardContent>
        </Card>

        {/* Branch-wise Success Table */}
        <Card className="shadow-xs overflow-hidden">
          <CardHeader>
            <CardTitle className="text-base font-bold">Discipline & Program Success Matrix</CardTitle>
            <CardDescription>Official NAAC Criterion 5.2.1 Data Table</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {branchData.length > 0 ? (
              <table className="w-full text-xs text-left">
                <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
                  <tr>
                    <th className="p-3">Discipline</th>
                    <th className="p-3">Intake</th>
                    <th className="p-3">Placed</th>
                    <th className="p-3">Placement %</th>
                    <th className="p-3 text-right">Avg CTC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {branchData.map((row) => (
                    <tr key={row.branch} className="hover:bg-muted/30">
                      <td className="p-3 font-bold">{row.branch}</td>
                      <td className="p-3 text-muted-foreground">{row.total}</td>
                      <td className="p-3 font-medium text-primary font-mono">{row.placed}</td>
                      <td className="p-3 font-bold">{row.rate}</td>
                      <td className="p-3 text-right font-mono font-medium">{row.avgCtc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No student data available. Onboard students to see analytics.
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
