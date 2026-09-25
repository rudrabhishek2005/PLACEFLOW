import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export interface CalendarEvent {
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

// In-memory calendar events state
let calendarEventsStore: CalendarEvent[] = [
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

// GET /api/calendar - List all events with optional filters
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const company = searchParams.get("company")?.toLowerCase();

    let items = [...calendarEventsStore];

    if (type && type !== "ALL") {
      items = items.filter((ev) => ev.type === type);
    }
    if (company) {
      items = items.filter((ev) => ev.companyName.toLowerCase().includes(company));
    }

    // Sort by date ascending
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
    } = body;

    if (!title || !companyName || !date || !time) {
      return NextResponse.json(
        { success: false, error: "Title, company name, date, and time are required." },
        { status: 400 }
      );
    }

    const newEvent: CalendarEvent = {
      id: `ev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title,
      companyName,
      type,
      date,
      time,
      mode,
      venue: venue || (mode === "ONLINE" ? "Online Portal" : "Campus Placement Hall"),
      description: description || "",
      meetingLink,
      driveId,
    };

    calendarEventsStore.push(newEvent);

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
    const { id, title, companyName, type, date, time, mode, venue, description, meetingLink } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Event ID is required." }, { status: 400 });
    }

    const index = calendarEventsStore.findIndex((e) => e.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, error: "Event not found." }, { status: 404 });
    }

    calendarEventsStore[index] = {
      ...calendarEventsStore[index],
      ...(title !== undefined && { title }),
      ...(companyName !== undefined && { companyName }),
      ...(type !== undefined && { type }),
      ...(date !== undefined && { date }),
      ...(time !== undefined && { time }),
      ...(mode !== undefined && { mode }),
      ...(venue !== undefined && { venue }),
      ...(description !== undefined && { description }),
      ...(meetingLink !== undefined && { meetingLink }),
    };

    return NextResponse.json({
      success: true,
      message: "Event updated successfully.",
      data: calendarEventsStore[index],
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
