"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Building2,
  PlusCircle,
  Sparkles,
  CheckCircle2,
  Trash2,
  FileSpreadsheet,
  Download,
  Upload,
  AlertTriangle,
  X,
  Loader2,
  Search,
  Edit3,
  Image as ImageIcon,
  Globe,
  GraduationCap,
} from "lucide-react";
import Link from "next/link";
import {
  downloadCollegesExcelTemplate,
  parseCollegesExcelFile,
  ParsedCollegeInput,
} from "@/lib/excel";
import { TenantLogo } from "@/components/tenant-logo";
import { EmptyState } from "@/components/ui/empty-state";

export default function SuperAdminTenantsPage() {
  const { tenants, addTenant, bulkAddTenants, updateTenantSettings, deleteTenant, setCurrentTenantId } = useAppState();

  // Single tenant onboarding modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [primaryColor, setPrimaryColor] = useState("#4f46e5");
  const [domainsText, setDomainsText] = useState("");
  const [isSubmittingSingle, setIsSubmittingSingle] = useState(false);

  // Edit tenant modal state
  const [editingTenant, setEditingTenant] = useState<any | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Bulk Excel upload modal state
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [parsedColleges, setParsedColleges] = useState<ParsedCollegeInput[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [isSubmittingBulk, setIsSubmittingBulk] = useState(false);

  // Delete confirmation modal state
  const [tenantToDelete, setTenantToDelete] = useState<{ id: string; name: string; subdomain: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Search filter
  const [searchTerm, setSearchTerm] = useState("");

  // Feedback banner state
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 6000);
  };

  // Upload logo helper
  const handleLogoUpload = async (file: File, isEditMode: boolean = false) => {
    setIsUploadingLogo(true);

    // Instant local preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        const previewUrl = e.target.result as string;
        if (isEditMode && editingTenant) {
          setEditingTenant((prev: any) => ({ ...prev, logoUrl: previewUrl }));
        } else {
          setLogoUrl(previewUrl);
        }
      }
    };
    reader.readAsDataURL(file);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "college_logos");

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.url) {
        if (isEditMode && editingTenant) {
          setEditingTenant((prev: any) => ({ ...prev, logoUrl: data.url }));
          await updateTenantSettings(editingTenant.id, { logoUrl: data.url });
        } else {
          setLogoUrl(data.url);
        }
        showFeedback("success", "Logo uploaded successfully!");
      } else {
        showFeedback("error", data.error || "Failed to upload logo image.");
      }
    } catch (err: any) {
      showFeedback("error", err.message || "Failed to upload logo.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  // Handle single college creation
  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !subdomain) return;

    setIsSubmittingSingle(true);
    const result = await addTenant({
      name,
      subdomain: subdomain.toLowerCase().trim(),
      logoUrl: logoUrl.trim() || undefined,
      primaryColor,
      accentColor: "#06b6d4",
      allowedDomains: domainsText.split(",").map((d) => d.trim()).filter(Boolean),
      branches: ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"],
      maxOffersAllowed: 2,
    });
    setIsSubmittingSingle(false);

    if (result.success) {
      showFeedback("success", `College "${name}" successfully onboarded!`);
      setIsModalOpen(false);
      setName("");
      setSubdomain("");
      setLogoUrl("");
      setDomainsText("");
    } else {
      showFeedback("error", result.error || "Failed to onboard college.");
    }
  };

  // Handle edit college update
  const handleSaveEditedTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant) return;

    setIsSavingEdit(true);
    try {
      const allowedDomains = typeof editingTenant.domainsText === "string"
        ? editingTenant.domainsText.split(",").map((d: string) => d.trim()).filter(Boolean)
        : editingTenant.allowedDomains;

      await updateTenantSettings(editingTenant.id, {
        name: editingTenant.name,
        logoUrl: editingTenant.logoUrl || null,
        primaryColor: editingTenant.primaryColor,
        allowedDomains,
        maxOffersAllowed: parseInt(editingTenant.maxOffersAllowed) || 2,
      });

      showFeedback("success", `College "${editingTenant.name}" settings updated!`);
      setEditingTenant(null);
    } catch (err: any) {
      showFeedback("error", err.message || "Failed to update college settings.");
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Handle file upload for bulk colleges
  const handleExcelFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingExcel(true);
    setUploadedFileName(file.name);
    try {
      const parsed = await parseCollegesExcelFile(file);
      if (parsed.length === 0) {
        showFeedback("error", "No valid college records found in spreadsheet. Ensure columns like Name and Subdomain exist.");
        setParsedColleges([]);
      } else {
        setParsedColleges(parsed);
      }
    } catch (err: any) {
      console.error("Excel parse error:", err);
      showFeedback("error", "Could not parse Excel file. Please use the provided template.");
    } finally {
      setIsParsingExcel(false);
    }
  };

  // Handle submit bulk colleges
  const handleBulkUploadSubmit = async () => {
    if (parsedColleges.length === 0) return;

    setIsSubmittingBulk(true);
    const result = await bulkAddTenants(parsedColleges);
    setIsSubmittingBulk(false);

    if (result.success) {
      showFeedback("success", `Successfully imported ${result.count || parsedColleges.length} college workspace(s)!`);
      setIsBulkModalOpen(false);
      setParsedColleges([]);
      setUploadedFileName(null);
    } else {
      showFeedback("error", result.error || "Failed to bulk import colleges.");
    }
  };

  // Handle delete college
  const handleConfirmDelete = async () => {
    if (!tenantToDelete) return;

    setIsDeleting(true);
    const result = await deleteTenant(tenantToDelete.id);
    setIsDeleting(false);

    if (result.success) {
      showFeedback("success", result.message || `College "${tenantToDelete.name}" permanently deleted.`);
      setTenantToDelete(null);
    } else {
      showFeedback("error", result.error || "Failed to delete college.");
    }
  };

  const filteredTenants = tenants.filter(
    (t) =>
      t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.subdomain.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">University Workspaces (Colleges)</h1>
          <p className="text-sm text-muted-foreground">
            Manage all onboarded universities, isolated tenant databases, custom domains, and bulk imports.
          </p>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setIsBulkModalOpen(true)}
            className="gap-2 shadow-xs border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" /> Bulk Upload Colleges (.xlsx)
          </Button>

          <Button onClick={() => setIsModalOpen(true)} className="gap-2 shadow-xs">
            <PlusCircle className="w-4 h-4" /> Onboard College
          </Button>
        </div>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs animate-in fade-in ${
            feedback.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
              : "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="p-1 hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* BULK UPLOAD EXCEL MODAL */}
      {isBulkModalOpen && (
        <Card className="border-emerald-500/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-emerald-500/5 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <CardTitle className="text-lg">Bulk Upload Colleges via Excel (.xlsx, .csv)</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsBulkModalOpen(false);
                  setParsedColleges([]);
                  setUploadedFileName(null);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <CardDescription className="text-xs">
              Upload multiple colleges simultaneously. Download our official pre-formatted spreadsheet template.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-muted/40 border border-border">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-foreground">Need the Excel Template?</div>
                <div className="text-[11px] text-muted-foreground">
                  Includes required columns: Name, Subdomain, AllowedDomains, PrimaryColor, Branches, MaxOffersAllowed.
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href="/api/templates/download?type=colleges&format=xlsx"
                  download="PlaceFlow_Colleges_Bulk_Template.xlsx"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-2xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-primary" /> Download Template (.xlsx)
                </a>
                <a
                  href="/api/templates/download?type=colleges&format=csv"
                  download="PlaceFlow_Colleges_Bulk_Template.csv"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-input bg-background hover:bg-muted text-muted-foreground hover:text-foreground shadow-2xs transition-colors"
                >
                  Download CSV (.csv)
                </a>
              </div>
            </div>

            {/* Dropzone */}
            <div className="relative border-2 border-dashed border-border hover:border-emerald-500/50 rounded-xl p-6 text-center transition-all bg-muted/20">
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleExcelFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={isParsingExcel || isSubmittingBulk}
              />
              <div className="flex flex-col items-center justify-center gap-2">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600">
                  {isParsingExcel ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-semibold text-foreground">
                    {uploadedFileName ? uploadedFileName : "Click or drag & drop Excel workbook"}
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Supports Microsoft Excel (.xlsx, .xls) and CSV spreadsheets
                  </p>
                </div>
              </div>
            </div>

            {/* Parsed Preview Table */}
            {parsedColleges.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                      {parsedColleges.length} College(s) Found Ready for Import
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground"
                    onClick={() => {
                      setParsedColleges([]);
                      setUploadedFileName(null);
                    }}
                  >
                    Clear File
                  </Button>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-lg border border-border">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/80 text-muted-foreground font-semibold border-b border-border sticky top-0">
                      <tr>
                        <th className="p-2.5">College Name</th>
                        <th className="p-2.5">Subdomain</th>
                        <th className="p-2.5">Allowed Domains</th>
                        <th className="p-2.5">Branches</th>
                        <th className="p-2.5">Color</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {parsedColleges.map((col, idx) => (
                        <tr key={idx} className="hover:bg-muted/30">
                          <td className="p-2.5 font-medium text-foreground">{col.name}</td>
                          <td className="p-2.5 font-mono text-[11px] text-primary">{col.subdomain}.placeflow.in</td>
                          <td className="p-2.5 text-[11px] text-muted-foreground">
                            {col.allowedDomains.join(", ") || "Any"}
                          </td>
                          <td className="p-2.5 text-[11px] text-muted-foreground">
                            {col.branches.join(", ")}
                          </td>
                          <td className="p-2.5">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-3.5 h-3.5 rounded-full inline-block border border-border"
                                style={{ backgroundColor: col.primaryColor || "#4f46e5" }}
                              />
                              <span className="text-[11px] font-mono text-muted-foreground">
                                {col.primaryColor}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsBulkModalOpen(false);
                  setParsedColleges([]);
                  setUploadedFileName(null);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleBulkUploadSubmit}
                disabled={parsedColleges.length === 0 || isSubmittingBulk}
                className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isSubmittingBulk ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Onboarding Colleges...
                  </>
                ) : (
                  <>Import {parsedColleges.length} Colleges to PostgreSQL</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* SINGLE ONBOARD MODAL */}
      {isModalOpen && (
        <Card className="border-primary/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Onboard Single University Tenant</CardTitle>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <CardDescription className="text-xs">
              Provisions a dedicated isolated workspace with custom logo, university branding, and domain security.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="name">University Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g. Indian Institute of Technology Madras"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="subdomain">Subdomain Prefix *</Label>
                  <div className="flex items-center">
                    <Input
                      id="subdomain"
                      placeholder="iitm"
                      value={subdomain}
                      onChange={(e) => setSubdomain(e.target.value)}
                      required
                      className="font-mono text-xs"
                    />
                    <span className="text-xs text-muted-foreground ml-2 font-mono">.placeflow.in</span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="domains">Allowed Email Domains (Comma separated)</Label>
                  <Input
                    id="domains"
                    placeholder="iitm.ac.in, smail.iitm.ac.in"
                    value={domainsText}
                    onChange={(e) => setDomainsText(e.target.value)}
                  />
                </div>

                {/* College Logo Upload Section */}
                <div className="space-y-2 sm:col-span-2 p-4 rounded-xl bg-muted/30 border border-border">
                  <Label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <ImageIcon className="w-4 h-4 text-primary" />
                    University Official Logo Image
                  </Label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    {/* Logo Preview Avatar */}
                    <div
                      className="w-16 h-16 rounded-2xl border-2 border-border/80 flex items-center justify-center overflow-hidden bg-background shrink-0 shadow-xs relative group"
                      style={{ borderColor: primaryColor }}
                    >
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Logo Preview"
                          className="w-full h-full object-contain p-1"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center font-bold text-lg text-white"
                          style={{ backgroundColor: primaryColor }}
                        >
                          {name ? name.charAt(0).toUpperCase() : <Building2 className="w-6 h-6 text-white" />}
                        </div>
                      )}
                    </div>

                    {/* Upload button & Direct URL input */}
                    <div className="flex-1 w-full space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 shadow-2xs transition-all">
                          {isUploadingLogo ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading Logo...
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" /> Select Logo File (.png, .jpg, .svg, .webp)
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/png, image/jpeg, image/webp, image/svg+xml"
                            className="hidden"
                            disabled={isUploadingLogo}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleLogoUpload(file, false);
                            }}
                          />
                        </label>
                        {logoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setLogoUrl("")}
                            className="text-xs text-muted-foreground hover:text-red-500 h-8 px-2"
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                      <Input
                        placeholder="Or enter public image URL directly (e.g. https://.../logo.png)"
                        value={logoUrl}
                        onChange={(e) => setLogoUrl(e.target.value)}
                        className="text-xs font-mono h-8"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Primary Theme Color</Label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="w-9 h-9 rounded-lg cursor-pointer border border-border"
                    />
                    <Input
                      value={primaryColor}
                      onChange={(e) => setPrimaryColor(e.target.value)}
                      className="font-mono text-xs uppercase w-32"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmittingSingle || isUploadingLogo} className="gap-2">
                  {isSubmittingSingle && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create University Tenant
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* EDIT COLLEGE MODAL */}
      {editingTenant && (
        <Card className="border-indigo-500/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-indigo-500/5 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-indigo-600" />
                <CardTitle className="text-lg">Edit College Settings & Logo ({editingTenant.name})</CardTitle>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setEditingTenant(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <CardDescription className="text-xs">
              Update branding, official logo, placement quotas, and allowed student email domains.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleSaveEditedTenant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="editName">University Name *</Label>
                  <Input
                    id="editName"
                    value={editingTenant.name}
                    onChange={(e) => setEditingTenant({ ...editingTenant, name: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editSubdomain">Subdomain Prefix</Label>
                  <Input
                    id="editSubdomain"
                    value={editingTenant.subdomain}
                    disabled
                    className="font-mono text-xs bg-muted"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="editMaxOffers">Max Offers Allowed</Label>
                  <Input
                    id="editMaxOffers"
                    type="number"
                    min="1"
                    max="5"
                    value={editingTenant.maxOffersAllowed}
                    onChange={(e) => setEditingTenant({ ...editingTenant, maxOffersAllowed: e.target.value })}
                  />
                </div>

                {/* Edit Logo Section */}
                <div className="space-y-2 sm:col-span-2 p-4 rounded-xl bg-muted/30 border border-border">
                  <Label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <ImageIcon className="w-4 h-4 text-indigo-600" />
                    University Official Logo Image
                  </Label>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-2xl border-2 border-border/80 flex items-center justify-center overflow-hidden bg-background shrink-0 shadow-xs relative group"
                      style={{ borderColor: editingTenant.primaryColor || "#4f46e5" }}
                    >
                      {editingTenant.logoUrl ? (
                        <img
                          src={editingTenant.logoUrl}
                          alt="Logo Preview"
                          className="w-full h-full object-contain p-1"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div
                          className="w-full h-full flex items-center justify-center font-bold text-lg text-white"
                          style={{ backgroundColor: editingTenant.primaryColor || "#4f46e5" }}
                        >
                          {editingTenant.name ? editingTenant.name.charAt(0).toUpperCase() : "U"}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 w-full space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-all">
                          {isUploadingLogo ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading Logo...
                            </>
                          ) : (
                            <>
                              <Upload className="w-3.5 h-3.5" /> Upload New Logo Image
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/png, image/jpeg, image/webp, image/svg+xml"
                            className="hidden"
                            disabled={isUploadingLogo}
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleLogoUpload(file, true);
                            }}
                          />
                        </label>
                        {editingTenant.logoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingTenant({ ...editingTenant, logoUrl: "" })}
                            className="text-xs text-muted-foreground hover:text-red-500 h-8 px-2"
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                      <Input
                        placeholder="Image URL (e.g. /uploads/... or https://...)"
                        value={editingTenant.logoUrl || ""}
                        onChange={(e) => setEditingTenant({ ...editingTenant, logoUrl: e.target.value })}
                        className="text-xs font-mono h-8"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="editDomains">Allowed Email Domains (Comma separated)</Label>
                  <Input
                    id="editDomains"
                    value={
                      typeof editingTenant.domainsText === "string"
                        ? editingTenant.domainsText
                        : Array.isArray(editingTenant.allowedDomains)
                        ? editingTenant.allowedDomains.join(", ")
                        : ""
                    }
                    onChange={(e) =>
                      setEditingTenant({
                        ...editingTenant,
                        domainsText: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label>Primary Theme Color</Label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={editingTenant.primaryColor || "#4f46e5"}
                      onChange={(e) => setEditingTenant({ ...editingTenant, primaryColor: e.target.value })}
                      className="w-9 h-9 rounded-lg cursor-pointer border border-border"
                    />
                    <Input
                      value={editingTenant.primaryColor || "#4f46e5"}
                      onChange={(e) => setEditingTenant({ ...editingTenant, primaryColor: e.target.value })}
                      className="font-mono text-xs uppercase w-32"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setEditingTenant(null)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSavingEdit || isUploadingLogo} className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white">
                  {isSavingEdit && <Loader2 className="w-4 h-4 animate-spin" />}
                  Save Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {tenantToDelete && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
          <Card className="w-full max-w-md border-red-500/40 shadow-2xl animate-in zoom-in-95">
            <CardHeader className="bg-red-500/10 border-b border-border">
              <div className="flex items-center gap-2.5 text-red-600">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <CardTitle className="text-base">Permanently Delete College?</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6 space-y-4 text-xs">
              <p className="text-muted-foreground leading-relaxed">
                Are you sure you want to permanently delete{" "}
                <strong className="text-foreground">{tenantToDelete.name}</strong> (
                <span className="font-mono text-primary">{tenantToDelete.subdomain}.placeflow.in</span>)?
              </p>

              <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20 text-red-700 dark:text-red-400 space-y-1 text-[11px]">
                <div className="font-semibold">⚠️ Irreversible Cascade Deletion:</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>All student accounts and student profiles belonging to this college</li>
                  <li>All placement drives, rounds, and eligibility criteria</li>
                  <li>All student applications, offer letters, and notification logs</li>
                </ul>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setTenantToDelete(null)}
                  disabled={isDeleting}
                >
                  Cancel
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className="gap-2"
                >
                  {isDeleting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting from Database...
                    </>
                  ) : (
                    <>
                      <Trash2 className="w-3.5 h-3.5" /> Confirm Permanent Delete
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filter / Search Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search college by name or subdomain..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
        <div className="text-xs text-muted-foreground font-medium">
          Showing {filteredTenants.length} of {tenants.length} college workspace(s)
        </div>
      </div>

      {/* Tenants Grid */}
      {filteredTenants.length === 0 ? (
        <div className="py-12">
          <EmptyState
            icon={Building2}
            title="No College Workspaces Found"
            description={
              searchTerm
                ? "No colleges match your search query. Try clearing the filter."
                : "No university tenants have been provisioned yet. Onboard your first institution or bulk upload via Excel to initialize workspaces."
            }
            action={
              <Button size="sm" onClick={() => setIsModalOpen(true)} className="rounded-xl text-xs gap-1.5 shadow-md">
                <PlusCircle className="w-4 h-4" /> Onboard First College
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTenants.map((tenant) => (
            <Card
              key={tenant.id}
              className="shadow-xs hover:border-primary/40 hover:shadow-md transition-all flex flex-col justify-between group bg-card border-border/80"
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <TenantLogo
                      name={tenant.name}
                      logoUrl={tenant.logoUrl}
                      primaryColor={tenant.primaryColor}
                      size="lg"
                    />
                    <div>
                      <CardTitle className="text-base font-bold leading-tight line-clamp-1">{tenant.name}</CardTitle>
                      <div className="text-xs font-mono text-muted-foreground mt-0.5">
                        {tenant.subdomain}.placeflow.in
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 shrink-0">
                    <CheckCircle2 className="w-3 h-3" /> Active
                  </span>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-2 text-xs p-3 rounded-xl bg-muted/40 border border-border">
                  <div>
                    <div className="text-muted-foreground">Students</div>
                    <div className="font-bold text-sm text-foreground">{tenant.totalStudents ?? 0}</div>
                  </div>
                  <div>
                    <div className="text-muted-foreground">Active Drives</div>
                    <div className="font-bold text-sm text-foreground">{tenant.activeDrives ?? 0}</div>
                  </div>
                  <div className="col-span-2 pt-1 border-t border-border/60">
                    <div className="text-muted-foreground">Allowed Domains</div>
                    <div className="font-mono text-[11px] truncate text-foreground">
                      {tenant.allowedDomains && tenant.allowedDomains.length > 0
                        ? tenant.allowedDomains.join(", ")
                        : "Any Domain Allowed"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <Link
                    href="/admin"
                    onClick={() => setCurrentTenantId(tenant.id)}
                    className="flex-1 min-w-[120px]"
                  >
                    <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 font-semibold">
                      <Building2 className="w-3.5 h-3.5 text-primary" /> Admin View
                    </Button>
                  </Link>

                  <Link
                    href="/student"
                    onClick={() => setCurrentTenantId(tenant.id)}
                    className="flex-1 min-w-[120px]"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs gap-1.5 font-semibold border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                    >
                      <GraduationCap className="w-3.5 h-3.5 text-emerald-500" /> Student View
                    </Button>
                  </Link>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setEditingTenant({
                        id: tenant.id,
                        name: tenant.name,
                        subdomain: tenant.subdomain,
                        logoUrl: tenant.logoUrl || "",
                        primaryColor: tenant.primaryColor || "#4f46e5",
                        allowedDomains: tenant.allowedDomains || [],
                        domainsText: Array.isArray(tenant.allowedDomains) ? tenant.allowedDomains.join(", ") : "",
                        maxOffersAllowed: (tenant.maxOffersAllowed || 2).toString(),
                      })
                    }
                    title={`Edit ${tenant.name}`}
                    className="px-2.5 text-muted-foreground hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 hover:border-indigo-300 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setTenantToDelete({
                        id: tenant.id,
                        name: tenant.name,
                        subdomain: tenant.subdomain,
                      })
                    }
                    title={`Delete ${tenant.name}`}
                    className="px-2.5 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 hover:border-red-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
