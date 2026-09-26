"use client";

import React, { useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, Users, Briefcase, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PlacementReportModal } from "@/components/placement-report-modal";

export default function SuperAdminDashboard() {
  const { tenants, students, drives } = useAppState();
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const activeDrives = drives.filter(
    (d) => d.status === "PUBLISHED" || d.status === "ONGOING"
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Platform overview and tenant metrics.</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Button
            variant="outline"
            onClick={() => setIsReportModalOpen(true)}
            className="gap-2 shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Download Placement Report</span>
          </Button>
          <Link href="/superadmin/tenants">
            <Button>+ Onboard New College</Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Colleges</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{tenants.length}</div>
            <p className="text-xs text-muted-foreground">
              {tenants.length === 0 ? "No colleges onboarded yet" : "University workspaces active"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{students.length}</div>
            <p className="text-xs text-muted-foreground">
              {students.length === 0 ? "No students onboarded yet" : "Across all campuses"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Drives</CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeDrives}</div>
            <p className="text-xs text-muted-foreground">
              {activeDrives === 0 ? "No active drives" : "Across all tenants"}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Tenants */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recently Onboarded Colleges</CardTitle>
          </CardHeader>
          <CardContent>
            {tenants.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">
                No colleges onboarded yet.{" "}
                <Link href="/superadmin/tenants" className="text-primary hover:underline">
                  Add the first college
                </Link>
                .
              </div>
            ) : (
              <div className="space-y-4">
                {tenants.slice(0, 5).map((tenant) => (
                  <div key={tenant.id} className="flex items-center">
                    <div
                      className="w-9 h-9 rounded-xl overflow-hidden flex items-center justify-center bg-muted/40 border border-border shrink-0 shadow-2xs relative"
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
                        className="w-full h-full flex items-center justify-center text-white font-bold text-xs"
                        style={{
                          backgroundColor: tenant.primaryColor || "#4f46e5",
                          display: tenant.logoUrl ? "none" : "flex",
                        }}
                      >
                        {tenant.name.charAt(0)}
                      </div>
                    </div>
                    <div className="ml-3.5 space-y-0.5">
                      <p className="text-sm font-semibold leading-none">{tenant.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">
                        {tenant.subdomain}.placeflow.in
                      </p>
                    </div>
                    <div className="ml-auto text-[11px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">Active</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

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
