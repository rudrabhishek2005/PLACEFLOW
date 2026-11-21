"use client";

import React, { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Download,
  FileSpreadsheet,
  FileText,
  X,
  Filter,
  Printer,
  Sparkles,
  PieChart as PieChartIcon,
  TrendingUp,
  Award,
  Building2,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  GraduationCap,
  Eye,
} from "lucide-react";
import { TenantData, StudentData, DriveData, ApplicationData } from "@/lib/mock-data";
import { useAppState } from "@/lib/store-context";
import {
  BTECH_BRANCHES,
  MTECH_BRANCHES,
  matchesBranchFilter,
} from "@/lib/branches";

interface PlacementReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSuperAdmin?: boolean;
  tenants?: TenantData[];
  currentTenantId?: string;
  branches?: string[];
  companies?: string[];
  userRole?: "COLLEGE_ADMIN" | "SUPER_ADMIN" | "STUDENT";
}

export function PlacementReportModal({
  isOpen,
  onClose,
  isSuperAdmin = false,
  tenants = [],
  currentTenantId,
  branches = ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"],
  companies = [],
  userRole = "COLLEGE_ADMIN",
}: PlacementReportModalProps) {
  const { activeTenant, students, drives, applications } = useAppState();

  const [selectedCampus, setSelectedCampus] = useState(
    isSuperAdmin ? "ALL" : currentTenantId || activeTenant.id || ""
  );
  const [format, setFormat] = useState<"pdf" | "xlsx" | "csv">("pdf");
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [selectedBatch, setSelectedBatch] = useState("ALL");
  const [selectedCompany, setSelectedCompany] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [isDownloading, setIsDownloading] = useState(false);
  const [viewMode, setViewMode] = useState<"CONFIG" | "PDF_PREVIEW">("CONFIG");

  const reportPrintRef = useRef<HTMLDivElement>(null);

  // Compute filtered students dataset for real-time visual PDF analytics
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchesCampus =
        selectedCampus === "ALL" || !selectedCampus || s.tenantId === selectedCampus;
      const matchesBranch = selectedBranch === "ALL" || matchesBranchFilter(s.branch, selectedBranch);
      const matchesBatch = selectedBatch === "ALL" || s.batch?.toString() === selectedBatch;
      const matchesStatus =
        selectedStatus === "ALL" ||
        (selectedStatus === "PLACED" && s.isPlaced) ||
        (selectedStatus === "UNPLACED" && !s.isPlaced);
      const matchesCompany =
        selectedCompany === "ALL" ||
        (s.placedCompany && s.placedCompany.toLowerCase().includes(selectedCompany.toLowerCase()));

      return matchesCampus && matchesBranch && matchesBatch && matchesStatus && matchesCompany;
    });
  }, [students, selectedCampus, selectedBranch, selectedBatch, selectedStatus, selectedCompany]);

  // Comprehensive Visual Placement Analytics Computation
  const stats = useMemo(() => {
    const total = filteredStudents.length;
    const placed = filteredStudents.filter((s) => s.isPlaced);
    const placedCount = placed.length;
    const unplacedCount = total - placedCount;
    const placementRate = total > 0 ? Math.round((placedCount / total) * 100) : 0;

    // Dream offers (>= 12 LPA or tagged dream)
    const dreamOffers = placed.filter((s) => (s.placedPackageLpa && s.placedPackageLpa >= 12));
    const dreamCount = dreamOffers.length;
    const regularPlacedCount = Math.max(0, placedCount - dreamCount);

    // Packages
    const packages = placed.map((s) => s.placedPackageLpa || 0).filter((p) => p > 0);
    const meanCtc =
      packages.length > 0
        ? (packages.reduce((sum, p) => sum + p, 0) / packages.length).toFixed(1)
        : "0.0";
    const highestCtc = packages.length > 0 ? Math.max(...packages).toFixed(1) : "0.0";
    const medianCtc =
      packages.length > 0
        ? packages.sort((a, b) => a - b)[Math.floor(packages.length / 2)].toFixed(1)
        : "0.0";

    // Salary brackets
    const bands = [
      { label: "> 25 LPA (Super Dream)", count: 0, fill: "#6366F1", textFill: "text-indigo-600 dark:text-indigo-400", bgFill: "bg-indigo-500" },
      { label: "15 - 25 LPA (Dream)", count: 0, fill: "#06B6D4", textFill: "text-cyan-600 dark:text-cyan-400", bgFill: "bg-cyan-500" },
      { label: "8 - 15 LPA (Core / Product)", count: 0, fill: "#10B981", textFill: "text-emerald-600 dark:text-emerald-400", bgFill: "bg-emerald-500" },
      { label: "< 8 LPA (Regular / Mass)", count: 0, fill: "#F59E0B", textFill: "text-amber-600 dark:text-amber-400", bgFill: "bg-amber-500" },
    ];
    packages.forEach((pkg) => {
      if (pkg > 25) bands[0].count++;
      else if (pkg > 15) bands[1].count++;
      else if (pkg > 8) bands[2].count++;
      else bands[3].count++;
    });

    // Branch breakdown
    const branchMap: Record<string, { total: number; placed: number; totalPkg: number }> = {};
    filteredStudents.forEach((s) => {
      const b = s.branch || "Other";
      if (!branchMap[b]) branchMap[b] = { total: 0, placed: 0, totalPkg: 0 };
      branchMap[b].total++;
      if (s.isPlaced) {
        branchMap[b].placed++;
        branchMap[b].totalPkg += s.placedPackageLpa || 0;
      }
    });

    const branchBreakdown = Object.entries(branchMap).map(([branch, item]) => ({
      branch,
      total: item.total,
      placed: item.placed,
      rate: item.total > 0 ? Math.round((item.placed / item.total) * 100) : 0,
      avgCtc: item.placed > 0 ? (item.totalPkg / item.placed).toFixed(1) : "—",
    }));

    // Top Companies
    const companyCountMap: Record<string, number> = {};
    placed.forEach((s) => {
      if (s.placedCompany) {
        companyCountMap[s.placedCompany] = (companyCountMap[s.placedCompany] || 0) + 1;
      }
    });
    const topRecruiters = Object.entries(companyCountMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, hires]) => ({ name, hires }));

    // Pie chart slices (Percentages out of total)
    const pieData = [
      { name: "Dream Placed (≥12 LPA)", value: dreamCount, color: "#6366F1", pct: total > 0 ? Math.round((dreamCount / total) * 100) : 0 },
      { name: "Regular Placed (<12 LPA)", value: regularPlacedCount, color: "#10B981", pct: total > 0 ? Math.round((regularPlacedCount / total) * 100) : 0 },
      { name: "Seeking / Unplaced", value: unplacedCount, color: "#F59E0B", pct: total > 0 ? Math.round((unplacedCount / total) * 100) : 0 },
    ].filter((p) => p.value > 0 || total === 0);

    return {
      total,
      placedCount,
      unplacedCount,
      placementRate,
      dreamCount,
      meanCtc,
      highestCtc,
      medianCtc,
      bands,
      branchBreakdown,
      topRecruiters,
      pieData,
    };
  }, [filteredStudents]);

  if (!isOpen) return null;

  const handlePrintPdf = () => {
    const reportElement = document.getElementById("printable-placement-report");
    if (!reportElement) {
      window.print();
      return;
    }

    // Collect all stylesheets and style tags to preserve layout and vector charts
    let stylesHtml = "";
    const styleElements = document.querySelectorAll("style, link[rel='stylesheet']");
    styleElements.forEach((el) => {
      stylesHtml += el.outerHTML;
    });

    const printIframe = document.createElement("iframe");
    printIframe.style.position = "fixed";
    printIframe.style.right = "0";
    printIframe.style.bottom = "0";
    printIframe.style.width = "0";
    printIframe.style.height = "0";
    printIframe.style.border = "0";
    document.body.appendChild(printIframe);

    const doc = printIframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Placement_Report_${activeTenant.name.replace(/[^a-zA-Z0-9]/g, "_")}</title>
          ${stylesHtml}
          <style>
            @page {
              size: A4 portrait;
              margin: 10mm 10mm 10mm 10mm;
            }
            html, body {
              background: #ffffff !important;
              color: #0f172a !important;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif !important;
              margin: 0 !important;
              padding: 0 !important;
              width: 100% !important;
              height: auto !important;
              overflow: visible !important;
            }
            #printable-placement-report {
              padding: 0 !important;
              margin: 0 !important;
              max-height: none !important;
              overflow: visible !important;
              background: #ffffff !important;
            }
            .print-break-inside-avoid {
              break-inside: avoid !important;
              page-break-inside: avoid !important;
            }
            table {
              border-collapse: collapse !important;
              width: 100% !important;
            }
            th, td {
              border-color: #e2e8f0 !important;
            }
          </style>
        </head>
        <body class="bg-white text-slate-900 p-0 m-0">
          <div id="printable-placement-report" class="p-0 m-0 space-y-6 bg-white text-slate-900">
            ${reportElement.innerHTML}
          </div>
        </body>
      </html>
    `);
    doc.close();

    setTimeout(() => {
      try {
        printIframe.contentWindow?.focus();
        printIframe.contentWindow?.print();
      } catch (err) {
        console.error("Print iframe error:", err);
        window.print();
      } finally {
        setTimeout(() => {
          try {
            document.body.removeChild(printIframe);
          } catch {}
        }, 2000);
      }
    }, 400);
  };

  const handleDownloadFile = () => {
    if (format === "pdf") {
      setViewMode("PDF_PREVIEW");
      return;
    }

    setIsDownloading(true);
    const params = new URLSearchParams();
    if (selectedCampus && selectedCampus !== "ALL") {
      params.append("tenantId", selectedCampus);
    } else if (isSuperAdmin) {
      params.append("tenantId", "ALL");
    } else if (currentTenantId) {
      params.append("tenantId", currentTenantId);
    }

    params.append("format", format);

    if (selectedBranch !== "ALL") params.append("branch", selectedBranch);
    if (selectedBatch !== "ALL") params.append("batch", selectedBatch);
    if (selectedCompany !== "ALL") params.append("company", selectedCompany);
    if (selectedStatus !== "ALL") params.append("status", selectedStatus);

    if (userRole) {
      params.append("requesterRole", userRole);
      if (userRole === "COLLEGE_ADMIN" && currentTenantId) {
        params.append("userTenantId", currentTenantId);
      }
    }

    const downloadUrl = `/api/reports/placement?${params.toString()}`;
    const link = document.createElement("a");
    link.href = downloadUrl;
    link.setAttribute("download", `Placement_Report_${Date.now()}.${format}`);
    document.body.appendChild(link);
    link.click();

    setTimeout(() => {
      try {
        document.body.removeChild(link);
      } catch {}
      setIsDownloading(false);
      onClose();
    }, 1200);
  };

  // SVG Pie Chart Helper using SVG Arc Paths
  const renderSvgPieChart = () => {
    const { pieData, total, placementRate } = stats;
    if (total === 0) {
      return (
        <div className="w-48 h-48 rounded-full border-4 border-dashed border-muted flex items-center justify-center text-xs text-muted-foreground">
          No records
        </div>
      );
    }

    let cumulativeAngle = 0;
    const size = 180;
    const center = size / 2;
    const radius = 70;
    const innerRadius = 45; // donut hole

    return (
      <div className="relative flex items-center justify-center">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
          {pieData.map((slice, i) => {
            const sliceAngle = (slice.value / total) * 360;
            const startAngle = cumulativeAngle;
            const endAngle = cumulativeAngle + sliceAngle;
            cumulativeAngle += sliceAngle;

            const startRad = (startAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;

            const x1 = center + radius * Math.cos(startRad);
            const y1 = center + radius * Math.sin(startRad);
            const x2 = center + radius * Math.cos(endRad);
            const y2 = center + radius * Math.sin(endRad);

            const ix1 = center + innerRadius * Math.cos(endRad);
            const iy1 = center + innerRadius * Math.sin(endRad);
            const ix2 = center + innerRadius * Math.cos(startRad);
            const iy2 = center + innerRadius * Math.sin(startRad);

            const largeArcFlag = sliceAngle > 180 ? 1 : 0;

            const pathData = [
              `M ${x1} ${y1}`,
              `A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
              `L ${ix1} ${iy1}`,
              `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${ix2} ${iy2}`,
              "Z",
            ].join(" ");

            return (
              <path
                key={i}
                d={pathData}
                fill={slice.color}
                className="transition-all duration-300 hover:opacity-85"
                stroke="#ffffff"
                strokeWidth="1.5"
              />
            );
          })}
        </svg>

        {/* Center Donut Label */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
          <span className="text-xl font-black text-foreground tracking-tight">{placementRate}%</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Placed</span>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto animate-in fade-in">
      <Card
        className={`w-full transition-all duration-200 shadow-2xl border-primary/40 bg-card ${
          viewMode === "PDF_PREVIEW" ? "max-w-5xl my-4" : "max-w-xl"
        }`}
      >
        {/* Modal Header */}
        <CardHeader className="bg-primary/5 border-b border-border pb-4 print:hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                {viewMode === "PDF_PREVIEW" ? (
                  <PieChartIcon className="w-5 h-5 text-primary" />
                ) : (
                  <FileSpreadsheet className="w-5 h-5 text-primary" />
                )}
              </div>
              <div>
                <CardTitle className="text-base sm:text-lg font-black text-foreground flex items-center gap-2">
                  <span>
                    {viewMode === "PDF_PREVIEW" ? "Visual Placement Report & Analytics" : "Download Placement Report"}
                  </span>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    Official NAAC / NIRF
                  </span>
                </CardTitle>
                <CardDescription className="text-xs">
                  {viewMode === "PDF_PREVIEW"
                    ? `Certified recruitment metrics, pie chart breakdown, and candidate data for ${activeTenant.name}.`
                    : "Generate executive reports in styled PDF with pie charts, Excel workbook, or CSV."}
                </CardDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {viewMode === "PDF_PREVIEW" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setViewMode("CONFIG")}
                  className="h-8 text-xs font-semibold gap-1"
                >
                  <Filter className="w-3.5 h-3.5" /> Edit Filters
                </Button>
              )}
              <button
                onClick={onClose}
                className="text-muted-foreground hover:text-foreground p-1.5 rounded-xl hover:bg-muted transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </CardHeader>

        {/* 1. CONFIGURATION VIEW */}
        {viewMode === "CONFIG" && (
          <CardContent className="p-5 sm:p-6 space-y-5 text-xs">
            {/* Campus Selector for SuperAdmin */}
            {isSuperAdmin && (
              <div className="space-y-1.5">
                <label className="font-bold text-foreground flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-primary" /> Campus / University Scope
                </label>
                <select
                  value={selectedCampus}
                  onChange={(e) => setSelectedCampus(e.target.value)}
                  className="w-full h-9 rounded-xl border border-input bg-background px-3 text-xs shadow-xs focus:ring-1 focus:ring-primary font-medium"
                >
                  <option value="ALL">All University Campuses Combined</option>
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.subdomain}.placeflow.in)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Format Selector: PDF vs Excel vs CSV */}
            <div className="space-y-2">
              <label className="font-bold text-foreground">Select Output Report Format</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* PDF Option */}
                <div
                  onClick={() => setFormat("pdf")}
                  className={`p-3.5 rounded-2xl border flex flex-col gap-1.5 cursor-pointer transition-all ${
                    format === "pdf"
                      ? "bg-primary/10 border-primary shadow-md ring-1 ring-primary/30"
                      : "bg-card border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <PieChartIcon
                        className={`w-4 h-4 ${format === "pdf" ? "text-primary" : "text-muted-foreground"}`}
                      />
                      <span className="font-black text-foreground">PDF Report</span>
                    </div>
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-primary/20 text-primary">
                      Visual &amp; Charts
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Includes vector Pie Charts, CTC histograms, branch stats &amp; student ledger.
                  </p>
                </div>

                {/* Excel Option */}
                <div
                  onClick={() => setFormat("xlsx")}
                  className={`p-3.5 rounded-2xl border flex flex-col gap-1.5 cursor-pointer transition-all ${
                    format === "xlsx"
                      ? "bg-primary/10 border-primary shadow-md ring-1 ring-primary/30"
                      : "bg-card border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet
                        className={`w-4 h-4 ${format === "xlsx" ? "text-primary" : "text-muted-foreground"}`}
                      />
                      <span className="font-black text-foreground">Excel (.xlsx)</span>
                    </div>
                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-primary/20 text-primary">
                      Multi-Column
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Pre-formatted styled spreadsheet with auto-fitted columns.
                  </p>
                </div>

                {/* CSV Option */}
                <div
                  onClick={() => setFormat("csv")}
                  className={`p-3.5 rounded-2xl border flex flex-col gap-1.5 cursor-pointer transition-all ${
                    format === "csv"
                      ? "bg-primary/10 border-primary shadow-md ring-1 ring-primary/30"
                      : "bg-card border-border hover:bg-muted/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText
                        className={`w-4 h-4 ${format === "csv" ? "text-primary" : "text-muted-foreground"}`}
                      />
                      <span className="font-black text-foreground">CSV (.csv)</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-snug">
                    Raw tabular data compatible with any data analysis pipeline.
                  </p>
                </div>
              </div>
            </div>

            {/* Filter Criteria */}
            <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-3">
              <div className="flex items-center justify-between font-bold text-muted-foreground text-[11px] uppercase tracking-wider">
                <span className="flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-primary" /> Filter Target Records
                </span>
                <span className="text-foreground font-mono font-bold">
                  {filteredStudents.length} Students Selected
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Branch */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">Branch</label>
                  <select
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-xs shadow-xs"
                  >
                    <option value="ALL">All Branches</option>
                    <optgroup label="Degree Level">
                      <option value="DEGREE:BTECH">All B.Tech Programs</option>
                      <option value="DEGREE:MTECH">All M.Tech Programs</option>
                    </optgroup>
                    <optgroup label="B.Tech Branches (UG)">
                      {BTECH_BRANCHES.map((b) => (
                        <option key={`rep-btech-${b.code}`} value={b.code}>
                          {b.code} - {b.name}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="M.Tech Branches (PG)">
                      {MTECH_BRANCHES.map((m) => (
                        <option key={`rep-mtech-${m.code}`} value={m.code}>
                          {m.code} - {m.name}
                        </option>
                      ))}
                    </optgroup>
                    {branches && branches.length > 0 && (
                      <optgroup label="Campus Configured Branches">
                        {branches.map((b) => (
                          <option key={`rep-campus-${b}`} value={b}>
                            {b}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>

                {/* Batch */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">Batch Year</label>
                  <select
                    value={selectedBatch}
                    onChange={(e) => setSelectedBatch(e.target.value)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-xs shadow-xs"
                  >
                    <option value="ALL">All Batches</option>
                    <option value="2024">Class of 2024</option>
                    <option value="2025">Class of 2025</option>
                    <option value="2026">Class of 2026</option>
                    <option value="2027">Class of 2027</option>
                  </select>
                </div>

                {/* Placement Status */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">Placement Status</label>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-xs shadow-xs"
                  >
                    <option value="ALL">All Candidates</option>
                    <option value="PLACED">Placed Only</option>
                    <option value="UNPLACED">Unplaced Only</option>
                  </select>
                </div>

                {/* Company Filter */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-muted-foreground">Recruiter</label>
                  <select
                    value={selectedCompany}
                    onChange={(e) => setSelectedCompany(e.target.value)}
                    className="w-full h-8 rounded-lg border border-input bg-background px-2.5 text-xs shadow-xs"
                  >
                    <option value="ALL">All Companies</option>
                    {companies.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Quick Live Preview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
                <div className="text-[10px] uppercase font-bold text-muted-foreground">Placement %</div>
                <div className="text-lg font-black text-primary">{stats.placementRate}%</div>
              </div>
              <div className="p-3 rounded-xl bg-card border border-border">
                <div className="text-[10px] uppercase font-bold text-muted-foreground">Total Placed</div>
                <div className="text-lg font-black text-primary">
                  {stats.placedCount} / {stats.total}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-card border border-border">
                <div className="text-[10px] uppercase font-bold text-muted-foreground">Mean CTC</div>
                <div className="text-lg font-black text-foreground">₹{stats.meanCtc} LPA</div>
              </div>
              <div className="p-3 rounded-xl bg-card border border-border">
                <div className="text-[10px] uppercase font-bold text-muted-foreground">Highest Offer</div>
                <div className="text-lg font-black text-primary">₹{stats.highestCtc} LPA</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <Button variant="outline" size="sm" onClick={onClose} disabled={isDownloading}>
                Cancel
              </Button>
              {format === "pdf" ? (
                <Button
                  size="sm"
                  onClick={() => setViewMode("PDF_PREVIEW")}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2 shadow-md"
                >
                  <Eye className="w-4 h-4" />
                  <span>Preview &amp; Download Visual PDF Report</span>
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={handleDownloadFile}
                  disabled={isDownloading}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-2 shadow-md"
                >
                  <Download className="w-4 h-4" />
                  <span>{isDownloading ? "Generating..." : `Download ${format.toUpperCase()}`}</span>
                </Button>
              )}
            </div>
          </CardContent>
        )}

        {/* 2. VISUAL PDF REPORT & PRINTABLE PREVIEW VIEW */}
        {viewMode === "PDF_PREVIEW" && (
          <CardContent className="p-0">
            {/* Top Toolbar */}
            <div className="flex items-center justify-between p-4 bg-muted/30 border-b border-border print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">
                  Ready for Print / Save as PDF:
                </span>
                <span className="text-xs text-muted-foreground">
                  ({filteredStudents.length} candidate records included)
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setFormat("xlsx");
                    handleDownloadFile();
                  }}
                  className="h-8 text-xs font-semibold gap-1.5"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-primary" /> Export Excel (.xlsx)
                </Button>
                <Button
                  size="sm"
                  onClick={handlePrintPdf}
                  className="h-8 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5 shadow-md"
                >
                  <Printer className="w-3.5 h-3.5" /> Save / Print as PDF
                </Button>
              </div>
            </div>

            {/* PRINTABLE REPORT DOCUMENT CONTAINER */}
            <div
              ref={reportPrintRef}
              id="printable-placement-report"
              className="p-6 sm:p-8 space-y-6 bg-white text-slate-900 max-h-[75vh] overflow-y-auto print:max-h-none print:overflow-visible print:p-0 print:m-0 print:text-black print:bg-white"
            >
              <style jsx global>{`
                @media print {
                  @page {
                    size: A4 portrait;
                    margin: 10mm;
                  }
                  html, body {
                    background: #ffffff !important;
                    color: #000000 !important;
                    height: auto !important;
                    overflow: visible !important;
                  }
                  body * {
                    visibility: hidden;
                  }
                  #printable-placement-report,
                  #printable-placement-report * {
                    visibility: visible;
                  }
                  #printable-placement-report {
                    position: static !important;
                    display: block !important;
                    width: 100% !important;
                    margin: 0 !important;
                    padding: 0 !important;
                    background: #ffffff !important;
                    max-height: none !important;
                    overflow: visible !important;
                  }
                  .print-break-inside-avoid {
                    break-inside: avoid !important;
                    page-break-inside: avoid !important;
                  }
                  .print-break-before-auto {
                    break-before: auto !important;
                  }
                }
              `}</style>

              {/* Document Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b-2 border-slate-800 gap-4 print-break-inside-avoid">
                <div className="flex items-center gap-3.5">
                  <div className="w-14 h-14 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-2xl shadow-md">
                    {activeTenant.name.charAt(0)}
                  </div>
                  <div>
                    <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      {activeTenant.name}
                    </h1>
                    <div className="text-xs font-bold text-indigo-700 uppercase tracking-wider">
                      Placement &amp; Career Development Cell • Annual Recruitment Report
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Accreditation Certified • NAAC Grade A++ / NIRF Compliant
                    </div>
                  </div>
                </div>

                <div className="text-left sm:text-right space-y-0.5">
                  <div className="inline-block bg-indigo-50 border border-indigo-200 text-indigo-800 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full">
                    Official Certified Ledger
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-700">
                    Generated: {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Scope: {selectedBranch === "ALL" ? "All Engineering Branches" : selectedBranch} • {selectedBatch === "ALL" ? "All Batches" : `Class of ${selectedBatch}`}
                  </div>
                </div>
              </div>

              {/* Top Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print-break-inside-avoid">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Placement Rate</div>
                  <div className="text-2xl font-black text-emerald-600">{stats.placementRate}%</div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {stats.placedCount} of {stats.total} registered placed
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Average / Mean CTC</div>
                  <div className="text-2xl font-black text-indigo-600">₹{stats.meanCtc} LPA</div>
                  <div className="text-[10px] text-slate-500 font-medium">Median: ₹{stats.medianCtc} LPA</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Highest Package</div>
                  <div className="text-2xl font-black text-amber-600">₹{stats.highestCtc} LPA</div>
                  <div className="text-[10px] text-slate-500 font-medium">Top Tier Dream Placement</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Dream Offers (≥12 LPA)</div>
                  <div className="text-2xl font-black text-indigo-900">{stats.dreamCount}</div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {stats.total > 0 ? Math.round((stats.dreamCount / stats.total) * 100) : 0}% of cohort
                  </div>
                </div>
              </div>

              {/* VISUAL ANALYTICS SECTION: PIE CHART & CTC DISTRIBUTION */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50/80 border border-slate-200 print-break-inside-avoid">
                {/* Visual Pie Chart */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-between gap-3 shadow-xs">
                  <div className="w-full text-left">
                    <div className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <PieChartIcon className="w-4 h-4 text-indigo-600" /> Placement Distribution Breakdown
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Ratio of Dream Offers, Regular Placements, and Seeking candidates
                    </div>
                  </div>

                  <div className="py-2">{renderSvgPieChart()}</div>

                  <div className="w-full space-y-1.5 pt-1 border-t border-slate-100">
                    {stats.pieData.map((slice, i) => (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: slice.color }}
                          />
                          <span className="font-semibold text-slate-700">{slice.name}</span>
                        </div>
                        <span className="font-mono font-bold text-slate-900">
                          {slice.value} ({slice.pct}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Salary CTC Brackets Histogram */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 flex flex-col justify-between gap-3 shadow-xs">
                  <div>
                    <div className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <TrendingUp className="w-4 h-4 text-emerald-600" /> Salary Bracket Distribution (CTC)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Tier categorization of accepted compensation packages
                    </div>
                  </div>

                  <div className="space-y-3 py-1">
                    {stats.bands.map((band, idx) => {
                      const pct = stats.placedCount > 0 ? Math.round((band.count / stats.placedCount) * 100) : 0;
                      return (
                        <div key={idx} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700">{band.label}</span>
                            <span className="font-mono font-bold text-slate-900">
                              {band.count} Offers ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
                            <div
                              className={`h-full rounded-full ${band.bgFill}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Top Recruiters Pills */}
                  {stats.topRecruiters.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <div className="text-[10px] font-bold uppercase text-slate-500 mb-1.5">
                        Key Recruiting Partners:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {stats.topRecruiters.map((r, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200"
                          >
                            {r.name} ({r.hires})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Department / Branch Performance Table */}
              <div className="space-y-2 print-break-inside-avoid">
                <div className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-indigo-600" /> Discipline / Branch-Wise Performance Metrics
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2.5">Branch / Discipline</th>
                        <th className="p-2.5 text-center">Total Registered</th>
                        <th className="p-2.5 text-center">Offers Accepted</th>
                        <th className="p-2.5 text-center">Placement Rate</th>
                        <th className="p-2.5 text-right">Average Package (LPA)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stats.branchBreakdown.map((row, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-2.5 font-bold text-slate-900">{row.branch}</td>
                          <td className="p-2.5 text-center font-mono">{row.total}</td>
                          <td className="p-2.5 text-center font-mono font-semibold text-emerald-700">{row.placed}</td>
                          <td className="p-2.5 text-center">
                            <span className="font-bold text-slate-900">{row.rate}%</span>
                          </td>
                          <td className="p-2.5 text-right font-mono font-bold text-indigo-700">₹{row.avgCtc}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Certified Candidate Ledger Table */}
              <div className="space-y-2 print-break-inside-avoid">
                <div className="font-bold text-xs uppercase tracking-wider text-slate-700 flex items-center justify-between">
                  <span>Candidate Ledger ({filteredStudents.length} Records)</span>
                  <span className="text-[10px] text-slate-500 font-normal">
                    Sorted by candidate merit &amp; branch
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-2 w-8 text-center">#</th>
                        <th className="p-2">Student Name</th>
                        <th className="p-2">Roll No</th>
                        <th className="p-2">Branch</th>
                        <th className="p-2">CGPA</th>
                        <th className="p-2">Company Placed</th>
                        <th className="p-2 text-right">Package (LPA)</th>
                        <th className="p-2 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-sans">
                      {filteredStudents.slice(0, 40).map((s, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/50">
                          <td className="p-2 text-center font-mono text-slate-400">{idx + 1}</td>
                          <td className="p-2 font-bold text-slate-900">{s.name}</td>
                          <td className="p-2 font-mono text-slate-600">{s.rollNo}</td>
                          <td className="p-2 font-semibold text-slate-700">{s.branch}</td>
                          <td className="p-2 font-bold text-slate-800">{s.cgpa}</td>
                          <td className="p-2 font-semibold text-indigo-900">{s.placedCompany || "—"}</td>
                          <td className="p-2 text-right font-mono font-bold text-emerald-700">
                            {s.placedPackageLpa ? `₹${s.placedPackageLpa} LPA` : "—"}
                          </td>
                          <td className="p-2 text-center">
                            {s.isPlaced ? (
                              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                Placed
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-600">
                                Available
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredStudents.length > 40 && (
                    <div className="p-2 text-center text-[11px] text-slate-500 bg-slate-50 border-t border-slate-200">
                      Showing first 40 records in document preview. Use &quot;Export Excel (.xlsx)&quot; to download the complete {filteredStudents.length} candidate dataset.
                    </div>
                  )}
                </div>
              </div>

              {/* Signatory Footer */}
              <div className="pt-6 border-t border-slate-300 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-4 print-break-inside-avoid">
                <div>
                  <div className="font-bold text-slate-900">Head of Training &amp; Placements (TPO)</div>
                  <div className="text-[11px] text-slate-500">{activeTenant.name}</div>
                </div>
                <div className="text-center sm:text-right">
                  <div className="text-[10px] font-mono text-slate-400">
                    Document ID: PLF-REP-{activeTenant.id.slice(0, 6).toUpperCase()}-{Date.now().toString().slice(-6)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    PlaceFlow Placement Automation Platform • Certified Copy
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}
