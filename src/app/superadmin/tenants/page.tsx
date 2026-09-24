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
  ExternalLink,
  Shield,
  Sparkles,
  Users,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

export default function SuperAdminTenantsPage() {
  const { tenants, addTenant, setCurrentTenantId } = useAppState();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#4f46e5");
  const [domainsText, setDomainsText] = useState("");

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !subdomain) return;

    addTenant({
      name,
      subdomain: subdomain.toLowerCase().trim(),
      logoUrl: "https://images.unsplash.com/photo-1562774053-701939374585?w=128&h=128&fit=crop",
      primaryColor,
      accentColor: "#06b6d4",
      allowedDomains: domainsText.split(",").map((d) => d.trim()),
      branches: ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"],
      maxOffersAllowed: 2,
    });

    setIsModalOpen(false);
    setName("");
    setSubdomain("");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">University Workspaces (Tenants)</h1>
          <p className="text-sm text-muted-foreground">
            Manage all onboarded colleges, custom domains, and platform isolation.
          </p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="gap-2 shadow-sm">
          <PlusCircle className="w-4 h-4" /> Onboard New College
        </Button>
      </div>

      {/* ONBOARD MODAL */}
      {isModalOpen && (
        <Card className="border-primary/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <CardTitle className="text-lg">Onboard New University Tenant</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Provisions a dedicated isolated workspace with custom branding and domain security.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleCreateTenant} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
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
                <Button type="submit">Create University Tenant</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Tenants Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tenants.map((tenant) => (
          <Card key={tenant.id} className="shadow-xs hover:border-primary/40 transition-all flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-sm"
                    style={{ backgroundColor: tenant.primaryColor || "#4f46e5" }}
                  >
                    {tenant.name.charAt(0)}
                  </div>
                  <div>
                    <CardTitle className="text-base font-bold leading-tight">{tenant.name}</CardTitle>
                    <div className="text-xs font-mono text-muted-foreground mt-0.5">
                      {tenant.subdomain}.placeflow.in
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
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
                    {tenant.allowedDomains.join(", ")}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/admin"
                  onClick={() => setCurrentTenantId(tenant.id)}
                  className="flex-1"
                >
                  <Button variant="outline" size="sm" className="w-full text-xs gap-1.5">
                    <Building2 className="w-3.5 h-3.5" /> Enter Campus Portal
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
