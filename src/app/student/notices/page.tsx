"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Megaphone,
  Briefcase,
  Tag,
  Calendar,
  Bell,
  Sliders,
  Pin,
  Clock,
  Search,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  Sparkles,
  Info,
  AlertTriangle,
  Building2,
  Filter,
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

interface Notice {
  id: string;
  title: string;
  category: "JOB" | "GENERAL" | "EVENT" | "ANNOUNCEMENT" | "REMINDER";
  content: string;
  publishedBy: string;
  createdAt: string;
  isPinned?: boolean;
  priority?: "HIGH" | "NORMAL" | "LOW";
  driveId?: string;
  driveTitle?: string;
  companyName?: string;
  targetBatch?: number;
}

export default function StudentNoticesPage() {
  const { activeTenant, activeStudent } = useAppState();
  const [notices, setNotices] = useState<Notice[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedNotice, setSelectedNotice] = useState<Notice | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotices();
  }, [selectedCategory]);

  const fetchNotices = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/notices?category=${selectedCategory}`);
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setNotices(json.data);
      }
    } catch (err) {
      console.error("Failed to load notices:", err);
    } finally {
      setLoading(false);
    }
  };

  const categories = [
    { id: "ALL", label: "All Notices", icon: Megaphone, count: notices.length },
    { id: "JOB", label: "Job Drives", icon: Briefcase, count: notices.filter((n) => n.category === "JOB").length },
    { id: "REMINDER", label: "Reminders & Alerts", icon: Bell, count: notices.filter((n) => n.category === "REMINDER").length },
    { id: "EVENT", label: "Events & Talks", icon: Calendar, count: notices.filter((n) => n.category === "EVENT").length },
    { id: "ANNOUNCEMENT", label: "Announcements", icon: Tag, count: notices.filter((n) => n.category === "ANNOUNCEMENT").length },
    { id: "GENERAL", label: "General & Policies", icon: Sliders, count: notices.filter((n) => n.category === "GENERAL").length },
  ];

  const filteredNotices = notices.filter((notice) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      notice.title.toLowerCase().includes(q) ||
      notice.content.toLowerCase().includes(q) ||
      notice.publishedBy.toLowerCase().includes(q) ||
      (notice.companyName && notice.companyName.toLowerCase().includes(q))
    );
  });

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case "JOB":
        return "bg-indigo-500/10 text-indigo-600 border-indigo-500/20";
      case "REMINDER":
        return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      case "EVENT":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "ANNOUNCEMENT":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20";
      default:
        return "bg-slate-500/10 text-slate-600 border-slate-500/20";
    }
  };

  const formatRelativeTime = (isoString: string) => {
    const diffHours = Math.round((Date.now() - new Date(isoString).getTime()) / (1000 * 60 * 60));
    if (diffHours < 1) return "Just now";
    if (diffHours === 1) return "1 hour ago";
    if (diffHours < 24) return `${diffHours} hours ago`;
    const days = Math.round(diffHours / 24);
    return days === 1 ? "Yesterday" : `${days} days ago`;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-background border border-indigo-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-indigo-600 text-white shadow-md">
              <Megaphone className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Placement Broadcast & Notices</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Official announcements, drive schedules, eligibility updates, and guidelines from {activeTenant.name}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-3 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements..."
              className="pl-9 bg-background/80"
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Left Category Sidebar + Right Notice List */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left Filter Sidebar */}
        <div className="space-y-2">
          <div className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5" /> Notice Categories
          </div>

          <div className="space-y-1">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "hover:bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {cat.label}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                      isSelected ? "bg-white/20 text-white" : "bg-muted-foreground/10 text-muted-foreground"
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Notice Guidance Box */}
          <div className="p-4 rounded-xl border border-border/70 bg-card/60 text-xs space-y-2 mt-4">
            <div className="font-bold flex items-center gap-1.5 text-indigo-600">
              <Sparkles className="w-3.5 h-3.5" /> High Priority Alert
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Drive schedules and PPT dates are subject to company availability. Check this board daily for venue allocations and slot updates.
            </p>
          </div>
        </div>

        {/* Right Feed: Notices Cards */}
        <div className="md:col-span-3 space-y-3">
          {loading ? (
            <div className="py-16 text-center text-muted-foreground text-sm animate-pulse">
              Loading broadcast notices...
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="p-12 text-center border rounded-2xl border-dashed bg-card/30 space-y-2">
              <Megaphone className="w-8 h-8 mx-auto text-muted-foreground opacity-40" />
              <div className="font-bold text-sm">No notices found</div>
              <p className="text-xs text-muted-foreground">
                There are currently no active announcements matching your selected category.
              </p>
            </div>
          ) : (
            filteredNotices.map((notice) => (
              <div
                key={notice.id}
                onClick={() => setSelectedNotice(notice)}
                className="group p-5 rounded-2xl border border-border/70 bg-card hover:border-primary/40 hover:shadow-md transition-all cursor-pointer space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {notice.isPinned && (
                        <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30">
                          <Pin className="w-3 h-3 fill-amber-500" /> Pinned
                        </span>
                      )}
                      <span
                        className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md border ${getCategoryBadge(
                          notice.category
                        )}`}
                      >
                        {notice.category}
                      </span>
                      {notice.companyName && (
                        <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          <Building2 className="w-3 h-3" /> {notice.companyName}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-bold group-hover:text-primary transition-colors">
                      {notice.title}
                    </h2>
                  </div>

                  <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1 whitespace-nowrap">
                    <Clock className="w-3 h-3" />
                    {formatRelativeTime(notice.createdAt)}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {notice.content}
                </p>

                <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[11px] text-muted-foreground">
                  <span>
                    Posted by: <strong className="text-foreground">{notice.publishedBy}</strong>
                  </span>
                  <span className="flex items-center gap-1 text-primary font-semibold group-hover:translate-x-0.5 transition-transform">
                    Read Details <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Notice Reader Dialog */}
      <Dialog open={!!selectedNotice} onOpenChange={() => setSelectedNotice(null)}>
        {selectedNotice && (
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md border ${getCategoryBadge(
                    selectedNotice.category
                  )}`}
                >
                  {selectedNotice.category}
                </span>
                {selectedNotice.companyName && (
                  <span className="text-xs font-semibold text-muted-foreground">
                    {selectedNotice.companyName}
                  </span>
                )}
                <span className="text-xs text-muted-foreground ml-auto font-mono">
                  {new Date(selectedNotice.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
              <DialogTitle className="text-lg font-bold">{selectedNotice.title}</DialogTitle>
              <DialogDescription className="text-xs">
                Published by {selectedNotice.publishedBy}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4 text-sm leading-relaxed whitespace-pre-line text-foreground/90">
              {selectedNotice.content}
            </div>

            {selectedNotice.category === "JOB" && (
              <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-indigo-600 block">Related Campus Drive</span>
                  <span className="text-muted-foreground">{selectedNotice.driveTitle || "View open application details"}</span>
                </div>
                <Link href="/student/drives">
                  <Button size="sm" className="gap-1 bg-indigo-600 hover:bg-indigo-700 text-white">
                    Apply in Drives <ExternalLink className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setSelectedNotice(null)}>
                Close
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
