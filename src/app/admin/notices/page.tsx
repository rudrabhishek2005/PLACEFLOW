"use client";

import React, { useState, useEffect } from "react";
import { useAppState } from "@/lib/store-context";
import {
  Bell,
  PlusCircle,
  Trash2,
  Edit3,
  Pin,
  PinOff,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Send,
  Building2,
  Calendar,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";

interface Notice {
  id: string;
  title: string;
  category: "JOB" | "GENERAL" | "EVENT" | "ANNOUNCEMENT" | "REMINDER";
  content: string;
  publishedBy: string;
  createdAt: string;
  isPinned?: boolean;
  priority?: "HIGH" | "NORMAL" | "LOW";
  companyName?: string;
  driveTitle?: string;
  targetBatch?: number;
}

export default function AdminNoticesPage() {
  const { activeTenant } = useAppState();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<Notice | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    content: "",
    category: "ANNOUNCEMENT" as Notice["category"],
    priority: "NORMAL" as Notice["priority"],
    isPinned: false,
    companyName: "",
    targetBatch: "2027",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [noticeToDelete, setNoticeToDelete] = useState<Notice | null>(null);

  const fetchNotices = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/notices");
      const json = await res.json();
      if (json.success) {
        setNotices(json.data || []);
      }
    } catch (e) {
      console.error("Failed to load notices:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const openCreateModal = () => {
    setEditingNotice(null);
    setFormData({
      title: "",
      content: "",
      category: "ANNOUNCEMENT",
      priority: "NORMAL",
      isPinned: false,
      companyName: "",
      targetBatch: new Date().getFullYear().toString(),
    });
    setIsModalOpen(true);
  };

  const openEditModal = (notice: Notice) => {
    setEditingNotice(notice);
    setFormData({
      title: notice.title,
      content: notice.content,
      category: notice.category,
      priority: notice.priority || "NORMAL",
      isPinned: notice.isPinned || false,
      companyName: notice.companyName || "",
      targetBatch: notice.targetBatch ? String(notice.targetBatch) : "2027",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentData = { ...formData };
    const parsedTargetBatch = parseInt(currentData.targetBatch) || new Date().getFullYear();
    const noticePayload = {
      ...currentData,
      targetBatch: parsedTargetBatch,
    };
    setIsModalOpen(false);

    try {
      if (editingNotice) {
        // Optimistic edit
        const targetId = editingNotice.id;
        const previousNotices = [...notices];
        setNotices((prev) =>
          prev.map((n) => (n.id === targetId ? { ...n, ...noticePayload } : n))
        );
        toast.success("Notice updated successfully!");

        const res = await fetch("/api/notices", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: targetId,
            ...noticePayload,
          }),
        });
        if (!res.ok) {
          setNotices(previousNotices);
          toast.error("Failed to sync notice update to server.");
        }
      } else {
        // Optimistic create
        const tempId = `temp-notice-${Date.now()}`;
        const optimisticNotice: Notice = {
          id: tempId,
          publishedBy: "Campus Placement Officer",
          createdAt: new Date().toISOString(),
          ...noticePayload,
        };
        setNotices((prev) => [optimisticNotice, ...prev]);
        toast.success("Notice broadcast to student board!");

        const res = await fetch("/api/notices", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...noticePayload,
            publishedBy: "Campus Placement Officer",
            tenantId: activeTenant.id,
          }),
        });
        const json = await res.json();
        if (json.success && json.data) {
          setNotices((prev) =>
            prev.map((n) => (n.id === tempId ? { ...n, ...json.data } : n))
          );
        } else {
          setNotices((prev) => prev.filter((n) => n.id !== tempId));
          toast.error(json.error || "Broadcast failed.");
        }
      }
    } catch (e: any) {
      toast.error(e.message || "An unexpected error occurred.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExecuteDeleteNotice = (notice: Notice) => {
    const deleted = notice;
    const previousNotices = [...notices];
    setNotices((prev) => prev.filter((n) => n.id !== deleted.id));

    let isUndone = false;
    toast.action(`Notice "${deleted.title}" deleted.`, {
      label: "Undo",
      onClick: () => {
        isUndone = true;
        setNotices(previousNotices);
        toast.info("Notice restored");
      },
    });

    setTimeout(async () => {
      if (isUndone) return;
      try {
        const res = await fetch(`/api/notices?id=${deleted.id}`, { method: "DELETE" });
        if (!res.ok) {
          setNotices(previousNotices);
          toast.error("Failed to delete notice from server.");
        }
      } catch {
        setNotices(previousNotices);
        toast.error("Network error while deleting notice.");
      }
    }, 5000);
  };

  const togglePin = async (notice: Notice) => {
    const updatedPinned = !notice.isPinned;
    // Optimistic toggle
    setNotices((prev) =>
      prev.map((n) => (n.id === notice.id ? { ...n, isPinned: updatedPinned } : n))
    );
    toast.success(updatedPinned ? "Notice pinned to top" : "Notice unpinned");

    try {
      const res = await fetch("/api/notices", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: notice.id,
          isPinned: updatedPinned,
        }),
      });
      if (!res.ok) {
        setNotices((prev) =>
          prev.map((n) => (n.id === notice.id ? { ...n, isPinned: notice.isPinned } : n))
        );
        toast.error("Failed to update pin status.");
      }
    } catch (e) {
      setNotices((prev) =>
        prev.map((n) => (n.id === notice.id ? { ...n, isPinned: notice.isPinned } : n))
      );
      toast.error("Network error updating pin status.");
    }
  };

  const filteredNotices = notices.filter((n) => {
    const matchesCategory = categoryFilter === "ALL" || n.category === categoryFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (n.companyName && n.companyName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case "JOB":
        return "bg-primary/10 text-primary border-primary/20 font-mono";
      case "REMINDER":
        return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      case "EVENT":
        return "bg-primary/10 text-primary border-primary/20 font-mono";
      case "ANNOUNCEMENT":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      default:
        return "bg-slate-500/10 text-slate-600 border-slate-500/20";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-card border border-border">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-primary text-primary-foreground shadow-md">
              <Bell className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Notice Board & Broadcast Desk</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Publish institutional bulletins, broadcast urgent drive alerts, pin reminders, and manage all notices visible on the student portal.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={openCreateModal}
            className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" /> Post New Announcement
          </Button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> {feedbackMsg}
          </span>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Stats Counter Rail */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Notices</span>
            <div className="text-2xl font-black text-foreground">{notices.length}</div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Pinned Bulletins</span>
            <div className="text-2xl font-black text-primary font-mono">
              {notices.filter((n) => n.isPinned).length}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Job & Drive Alerts</span>
            <div className="text-2xl font-black text-primary font-mono">
              {notices.filter((n) => n.category === "JOB").length}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Urgent Warnings</span>
            <div className="text-2xl font-black text-rose-600">
              {notices.filter((n) => n.priority === "HIGH").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {["ALL", "JOB", "REMINDER", "EVENT", "ANNOUNCEMENT"].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${categoryFilter === cat
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
                }`}
            >
              {cat === "ALL" ? "All Categories" : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notices..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      {/* Notices List */}
      <div className="space-y-3">
        {filteredNotices.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={Bell}
              title="No Broadcast Notices Published"
              description="No announcements or bulletins match your query. Create a notice to publish recruitment alerts and updates directly to student portals."
              action={
                <Button size="sm" onClick={openCreateModal} className="rounded-xl text-xs gap-1.5 shadow-md">
                  <PlusCircle className="w-4 h-4" /> Post First Announcement
                </Button>
              }
            />
          </div>
        ) : (
          filteredNotices.map((notice) => (
            <div
              key={notice.id}
              className={`p-5 rounded-2xl border transition-all bg-card flex flex-col md:flex-row md:items-start justify-between gap-4 ${notice.isPinned
                  ? "border-blue-500/40 shadow-xs bg-blue-500/5"
                  : "border-border/80 hover:border-primary/40 hover:shadow-xs"
                }`}
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${getCategoryBadge(
                      notice.category
                    )}`}
                  >
                    {notice.category}
                  </span>

                  {notice.priority === "HIGH" && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 border border-rose-500/30">
                      Urgent Alert
                    </span>
                  )}

                  {notice.isPinned && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-primary/15 text-primary border border-primary/30 flex items-center gap-1 font-mono">
                      <Pin className="w-3 h-3" /> Pinned
                    </span>
                  )}

                  {notice.companyName && (
                    <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> {notice.companyName}
                    </span>
                  )}

                  <span className="text-[11px] text-muted-foreground font-mono">
                    {new Date(notice.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                <h3 className="font-bold text-base text-foreground">{notice.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-line">
                  {notice.content}
                </p>

                <div className="text-[11px] text-muted-foreground font-medium pt-1">
                  Published by: <span className="text-foreground">{notice.publishedBy}</span>
                  {notice.targetBatch && <span> · Batch: {notice.targetBatch}</span>}
                </div>
              </div>

              {/* Action Buttons for Campus Placement Officer */}
              <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => togglePin(notice)}
                  title={notice.isPinned ? "Unpin notice" : "Pin notice to top"}
                  className="text-xs gap-1"
                >
                  {notice.isPinned ? <PinOff className="w-3.5 h-3.5 text-blue-500" /> : <Pin className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{notice.isPinned ? "Unpin" : "Pin"}</span>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(notice)}
                  className="text-xs gap-1"
                  title="Edit notice"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setNoticeToDelete(notice)}
                  className="text-xs gap-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-500/20"
                  title="Delete notice"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Delete</span>
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create / Edit Dialog Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">
              {editingNotice ? "Edit Notice Announcement" : "Post New Student Notice"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {editingNotice
                ? "Update notice text, priority flags, or category."
                : "Broadcast will instantly notify student candidates and appear on their Notice Board."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Notice Title *</label>
              <Input
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Google Campus Drive 2027 Registration Open"
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs"
                >
                  <option value="ANNOUNCEMENT">Announcement</option>
                  <option value="JOB">Job / Placement Drive</option>
                  <option value="REMINDER">Reminder / Alert</option>
                  <option value="EVENT">Event / PPT</option>
                  <option value="GENERAL">General Notice</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Priority</label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs"
                >
                  <option value="NORMAL">Normal</option>
                  <option value="HIGH">Urgent / High</option>
                  <option value="LOW">Low</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Associated Company (Optional)</label>
                <Input
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="e.g. Microsoft, Google"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Target Batch Year</label>
                <Input
                  value={formData.targetBatch}
                  onChange={(e) => setFormData({ ...formData, targetBatch: e.target.value })}
                  placeholder="2027"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Notice Content *</label>
              <textarea
                required
                rows={4}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Write full announcement details, criteria, eligibility, dates, and instructions..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="isPinnedCheck"
                checked={formData.isPinned}
                onChange={(e) => setFormData({ ...formData, isPinned: e.target.checked })}
                className="rounded border-border w-4 h-4 text-primary"
              />
              <label htmlFor="isPinnedCheck" className="text-xs font-medium text-foreground cursor-pointer">
                Pin this notice to top of the student board
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                size="sm"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                {editingNotice ? "Save Changes" : "Broadcast Announcement"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Accessible Confirm Dialog for Deleting Notice */}
      <ConfirmDialog
        open={!!noticeToDelete}
        onOpenChange={(open) => !open && setNoticeToDelete(null)}
        title="Delete Notice Announcement?"
        description={
          noticeToDelete
            ? `Are you sure you want to permanently delete notice "${noticeToDelete.title}"? This cannot be undone.`
            : ""
        }
        confirmText="Delete Notice"
        onConfirm={() => {
          if (noticeToDelete) handleExecuteDeleteNotice(noticeToDelete);
        }}
      />
    </div>
  );
}
