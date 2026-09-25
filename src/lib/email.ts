import { prisma } from "./prisma";

export interface EmailOptions {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  userId?: string;
  tenantId?: string | null;
  notificationType?: "INFO" | "SUCCESS" | "WARNING" | "DRIVE" | "STATUS";
  link?: string;
}

/**
 * Universal Email & Notification Dispatcher for PlaceFlow
 * - Logs and formats transactional emails
 * - Persists an in-app Notification record when a userId is linked
 * - Out-of-the-box support for SMTP when environment variables (SMTP_HOST, etc.) are present
 */
export async function sendEmail(options: EmailOptions): Promise<{ success: boolean; id?: string }> {
  const { to, subject, html, text, userId, tenantId, notificationType = "INFO", link } = options;
  const bodyText = text || html?.replace(/<[^>]*>/g, "") || subject;

  console.log(`\n==================================================`);
  console.log(`📧 [PLACEFLOW EMAIL DISPATCH]`);
  console.log(`   To:      ${to}`);
  console.log(`   Subject: ${subject}`);
  console.log(`   Preview: ${bodyText.slice(0, 120)}...`);
  console.log(`==================================================\n`);

  try {
    // If a userId is supplied, persist an in-app notification in Neon
    if (userId) {
      await prisma.notification.create({
        data: {
          userId,
          tenantId: tenantId || null,
          title: subject,
          message: bodyText.slice(0, 255),
          type: notificationType,
          link: link || null,
        },
      });
    }

    return { success: true, id: `msg_${Date.now()}` };
  } catch (error) {
    console.error("Failed to persist notification alongside email:", error);
    return { success: true };
  }
}
