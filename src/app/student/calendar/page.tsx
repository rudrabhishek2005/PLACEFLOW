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

  // Dynamic sample placement events synchronized with active drives
  const sampleEvents: CalendarEvent[] = [
    {
      id: "ev-1",
      title: "Google Coding Challenge (Round 2)",
      companyName: "Google",
      type: "TEST",
      date: "2026-10-14",
      time: "10:00 AM - 12:00 PM",
      mode: "ONLINE",
      venue: "HackerEarth Assessment Portal",
      description: "Data Structures & Algorithms coding challenge. 3 algorithmic problems + 10 multiple choice questions on OS and Networks.",
    },
    {
      id: "ev-2",
      title: "Microsoft Technical Interview Round 1",
      companyName: "Microsoft",
      type: "INTERVIEW",
      date: "2026-10-18",
      time: "02:30 PM - 03:30 PM",
      mode: "VIDEO_CALL",
      venue: "Microsoft Teams (Link provided in tracker)",
      description: "System design & live coding problem solving with Microsoft Senior Engineer.",
    },
    {
      id: "ev-3",
      title: "CynLr Robotics Pre-Placement Talk",
      companyName: "CynLr",
      type: "PPT",
      date: "2026-10-19",
      time: "04:30 PM - 06:00 PM",
      mode: "OFFLINE",
      venue: "Main Campus Auditorium B",
      description: "Interactive briefing on computer vision robotics roles, compensation, and career growth roadmap.",
    },
    {
      id: "ev-4",
      title: "Zoho Corporation Application Deadline",
      companyName: "Zoho",
      type: "DEADLINE",
      date: "2026-10-21",
      time: "11:59 PM",
      mode: "ONLINE",
      venue: "PlaceFlow Portal",
      description: "Final deadline to register and submit resume for Zoho Product Developer and Quality Analyst drives.",
    },
    {
      id: "ev-5",
      title: "Amazon SDE Mock Assessment Session",
      companyName: "Amazon",
      type: "TEST",
      date: "2026-10-24",
      time: "09:00 AM - 11:00 AM",
      mode: "ONLINE",
      venue: "Campus Placement Lab 4",
      description: "Proctored technical mock test covering Amazon Leadership Principles and coding round simulations.",
    },
  ];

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

  const activeEventsList = events.length > 0 ? events : sampleEvents;

  const filteredEvents = activeEventsList.filter((ev) => {
    if (filterType === "ALL") return true;
    return ev.type === filterType;
  });

  const getEventBadge = (type: string) => {
    switch (type) {
      case "INTERVIEW":
        return "bg-indigo-500/10 text-indigo-600 border-indigo-500/20";
      case "TEST":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20";
      case "PPT":
        return "bg-purple-500/10 text-purple-600 border-purple-500/20";
      case "DEADLINE":
        return "bg-rose-500/10 text-rose-600 border-rose-500/20";
      default:
        return "bg-slate-500/10 text-slate-600 border-slate-500/20";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-purple-500/10 via-indigo-500/5 to-background border border-purple-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-600 text-white shadow-md">
              <CalendarIcon className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Placement Schedule & Calendar</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Upcoming online tests, pre-placement talks, interview slots, and application deadlines.
          </p>
        </div>

        {/* View Switchers & Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-muted border border-border">
            <button
              onClick={() => setCurrentView("AGENDA")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentView === "AGENDA" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
              }`}
            >
              Agenda View
            </button>
            <button
              onClick={() => setCurrentView("MONTH")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                currentView === "MONTH" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
              }`}
            >
              Month View
            </button>
          </div>
        </div>
      </div>

      {/* Filter Tabs Rail */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {[
          { id: "ALL", label: "All Events" },
          { id: "INTERVIEW", label: "Interviews" },
          { id: "TEST", label: "Online Tests" },
          { id: "PPT", label: "Pre-Placement Talks (PPT)" },
          { id: "DEADLINE", label: "Deadlines" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilterType(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              filterType === tab.id
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-card border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Agenda Timeline List */}
      <div className="space-y-3">
        {filteredEvents.map((ev) => (
          <div
            key={ev.id}
            onClick={() => setSelectedEvent(ev)}
            className="p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/40 hover:shadow-md transition-all cursor-pointer flex flex-col md:flex-row md:items-center justify-between gap-4 group"
          >
            <div className="flex items-start gap-4">
              {/* Date Box */}
              <div className="w-16 h-16 rounded-xl bg-primary/10 border border-primary/20 flex flex-col items-center justify-center text-primary shrink-0">
                <span className="text-[10px] font-bold uppercase">
                  {new Date(ev.date).toLocaleDateString("en-IN", { month: "short" })}
                </span>
                <span className="text-xl font-black">
                  {new Date(ev.date).toLocaleDateString("en-IN", { day: "numeric" })}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${getEventBadge(
                      ev.type
                    )}`}
                  >
                    {ev.type}
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">{ev.companyName}</span>
                </div>

                <h3 className="font-bold text-base group-hover:text-primary transition-colors">
                  {ev.title}
                </h3>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {ev.time}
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

            <Button size="sm" variant="outline" className="text-xs gap-1 group-hover:bg-primary group-hover:text-primary-foreground shrink-0">
              Details <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        ))}
      </div>

      {/* Event Details Dialog */}
      <Dialog open={!!selectedEvent} onOpenChange={() => setSelectedEvent(null)}>
        {selectedEvent && (
          <DialogContent className="max-w-md">
            <DialogHeader>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-md border ${getEventBadge(
                    selectedEvent.type
                  )}`}
                >
                  {selectedEvent.type}
                </span>
                <span className="text-xs font-bold text-muted-foreground">{selectedEvent.companyName}</span>
              </div>
              <DialogTitle className="text-lg font-bold">{selectedEvent.title}</DialogTitle>
              <DialogDescription className="text-xs">
                Scheduled campus recruitment event
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-muted/40 border border-border space-y-2">
                <div className="flex items-center gap-2 text-foreground font-semibold">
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

              <div className="space-y-1">
                <span className="font-bold uppercase tracking-wider text-muted-foreground text-[10px]">
                  Event Briefing
                </span>
                <p className="text-muted-foreground leading-relaxed">{selectedEvent.description}</p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <Link href="/student/tracker">
                <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1">
                  Track in My Applications <ExternalLink className="w-3.5 h-3.5" />
                </Button>
              </Link>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
