import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface CalendarEvent {
  id: string;
  title: string;
  companyName: string;
  type: "INTERVIEW" | "TEST" | "PPT" | "DEADLINE";
  date: string; // YYYY-MM-DD
  time: string;
  mode: "ONLINE" | "OFFLINE" | "VIDEO_CALL" | "HYBRID";
  venue: string;
  description: string;
  driveId?: string;
  meetingLink?: string;
  tenantId?: string | null;
}

// In-memory calendar events state
let calendarEventsStore: CalendarEvent[] = [];

// Helper to sync Drive PPT and Round schedules directly into the placement calendar
export function syncDriveCalendarEvents(drive: {
  id: string;
  companyName: string;
  roleTitle?: string;
  tenantId?: string | null;
  ctcLpa?: number | null;
  ctcRange?: string | null;
  pptDate?: string | Date | null;
  pptTime?: string | null;
  pptMode?: string | null;
  pptVenue?: string | null;
  pptMeetingLink?: string | null;
  rounds?: any[];
}) {
  const ctcDisplay = drive.ctcRange || (drive.ctcLpa ? `${drive.ctcLpa} LPA` : "");

  // 1. Sync PPT Event if pptDate is present
  if (drive.pptDate) {
    const pptDateStr = typeof drive.pptDate === "string" ? drive.pptDate.slice(0, 10) : drive.pptDate.toISOString().slice(0, 10);
    const pptId = `cal_ppt_${drive.id}`;
    const existingPptIdx = calendarEventsStore.findIndex((e) => e.id === pptId || (e.driveId === drive.id && e.type === "PPT"));

    const pptEvent: CalendarEvent = {
      id: pptId,
      title: `Pre-Placement Talk (PPT) - ${drive.companyName}`,
      companyName: drive.companyName,
      type: "PPT",
      date: pptDateStr,
      time: drive.pptTime || "10:00 AM",
      mode: (drive.pptMode as any) || "ONLINE",
      venue: drive.pptVenue || drive.pptMeetingLink || "Online Portal / Campus Placement Hall",
      description: `Official Pre-Placement Talk (PPT) for ${drive.companyName} (${drive.roleTitle || "Drive"})${ctcDisplay ? ` · CTC: ₹${ctcDisplay}` : ""}.`,
      meetingLink: drive.pptMeetingLink || undefined,
      driveId: drive.id,
      tenantId: drive.tenantId || null,
    };

    if (existingPptIdx !== -1) {
      calendarEventsStore[existingPptIdx] = pptEvent;
    } else {
      calendarEventsStore.push(pptEvent);
    }
  }

  // 2. Sync Round events if rounds with dates are present
  if (drive.rounds && Array.isArray(drive.rounds)) {
    drive.rounds.forEach((r: any, idx: number) => {
      if (r.date) {
        const roundDateStr = typeof r.date === "string" ? r.date.slice(0, 10) : new Date(r.date).toISOString().slice(0, 10);
        const roundId = `cal_round_${drive.id}_${r.roundNumber || idx + 1}`;
        const roundNum = r.roundNumber || idx + 1;
        const roundName = r.name || `Round ${roundNum}`;
        const isInterview = roundName.toLowerCase().includes("interview") || roundName.toLowerCase().includes("hr") || roundName.toLowerCase().includes("technical");

        const roundEvent: CalendarEvent = {
          id: roundId,
          title: `Round ${roundNum}: ${roundName} - ${drive.companyName}`,
          companyName: drive.companyName,
          type: isInterview ? "INTERVIEW" : "TEST",
          date: roundDateStr,
          time: r.time || "10:00 AM",
          mode: (r.mode as any) || "ONLINE",
          venue: r.venue || (r.mode === "ONLINE" ? "Online Testing Portal" : "Campus Assessment Lab"),
          description: `${roundName} for ${drive.companyName} (${drive.roleTitle || "Drive"}).`,
          driveId: drive.id,
          tenantId: drive.tenantId || null,
        };

        const existingRoundIdx = calendarEventsStore.findIndex((e) => e.id === roundId);
        if (existingRoundIdx !== -1) {
          calendarEventsStore[existingRoundIdx] = roundEvent;
        } else {
          calendarEventsStore.push(roundEvent);
        }
      }
    });
  }
}

// GET /api/calendar - List all events with optional filters & DB drive sync
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const tenantId = searchParams.get("tenantId");
    const company = searchParams.get("company")?.toLowerCase();

    // Load active drives from DB to guarantee PPT and rounds are on calendar
    try {
      const dbDrives = await prisma.drive.findMany({
        where: {
          status: { in: ["PUBLISHED", "ONGOING"] },
          ...(tenantId && tenantId !== "ALL" ? { tenantId } : {}),
        },
        include: { rounds: true },
      });

      for (const d of dbDrives) {
        syncDriveCalendarEvents({
          id: d.id,
          companyName: d.companyName,
          roleTitle: d.roleTitle,
          tenantId: d.tenantId,
          ctcLpa: d.ctcLpa,
          ctcRange: (d as any).ctcRange || null,
          pptDate: (d as any).pptDate || null,
          pptTime: (d as any).pptTime || null,
          pptMode: (d as any).pptMode || null,
          pptVenue: (d as any).pptVenue || null,
          pptMeetingLink: (d as any).pptMeetingLink || null,
          rounds: d.rounds,
        });
      }
    } catch {
      // ignore
    }

    // Deduplicate calendar events by id
    const seenMap = new Map<string, CalendarEvent>();
    for (const item of calendarEventsStore) {
      if (tenantId && tenantId !== "ALL" && item.tenantId && item.tenantId !== tenantId) {
        continue;
      }
      seenMap.set(item.id, item);
    }

    let items = Array.from(seenMap.values());

    if (type && type !== "ALL") {
      items = items.filter((ev) => ev.type === type);
    }
    if (company) {
      items = items.filter((ev) => ev.companyName.toLowerCase().includes(company));
    }

    // Sort by date ascending, then time
    items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    return NextResponse.json({ success: true, data: items });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/calendar - Placement Officer adds a new calendar event / schedule slot
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      title,
      companyName,
      type = "INTERVIEW",
      date,
      time,
      mode = "ONLINE",
      venue,
      description,
      meetingLink,
      driveId,
      tenantId,
    } = body;

    if (!title || !companyName || !date || !time) {
      return NextResponse.json(
        { success: false, error: "Title, company name, date, and time are required." },
        { status: 400 }
      );
    }

    const newEvent: CalendarEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title: title.trim(),
      companyName: companyName.trim(),
      type,
      date,
      time,
      mode,
      venue: venue || (mode === "ONLINE" ? "Online Portal" : "Campus Placement Hall"),
      description: description || "",
      meetingLink,
      driveId,
      tenantId: tenantId || null,
    };

    calendarEventsStore.push(newEvent);

    // Create notifications for students
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", status: "ACTIVE", ...(tenantId ? { tenantId } : {}) },
        select: { id: true },
      });
      if (students.length > 0) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: tenantId || null,
            title: `📅 Scheduled: ${newEvent.title} (${companyName})`,
            message: `${type} scheduled on ${date} at ${time}. Venue / Platform: ${newEvent.venue}.`,
            type: "INFO",
            link: "/student/calendar",
          })),
        });
      }
    } catch (notifErr) {
      console.error("Failed to persist calendar notification:", notifErr);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Placement schedule slot added successfully!",
        data: newEvent,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/calendar - Placement Officer updates an event (reschedule date/time, venue)
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, title, companyName, type, date, time, mode, venue, description, meetingLink, tenantId } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Event ID is required." }, { status: 400 });
    }

    const index = calendarEventsStore.findIndex((e) => e.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, error: "Event not found." }, { status: 404 });
    }

    calendarEventsStore[index] = {
      ...calendarEventsStore[index],
      ...(title !== undefined && { title: title.trim() }),
      ...(companyName !== undefined && { companyName: companyName.trim() }),
      ...(type !== undefined && { type }),
      ...(date !== undefined && { date }),
      ...(time !== undefined && { time }),
      ...(mode !== undefined && { mode }),
      ...(venue !== undefined && { venue }),
      ...(description !== undefined && { description }),
      ...(meetingLink !== undefined && { meetingLink }),
    };

    const updated = calendarEventsStore[index];

    // Create notifications for students
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", status: "ACTIVE", ...(tenantId ? { tenantId } : {}) },
        select: { id: true },
      });
      if (students.length > 0) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: tenantId || null,
            title: `📅 Rescheduled: ${updated.title} (${updated.companyName})`,
            message: `Event was updated to ${updated.date} at ${updated.time} (${updated.venue}).`,
            type: "INFO",
            link: "/student/calendar",
          })),
        });
      }
    } catch (notifErr) {
      console.error("Failed to persist calendar reschedule notification:", notifErr);
    }

    return NextResponse.json({
      success: true,
      message: "Event updated successfully.",
      data: updated,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/calendar - Placement Officer deletes an event
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Event ID is required." }, { status: 400 });
    }

    calendarEventsStore = calendarEventsStore.filter((e) => e.id !== id);

    return NextResponse.json({
      success: true,
      message: "Schedule event deleted successfully.",
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
