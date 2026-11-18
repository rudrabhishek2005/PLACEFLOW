"use client";

import React, { useState, useEffect } from "react";
import { useAppState } from "@/lib/store-context";
import {
  Calendar as CalendarIcon,
  PlusCircle,
  Trash2,
  Edit3,
  Clock,
  MapPin,
  Video,
  Building2,
  CheckCircle2,
  Search,
  Filter,
  ExternalLink,
  ChevronRight,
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
  meetingLink?: string;
}

export default function AdminCalendarPage() {
  const { activeTenant, drives } = useAppState();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    companyName: "",
    type: "INTERVIEW" as CalendarEvent["type"],
    date: new Date().toISOString().split("T")[0],
    time: "10:00 AM - 12:00 PM",
    mode: "ONLINE" as CalendarEvent["mode"],
    venue: "Main Campus Placement Hall",
    description: "",
    meetingLink: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const fetchEvents = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/calendar");
      const json = await res.json();
      if (json.success) {
        setEvents(json.data || []);
      }
    } catch (e) {
      console.error("Failed to load events:", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormData({
      title: "",
      companyName: drives[0]?.companyName || "",
      type: "INTERVIEW",
      date: new Date().toISOString().split("T")[0],
      time: "10:00 AM - 11:30 AM",
      mode: "ONLINE",
      venue: "Online Assessment Portal",
      description: "",
      meetingLink: "",
    });
    setIsModalOpen(true);
  };

  const openEditModal = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setFormData({
      title: ev.title,
      companyName: ev.companyName,
      type: ev.type,
      date: ev.date,
      time: ev.time,
      mode: ev.mode,
      venue: ev.venue,
      description: ev.description || "",
      meetingLink: ev.meetingLink || "",
    });
    setIsModalOpen(true);
  };

  const [eventToDelete, setEventToDelete] = useState<CalendarEvent | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentData = { ...formData };
    setIsModalOpen(false);

    if (editingEvent) {
      // Optimistic edit
      const targetId = editingEvent.id;
      setEvents((prev) =>
        prev.map((ev) => (ev.id === targetId ? { ...ev, ...currentData } : ev))
      );
      toast.success("Calendar event updated!");

      try {
        const res = await fetch("/api/calendar", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: targetId,
            ...currentData,
          }),
        });
        if (!res.ok) {
          toast.error("Failed to sync event to server.");
        }
      } catch {
        toast.error("Network error while updating event.");
      }
    } else {
      // Optimistic create
      const tempId = `temp-ev-${Date.now()}`;
      const optimisticEv: CalendarEvent = {
        id: tempId,
        ...currentData,
      };
      setEvents((prev) => [optimisticEv, ...prev]);
      toast.success("Event added to campus calendar!");

      try {
        const res = await fetch("/api/calendar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(currentData),
        });
        const json = await res.json();
        if (json.success && json.data) {
          setEvents((prev) =>
            prev.map((ev) => (ev.id === tempId ? { ...ev, ...json.data } : ev))
          );
        } else {
          setEvents((prev) => prev.filter((ev) => ev.id !== tempId));
          toast.error(json.error || "Failed to create event.");
        }
      } catch {
        setEvents((prev) => prev.filter((ev) => ev.id !== tempId));
        toast.error("Network error while creating event.");
      }
    }
  };

  const handleExecuteDelete = (ev: CalendarEvent) => {
    const deleted = ev;
    // Optimistic remove
    setEvents((prev) => prev.filter((e) => e.id !== deleted.id));

    let isUndone = false;
    toast.action(`Event "${deleted.title}" removed.`, {
      label: "Undo",
      onClick: () => {
        isUndone = true;
        setEvents((prev) => [deleted, ...prev]);
      },
    });

    setTimeout(async () => {
      if (isUndone) return;
      try {
        const res = await fetch(`/api/calendar?id=${deleted.id}`, { method: "DELETE" });
        if (!res.ok) {
          setEvents((prev) => [deleted, ...prev]);
          toast.error("Failed to delete event from database.");
        }
      } catch {
        setEvents((prev) => [deleted, ...prev]);
        toast.error("Network error while deleting event.");
      }
    }, 1500);
  };

  const filteredEvents = events.filter((ev) => {
    const matchesType = typeFilter === "ALL" || ev.type === typeFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      ev.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.companyName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.venue.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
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
      {/* Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-purple-600/10 via-indigo-600/5 to-background border border-purple-500/20">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-purple-600 text-white shadow-md">
              <CalendarIcon className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-black tracking-tight">Placement Schedule Manager</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Schedule upcoming PPTs, assessments, interviews, and deadlines. All changes sync in real-time to student calendars.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            onClick={openCreateModal}
            className="bg-purple-600 hover:bg-purple-700 text-white text-xs gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4" /> Schedule New Event
          </Button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" /> {feedbackMsg}
          </span>
          <button onClick={() => setFeedbackMsg(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Total Events</span>
            <div className="text-2xl font-black text-foreground">{events.length}</div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Interviews</span>
            <div className="text-2xl font-black text-indigo-600">
              {events.filter((e) => e.type === "INTERVIEW").length}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Online Tests</span>
            <div className="text-2xl font-black text-amber-600">
              {events.filter((e) => e.type === "TEST").length}
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-xl border-border shadow-xs">
          <CardContent className="p-4 space-y-1">
            <span className="text-[10px] uppercase font-bold text-muted-foreground">Pre-Placement Talks</span>
            <div className="text-2xl font-black text-purple-600">
              {events.filter((e) => e.type === "PPT").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto">
          {[
            { id: "ALL", label: "All Events" },
            { id: "INTERVIEW", label: "Interviews" },
            { id: "TEST", label: "Online Tests" },
            { id: "PPT", label: "PPT Sessions" },
            { id: "DEADLINE", label: "Deadlines" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                typeFilter === tab.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search company or venue..."
            className="pl-9 text-xs"
          />
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-3">
        {filteredEvents.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={CalendarIcon}
              title="No Calendar Events Scheduled"
              description="No recruitment events, assessment tests, or interview slots have been scheduled yet. Create an event to notify students and enable calendar sync."
              action={
                <Button size="sm" onClick={openCreateModal} className="rounded-xl text-xs gap-1.5 shadow-md">
                  <PlusCircle className="w-4 h-4" /> Schedule First Event
                </Button>
              }
            />
          </div>
        ) : (
          filteredEvents.map((ev) => (
            <div
              key={ev.id}
              className="p-5 rounded-2xl border border-border/80 bg-card hover:border-primary/40 hover:shadow-xs transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 group"
            >
              <div className="flex items-start gap-4">
                {/* Date Box */}
                <div className="w-16 h-16 rounded-xl bg-purple-500/10 border border-purple-500/20 flex flex-col items-center justify-center text-purple-600 shrink-0">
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
                    <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> {ev.companyName}
                    </span>
                  </div>

                  <h3 className="font-bold text-base text-foreground">{ev.title}</h3>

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

              {/* Action Buttons for Campus Placement Officer */}
              <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(ev)}
                  className="text-xs gap-1"
                  title="Reschedule / Edit event"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Reschedule</span>
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setEventToDelete(ev)}
                  className="text-xs gap-1 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/20 border-rose-500/20 cursor-pointer"
                  title="Cancel / Delete event"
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
              {editingEvent ? "Reschedule / Edit Event" : "Schedule New Placement Event"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Event will be instantly visible on student calendars.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 py-2 text-xs">
            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Event Title *</label>
              <Input
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g. Google Coding Challenge (Round 2)"
                className="text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Company Name *</label>
                <Input
                  required
                  value={formData.companyName}
                  onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                  placeholder="e.g. Google, Microsoft"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Event Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs"
                >
                  <option value="INTERVIEW">Interview Round</option>
                  <option value="TEST">Online Assessment / Test</option>
                  <option value="PPT">Pre-Placement Talk (PPT)</option>
                  <option value="DEADLINE">Application Deadline</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Event Date *</label>
                <Input
                  type="date"
                  required
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Time Slot *</label>
                <Input
                  required
                  value={formData.time}
                  onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                  placeholder="e.g. 10:00 AM - 12:00 PM"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Mode</label>
                <select
                  value={formData.mode}
                  onChange={(e) => setFormData({ ...formData, mode: e.target.value as any })}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs"
                >
                  <option value="ONLINE">Online Platform</option>
                  <option value="OFFLINE">Offline / Campus Hall</option>
                  <option value="VIDEO_CALL">Video Call (Teams/Meet)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-foreground">Venue / Platform *</label>
                <Input
                  required
                  value={formData.venue}
                  onChange={(e) => setFormData({ ...formData, venue: e.target.value })}
                  placeholder="e.g. HackerEarth / Lab 4 / Auditorium B"
                  className="text-xs"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-foreground">Event Briefing / Description</label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Details on topics tested, guidelines, dress code, or instructions..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs shadow-2xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                size="sm"
                className="bg-purple-600 hover:bg-purple-700 text-white gap-1.5"
              >
                {editingEvent ? "Save Changes" : "Publish Event"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Accessible Confirmation Dialog */}
      <ConfirmDialog
        open={!!eventToDelete}
        onOpenChange={(open) => !open && setEventToDelete(null)}
        title="Cancel Calendar Event"
        itemName={eventToDelete?.title}
        description={`Are you sure you want to remove the placement event "${eventToDelete?.title}" from the calendar? This will cancel the schedule.`}
        confirmLabel="Remove Event"
        onConfirm={() => {
          if (eventToDelete) handleExecuteDelete(eventToDelete);
        }}
      />
    </div>
  );
}
