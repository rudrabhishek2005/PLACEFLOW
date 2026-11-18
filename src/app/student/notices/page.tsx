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
  ArrowRight,
  Radio,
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
    { id: "ALL", label: "All Broadcasts", icon: Megaphone, count: notices.length },
    { id: "JOB", label: "Drive Alerts", icon: Briefcase, count: notices.filter((n) => n.category === "JOB").length },
    { id: "REMINDER", label: "Urgent Deadlines", icon: Bell, count: notices.filter((n) => n.category === "REMINDER").length },
    { id: "EVENT", label: "Talks & PPTs", icon: Calendar, count: notices.filter((n) => n.category === "EVENT").length },
    { id: "ANNOUNCEMENT", label: "Announcements", icon: Tag, count: notices.filter((n) => n.category === "ANNOUNCEMENT").length },
    { id: "GENERAL", label: "Cell Policies", icon: Sliders, count: notices.filter((n) => n.category === "GENERAL").length },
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
        return "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30";
      case "REMINDER":
        return "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30";
      case "EVENT":
        return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
      case "ANNOUNCEMENT":
        return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
      default:
        return "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30";
    }
  };

  const formatRelativeTime = (isoString: string) => {
    const diffHours = Math.round((Date.now() - new Date(isoString).getTime()) / (1000 * 60 * 60));
    if (diffHours < 1) return "Just now";
    if (diffHours === 1) return "1 hr ago";
    if (diffHours < 24) return `${diffHours} hrs ago`;
    const days = Math.round(diffHours / 24);
    return days === 1 ? "Yesterday" : `${days}d ago`;
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Header Visual Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-900/40 via-purple-900/20 to-card border border-indigo-500/20 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-12 w-64 h-64 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/30 text-xs font-bold shadow-2xs">
              <Radio className="w-3.5 h-3.5 animate-pulse text-rose-500" />
              <span>Official TPO Notice Board</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Placement Broadcasts &amp; Notices
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Real-time drive notifications, PPT slots, venue allocations, and eligibility updates dispatched directly by {activeTenant.name}.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search announcements, topics..."
              className="pl-10 h-10 text-xs rounded-xl bg-background/80 border-border/80 focus-visible:ring-indigo-500 backdrop-blur-md shadow-xs"
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Left Category Sidebar + Right Notice Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left Filter Sidebar */}
        <div className="space-y-3">
          <div className="p-1 rounded-2xl bg-card border border-border/80 space-y-1 shadow-xs">
            <div className="px-3 py-2 text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 border-b border-border/60">
              <Filter className="w-3 h-3 text-primary" /> Notice Channels
            </div>

            <div className="p-1.5 space-y-1">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isSelected = selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isSelected
                        ? "bg-primary text-primary-foreground shadow-sm font-bold"
                        : "hover:bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5" />
                      {cat.label}
                    </span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                        isSelected ? "bg-white/20 text-white font-bold" : "bg-muted-foreground/10 text-muted-foreground"
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick Notice Guidance Box */}
          <div className="p-4 rounded-2xl border border-indigo-500/20 bg-indigo-500/5 text-xs space-y-2">
            <div className="font-bold flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-3.5 h-3.5" /> Pro-Tip for Candidates
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Assessment schedules &amp; shortlist results are pushed live here. Bookmark this page on interview days for instant venue announcements.
            </p>
          </div>
        </div>

        {/* Right Feed: Notices Cards */}
        <div className="md:col-span-3 space-y-3.5">
          {loading ? (
            <div className="py-20 text-center text-muted-foreground text-sm animate-pulse space-y-2">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin mx-auto" />
              <p>Fetching broadcast notices...</p>
            </div>
          ) : filteredNotices.length === 0 ? (
            <div className="py-12">
              <EmptyState
                icon={Megaphone}
                title="No Broadcasts Found"
                description="There are currently no announcements matching your selected category or filter. Check back soon for new updates."
                action={
                  selectedCategory !== "ALL" || searchQuery ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedCategory("ALL");
                        setSearchQuery("");
                      }}
                      className="rounded-xl text-xs"
                    >
                      Reset Notice Filters
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            filteredNotices.map((notice) => (
              <div
                key={notice.id}
                onClick={() => setSelectedNotice(notice)}
                className={`group p-5 sm:p-6 rounded-3xl border transition-all duration-300 cursor-pointer space-y-3.5 hover:-translate-y-0.5 ${
                  notice.isPinned
                    ? "bg-gradient-to-r from-amber-500/10 via-card to-card border-amber-500/40 shadow-md"
                    : "bg-card border-border/80 hover:border-primary/50 hover:shadow-lg"
                }`}
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      {notice.isPinned && (
                        <span className="flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40">
                          <Pin className="w-3 h-3 fill-amber-500" /> Pinned
                        </span>
                      )}
                      <span
                        className={`text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-lg border ${getCategoryBadge(
                          notice.category
                        )}`}
                      >
                        {notice.category}
                      </span>
                      {notice.companyName && (
                        <span className="text-[11px] font-bold text-foreground flex items-center gap-1 bg-muted px-2 py-0.5 rounded-md">
                          <Building2 className="w-3 h-3 text-primary" /> {notice.companyName}
                        </span>
                      )}
                    </div>

                    <h2 className="text-base font-extrabold text-foreground group-hover:text-primary transition-colors leading-snug">
                      {notice.title}
                    </h2>
                  </div>

                  <span className="text-[11px] text-muted-foreground font-mono flex items-center gap-1 whitespace-nowrap shrink-0">
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    {formatRelativeTime(notice.createdAt)}
                  </span>
                </div>

                <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                  {notice.content}
                </p>

                <div className="flex items-center justify-between pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                  <span>
                    Posted by: <strong className="text-foreground">{notice.publishedBy}</strong>
                  </span>
                  <span className="flex items-center gap-1 text-primary font-bold group-hover:translate-x-1 transition-transform">
                    Read Notice <ChevronRight className="w-3.5 h-3.5" />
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
          <DialogContent className="max-w-xl rounded-3xl p-6 sm:p-7">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span
                  className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md border ${getCategoryBadge(
                    selectedNotice.category
                  )}`}
                >
                  {selectedNotice.category}
                </span>
                {selectedNotice.companyName && (
                  <span className="text-xs font-bold text-foreground flex items-center gap-1">
                    <Building2 className="w-3 h-3 text-primary" /> {selectedNotice.companyName}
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
              <DialogTitle className="text-xl font-black text-foreground">{selectedNotice.title}</DialogTitle>
              <DialogDescription className="text-xs">
                Official announcement from {selectedNotice.publishedBy}
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4 text-xs sm:text-sm leading-relaxed whitespace-pre-line text-foreground/90 max-h-[60vh] overflow-y-auto pr-1">
              {selectedNotice.content}
            </div>

            {selectedNotice.category === "JOB" && (
              <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-indigo-600 dark:text-indigo-400 block text-sm">Related Campus Drive</span>
                  <span className="text-muted-foreground text-[11px]">{selectedNotice.driveTitle || "View active application details"}</span>
                </div>
                <Link href="/student/drives">
                  <Button size="sm" className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md">
                    Apply in Drives <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </Link>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setSelectedNotice(null)} className="rounded-xl">
                Close
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
