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

// In-memory notice state initialized empty
let noticesStore: NoticeItem[] = [];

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

    const updatedNotice = noticesStore[index];

    // Persist notice update notification for tenant students
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT" },
        select: { id: true, tenantId: true },
      });

      if (students.length > 0) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: s.tenantId,
            title: `[Notice Update] ${updatedNotice.title}`,
            message: (updatedNotice.content || "").slice(0, 250),
            type: updatedNotice.category === "JOB" ? "DRIVE" : "INFO",
            link: "/student/notices",
          })),
        });
      }
    } catch {
      // In-memory fallback
    }

    return NextResponse.json({
      success: true,
      message: "Notice updated successfully.",
      data: updatedNotice,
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
