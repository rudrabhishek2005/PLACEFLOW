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
} from "lucide-react";

export default function CollegeSettingsPage() {
  const { activeTenant, updateTenantSettings } = useAppState();

  const [name, setName] = useState(activeTenant.name);
  const [primaryColor, setPrimaryColor] = useState(activeTenant.primaryColor || "#dc2626");
  const [maxOffersAllowed, setMaxOffersAllowed] = useState(activeTenant.maxOffersAllowed.toString());
  const [domains, setDomains] = useState<string[]>(activeTenant.allowedDomains || []);
  const [newDomain, setNewDomain] = useState("");
  const [branches, setBranches] = useState<string[]>(activeTenant.branches || []);
  const [newBranch, setNewBranch] = useState("");
  const [isSaved, setIsSaved] = useState(false);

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

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateTenantSettings(activeTenant.id, {
      name,
      primaryColor,
      maxOffersAllowed: parseInt(maxOffersAllowed) || 2,
      allowedDomains: domains,
      branches,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">College Workspace Settings</h1>
          <p className="text-sm text-muted-foreground">
            Configure branding, email domain verification rules, eligible branches, and offer policies.
          </p>
        </div>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Brand & Identity */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              <CardTitle className="text-base">College Identity & Branding</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Tenant name and primary theme color applied to student and recruiter interfaces.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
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

            <div className="space-y-1.5 pt-2">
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

        {/* Email Domain Validation */}
        <Card className="shadow-xs">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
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

            <div className="flex flex-wrap gap-2 pt-1">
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
              <Globe className="w-5 h-5 text-indigo-600" />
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

            <div className="flex flex-wrap gap-2 pt-1">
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

        {/* Placement Policy */}
        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">Placement Rules & Quota</CardTitle>
            <CardDescription className="text-xs">
              Govern student application behavior after receiving offers.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5 max-w-xs">
              <Label htmlFor="maxOffers">Max Allowed Offers per Student</Label>
              <Input
                id="maxOffers"
                type="number"
                min="1"
                max="5"
                value={maxOffersAllowed}
                onChange={(e) => setMaxOffersAllowed(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">
                Once a student reaches this offer count, new applications will be locked unless applying for Dream Offers.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          {isSaved && (
            <span className="flex items-center gap-1 text-xs font-bold text-emerald-600 animate-in fade-in">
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
