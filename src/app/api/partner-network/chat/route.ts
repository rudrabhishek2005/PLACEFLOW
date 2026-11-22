import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyAccessToken } from "@/lib/jwt";
import { AUTH_COOKIE_NAMES } from "@/lib/auth-cookies";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

async function getAuthUser() {
  const cookieStore = await cookies();
  const token =
    cookieStore.get("placeflow_access_token_college_admin")?.value ||
    cookieStore.get("placeflow_access_token_super_admin")?.value ||
    cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;

  if (!token) return null;
  const { valid, payload } = verifyAccessToken(token);
  if (!valid || !payload?.sub) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { tenant: { select: { id: true, name: true, subdomain: true, logoUrl: true } } },
  });

  if (!user || user.status !== "ACTIVE") return null;
  // Allow College Admins (TPOs) and Super Admins to access inter-campus partner chat
  if (user.role !== "COLLEGE_ADMIN" && user.role !== "SUPER_ADMIN") return null;

  return user;
}

// GET /api/partner-network/chat - Fetch channel/peer messages and directory of campus TPOs
export async function GET(request: Request) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized access" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const channel = searchParams.get("channel") || "CONSORTIUM_LOUNGE";
    const peerId = searchParams.get("peerId");

    let whereClause: any = {};

    if (peerId) {
      // 1-on-1 inter-campus direct chat between two TPOs
      whereClause = {
        OR: [
          { senderId: user.id, recipientId: peerId },
          { senderId: peerId, recipientId: user.id },
        ],
      };
    } else {
      // Channel message (broadcast to all TPOs in the consortium)
      whereClause = {
        channel,
        recipientId: null,
      };
    }

    const messages = await prisma.partnerChatMessage.findMany({
      where: whereClause,
      orderBy: { createdAt: "asc" },
      take: 150,
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            role: true,
            tenant: { select: { id: true, name: true, subdomain: true } },
          },
        },
      },
    });

    // Also fetch directory of all Campus Placement Officers across the consortium
    const allTpos = await prisma.user.findMany({
      where: {
        role: "COLLEGE_ADMIN",
        status: "ACTIVE",
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        tenantId: true,
        tenant: {
          select: {
            id: true,
            name: true,
            subdomain: true,
            logoUrl: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({
      success: true,
      data: {
        currentUserId: user.id,
        currentCampus: user.tenant?.name || "Platform Super Admin",
        messages: messages.map((m) => ({
          id: m.id,
          senderId: m.senderId,
          senderName: m.senderName,
          senderEmail: m.senderEmail,
          senderRole: m.senderRole,
          campusName: m.campusName,
          recipientId: m.recipientId,
          channel: m.channel,
          message: m.message,
          category: m.category,
          createdAt: m.createdAt,
          isMe: m.senderId === user.id,
        })),
        tpoDirectory: allTpos.map((tpo) => ({
          id: tpo.id,
          name: tpo.name,
          email: tpo.email,
          campusName: tpo.tenant?.name || "Partner Campus",
          subdomain: tpo.tenant?.subdomain || "campus",
          isCurrentUser: tpo.id === user.id,
        })),
      },
    });
  } catch (error: any) {
    console.error("Partner Chat GET error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/partner-network/chat - Send a message to the Consortium Lounge or another TPO
export async function POST(request: Request) {
  try {
    const user = await getAuthUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Unauthorized access" }, { status: 401 });
    }

    const body = await request.json();
    const { message, channel = "CONSORTIUM_LOUNGE", recipientId, category = "GENERAL" } = body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return NextResponse.json({ success: false, error: "Message text cannot be empty." }, { status: 400 });
    }

    const campusName = user.tenant?.name || "Platform Administration";

    const newMessage = await prisma.partnerChatMessage.create({
      data: {
        senderId: user.id,
        tenantId: user.tenantId,
        senderName: user.name,
        senderEmail: user.email,
        senderRole: user.role === "SUPER_ADMIN" ? "Super Admin" : "Placement Officer",
        campusName,
        recipientId: recipientId || null,
        channel: recipientId ? "DIRECT_TPO" : channel,
        category,
        message: message.trim(),
      },
    });

    // If direct message, alert recipient TPO
    if (recipientId && recipientId !== user.id) {
      try {
        await prisma.notification.create({
          data: {
            userId: recipientId,
            tenantId: user.tenantId,
            title: `Inter-Campus Message from ${user.name}`,
            message: `${user.name} (${campusName}) sent you an inter-campus message: "${message.slice(0, 80)}..."`,
            type: "INFO",
            link: "/admin/partner-network",
          },
        });
      } catch (notifErr) {
        console.warn("Failed to create TPO notification:", notifErr);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        ...newMessage,
        isMe: true,
      },
    });
  } catch (error: any) {
    console.error("Partner Chat POST error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
