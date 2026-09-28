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
  tenantId?: string | null;
}

// In-memory notice state
let noticesStore: NoticeItem[] = [];

// Helper to add or update a drive announcement notice
export function syncDriveNotice(drive: {
  id: string;
  tenantId?: string | null;
  companyName: string;
  roleTitle: string;
  ctcLpa?: number | null;
  ctcRange?: string | null;
  deadline: string | Date;
  minCgpa?: number;
  location?: string;
  isUpdate?: boolean;
}) {
  const existingIdx = noticesStore.findIndex(
    (n) => n.driveId === drive.id || n.title.includes(drive.companyName)
  );

  const formattedDeadline = new Date(drive.deadline).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const ctcDisplay = drive.ctcRange || (drive.ctcLpa ? `${drive.ctcLpa} LPA` : "Competitive");

  const noticeData: NoticeItem = {
    id: existingIdx !== -1 ? noticesStore[existingIdx].id : `notice_drive_${drive.id}`,
    title: drive.isUpdate
      ? `📢 Update: ${drive.companyName} (${drive.roleTitle}) Placement Drive`
      : `🏢 New Placement Drive: ${drive.companyName} (${drive.roleTitle})`,
    category: "JOB",
    priority: "HIGH",
    isPinned: true,
    publishedBy: "Campus Placement Operations",
    companyName: drive.companyName,
    driveTitle: drive.roleTitle,
    driveId: drive.id,
    tenantId: drive.tenantId || null,
    createdAt: new Date().toISOString(),
    content: drive.isUpdate
      ? `Placement drive details for ${drive.companyName} (${drive.roleTitle}) have been updated. Package: ₹${ctcDisplay}. Location: ${drive.location || "On-Campus"}. Deadline: ${formattedDeadline}. Review latest instructions in the drives portal.`
      : `Campus hiring drive announced for ${drive.companyName} offering ₹${ctcDisplay}. Role: ${drive.roleTitle}. Location: ${drive.location || "On-Campus"}. Minimum CGPA: ${drive.minCgpa || "All"}. Application Deadline: ${formattedDeadline}. Check eligibility & register in your student portal.`,
  };

  if (existingIdx !== -1) {
    noticesStore[existingIdx] = noticeData;
  } else {
    noticesStore.unshift(noticeData);
  }
}

// GET /api/notices - List all unique notices with filtering
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const tenantId = searchParams.get("tenantId");
    const query = searchParams.get("q")?.toLowerCase();

    // 1. Also load published placement drives from PostgreSQL to guarantee they appear in notices
    try {
      const dbDrives = await prisma.drive.findMany({
        where: {
          status: "PUBLISHED",
          ...(tenantId && tenantId !== "ALL" ? { tenantId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 15,
      });

      for (const d of dbDrives) {
        syncDriveNotice({
          id: d.id,
          tenantId: d.tenantId,
          companyName: d.companyName,
          roleTitle: d.roleTitle,
          ctcLpa: d.ctcLpa,
          ctcRange: (d as any).ctcRange || null,
          deadline: d.deadline,
          minCgpa: d.minCgpa,
          location: d.location,
        });
      }
    } catch {
      // ignore
    }

    // 2. Deduplicate notices by unique normalized identifier (driveId or title)
    const seenMap = new Map<string, NoticeItem>();
    for (const item of noticesStore) {
      if (tenantId && tenantId !== "ALL" && item.tenantId && item.tenantId !== tenantId) {
        continue;
      }
      const key = item.driveId || item.title.trim().toLowerCase();
      if (!seenMap.has(key)) {
        seenMap.set(key, item);
      }
    }

    let items = Array.from(seenMap.values());

    // Sort pinned first, then newest first
    items.sort((a, b) => {
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    if (category && category !== "ALL") {
      items = items.filter((i) => i.category === category);
    }

    if (query) {
      items = items.filter(
        (i) =>
          i.title.toLowerCase().includes(query) ||
          i.content.toLowerCase().includes(query) ||
          i.publishedBy.toLowerCase().includes(query) ||
          i.companyName?.toLowerCase().includes(query)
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
      title: title.trim(),
      content: content.trim(),
      category,
      priority,
      isPinned,
      publishedBy,
      companyName,
      driveTitle,
      tenantId: tenantId || null,
      targetBatch: targetBatch ? parseInt(targetBatch) : undefined,
      createdAt: new Date().toISOString(),
    };

    // Remove any duplicate with the exact same title
    noticesStore = noticesStore.filter(
      (n) => n.title.trim().toLowerCase() !== newNotice.title.toLowerCase()
    );
    noticesStore.unshift(newNotice);

    // Persist notification for tenant students
    let notifiedStudents = 0;
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", ...(tenantId ? { tenantId } : {}) },
        select: { id: true, tenantId: true },
      });

      if (students.length > 0) {
        await prisma.notification.createMany({
          data: students.map((s) => ({
            userId: s.id,
            tenantId: s.tenantId,
            title: `📌 [Notice] ${newNotice.title}`,
            message: newNotice.content.slice(0, 250),
            type: category === "JOB" ? "DRIVE" : "INFO",
            link: "/student/notices",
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
      ...(title !== undefined && { title: title.trim() }),
      ...(content !== undefined && { content: content.trim() }),
      ...(category !== undefined && { category }),
      ...(priority !== undefined && { priority }),
      ...(isPinned !== undefined && { isPinned }),
    };

    const updatedNotice = noticesStore[index];

    // Persist notice update notification for tenant students
    try {
      const students = await prisma.user.findMany({
        where: { role: "STUDENT", ...(updatedNotice.tenantId ? { tenantId: updatedNotice.tenantId } : {}) },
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

    noticesStore = noticesStore.filter((n) => n.id !== id);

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
