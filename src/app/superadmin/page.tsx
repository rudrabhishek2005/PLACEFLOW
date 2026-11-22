"use client";

import React, { useState, useMemo } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Building2,
  Users,
  Briefcase,
  FileSpreadsheet,
  PlusCircle,
  ShieldCheck,
  CheckCircle2,
  ArrowUpRight,
  Search,
  ExternalLink,
  Server,
  Lock,
  Globe,
  GraduationCap,
  Sparkles,
  TrendingUp,
  Activity,
  Layers,
  ChevronRight,
  Database,
  Cloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { PlacementReportModal } from "@/components/placement-report-modal";

export default function SuperAdminDashboard() {
  const { tenants, students, drives, currentUser } = useAppState();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [tenantSearchQuery, setTenantSearchQuery] = useState("");

  const activeDrives = drives.filter(
    (d) => d.status === "PUBLISHED" || d.status === "ONGOING"
  ).length;

  const placedStudents = students.filter((s) => s.isPlaced).length;
  const globalPlacementRate =
    students.length > 0 ? Math.round((placedStudents / students.length) * 100) : 0;

  // Filtered tenants
  const filteredTenants = useMemo(() => {
    if (!tenantSearchQuery.trim()) return tenants;
    const q = tenantSearchQuery.toLowerCase();
    return tenants.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.subdomain.toLowerCase().includes(q) ||
        (t.allowedDomains && t.allowedDomains.some((d: string) => d.toLowerCase().includes(q)))
    );
  }, [tenants, tenantSearchQuery]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16 animate-in fade-in-50 duration-300">
      {/* ── Executive Top Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 sm:p-7 rounded-3xl bg-card border border-border shadow-xs">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-primary/10 text-primary border border-primary/25">
              Super Admin Control Plane
            </span>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-medium text-emerald-600 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              All Systems Operational
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
            Platform Master Console
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl">
            Centralized orchestration across all university workspaces, student directories,
            and enterprise recruitment drives with strict multi-tenant isolation.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setIsReportModalOpen(true)}
            className="h-10 text-xs font-bold gap-2 rounded-xl shadow-2xs border-border"
          >
            <FileSpreadsheet className="w-4 h-4 text-primary" />
            <span>Global Placement Audit</span>
          </Button>

          <Link href="/superadmin/tenants">
            <Button className="h-10 text-xs font-bold gap-2 bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-xs">
              <PlusCircle className="w-4 h-4" />
              <span>Onboard New College</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* ── 4 Key KPI Metrics ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Campuses */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Onboarded Colleges
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
              <Building2 className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-black font-mono text-foreground">{tenants.length}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>100% Isolated Data Tenancy</span>
            </p>
          </CardContent>
        </Card>

        {/* Total Students */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Enrolled Students
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
              <GraduationCap className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-black font-mono text-foreground">{students.length}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
              <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                {placedStudents} Placed
              </span>
              <span>({globalPlacementRate}% Global Rate)</span>
            </p>
          </CardContent>
        </Card>

        {/* Active Drives */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Recruitment Drives
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold">
              <Briefcase className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-3xl font-black font-mono text-foreground">{drives.length}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
              <span className="font-bold text-blue-600 dark:text-blue-400 font-mono">
                {activeDrives} Active
              </span>
              <span>across all campuses</span>
            </p>
          </CardContent>
        </Card>

        {/* Global Security Posture */}
        <Card className="rounded-2xl border border-border bg-card shadow-xs">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Security Architecture
            </CardTitle>
            <div className="w-8 h-8 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center font-bold">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </CardHeader>
          <CardContent className="space-y-1">
            <div className="text-xl font-bold font-mono text-foreground">Argon2id + 2FA</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1 font-medium">
              <span>Role-Scoped Cookie Auth</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* ── System Status & Infrastructure Bar ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-2xl bg-muted/30 border border-border/80 text-xs">
        <div className="flex items-center gap-2.5">
          <Database className="w-4 h-4 text-primary shrink-0" />
          <div>
            <div className="font-bold text-foreground">PostgreSQL RDS Cluster</div>
            <div className="text-[11px] text-muted-foreground">AWS eu-north-1 • Healthy</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Cloud className="w-4 h-4 text-primary shrink-0" />
          <div>
            <div className="font-bold text-foreground">AWS S3 Attachment Vault</div>
            <div className="text-[11px] text-muted-foreground">Presigned Direct Streamer Active</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Server className="w-4 h-4 text-emerald-600 shrink-0" />
          <div>
            <div className="font-bold text-foreground">Nginx Reverse Proxy</div>
            <div className="text-[11px] text-muted-foreground">128k/256k Buffers • Zero Drops</div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-violet-600 shrink-0" />
          <div>
            <div className="font-bold text-foreground">Simultaneous Sessions</div>
            <div className="text-[11px] text-muted-foreground">Independent Multi-Role Contexts</div>
          </div>
        </div>
      </div>

      {/* ── Main College Directory Table & Quick Management ── */}
      <Card className="rounded-3xl border border-border shadow-xs overflow-hidden">
        <CardHeader className="p-6 border-b border-border bg-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-lg font-bold text-foreground">
                University Campus Directory
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                All provisioned collegiate workspaces, student quotas, and live placement metrics.
              </CardDescription>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-3" />
                <Input
                  placeholder="Filter colleges or domains..."
                  value={tenantSearchQuery}
                  onChange={(e) => setTenantSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-xs rounded-xl bg-background border-border"
                />
              </div>

              <Link href="/superadmin/tenants">
                <Button size="sm" variant="outline" className="h-9 rounded-xl text-xs font-semibold shrink-0 gap-1.5">
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add College</span>
                </Button>
              </Link>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-muted/50 text-muted-foreground font-semibold border-b border-border uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4 sm:px-6">University / Institution</th>
                  <th className="py-3 px-4">Subdomain</th>
                  <th className="py-3 px-4">Whitelisted Domains</th>
                  <th className="py-3 px-4 text-center">Enrolled Students</th>
                  <th className="py-3 px-4 text-center">Active Drives</th>
                  <th className="py-3 px-4 text-center">Placement %</th>
                  <th className="py-3 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTenants.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-muted-foreground">
                      No colleges match your filter.
                    </td>
                  </tr>
                ) : (
                  filteredTenants.map((tenant) => {
                    const tenantStudents = students.filter((s) => s.tenantId === tenant.id);
                    const tenantDrives = drives.filter((d) => d.tenantId === tenant.id);
                    const tenantPlaced = tenantStudents.filter((s) => s.isPlaced).length;
                    const tenantRate =
                      tenantStudents.length > 0
                        ? Math.round((tenantPlaced / tenantStudents.length) * 100)
                        : 0;

                    return (
                      <tr key={tenant.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3.5 px-4 sm:px-6">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center bg-muted border border-border shrink-0 shadow-2xs relative"
                              style={{ borderColor: tenant.primaryColor ? `${tenant.primaryColor}55` : undefined }}
                            >
                              {tenant.logoUrl ? (
                                <img
                                  src={tenant.logoUrl}
                                  alt={tenant.name}
                                  className="w-full h-full object-contain p-0.5"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = "none";
                                  }}
                                />
                              ) : null}
                              <div
                                className="w-full h-full flex items-center justify-center text-white font-black text-xs"
                                style={{
                                  backgroundColor: tenant.primaryColor || "#2563EB",
                                  display: tenant.logoUrl ? "none" : "flex",
                                }}
                              >
                                {tenant.name.charAt(0)}
                              </div>
                            </div>
                            <div>
                              <div className="font-bold text-foreground text-xs">{tenant.name}</div>
                              <div className="text-[11px] text-muted-foreground">
                                ID: <span className="font-mono">{tenant.id}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-mono text-[11px] font-medium text-foreground bg-muted/60 px-2 py-0.5 rounded border border-border">
                            {tenant.subdomain}.placeflow.in
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1">
                            {tenant.allowedDomains && tenant.allowedDomains.length > 0 ? (
                              tenant.allowedDomains.map((dom: string, i: number) => (
                                <span
                                  key={i}
                                  className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-primary/10 text-primary border border-primary/20"
                                >
                                  {dom}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-muted-foreground">None configured</span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono font-bold text-foreground">
                          {tenantStudents.length}
                        </td>

                        <td className="py-3.5 px-4 text-center font-mono font-bold text-foreground">
                          {tenantDrives.length}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400">
                            {tenantRate}%
                          </span>
                        </td>

                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Link href="/superadmin/tenants">
                              <Button size="sm" variant="outline" className="h-7 text-[11px] font-bold rounded-lg gap-1">
                                <span>Configure</span>
                                <ChevronRight className="w-3 h-3" />
                              </Button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Feature 9: Multi-Campus Placement Report Download Modal */}
      <PlacementReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        isSuperAdmin={true}
        tenants={tenants}
        userRole="SUPER_ADMIN"
      />
    </div>
  );
}
