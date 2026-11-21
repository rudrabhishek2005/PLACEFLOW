"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Settings,
  Building2,
  Palette,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Trash2,
  Save,
  Globe,
  Upload,
  Loader2,
  Image as ImageIcon,
  AlertTriangle,
  Radio,
  MessageSquare,
  Send,
  Sun,
  Moon,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { BTECH_BRANCHES, MTECH_BRANCHES } from "@/lib/branches";

export default function CollegeSettingsPage() {
  const { activeTenant, updateTenantSettings } = useAppState();

  const [name, setName] = useState(activeTenant.name);
  const [logoUrl, setLogoUrl] = useState(activeTenant.logoUrl || "");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [primaryColor, setPrimaryColor] = useState(activeTenant.primaryColor || "#4f46e5");
  const [maxOffersAllowed, setMaxOffersAllowed] = useState(activeTenant.maxOffersAllowed.toString());
  const [domains, setDomains] = useState<string[]>(activeTenant.allowedDomains || []);
  const [newDomain, setNewDomain] = useState("");
  const [branches, setBranches] = useState<string[]>(activeTenant.branches || []);
  const [newBranch, setNewBranch] = useState("");
  const [isSaved, setIsSaved] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showFeedback = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 5000);
  };

  const handleLogoUpload = async (file: File) => {
    setIsUploadingLogo(true);

    // Instant local preview
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        setLogoUrl(e.target.result as string);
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
        setLogoUrl(data.url);
        // Persist directly to tenant settings in DB
        await updateTenantSettings(activeTenant.id, { logoUrl: data.url });
        showFeedback("success", "College logo uploaded and saved successfully!");
      } else {
        showFeedback("error", data.error || "Failed to upload logo image.");
      }
    } catch (err: any) {
      showFeedback("error", err.message || "Failed to upload logo.");
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleAddDomain = () => {
    if (!newDomain.trim()) return;
    const clean = newDomain.trim().replace(/^@/, "");
    if (!domains.includes(clean)) {
      setDomains([...domains, clean]);
      setNewDomain("");
    }
  };

  const handleRemoveDomain = (dom: string) => {
    setDomains(domains.filter((d) => d !== dom));
  };

  const handleAddBranch = () => {
    if (!newBranch.trim()) return;
    const clean = newBranch.trim().toUpperCase();
    if (!branches.includes(clean)) {
      setBranches([...branches, clean]);
      setNewBranch("");
    }
  };

  const handleRemoveBranch = (br: string) => {
    setBranches(branches.filter((b) => b !== br));
  };

  const handleAddAllBTech = () => {
    const codes = BTECH_BRANCHES.map((b) => b.code);
    const combined = Array.from(new Set([...branches, ...codes]));
    setBranches(combined);
  };

  const handleAddAllMTech = () => {
    const codes = MTECH_BRANCHES.map((b) => b.code);
    const combined = Array.from(new Set([...branches, ...codes]));
    setBranches(combined);
  };

  const handleAddAllEngineering = () => {
    const codes = [...BTECH_BRANCHES.map((b) => b.code), ...MTECH_BRANCHES.map((b) => b.code)];
    const combined = Array.from(new Set([...branches, ...codes]));
    setBranches(combined);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateTenantSettings(activeTenant.id, {
      name,
      logoUrl: logoUrl.trim() || null,
      primaryColor,
      maxOffersAllowed: parseInt(maxOffersAllowed) || 2,
      allowedDomains: domains,
      branches,
    });
    setIsSaved(true);
    showFeedback("success", "College branding & workspace settings updated in PostgreSQL!");
    setTimeout(() => setIsSaved(false), 3000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">College Workspace Settings</h1>
          <p className="text-sm text-muted-foreground">
            Configure university logo, branding, email domain verification rules, eligible academic branches, and instant broadcast channels.
          </p>
        </div>
      </div>

      {/* Global Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs animate-in fade-in ${feedback.type === "success"
              ? "bg-primary/10 border-primary/20 text-primary font-mono"
              : "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300"
            }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
        </div>
      )}

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Brand & Identity */}
        <Card className="shadow-xs border-border/80">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">College Identity & Branding</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Official university name, logo crest, and primary theme color applied across student and officer portals.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="collegeName">College / University Name</Label>
                <Input
                  id="collegeName"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="subdomain">Subdomain</Label>
                <div className="flex items-center">
                  <Input
                    id="subdomain"
                    value={activeTenant.subdomain}
                    disabled
                    className="font-mono text-xs bg-muted"
                  />
                  <span className="text-xs text-muted-foreground ml-2 font-mono">.placeflow.in</span>
                </div>
              </div>
            </div>

            {/* University Logo Upload Card */}
            <div className="p-4 rounded-xl bg-muted/30 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <ImageIcon className="w-4 h-4 text-primary" />
                  Official University Logo / Crest
                </Label>
                <span className="text-[11px] text-muted-foreground">Appears on header, student dashboard & reports</span>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {/* Logo Preview */}
                <div
                  className="w-18 h-18 rounded-2xl border-2 border-border/80 flex items-center justify-center overflow-hidden bg-background shrink-0 shadow-xs relative"
                  style={{ borderColor: primaryColor }}
                >
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt="College Logo"
                      className="w-full h-full object-contain p-1.5"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <div
                      className="w-full h-full flex items-center justify-center text-white font-bold text-xl"
                      style={{ backgroundColor: primaryColor }}
                    >
                      {name ? name.charAt(0).toUpperCase() : <Building2 className="w-8 h-8 text-white" />}
                    </div>
                  )}
                </div>

                {/* Upload Action */}
                <div className="flex-1 w-full space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary text-primary-foreground hover:opacity-90 shadow-2xs transition-all">
                      {isUploadingLogo ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading Logo...
                        </>
                      ) : (
                        <>
                          <Upload className="w-3.5 h-3.5" /> Upload Logo File (.png, .jpg, .svg, .webp)
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/png, image/jpeg, image/webp, image/svg+xml"
                        className="hidden"
                        disabled={isUploadingLogo}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleLogoUpload(file);
                        }}
                      />
                    </label>

                    {logoUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setLogoUrl("")}
                        className="text-xs text-muted-foreground hover:text-red-500 h-8 px-2.5"
                      >
                        <Trash2 className="w-3 h-3 mr-1" /> Remove Logo
                      </Button>
                    )}
                  </div>
                  <Input
                    placeholder="Or enter direct image URL (e.g. /uploads/... or https://...)"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="text-xs font-mono h-8"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <Label className="flex items-center gap-1.5">
                <Palette className="w-4 h-4 text-primary" />
                Primary Brand Color
              </Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer border border-border"
                />
                <Input
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="font-mono w-32 uppercase text-xs"
                />
                <div
                  className="px-3 py-1.5 rounded-lg text-white font-semibold text-xs shadow-xs"
                  style={{ backgroundColor: primaryColor }}
                >
                  Live Color Preview
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Workspace Theme & Appearance */}
        <Card className="shadow-xs border-border/80">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sun className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Workspace Theme &amp; Visual Appearance</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Toggle between the professional obsidian dark theme and the crisp slate light theme.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-muted/40 border border-border">
              <div className="space-y-1">
                <div className="text-sm font-semibold text-foreground">Active Interface Mode</div>
                <div className="text-xs text-muted-foreground">
                  Select your preferred workspace lighting mode or automatically adapt to system settings.
                </div>
              </div>
              <ThemeToggle variant="segmented" />
            </div>
          </CardContent>
        </Card>

        {/* Email Domain Validation */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Allowed Email Domains (Student Security)</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Students can only self-register if their email ends with one of these verified college domains.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. amrita.edu or students.amrita.edu"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                className="text-xs"
              />
              <Button type="button" variant="outline" onClick={handleAddDomain} className="text-xs gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Domain
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 max-h-40 overflow-y-auto pr-1">
              {domains.map((dom) => (
                <span
                  key={dom}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-medium bg-secondary text-secondary-foreground border border-border"
                >
                  @{dom}
                  <button
                    type="button"
                    onClick={() => handleRemoveDomain(dom)}
                    className="hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Configurable Academic Branches */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Configurable Academic Branches</CardTitle>
            </div>
            <CardDescription className="text-xs">
              List of academic programs available for drive eligibility filtering.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="e.g. AI&DS, ROBOTICS, MBA"
                value={newBranch}
                onChange={(e) => setNewBranch(e.target.value)}
                className="text-xs uppercase"
              />
              <Button type="button" variant="outline" onClick={handleAddBranch} className="text-xs gap-1">
                <Plus className="w-3.5 h-3.5" /> Add Branch
              </Button>
            </div>

            {/* Quick-add Engineering presets */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] font-semibold text-muted-foreground mr-1">Quick Presets:</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddAllBTech}
                className="h-7 text-[11px] px-2.5 rounded-lg border-primary/20 text-primary hover:bg-primary/10 cursor-pointer"
              >
                + All B.Tech ({BTECH_BRANCHES.length})
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddAllMTech}
                className="h-7 text-[11px] px-2.5 rounded-lg border-primary/20 text-primary hover:bg-primary/10 cursor-pointer"
              >
                + All M.Tech ({MTECH_BRANCHES.length})
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddAllEngineering}
                className="h-7 text-[11px] px-2.5 rounded-lg bg-primary/10 text-primary border-primary/30 hover:bg-primary/20 font-semibold cursor-pointer"
              >
                + All Engineering ({BTECH_BRANCHES.length + MTECH_BRANCHES.length})
              </Button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 max-h-40 overflow-y-auto pr-1">
              {branches.map((br) => (
                <span
                  key={br}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold bg-primary/10 text-primary border border-primary/20"
                >
                  {br}
                  <button
                    type="button"
                    onClick={() => handleRemoveBranch(br)}
                    className="hover:text-red-500 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Broadcast Notification Channels (WhatsApp & Telegram) */}
        <Card className="shadow-xs border-primary/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">Instant Mobile Broadcast Channels</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Configure real-time push alerts to students for interview rounds, shortlists, and urgent drive deadlines.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <MessageSquare className="w-4 h-4 text-primary" /> WhatsApp Business API
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 font-mono">
                    Active
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Delivers instant 1-on-1 interview call letters, venue instructions, and deadline reminders to candidate phone numbers.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <Send className="w-4 h-4 text-sky-600" /> Telegram Batch Channel
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-600 border border-sky-500/20">
                    Active
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Broadcasts new company drive postings and batch announcements directly to your college placement Telegram channel.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {isSaved && (
            <span className="flex items-center gap-1 text-xs font-bold text-primary animate-in fade-in font-mono">
              <CheckCircle2 className="w-4 h-4" /> Settings Saved to PostgreSQL!
            </span>
          )}
          <Button type="submit" className="gap-1.5 shadow-sm">
            <Save className="w-4 h-4" /> Save Settings
          </Button>
        </div>
      </form>
    </div>
  );
}
