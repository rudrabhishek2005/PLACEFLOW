"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import {
  GraduationCap,
  HelpCircle,
  Briefcase,
  Megaphone,
  Bell,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  ArrowRight,
} from "lucide-react";

interface ActiveToast {
  id: string;
  title: string;
  message: string;
  type: string;
  link?: string | null;
  createdAt: string;
  remainingMs: number;
  totalMs: number;
}

// Gentle Web Audio API synthesizer for alert sound
function playNotificationChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    // First chime
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc1.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
    gain1.gain.setValueAtTime(0.12, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start();
    osc1.stop(ctx.currentTime + 0.35);

    // Second harmonious harmonic chime
    setTimeout(() => {
      try {
        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(1046.5, ctx.currentTime); // C6
        gain2.gain.setValueAtTime(0.08, ctx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start();
        osc2.stop(ctx.currentTime + 0.3);
      } catch {}
    }, 120);
  } catch {}
}

export function LiveNotificationToaster() {
  const router = useRouter();
  const { notifications, markNotificationAsRead } = useAppState();
  const [activeToasts, setActiveToasts] = useState<ActiveToast[]>([]);
  const seenIdsRef = useRef<Set<string>>(new Set());
  const isInitializedRef = useRef(false);
  const isPausedRef = useRef<Record<string, boolean>>({});

  // Detect and popup new notifications
  useEffect(() => {
    if (!notifications || notifications.length === 0) return;

    // On initial mount, mark existing notifications as seen (or popup very fresh ones < 60s old)
    if (!isInitializedRef.current) {
      isInitializedRef.current = true;
      const now = Date.now();
      notifications.forEach((n) => {
        seenIdsRef.current.add(n.id);
        const createdAge = now - new Date(n.createdAt).getTime();
        // If unread and created within the last 60 seconds, trigger toast
        if (!n.isRead && createdAge < 60 * 1000) {
          triggerToast(n);
        }
      });
      return;
    }

    // Subsequent updates: check for newly arrived unread notifications
    notifications.forEach((n) => {
      if (!n.isRead && !seenIdsRef.current.has(n.id)) {
        seenIdsRef.current.add(n.id);
        triggerToast(n);
      }
    });
  }, [notifications]);

  const triggerToast = (n: any) => {
    const duration = 8000; // 8 seconds display
    const toast: ActiveToast = {
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type || "INFO",
      link: n.link,
      createdAt: n.createdAt,
      remainingMs: duration,
      totalMs: duration,
    };

    setActiveToasts((prev) => {
      // Limit to 3 concurrent toasts max
      const filtered = prev.filter((t) => t.id !== n.id);
      return [toast, ...filtered].slice(0, 3);
    });

    playNotificationChime();
  };

  const removeToast = (id: string) => {
    setActiveToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleAction = (toast: ActiveToast) => {
    markNotificationAsRead(toast.id);
    removeToast(toast.id);
    if (toast.link) {
      router.push(toast.link);
    }
  };

  // Timer countdown loop
  useEffect(() => {
    if (activeToasts.length === 0) return;

    const interval = setInterval(() => {
      setActiveToasts((prev) =>
        prev
          .map((t) => {
            if (isPausedRef.current[t.id]) return t;
            return { ...t, remainingMs: t.remainingMs - 100 };
          })
          .filter((t) => t.remainingMs > 0)
      );
    }, 100);

    return () => clearInterval(interval);
  }, [activeToasts.length]);

  if (activeToasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-50 flex flex-col gap-3 max-w-sm sm:max-w-md w-full pointer-events-none px-3 sm:px-0"
      aria-live="assertive"
    >
      {activeToasts.map((toast) => {
        const isCgpa =
          toast.title?.toLowerCase().includes("cgpa") ||
          toast.message?.toLowerCase().includes("cgpa");
        const isEnquiry =
          toast.title?.toLowerCase().includes("enquir") ||
          toast.message?.toLowerCase().includes("enquir");
        const isDrive =
          toast.type === "DRIVE" ||
          toast.title?.toLowerCase().includes("drive") ||
          toast.title?.toLowerCase().includes("job");

        // Styling based on category
        let badgeColor = "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/20";
        let cardBorder = "border-indigo-500/30 shadow-indigo-500/10";
        let IconComponent = Bell;
        let categoryLabel = "Notification";
        let ctaText = "View Details";

        if (isCgpa) {
          badgeColor = "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
          cardBorder = "border-amber-500/40 shadow-amber-500/15";
          IconComponent = GraduationCap;
          categoryLabel = "CGPA Request";
          ctaText = toast.link?.includes("admin") ? "Review CGPA Request" : "View Profile";
        } else if (isEnquiry) {
          badgeColor = "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30";
          cardBorder = "border-sky-500/40 shadow-sky-500/15";
          IconComponent = HelpCircle;
          categoryLabel = "Campus Enquiry";
          ctaText = toast.link?.includes("admin") ? "Answer Enquiry" : "View Placement Answer";
        } else if (isDrive) {
          badgeColor = "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
          cardBorder = "border-emerald-500/40 shadow-emerald-500/15";
          IconComponent = Briefcase;
          categoryLabel = "Placement Drive";
          ctaText = "View Drive";
        } else if (toast.type === "SUCCESS") {
          badgeColor = "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
          cardBorder = "border-emerald-500/40 shadow-emerald-500/15";
          IconComponent = CheckCircle2;
          categoryLabel = "Update";
        } else if (toast.type === "WARNING") {
          badgeColor = "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
          cardBorder = "border-amber-500/40 shadow-amber-500/15";
          IconComponent = AlertCircle;
          categoryLabel = "Action Required";
        }

        const progressPercent = Math.max(0, (toast.remainingMs / toast.totalMs) * 100);

        return (
          <div
            key={toast.id}
            onMouseEnter={() => {
              isPausedRef.current[toast.id] = true;
            }}
            onMouseLeave={() => {
              isPausedRef.current[toast.id] = false;
            }}
            className={`pointer-events-auto relative overflow-hidden rounded-2xl bg-card/95 backdrop-blur-xl border ${cardBorder} shadow-2xl transition-all duration-300 animate-in slide-in-from-top-4 fade-in-80`}
          >
            {/* Top countdown progress bar */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-muted">
              <div
                className={`h-full transition-all duration-100 ease-linear ${
                  isCgpa
                    ? "bg-amber-500"
                    : isEnquiry
                    ? "bg-sky-500"
                    : isDrive
                    ? "bg-emerald-500"
                    : "bg-primary"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="p-4 sm:p-5 pt-4">
              {/* Header: Category Badge, Time, and Close */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border ${badgeColor}`}
                  >
                    <IconComponent className="w-3.5 h-3.5" />
                    {categoryLabel}
                  </span>
                  <span className="text-[10px] text-muted-foreground font-medium">Just now</span>
                </div>

                <button
                  onClick={() => {
                    markNotificationAsRead(toast.id);
                    removeToast(toast.id);
                  }}
                  className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                  title="Dismiss"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Title & Body Message */}
              <div className="space-y-1 mb-3.5">
                <h4 className="text-xs sm:text-sm font-bold text-foreground leading-snug line-clamp-2">
                  {toast.title}
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed line-clamp-3">
                  {toast.message}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1 border-t border-border/60">
                {toast.link ? (
                  <button
                    onClick={() => handleAction(toast)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3.5 rounded-xl text-xs font-bold text-white shadow-sm transition-all hover:scale-[1.02] active:scale-[0.98] ${
                      isCgpa
                        ? "bg-amber-600 hover:bg-amber-700 shadow-amber-500/25"
                        : isEnquiry
                        ? "bg-sky-600 hover:bg-sky-700 shadow-sky-500/25"
                        : isDrive
                        ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/25"
                        : "bg-primary hover:bg-primary/90 shadow-primary/25"
                    }`}
                  >
                    <span>{ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      markNotificationAsRead(toast.id);
                      removeToast(toast.id);
                    }}
                    className="flex-1 py-1.5 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
                  >
                    Got it
                  </button>
                )}

                <button
                  onClick={() => {
                    markNotificationAsRead(toast.id);
                    removeToast(toast.id);
                  }}
                  className="py-2 px-3 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                >
                  Mark Read
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
