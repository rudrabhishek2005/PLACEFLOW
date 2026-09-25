"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Download, FileSpreadsheet, FileText, X, Filter } from "lucide-react";
import { TenantData } from "@/lib/mock-data";

interface PlacementReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  isSuperAdmin?: boolean;
  tenants?: TenantData[];
  currentTenantId?: string;
  branches?: string[];
  companies?: string[];
  userRole?: "COLLEGE_ADMIN" | "SUPER_ADMIN";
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
  const [selectedCampus, setSelectedCampus] = useState(
    isSuperAdmin ? "ALL" : currentTenantId || ""
  );
  const [format, setFormat] = useState<"xlsx" | "csv">("xlsx");
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [selectedBatch, setSelectedBatch] = useState("ALL");
  const [selectedCompany, setSelectedCompany] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [isDownloading, setIsDownloading] = useState(false);

  if (!isOpen) return null;

  const handleDownload = () => {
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

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <Card className="w-full max-w-lg shadow-2xl border-primary/30">
        <CardHeader className="bg-primary/5 border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <CardTitle className="text-base font-bold text-foreground">
                  Download Placement Report
                </CardTitle>
                <CardDescription className="text-xs">
                  {isSuperAdmin
                    ? "Generate multi-campus or college-specific placement audit sheets."
                    : "Export certified student placement data, salary CTCs, and offer letter links."}
                </CardDescription>
              </div>
            </div>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground p-1 rounded-md"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-4 text-xs">
          {/* Super Admin Campus Selector */}
          {isSuperAdmin && (
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Campus / College Scope</label>
              <select
                value={selectedCampus}
                onChange={(e) => setSelectedCampus(e.target.value)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs focus:ring-1 focus:ring-primary font-medium"
              >
                <option value="ALL">🌐 All Campuses Combined</option>
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.subdomain}.placeflow.in)
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Format Selector */}
          <div className="space-y-1.5">
            <label className="font-semibold text-foreground">Export Format</label>
            <div className="grid grid-cols-2 gap-3">
              <div
                onClick={() => setFormat("xlsx")}
                className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                  format === "xlsx"
                    ? "bg-primary/10 border-primary shadow-xs"
                    : "bg-card border-border hover:bg-muted/40"
                }`}
              >
                <FileSpreadsheet
                  className={`w-5 h-5 ${format === "xlsx" ? "text-primary" : "text-muted-foreground"}`}
                />
                <div>
                  <div className="font-bold text-foreground">Excel Workbook (.xlsx)</div>
                  <div className="text-[11px] text-muted-foreground">Pre-formatted with styled columns</div>
                </div>
              </div>

              <div
                onClick={() => setFormat("csv")}
                className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                  format === "csv"
                    ? "bg-primary/10 border-primary shadow-xs"
                    : "bg-card border-border hover:bg-muted/40"
                }`}
              >
                <FileText
                  className={`w-5 h-5 ${format === "csv" ? "text-primary" : "text-muted-foreground"}`}
                />
                <div>
                  <div className="font-bold text-foreground">CSV Document (.csv)</div>
                  <div className="text-[11px] text-muted-foreground">Universal data import/export</div>
                </div>
              </div>
            </div>
          </div>

          {/* Pre-download Filters Grid */}
          <div className="space-y-2 pt-1 border-t border-border">
            <div className="flex items-center gap-1.5 font-semibold text-muted-foreground text-[11px] uppercase tracking-wider">
              <Filter className="w-3.5 h-3.5" /> Filter Report Records
            </div>

            <div className="grid grid-cols-2 gap-3">
              {/* Branch Filter */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Branch</label>
                <select
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs"
                >
                  <option value="ALL">All Branches</option>
                  {branches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              {/* Batch Filter */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Batch Year</label>
                <select
                  value={selectedBatch}
                  onChange={(e) => setSelectedBatch(e.target.value)}
                  className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs"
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
                <label className="text-[11px] font-medium text-muted-foreground">Placement Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs"
                >
                  <option value="ALL">All Students (Placed &amp; Unplaced)</option>
                  <option value="PLACED">Placed Candidates Only</option>
                  <option value="UNPLACED">Unplaced Candidates Only</option>
                </select>
              </div>

              {/* Company Filter */}
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-muted-foreground">Company</label>
                <select
                  value={selectedCompany}
                  onChange={(e) => setSelectedCompany(e.target.value)}
                  className="w-full h-8 rounded-md border border-input bg-background px-2.5 text-xs shadow-xs"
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

          {/* Included Columns Notice */}
          <div className="p-3 rounded-lg bg-muted/40 border border-border text-[11px] text-muted-foreground space-y-1">
            <span className="font-bold text-foreground">Included Report Columns:</span>
            <p>
              Student Name, Roll No, Email, Branch, CGPA, Company, Role, Package (LPA), Offer Letter Link, Placement Status
              {isSuperAdmin && !selectedCampus ? ", Campus" : ""}.
            </p>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isDownloading}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleDownload}
              disabled={isDownloading}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloading ? "Generating Report..." : `Download ${format.toUpperCase()}`}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
