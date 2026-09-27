/**
 * RFC 5545 Compliant iCalendar (.ics) Generator for PlaceFlow
 * Pushes drive deadlines, PPT talks, coding tests, and interview rounds into Google, Apple, and Outlook calendars.
 */

export interface CalendarEventPayload {
  title: string;
  description: string;
  location?: string;
  startDate: Date;
  endDate?: Date;
  url?: string;
  organizerName?: string;
  organizerEmail?: string;
}

function formatIcsDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

export function generateIcsContent(events: CalendarEventPayload[]): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//PlaceFlow//Campus Placement Management SaaS//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:PlaceFlow Placement Schedule",
    "X-WR-TIMEZONE:UTC",
  ];

  for (const event of events) {
    const start = formatIcsDate(event.startDate);
    const end = formatIcsDate(
      event.endDate || new Date(event.startDate.getTime() + 60 * 60 * 1000)
    );
    const uid = `placeflow-${Date.now()}-${Math.random().toString(36).slice(2, 9)}@placeflow.in`;

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${formatIcsDate(new Date())}`);
    lines.push(`DTSTART:${start}`);
    lines.push(`DTEND:${end}`);
    lines.push(`SUMMARY:${event.title.replace(/,/g, "\\,").replace(/;/g, "\\;")}`);
    lines.push(`DESCRIPTION:${(event.description || "").replace(/\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;")}`);
    if (event.location) {
      lines.push(`LOCATION:${event.location.replace(/,/g, "\\,").replace(/;/g, "\\;")}`);
    }
    if (event.url) {
      lines.push(`URL:${event.url}`);
    }
    if (event.organizerName && event.organizerEmail) {
      lines.push(`ORGANIZER;CN=${event.organizerName}:mailto:${event.organizerEmail}`);
    }

    // Set 30-minute reminder alarm
    lines.push("BEGIN:VALARM");
    lines.push("TRIGGER:-PT30M");
    lines.push("ACTION:DISPLAY");
    lines.push(`DESCRIPTION:Reminder: ${event.title}`);
    lines.push("END:VALARM");

    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/**
 * Generates a direct Google Calendar Web Intent URL
 */
export function generateGoogleCalendarUrl(event: CalendarEventPayload): string {
  const start = formatIcsDate(event.startDate);
  const end = formatIcsDate(
    event.endDate || new Date(event.startDate.getTime() + 60 * 60 * 1000)
  );

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${start}/${end}`,
    details: `${event.description}\n\nAccess Placement Portal: ${event.url || "https://placeflow.in"}`,
    location: event.location || "Campus Placement Cell / Online",
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
