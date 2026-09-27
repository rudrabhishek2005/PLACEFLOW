"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Video,
  Building2,
  Briefcase,
  Users,
  Sparkles,
  ExternalLink,
  Filter,
  CheckCircle2,
  ArrowRight,
  Download,
  Share2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface CalendarEvent {
  id: string;
  title: string;
  companyName: string;
  type: "INTERVIEW" | "TEST" | "PPT" | "DEADLINE";
  date: string; // YYYY-MM-DD
  time: string;
  mode: "ONLINE" | "OFFLINE" | "VIDEO_CALL";
  venue: string;
  description: string;
  driveId?: string;
}

export default function StudentCalendarPage() {
  const { drives, activeTenant } = useAppState();
  const [currentView, setCurrentView] = useState<"MONTH" | "AGENDA">("AGENDA");
  const [filterType, setFilterType] = useState<string>("ALL");
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  React.useEffect(() => {
    fetch("/api/calendar")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setEvents(json.data);
        }
      })
      .catch((e) => console.error("Could not fetch calendar:", e))
      .finally(() => setIsLoading(false));
  }, []);

  const filteredEvents = events.filter((ev) => {
    if (filterType === "ALL") return true;
    return ev.type === filterType;
  });

  const getEventBadge = (type: string) => {
    switch (type) {
      case "INTERVIEW":
        return "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30";
      case "TEST":
        return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
      case "PPT":
        return "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30";
      case "DEADLINE":
        return "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30";
      default:
        return "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-900/40 via-indigo-900/20 to-card border border-purple-500/20 p-6 sm:p-8 shadow-xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 w-72 h-72 rounded-full bg-purple-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/4 -mb-12 w-64 h-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/30 text-xs font-bold shadow-2xs">
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Drive Scheduling &amp; Timetable</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Placement Schedule &amp; Calendar
            </h1>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              Upcoming pre-placement talks, coding round assessments, personal interview slots, and registration deadlines.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <a
              href="/api/calendar/ics"
              download="PlaceFlow_Placement_Schedule.ics"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 hover:bg-purple-500/25 transition-all shadow-2xs"
              title="Download RFC 5545 iCalendar file compatible with Google Calendar, Apple Calendar, and Outlook"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Sync to Calendar (.ics)</span>
            </a>

            <div className="flex items-center p-1 rounded-2xl bg-card border border-border shadow-xs">
              <button
                onClick={() => setCurrentView("AGENDA")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  currentView === "AGENDA" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Agenda View
              </button>
              <button
                onClick={() => setCurrentView("MONTH")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  currentView === "MONTH" ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Month View
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs Rail */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[
          { id: "ALL", label: "All Events" },
          { id: "INTERVIEW", label: "🎯 Interviews" },
          { id: "TEST", label: "💻 Online Tests" },
          { id: "PPT", label: "📢 Pre-Placement Talks (PPT)" },
          { id: "DEADLINE", label: "⏰ Deadlines" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterType(tab.id)}
            className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all whitespace-nowrap ${
              filterType === tab.id
                ? "bg-primary text-primary-foreground shadow-md scale-[1.02]"
                : "bg-card border border-border/80 text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Agenda Timeline List */}
      <div className="space-y-3.5">
        {filteredEvents.length === 0 ? (
          <div className="p-16 text-center rounded-3xl border border-dashed border-border bg-card/40 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <CalendarIcon className="w-6 h-6 opacity-60" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-foreground">No events scheduled</p>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Upcoming tests, talks, and interview slots will appear here once published by the Placement Cell.
              </p>
            </div>
          </div>
        ) : (
          filteredEvents.map((ev) => (
            <div
              key={ev.id}
              onClick={() => setSelectedEvent(ev)}
              className="p-5 sm:p-6 rounded-3xl border border-border/80 bg-card hover:border-primary/50 hover:shadow-xl transition-all duration-300 cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:-translate-y-0.5"
            >
              <div className="flex items-start gap-4.5">
                {/* Date Box */}
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/15 via-primary/10 to-transparent border border-primary/20 flex flex-col items-center justify-center text-primary shrink-0 shadow-xs">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider">
                    {new Date(ev.date).toLocaleDateString("en-IN", { month: "short" })}
                  </span>
                  <span className="text-2xl font-black">
                    {new Date(ev.date).toLocaleDateString("en-IN", { day: "numeric" })}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] uppercase font-extrabold tracking-wider px-2.5 py-0.5 rounded-md border ${getEventBadge(
                        ev.type
                      )}`}
                    >
                      {ev.type}
                    </span>
                    <span className="text-xs font-extrabold text-foreground">{ev.companyName}</span>
                  </div>

                  <h3 className="font-extrabold text-base text-foreground group-hover:text-primary transition-colors leading-snug">
                    {ev.title}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-primary" /> {ev.time}
                    </span>
                    <span className="flex items-center gap-1">
                      {ev.mode === "VIDEO_CALL" ? (
                        <Video className="w-3.5 h-3.5 text-indigo-500" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      {ev.venue}
                    </span>
                  </div>
                </div>
              </div>

              <Button size="sm" variant="outline" className="text-xs font-bold gap-1 group-hover:bg-primary group-hover:text-primary-foreground shrink-0 rounded-xl">
                Details <ChevronRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))
        )}
      </div>

      {/* Event Details Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        {selectedEvent && (
          <DialogContent className="max-w-md rounded-3xl p-6 sm:p-7">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1.5">
                <span
                  className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md border ${getEventBadge(
                    selectedEvent.type
                  )}`}
                >
                  {selectedEvent.type}
                </span>
                <span className="text-xs font-bold text-foreground">{selectedEvent.companyName}</span>
              </div>
              <DialogTitle className="text-xl font-black text-foreground">{selectedEvent.title}</DialogTitle>
              <DialogDescription className="text-xs">
                Scheduled campus recruitment event
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-3.5 text-xs">
              <div className="p-4 rounded-2xl bg-muted/40 border border-border space-y-2">
                <div className="flex items-center gap-2 text-foreground font-bold">
                  <Clock className="w-4 h-4 text-primary" />
                  {new Date(selectedEvent.date).toLocaleDateString("en-IN", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}{" "}
                  · {selectedEvent.time}
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-4 h-4 text-primary" />
                  {selectedEvent.venue} ({selectedEvent.mode})
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold uppercase tracking-wider text-muted-foreground text-[10px]">
                  Event Instructions
                </span>
                <p className="text-muted-foreground leading-relaxed">{selectedEvent.description}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Link href="/student/tracker">
                <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 rounded-xl shadow-md">
                  Track in Applications <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
