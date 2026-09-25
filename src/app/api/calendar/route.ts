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

// In-memory calendar events state initialized empty
let calendarEventsStore: CalendarEvent[] = [];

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
