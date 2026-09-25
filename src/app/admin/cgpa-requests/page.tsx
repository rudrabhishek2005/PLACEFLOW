"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  GraduationCap,
  FileCheck2,
  FileX2,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Search,
  Filter,
  ArrowUpRight,
  FileText,
} from "lucide-react";

interface CgpaRequestItem {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  rollNo: string;
  branch: string;
  currentCgpa: number;
  requestedCgpa: number;
  proofUrl: string;
  proofName?: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason?: string;
  reviewedAt?: string;
  createdAt: string;
}

export default function AdminCgpaRequestsPage() {
  const { activeTenant, refreshData } = useAppState();

  const [requests, setRequests] = useState<CgpaRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"ALL" | "PENDING" | "APPROVED" | "REJECTED">("PENDING");
  const [searchQuery, setSearchQuery] = useState("");

  // Reject modal state
  const [rejectingItem, setRejectingItem] = useState<CgpaRequestItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [bannerMessage, setBannerMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/students/cgpa-request?tenantId=${activeTenant.id}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setRequests(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch CGPA requests:", err);
    } finally {
      setLoading(false);
    }
  }, [activeTenant.id]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleApprove = async (item: CgpaRequestItem) => {
    if (actionLoadingId) return;
    setActionLoadingId(item.id);
    setBannerMessage(null);

    try {
      const res = await fetch("/api/students/cgpa-request", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: item.id,
          action: "APPROVE",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to approve request.");
      }

      setBannerMessage({
        text: `Approved CGPA of ${item.requestedCgpa.toFixed(2)} for ${item.studentName}! Notification email dispatched.`,
        type: "success",
      });

      await fetchRequests();
      await refreshData();
    } catch (err: any) {
      setBannerMessage({
        text: err.message || "Failed to approve request.",
        type: "error",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingItem || actionLoadingId) return;

    setActionLoadingId(rejectingItem.id);
    setBannerMessage(null);

    try {
      const res = await fetch("/api/students/cgpa-request", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: rejectingItem.id,
          action: "REJECT",
          rejectionReason: rejectionReason.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to reject request.");
      }

      setBannerMessage({
        text: `Rejected CGPA request for ${rejectingItem.studentName}. Rejection notice dispatched to student.`,
        type: "success",
      });

      setRejectingItem(null);
      setRejectionReason("");
      await fetchRequests();
    } catch (err: any) {
      setBannerMessage({
        text: err.message || "Failed to reject request.",
        type: "error",
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const filteredRequests = requests.filter((r) => {
    const matchesStatus = filterStatus === "ALL" || r.status === filterStatus;
    const matchesSearch =
      searchQuery.trim() === "" ||
      r.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.branch.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.studentEmail.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const pendingCount = requests.filter((r) => r.status === "PENDING").length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Academic Records Governance</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-primary" />
            CGPA Update Requests
            {pendingCount > 0 && (
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30">
                {pendingCount} Pending
              </span>
            )}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review and verify transcript / mark sheet proof documents before approving permanent academic metric updates.
          </p>
        </div>

        <Button variant="outline" size="sm" onClick={fetchRequests} disabled={loading} className="gap-2 self-start sm:self-auto">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Clock className="w-3.5 h-3.5" />}
          Refresh
        </Button>
      </div>

      {/* Banner message */}
      {bannerMessage && (
        <div
          className={`flex items-center justify-between p-4 rounded-xl border text-xs font-medium animate-in fade-in ${
            bannerMessage.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600"
              : "bg-destructive/10 border-destructive/20 text-destructive"
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerMessage.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{bannerMessage.text}</span>
          </div>
          <button onClick={() => setBannerMessage(null)} className="hover:opacity-75 font-bold ml-2">
            ✕
          </button>
        </div>
      )}

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-1.5 p-1 bg-muted/50 border border-border rounded-xl">
          <button
            onClick={() => setFilterStatus("PENDING")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all flex items-center gap-1.5 ${
              filterStatus === "PENDING"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Pending
            {pendingCount > 0 && (
              <span className="w-5 h-5 rounded-full text-[10px] bg-amber-500 text-white flex items-center justify-center font-bold">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setFilterStatus("ALL")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === "ALL"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            All ({requests.length})
          </button>
          <button
            onClick={() => setFilterStatus("APPROVED")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === "APPROVED"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Approved
          </button>
          <button
            onClick={() => setFilterStatus("REJECTED")}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              filterStatus === "REJECTED"
                ? "bg-background text-foreground shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Rejected
          </button>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student, roll no..."
            className="w-full pl-9 pr-3 py-1.5 bg-background border border-border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      {/* Requests Table / Cards */}
      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-xs">Loading CGPA verification requests...</span>
        </div>
      ) : filteredRequests.length === 0 ? (
        <Card className="text-center py-12">
          <CardContent className="space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-muted/60 text-muted-foreground flex items-center justify-center mx-auto">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-sm text-foreground">No requests found</h3>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              {filterStatus === "PENDING"
                ? "There are currently no pending CGPA update requests awaiting review."
                : "No CGPA requests match the selected criteria."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredRequests.map((item) => {
            const diff = item.requestedCgpa - item.currentCgpa;
            const diffSign = diff > 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2);

            return (
              <Card key={item.id} className="shadow-xs hover:border-primary/40 transition-colors">
                <CardContent className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Student Info */}
                    <div className="space-y-1.5 min-w-[220px]">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{item.studentName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground">
                          {item.rollNo}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-2">
                        <span className="font-medium text-foreground">{item.branch}</span>
                        <span>•</span>
                        <span>{item.studentEmail}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 pt-0.5">
                        <Clock className="w-3 h-3" />
                        Submitted on {new Date(item.createdAt).toLocaleDateString()} at{" "}
                        {new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </div>
                    </div>

                    {/* CGPA Comparison */}
                    <div className="flex items-center gap-4 bg-muted/30 px-4 py-2.5 rounded-xl border border-border/50">
                      <div>
                        <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                          Current CGPA
                        </div>
                        <div className="text-base font-extrabold text-foreground">{item.currentCgpa.toFixed(2)}</div>
                      </div>
                      <div className="text-muted-foreground font-bold">→</div>
                      <div>
                        <div className="text-[10px] uppercase font-bold text-primary tracking-wider">
                          Requested CGPA
                        </div>
                        <div className="text-base font-extrabold text-primary flex items-center gap-1">
                          {item.requestedCgpa.toFixed(2)}
                          <span
                            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md ${
                              diff >= 0 ? "bg-emerald-500/10 text-emerald-600" : "bg-rose-500/10 text-rose-600"
                            }`}
                          >
                            {diffSign}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Proof Document Link */}
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Proof Document
                      </span>
                      <a
                        href={item.proofUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline bg-primary/5 border border-primary/20 px-3 py-1.5 rounded-lg w-fit"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>{item.proofName || "View Transcript / Mark Sheet"}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    {/* Status / Actions */}
                    <div className="flex items-center gap-2 self-end lg:self-center">
                      {item.status === "PENDING" ? (
                        <>
                          <Button
                            size="sm"
                            disabled={actionLoadingId === item.id}
                            onClick={() => handleApprove(item)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs shadow-xs"
                          >
                            {actionLoadingId === item.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <FileCheck2 className="w-3.5 h-3.5" />
                            )}
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={actionLoadingId === item.id}
                            onClick={() => setRejectingItem(item)}
                            className="text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5 text-xs shadow-xs"
                          >
                            <FileX2 className="w-3.5 h-3.5" />
                            Reject
                          </Button>
                        </>
                      ) : item.status === "APPROVED" ? (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-xl">
                          <CheckCircle2 className="w-4 h-4" />
                          Approved
                        </div>
                      ) : (
                        <div className="space-y-1 text-right">
                          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-600 bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-xl">
                            <XCircle className="w-4 h-4" />
                            Rejected
                          </div>
                          {item.rejectionReason && (
                            <div className="text-[11px] text-muted-foreground italic max-w-xs text-right">
                              &ldquo;{item.rejectionReason}&rdquo;
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Reject Modal */}
      {rejectingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center">
                <FileX2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">Reject CGPA Update</h3>
                <p className="text-xs text-muted-foreground">
                  For {rejectingItem.studentName} ({rejectingItem.rollNo})
                </p>
              </div>
            </div>

            <form onSubmit={handleRejectSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Reason for Rejection <span className="text-muted-foreground font-normal">(sent to student)</span>
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="e.g. Document image is blurry, semester marks do not tally with controller of examinations record..."
                  className="w-full p-3 bg-background border border-border rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!!actionLoadingId}
                  onClick={() => {
                    setRejectingItem(null);
                    setRejectionReason("");
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={!!actionLoadingId}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
                >
                  {actionLoadingId ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileX2 className="w-3.5 h-3.5" />}
                  Confirm Rejection
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
