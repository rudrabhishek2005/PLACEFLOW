/**
 * WhatsApp & SMS Gateway Dispatcher for PlaceFlow
 * Handles instant message composition, WhatsApp direct API integration, wa.me web dispatch links, and in-app logs.
 */

import { prisma } from "./prisma";

export interface WhatsAppMessagePayload {
  toPhone: string;
  studentName: string;
  userId?: string;
  tenantId?: string;
  type: "DEADLINE_ALERT" | "SHORTLIST_ROUND_ALERT" | "OFFER_ANNOUNCEMENT" | "CUSTOM_BROADCAST";
  companyName?: string;
  roleTitle?: string;
  roundName?: string;
  venue?: string;
  time?: string;
  ctcLpa?: number | string;
  customText?: string;
  portalUrl?: string;
}

export function formatWhatsAppMessage(payload: WhatsAppMessagePayload): string {
  const portal = payload.portalUrl || "https://placeflow.in/student/drives";

  switch (payload.type) {
    case "SHORTLIST_ROUND_ALERT":
      return (
        `*🎓 PlaceFlow Campus Placement Cell*\n\n` +
        `*📢 SHORTLIST & INTERVIEW NOTIFICATION*\n` +
        `Hello *${payload.studentName}*,\n\n` +
        `You have been *SHORTLISTED* for *${payload.companyName || "Company"}* (*${payload.roleTitle || "Role"}*)!\n\n` +
        `📍 *Round:* ${payload.roundName || "Next Stage"}\n` +
        `🏢 *Venue:* ${payload.venue || "Placement Lab / Online"}\n` +
        `⏰ *Schedule:* ${payload.time || "As per schedule"}\n\n` +
        `👉 *View details & track stage in portal:* ${portal}\n\n` +
        `_All the best! Report 15 minutes prior in formal attire._`
      );

    case "DEADLINE_ALERT":
      return (
        `*🎓 PlaceFlow Urgent Deadline Reminder*\n\n` +
        `⚠️ *APPLICATION CLOSING SOON*\n` +
        `Hello *${payload.studentName}*,\n\n` +
        `The application window for *${payload.companyName}* (*${payload.roleTitle}*) is closing soon!\n\n` +
        `💰 *Package:* ₹${payload.ctcLpa || "Competitive"} LPA\n` +
        `⏳ *Deadline:* ${payload.time || "Today 11:59 PM"}\n\n` +
        `👉 *Submit application now:* ${portal}\n\n` +
        `_Do not wait until the last minute._`
      );

    case "OFFER_ANNOUNCEMENT":
      return (
        `*🎓 PlaceFlow Congratulatory Notice*\n\n` +
        `🎉 *CONGRATULATIONS ${payload.studentName.toUpperCase()}!*\n\n` +
        `We are thrilled to announce that you have been *SELECTED* for the role of *${payload.roleTitle}* at *${payload.companyName}*!\n\n` +
        `💼 *Package:* ₹${payload.ctcLpa} LPA\n\n` +
        `👉 *Check offer details & letter:* ${portal}\n\n` +
        `_The Placement Cell and University congratulate you on this milestone!_`
      );

    case "CUSTOM_BROADCAST":
    default:
      return (
        `*🎓 PlaceFlow Official Broadcast*\n\n` +
        `Hello *${payload.studentName}*,\n\n` +
        `${payload.customText || "Important update from Campus Placement Cell."}\n\n` +
        `👉 *Placement Portal:* ${portal}`
      );
  }
}

/**
 * Generates direct WhatsApp click-to-chat URL
 */
export function generateWhatsAppChatUrl(phone: string, text: string): string {
  // Clean phone number (remove +, spaces, hyphens)
  let cleanPhone = phone.replace(/[^0-9]/g, "");
  if (cleanPhone.length === 10) {
    cleanPhone = `91${cleanPhone}`; // Default Indian country code if 10 digits
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
}

/**
 * Dispatch WhatsApp notification via Cloud API or log in database
 */
export async function dispatchWhatsAppNotification(payload: WhatsAppMessagePayload): Promise<{
  success: boolean;
  message: string;
  waUrl?: string;
}> {
  const formattedText = formatWhatsAppMessage(payload);
  const waUrl = generateWhatsAppChatUrl(payload.toPhone, formattedText);

  // 1. Create In-App notification record for the student
  if (payload.userId) {
    try {
      await prisma.notification.create({
        data: {
          userId: payload.userId,
          tenantId: payload.tenantId || null,
          title: `[WhatsApp Alert] ${payload.companyName ? payload.companyName + " - " : ""}${payload.type}`,
          message: formattedText.slice(0, 255),
          type: "STATUS",
          link: payload.portalUrl || "/student/drives",
        },
      });
    } catch (err) {
      console.warn("Failed to persist in-app notification:", err);
    }
  }

  // 2. Check if external Meta WhatsApp Business Cloud API keys are provided
  const { WHATSAPP_API_TOKEN, WHATSAPP_PHONE_ID } = process.env;
  if (WHATSAPP_API_TOKEN && WHATSAPP_PHONE_ID) {
    try {
      let cleanPhone = payload.toPhone.replace(/[^0-9]/g, "");
      if (cleanPhone.length === 10) cleanPhone = `91${cleanPhone}`;

      const res = await fetch(`https://graph.facebook.com/v19.0/${WHATSAPP_PHONE_ID}/messages`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${WHATSAPP_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: cleanPhone,
          type: "text",
          text: { body: formattedText },
        }),
      });

      const data = await res.json();
      if (res.ok) {
        return { success: true, message: "WhatsApp message delivered via Cloud API", waUrl };
      }
    } catch (apiErr) {
      console.warn("WhatsApp Cloud API error, using web URL fallback:", apiErr);
    }
  }

  return {
    success: true,
    message: "WhatsApp notification prepared & logged successfully.",
    waUrl,
  };
}
