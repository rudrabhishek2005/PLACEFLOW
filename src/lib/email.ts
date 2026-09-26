import nodemailer from "nodemailer";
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

// Build SMTP transporter once (reused across requests)
let cachedTransporter: nodemailer.Transporter | null = null;

function createTransporter() {
  if (cachedTransporter) return cachedTransporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) {
    console.warn("⚠️ SMTP credentials incomplete (SMTP_USER/SMTP_PASS missing). Email dispatch running in fallback mode.");
    return null;
  }

  try {
    const isGmail = !SMTP_HOST || SMTP_HOST.includes("gmail") || SMTP_USER.endsWith("@gmail.com");

    if (isGmail) {
      cachedTransporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASS,
        },
        tls: {
          rejectUnauthorized: false,
        },
      });
    } else {
      cachedTransporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: Number(SMTP_PORT || 587),
        secure: SMTP_SECURE === "true",
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 20000,
        tls: {
          rejectUnauthorized: false,
        },
      });
    }
    return cachedTransporter;
  } catch (err) {
    console.error("❌ Failed to initialize SMTP transporter:", err);
    return null;
  }
}

/**
 * Universal Email & Notification Dispatcher for PlaceFlow
 * - Sends real transactional emails via SMTP (nodemailer)
 * - Always persists an in-app Notification record when userId is linked
 */
export async function sendEmail(
  options: EmailOptions
): Promise<{ success: boolean; id?: string; error?: string }> {
  const {
    to,
    subject,
    html,
    text,
    userId,
    tenantId,
    notificationType = "INFO",
    link,
  } = options;

  const bodyText = text || html?.replace(/<[^>]*>/g, "") || subject;
  
  const brandedDisplayName = "PlaceFlow Campus Admissions & Placement Cell";
  const authenticatedUser = process.env.SMTP_USER || "no-reply@placeflow.in";
  const fromAddress = process.env.SMTP_FROM || `"${brandedDisplayName}" <${authenticatedUser}>`;
  const replyToAddress = authenticatedUser;

  console.log(`\n==================================================`);
  console.log(`📧 [PLACEFLOW EMAIL DISPATCH]`);
  console.log(`   From:     ${fromAddress}`);
  console.log(`   Reply-To: ${replyToAddress}`);
  console.log(`   To:       ${to}`);
  console.log(`   Subject:  ${subject}`);
  console.log(`   Preview:  ${bodyText.slice(0, 120)}...`);
  console.log(`==================================================\n`);

  let deliveryId: string | undefined;
  let deliveryError: string | undefined;

  // --- 1. Send real email via SMTP ---
  const transporter = createTransporter();
  if (transporter) {
    try {
      const formattedHtml =
        html ||
        `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b;background:#f8fafc;padding:24px 12px">
          <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:28px 32px;border-radius:16px 16px 0 0;text-align:center">
            <h1 style="color:#fff;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px">PlaceFlow</h1>
            <p style="color:#e0e7ff;margin:6px 0 0;font-size:13px;font-weight:500">Official Campus Placement Management Platform</p>
          </div>
          <div style="background:#ffffff;padding:36px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05)">
            <h2 style="margin:0 0 18px;color:#0f172a;font-size:18px;font-weight:700">${subject}</h2>
            <div style="color:#334155;line-height:1.7;font-size:14px;white-space:pre-line">${bodyText}</div>
            ${
              link
                ? `<div style="margin-top:28px;text-align:center">
                    <a href="${link}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 2px 4px rgba(79,70,229,0.3)">
                      Access PlaceFlow Portal →
                    </a>
                  </div>`
                : ""
            }
            <div style="margin-top:32px;padding-top:20px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b">
              <p style="margin:0"><strong>Security Notice:</strong> If you did not expect this communication or have questions regarding your campus credentials, please contact your university placement coordinator.</p>
            </div>
          </div>
          <p style="text-align:center;color:#94a3b8;font-size:11px;margin:20px 0 0">
            © ${new Date().getFullYear()} PlaceFlow Inc. · Automated Dispatch System · Do not reply directly to this email.
          </p>
        </div>`;

      const info = await transporter.sendMail({
        from: fromAddress,
        replyTo: replyToAddress,
        to,
        subject,
        text: bodyText,
        html: formattedHtml,
      });
      deliveryId = info.messageId;
      console.log(`   ✅ Email delivered via SMTP — MessageId: ${info.messageId}`);
    } catch (smtpErr: any) {
      deliveryError = smtpErr?.message || "SMTP error";
      console.error(`   ❌ SMTP delivery failed:`, smtpErr);
    }
  } else {
    console.log(`   ⚠️  SMTP not configured or offline — email logged only.`);
  }

  // --- 2. Persist in-app Notification in Neon DB ---
  try {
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

    return { 
      success: !deliveryError, 
      id: deliveryId || `msg_${Date.now()}`,
      error: deliveryError 
    };
  } catch (error: any) {
    console.error("Failed to persist in-app notification:", error);
    return { success: !deliveryError, error: deliveryError || error.message };
  }
}
