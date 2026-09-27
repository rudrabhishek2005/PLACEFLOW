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

// Build SMTP transporter with connection pooling and dynamic recovery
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
        pool: true,
        maxConnections: 5,
        maxMessages: 100,
        rateLimit: 10, // 10 msgs/sec for Gmail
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
        pool: true,
        maxConnections: 5,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        tls: {
          rejectUnauthorized: false,
        },
      });
    }
    return cachedTransporter;
  } catch (err) {
    console.error("❌ Failed to initialize SMTP transporter:", err);
    cachedTransporter = null;
    return null;
  }
}

/**
 * Universal Email & Notification Dispatcher for PlaceFlow
 * - Sends real transactional emails via SMTP (nodemailer) with automatic retry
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
  const authenticatedUser = process.env.SMTP_USER || "rudrabhishekpalisetty2005@gmail.com";
  const isGmail = !process.env.SMTP_HOST || process.env.SMTP_HOST.includes("gmail") || authenticatedUser.endsWith("@gmail.com");
  
  // For Gmail SMTP, envelope sender MUST match authenticatedUser to guarantee inbox deliverability (SPF/DKIM)
  const fromAddress = isGmail
    ? `"${brandedDisplayName}" <${authenticatedUser}>`
    : (process.env.SMTP_FROM || `"${brandedDisplayName}" <${authenticatedUser}>`);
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

  // --- 1. Send real email via SMTP with retry ---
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

  const maxRetries = 2;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const transporter = createTransporter();
    if (!transporter) {
      console.log(`   ⚠️ SMTP not configured — email logged only.`);
      break;
    }

    try {
      const info = await transporter.sendMail({
        from: fromAddress,
        replyTo: replyToAddress,
        to,
        subject,
        text: bodyText,
        html: formattedHtml,
      });
      deliveryId = info.messageId;
      deliveryError = undefined;
      console.log(`   ✅ Email delivered via SMTP — MessageId: ${info.messageId}`);
      break;
    } catch (smtpErr: any) {
      deliveryError = smtpErr?.message || "SMTP error";
      console.warn(`   ⚠️ SMTP attempt ${attempt} failed: ${deliveryError}`);
      cachedTransporter = null; // Invalidate stale socket connection
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
  }

  // --- 2. Persist in-app Notification in DB ---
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

/**
 * Standardized HTML Templates for PlaceFlow Account Events
 */
export function generateStudentWelcomeHtml({
  name,
  email,
  tempPassword,
  collegeName,
  rollNo,
  branch,
  batch,
  loginUrl,
}: {
  name: string;
  email: string;
  tempPassword: string;
  collegeName: string;
  rollNo?: string;
  branch?: string;
  batch?: number | string;
  loginUrl: string;
}) {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b;background:#f8fafc;padding:24px 12px">
      <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:28px 32px;border-radius:16px 16px 0 0;text-align:center">
        <h1 style="color:#fff;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px">PlaceFlow</h1>
        <p style="color:#e0e7ff;margin:6px 0 0;font-size:13px;font-weight:500">Official Campus Placement Management Platform</p>
      </div>
      <div style="background:#ffffff;padding:36px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05)">
        <h2 style="margin:0 0 12px;color:#0f172a;font-size:18px;font-weight:700">Your Student Account is Ready</h2>
        <p style="color:#475569;font-size:14px;line-height:1.6;margin-bottom:16px">
          Hello <strong>${name}</strong>,<br/>
          Your campus placement portal account for <strong>${collegeName}</strong> has been provisioned.
        </p>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:14px 16px;border-radius:8px;margin-bottom:16px;font-size:13px;color:#334155">
          <strong>Roll Number:</strong> ${rollNo || "NOT_SET"} &nbsp;|&nbsp; <strong>Branch:</strong> ${branch || "CSE"} &nbsp;|&nbsp; <strong>Batch:</strong> Class of ${batch || new Date().getFullYear()}
        </div>
        
        <div style="background:#f1f5f9;border-left:4px solid #4f46e5;padding:18px 20px;border-radius:8px;margin:20px 0">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#64748b;margin-bottom:10px">Your Login Credentials</div>
          <div style="font-size:14px;color:#1e293b;margin-bottom:6px"><strong>Email:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px">${email}</span></div>
          <div style="font-size:14px;color:#1e293b"><strong>Temporary Password:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px;font-weight:bold">${tempPassword}</span></div>
        </div>

        <div style="margin:28px 0;text-align:center">
          <a href="${loginUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 4px 6px -1px rgba(79,70,229,0.3)">
            Sign In to Student Portal →
          </a>
        </div>

        <div style="margin-top:24px;padding-top:18px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;line-height:1.6">
          <strong>Security Notice:</strong> You will be required to set a new password upon your first sign in.
        </div>
      </div>
      <p style="text-align:center;color:#94a3b8;font-size:11px;margin:20px 0 0">
        © ${new Date().getFullYear()} PlaceFlow Inc. · Automated Dispatch System · Do not reply directly to this email.
      </p>
    </div>
  `;
}

export function generateCollegeAdminWelcomeHtml({
  name,
  email,
  tempPassword,
  collegeName,
  loginUrl,
}: {
  name: string;
  email: string;
  tempPassword: string;
  collegeName: string;
  loginUrl: string;
}) {
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1e293b;background:#f8fafc;padding:24px 12px">
      <div style="background:linear-gradient(135deg,#4f46e5,#7c3aed);padding:28px 32px;border-radius:16px 16px 0 0;text-align:center">
        <h1 style="color:#fff;margin:0;font-size:24px;font-weight:800;letter-spacing:-0.5px">PlaceFlow</h1>
        <p style="color:#e0e7ff;margin:6px 0 0;font-size:13px;font-weight:500">Official Campus Placement Management Platform</p>
      </div>
      <div style="background:#ffffff;padding:36px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 16px 16px;box-shadow:0 4px 6px -1px rgba(0,0,0,0.05)">
        <h2 style="margin:0 0 12px;color:#0f172a;font-size:18px;font-weight:700">Campus Administrator Account Created</h2>
        <p style="color:#475569;font-size:14px;line-height:1.6;margin-bottom:20px">
          Hello <strong>${name}</strong>,<br/>
          You have been granted <strong>Campus Placement Officer (TPO)</strong> privileges for <strong>${collegeName}</strong>.
        </p>
        
        <div style="background:#f1f5f9;border-left:4px solid #4f46e5;padding:18px 20px;border-radius:8px;margin:20px 0">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:#64748b;margin-bottom:10px">Your Login Credentials</div>
          <div style="font-size:14px;color:#1e293b;margin-bottom:6px"><strong>Email:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px">${email}</span></div>
          <div style="font-size:14px;color:#1e293b"><strong>Temporary Password:</strong> <span style="font-family:monospace;background:#e2e8f0;padding:2px 6px;border-radius:4px;font-weight:bold">${tempPassword}</span></div>
        </div>

        <div style="margin:28px 0;text-align:center">
          <a href="${loginUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;padding:13px 32px;border-radius:10px;font-size:14px;font-weight:600;box-shadow:0 4px 6px -1px rgba(79,70,229,0.3)">
            Sign In to Admin Command Center →
          </a>
        </div>

        <div style="margin-top:24px;padding-top:18px;border-top:1px solid #f1f5f9;font-size:12px;color:#64748b;line-height:1.6">
          <strong>Security Notice:</strong> For your security, you are required to change this temporary password upon your first sign in.
        </div>
      </div>
      <p style="text-align:center;color:#94a3b8;font-size:11px;margin:20px 0 0">
        © ${new Date().getFullYear()} PlaceFlow Inc. · Automated Dispatch System · Do not reply directly to this email.
      </p>
    </div>
  `;
}
