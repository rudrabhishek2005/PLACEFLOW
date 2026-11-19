import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/email";

/**
 * Evaluates all student profiles that are currently frozen with an autoUnfreezeAt timestamp
 * that has passed. Automatically unfreezes their accounts and dispatches notifications.
 */
export async function processAutoUnfreeze(): Promise<number> {
  try {
    const now = new Date();
    const expiredProfiles = await prisma.studentProfile.findMany({
      where: {
        isFrozen: true,
        autoUnfreezeAt: {
          not: null,
          lte: now,
        },
      },
      select: {
        userId: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            tenantId: true,
          },
        },
      },
    });

    if (!expiredProfiles || expiredProfiles.length === 0) {
      return 0;
    }

    const targetUserIds = expiredProfiles.map((p) => p.userId);

    // Unfreeze all expired records in database
    await prisma.studentProfile.updateMany({
      where: {
        userId: { in: targetUserIds },
      },
      data: {
        isFrozen: false,
        frozenReason: null,
        frozenAt: null,
        autoUnfreezeAt: null,
      },
    });

    // Notify affected students via in-app notification and email
    const portalUrl = process.env.NEXTAUTH_URL || "https://www.placeflow.in";

    for (const profile of expiredProfiles) {
      if (profile.user) {
        // Create In-App Notification
        prisma.notification.create({
          data: {
            userId: profile.user.id,
            tenantId: profile.user.tenantId,
            title: "✅ Placement Portal Unfrozen Automatically",
            message: "Your temporary placement drive freeze period has elapsed. Your full drive visibility and application access have been restored.",
            type: "SUCCESS",
            link: "/student/drives",
          },
        }).catch((e) => console.warn("Failed to create auto-unfreeze in-app notif:", e));

        // Dispatch email
        sendEmail({
          to: profile.user.email,
          userId: profile.user.id,
          tenantId: profile.user.tenantId,
          subject: "✅ Placement Portal Access Restored — Auto-Unfreeze Complete",
          text: `Hello ${profile.user.name},\n\nYour temporary placement drive freeze period has concluded. Your account access has been automatically restored.\n\nYou can now view and apply for all eligible campus placement drives.\n\nSign in to view drives: ${portalUrl}/student/drives`,
          link: "/student/drives",
          notificationType: "SUCCESS",
        }).catch((e) => console.warn("Failed to send auto-unfreeze email:", e));
      }
    }

    return targetUserIds.length;
  } catch (error) {
    console.error("Error during processAutoUnfreeze:", error);
    return 0;
  }
}
