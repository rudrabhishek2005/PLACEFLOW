import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateIcsContent, CalendarEventPayload } from "@/lib/ics";

export const dynamic = "force-dynamic";

// GET /api/calendar/ics?driveId=... or ?tenantId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const driveId = searchParams.get("driveId");
    const tenantId = searchParams.get("tenantId");

    const events: CalendarEventPayload[] = [];

    if (driveId) {
      const drive = await prisma.drive.findUnique({
        where: { id: driveId },
        include: { rounds: true, tenant: true },
      });

      if (drive) {
        // 1. Add Application Deadline
        events.push({
          title: `[Deadline] ${drive.companyName} - ${drive.roleTitle}`,
          description: `Application Cutoff for ${drive.companyName} (${drive.roleTitle}). CTC: ₹${drive.ctcLpa || "Competitive"} LPA. Ensure your profile is updated and resume submitted.`,
          startDate: new Date(drive.deadline),
          location: drive.location,
          url: `${process.env.NEXTAUTH_URL || "https://placeflow.in"}/student/drives`,
          organizerName: drive.tenant?.name || "Placement Cell",
        });

        // 2. Add Rounds (PPT, Tests, Interviews)
        for (const round of drive.rounds) {
          if (round.date) {
            events.push({
              title: `[Round ${round.roundNumber}: ${round.name}] ${drive.companyName}`,
              description: `Round details: ${round.description || round.name}. Mode: ${round.mode}. Venue: ${round.venue || "Online / Placement Lab"}.`,
              startDate: new Date(round.date),
              location: round.venue || round.mode,
              url: `${process.env.NEXTAUTH_URL || "https://placeflow.in"}/student/tracker`,
              organizerName: drive.tenant?.name || "Placement Cell",
            });
          }
        }
      }
    } else {
      // Export all upcoming drives & rounds for the tenant
      const whereClause: any = {
        status: { in: ["PUBLISHED", "ONGOING"] },
      };
      if (tenantId && tenantId !== "ALL") {
        whereClause.tenantId = tenantId;
      }

      const drives = await prisma.drive.findMany({
        where: whereClause,
        include: { rounds: true, tenant: true },
        take: 30,
        orderBy: { deadline: "asc" },
      });

      for (const d of drives) {
        if (d.deadline) {
          events.push({
            title: `[Deadline] ${d.companyName} - ${d.roleTitle}`,
            description: `Application deadline. Package: ₹${d.ctcLpa || "Competitive"} LPA. Location: ${d.location}.`,
            startDate: new Date(d.deadline),
            location: d.location,
            url: `${process.env.NEXTAUTH_URL || "https://placeflow.in"}/student/drives`,
            organizerName: d.tenant?.name || "Placement Cell",
          });
        }

        for (const r of d.rounds) {
          if (r.date) {
            events.push({
              title: `[${d.companyName}] Round ${r.roundNumber}: ${r.name}`,
              description: `Round details: ${r.description || r.name}. Mode: ${r.mode}. Venue: ${r.venue || "Placement Hall"}.`,
              startDate: new Date(r.date),
              location: r.venue || r.mode,
              url: `${process.env.NEXTAUTH_URL || "https://placeflow.in"}/student/tracker`,
              organizerName: d.tenant?.name || "Placement Cell",
            });
          }
        }
      }
    }

    const icsContent = generateIcsContent(events);

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="PlaceFlow_Placement_Schedule.ics"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
