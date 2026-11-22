"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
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
  Eye,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  X,
  ShieldCheck,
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

function getAttachmentUrl(url: string, filename?: string, mode: "inline" | "download" = "inline") {
  if (!url) return "#";
  const params = new URLSearchParams();
  params.set("url", url);
  if (filename) params.set("filename", filename);
  params.set("mode", mode);
  return `/api/attachments?${params.toString()}`;
}

function isImageAttachment(url: string, filename?: string) {
  if (!url) return false;
  const target = (filename || url).toLowerCase();
  return (
    url.startsWith("data:image/") ||
    target.endsWith(".png") ||
    target.endsWith(".jpg") ||
    target.endsWith(".jpeg") ||
    target.endsWith(".webp") ||
    target.endsWith(".gif")
  );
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

  // Document Inspection Viewer State
  const [inspectingItem, setInspectingItem] = useState<CgpaRequestItem | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/students/cgpa-request?tenantId=${activeTenant.id}`, {
        headers: { "x-placeflow-role": "COLLEGE_ADMIN" },
      });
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
        headers: {
          "Content-Type": "application/json",
          "x-placeflow-role": "COLLEGE_ADMIN",
        },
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

      if (inspectingItem?.id === item.id) {
        setInspectingItem(null);
      }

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
        headers: {
          "Content-Type": "application/json",
          "x-placeflow-role": "COLLEGE_ADMIN",
        },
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

      if (inspectingItem?.id === rejectingItem.id) {
        setInspectingItem(null);
      }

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
              ? "bg-primary/10 border-primary/20 text-primary"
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
        <div className="py-12">
          <EmptyState
            icon={GraduationCap}
            title="No CGPA Requests Found"
            description={
              filterStatus === "PENDING"
                ? "There are currently no pending CGPA update requests awaiting placement cell review."
                : "No CGPA requests match the selected filter status or search term."
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredRequests.map((item) => {
            const diff = item.requestedCgpa - item.currentCgpa;
            const diffSign = diff > 0 ? `+${diff.toFixed(2)}` : diff.toFixed(2);
            const streamInlineUrl = getAttachmentUrl(item.proofUrl, item.proofName, "inline");
            const streamDownloadUrl = getAttachmentUrl(item.proofUrl, item.proofName, "download");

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
                            className={`text-[10px] font-semibold px-1.5 py-0.2 rounded-md font-mono ${
                              diff >= 0 ? "bg-primary/10 text-primary" : "bg-rose-500/10 text-rose-600"
                            }`}
                          >
                            {diffSign}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Proof Document Actions */}
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Official Proof
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setInspectingItem(item);
                            setZoomLevel(1);
                          }}
                          className="h-8 gap-1.5 text-xs font-semibold text-primary border-primary/20 bg-primary/5 hover:bg-primary/10"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspect Proof</span>
                        </Button>
                        <a
                          href={streamInlineUrl}
                          target="_blank"
                          rel="noreferrer"
                          title="Open document in new browser tab"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                        <a
                          href={streamDownloadUrl}
                          download
                          title="Download proof document"
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>

                    {/* Status / Actions */}
                    <div className="flex items-center gap-2 self-end lg:self-center">
                      {item.status === "PENDING" ? (
                        <>
                          <Button
                            size="sm"
                            disabled={actionLoadingId === item.id}
                            onClick={() => handleApprove(item)}
                            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-1.5 text-xs shadow-xs"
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
                        <div className="flex items-center gap-1.5 text-xs font-bold text-primary bg-primary/10 border border-primary/20 px-3 py-1.5 rounded-xl font-mono">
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

      {/* Document Inspection Modal */}
      {inspectingItem && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-5xl w-full h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4 bg-muted/20">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="truncate">
                  <h3 className="font-bold text-sm sm:text-base text-foreground truncate flex items-center gap-2">
                    <span>{inspectingItem.proofName || "Transcript / Mark Sheet Proof"}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-normal">
                      {inspectingItem.rollNo}
                    </span>
                  </h3>
                  <p className="text-xs text-muted-foreground truncate">
                    {inspectingItem.studentName} ({inspectingItem.branch}) • Current: {inspectingItem.currentCgpa.toFixed(2)} → Requested: {inspectingItem.requestedCgpa.toFixed(2)}
                  </p>
                </div>
              </div>

              {/* Viewer Controls */}
              <div className="flex items-center gap-2 shrink-0">
                {isImageAttachment(inspectingItem.proofUrl, inspectingItem.proofName) && (
                  <div className="hidden sm:flex items-center gap-1 bg-muted/50 border border-border rounded-lg p-1 mr-2">
                    <button
                      onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                      title="Zoom Out"
                      className="p-1.5 rounded hover:bg-background text-muted-foreground hover:text-foreground"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-[11px] font-mono font-semibold px-2 min-w-[45px] text-center">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button
                      onClick={() => setZoomLevel((z) => Math.min(3, z + 0.25))}
                      title="Zoom In"
                      className="p-1.5 rounded hover:bg-background text-muted-foreground hover:text-foreground"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setZoomLevel(1)}
                      title="Reset Zoom"
                      className="p-1.5 rounded hover:bg-background text-muted-foreground hover:text-foreground"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <a
                  href={getAttachmentUrl(inspectingItem.proofUrl, inspectingItem.proofName, "inline")}
                  target="_blank"
                  rel="noreferrer"
                  title="Open in new window"
                  className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>

                <a
                  href={getAttachmentUrl(inspectingItem.proofUrl, inspectingItem.proofName, "download")}
                  download
                  title="Download document"
                  className="p-2 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                >
                  <Download className="w-4 h-4" />
                </a>

                <button
                  onClick={() => setInspectingItem(null)}
                  className="p-2 rounded-xl border border-border hover:bg-destructive/10 hover:text-destructive transition-colors ml-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Modal Body: Document Preview */}
            <div className="flex-1 bg-muted/30 overflow-auto p-4 flex items-center justify-center relative">
              {isImageAttachment(inspectingItem.proofUrl, inspectingItem.proofName) ? (
                <div className="w-full h-full flex items-center justify-center overflow-auto">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={getAttachmentUrl(inspectingItem.proofUrl, inspectingItem.proofName, "inline")}
                    alt="Transcript proof document"
                    style={{
                      transform: `scale(${zoomLevel})`,
                      transformOrigin: "center center",
                      transition: "transform 0.15s ease-out",
                    }}
                    className="max-h-full max-w-full object-contain rounded-lg shadow-md"
                  />
                </div>
              ) : (
                <iframe
                  src={getAttachmentUrl(inspectingItem.proofUrl, inspectingItem.proofName, "inline")}
                  title="Proof document PDF preview"
                  className="w-full h-full rounded-xl border border-border bg-background shadow-xs"
                />
              )}
            </div>

            {/* Modal Footer: Direct Decision Actions */}
            <div className="px-6 py-3.5 border-t border-border flex items-center justify-between bg-card">
              <div className="text-xs text-muted-foreground flex items-center gap-2">
                <span>Submitted: {new Date(inspectingItem.createdAt).toLocaleString()}</span>
              </div>

              <div className="flex items-center gap-2">
                {inspectingItem.status === "PENDING" && (
                  <>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRejectingItem(inspectingItem)}
                      className="text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5 text-xs font-semibold"
                    >
                      <FileX2 className="w-3.5 h-3.5" />
                      Reject Request
                    </Button>
                    <Button
                      size="sm"
                      disabled={actionLoadingId === inspectingItem.id}
                      onClick={() => handleApprove(inspectingItem)}
                      className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-1.5 text-xs shadow-xs"
                    >
                      {actionLoadingId === inspectingItem.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <FileCheck2 className="w-3.5 h-3.5" />
                      )}
                      Approve CGPA {inspectingItem.requestedCgpa.toFixed(2)}
                    </Button>
                  </>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setInspectingItem(null)}
                  className="text-xs"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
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
