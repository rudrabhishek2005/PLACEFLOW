import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export interface NoticeItem {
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

// In-memory notice state initialized with institutional notices
let noticesStore: NoticeItem[] = [
  {
    id: "notif_1",
    title: "Google Software Engineering 2027 Campus Drive Announced",
    category: "JOB",
    content: "Google is visiting campus for Summer Internship 2026 leading to PPO. Eligible branches: CSE, AI&DS, ECE with CGPA >= 8.5 and 0 active backlogs. Online coding challenge scheduled on Hackerrank. Complete application before deadline.",
    publishedBy: "Head of Corporate Relations & Placements",
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    isPinned: true,
    priority: "HIGH",
    companyName: "Google",
    driveTitle: "Software Development Engineer - Intern + PPO",
    targetBatch: 2027,
  },
  {
    id: "notif_2",
    title: "Mandatory Attendance Policy for Pre-Placement Talks (PPT)",
    category: "REMINDER",
    content: "All registered students who applied for Microsoft and Cisco campus drives must be seated in Main Auditorium 15 minutes before the scheduled PPT time. Attendance will be recorded via RFID/QR check-in. Unexcused absence will lead to a 14-day drive freeze.",
    publishedBy: "Placement Advisory Committee",
    createdAt: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
    isPinned: true,
    priority: "HIGH",
  },
  {
    id: "notif_3",
    title: "Resume Freezing & Verification Window - Academic Year 2026-27",
    category: "ANNOUNCEMENT",
    content: "Please ensure your 6th semester CGPA proofs are uploaded and verified in the PlaceFlow portal before Friday. Once approved, the verified CGPA will be locked and automatically synced with visiting recruiter shortlists.",
    publishedBy: "Dean Academic Evaluation",
    createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(),
    priority: "NORMAL",
  },
  {
    id: "notif_4",
    title: "Upcoming Pre-Placement Talk: CynLr Deep Tech Robotics",
    category: "EVENT",
    content: "CynLr technical leadership team will conduct an interactive session on Machine Vision and Robotics Engineering careers on Wednesday at 4:30 PM in Hall B. Q&A and spot resume reviews included.",
    publishedBy: "Placement Cell Coordinator",
    createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
    priority: "NORMAL",
    companyName: "CynLr",
  },
  {
    id: "notif_5",
    title: "Policy Update: 200% CTC Upgrade Rule for Second Offer",
    category: "GENERAL",
    content: "Students who have secured an initial campus offer are eligible to apply for Tier-1 Super Dream companies only if the CTC offered is at least 200% (2x) of their current placement package. Review the full placement guidelines under the Policy tab.",
    publishedBy: "University Placement Board",
    createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
    priority: "NORMAL",
  },
];

// GET /api/notices - List all notices with filtering
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const query = searchParams.get("q")?.toLowerCase();

    let items = [...noticesStore];

    // Fetch tenant-specific notifications if available
    try {
      const dbNotifs = await prisma.notification.findMany({
        take: 15,
        orderBy: { createdAt: "desc" },
      });

      const convertedNotifs: NoticeItem[] = dbNotifs.map((n) => ({
        id: n.id,
        title: n.title,
        category: n.type === "DRIVE" ? "JOB" : n.type === "WARNING" ? "REMINDER" : "ANNOUNCEMENT",
        content: n.message,
        publishedBy: "Placement Operations Cell",
        createdAt: n.createdAt.toISOString(),
        priority: n.type === "WARNING" ? "HIGH" : "NORMAL",
      }));

      const existingTitles = new Set(items.map((i) => i.title));
      for (const cn of convertedNotifs) {
        if (!existingTitles.has(cn.title)) {
          items.push(cn);
        }
      }
    } catch {
      // Fallback to in-memory store
    }

    if (category && category !== "ALL") {
      items = items.filter((i) => i.category === category);
    }

    if (query) {
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(query) ||
          i.content.toLowerCase().includes(query) ||
          i.publishedBy.toLowerCase().includes(query)
      );
    }

    return NextResponse.json({ success: true, data: items });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/notices - Placement Officer adds a new announcement
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      title,
      content,
      category = "GENERAL",
      priority = "NORMAL",
      isPinned = false,
      publishedBy = "Campus Placement Officer",
      companyName,
      driveTitle,
      targetBatch,
      tenantId,
    } = body;

    if (!title || !content) {
      return NextResponse.json(
        { success: false, error: "Title and content are required." },
        { status: 400 }
      );
    }

    const newNotice: NoticeItem = {
      id: `notice_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      title,
      content,
      category,
      priority,
      isPinned,
      publishedBy,
      companyName,
      driveTitle,
      targetBatch: targetBatch ? parseInt(targetBatch) : undefined,
      createdAt: new Date().toISOString(),
    };

    // Prepend to top of store
    noticesStore.unshift(newNotice);

    // Persist as notification for tenant students
    let notifiedStudents = 0;
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", tenantId: tenantId || undefined },
        select: { id: true, email: true },
      });

      if (students.length > 0) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: tenantId || null,
            title: `[Notice] ${title}`,
            message: content.slice(0, 250),
            type: category === "JOB" ? "DRIVE" : "INFO",
          })),
        });
        notifiedStudents = students.length;
      }
    } catch {
      // In-memory fallback
    }

    return NextResponse.json(
      {
        success: true,
        message: `Notice posted successfully! Notified ${notifiedStudents} candidates.`,
        data: newNotice,
      },
      { status: 201 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PATCH /api/notices - Placement Officer edits an existing announcement
export async function PATCH(request: Request) {
  try {
    const body = await request.json();
    const { id, title, content, category, priority, isPinned } = body;

    if (!id) {
      return NextResponse.json({ success: false, error: "Notice ID is required." }, { status: 400 });
    }

    const index = noticesStore.findIndex((n) => n.id === id);
    if (index === -1) {
      return NextResponse.json({ success: false, error: "Notice not found." }, { status: 404 });
    }

    noticesStore[index] = {
      ...noticesStore[index],
      ...(title !== undefined && { title }),
      ...(content !== undefined && { content }),
      ...(category !== undefined && { category }),
      ...(priority !== undefined && { priority }),
      ...(isPinned !== undefined && { isPinned }),
    };

    return NextResponse.json({
      success: true,
      message: "Notice updated successfully.",
      data: noticesStore[index],
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE /api/notices - Placement Officer deletes an announcement
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "Notice ID is required." }, { status: 400 });
    }

    const initialLength = noticesStore.length;
    noticesStore = noticesStore.filter((n) => n.id !== id);

    // Also attempt deleting from DB if it corresponds to a notification
    try {
      await prisma.notification.deleteMany({ where: { id } });
    } catch {
      // ignore
    }

    return NextResponse.json({
      success: true,
      message: `Notice deleted successfully. Remaining: ${noticesStore.length}`,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
