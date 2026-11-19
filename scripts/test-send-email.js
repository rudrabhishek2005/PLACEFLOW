const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../.env") });

async function main() {
  console.log("=== PLACEFLOW END-TO-END SMTP EMAIL AUDIT ===");
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === "true";
  const user = process.env.SMTP_USER;
  const pass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
  const from = process.env.SMTP_FROM || `PlaceFlow Campus Placement Cell <${user}>`;

  console.log("Configuration parameters:");
  console.log("  Host:    ", host);
  console.log("  Port:    ", port);
  console.log("  Security:", secure ? "SSL (465)" : "STARTTLS (587)");
  console.log("  User:    ", user);
  console.log("  Password:", pass ? `***${pass.slice(-4)} (${pass.length} chars)` : "NOT SET");
  console.log("  From:    ", from);

  if (!user || !pass) {
    console.error("❌ Missing SMTP_USER or SMTP_PASS in environment.");
    process.exit(1);
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
    tls: { rejectUnauthorized: false },
    connectionTimeout: 10000,
  });

  console.log("\n1. Testing SMTP Handshake and Authentication...");
  try {
    await transporter.verify();
    console.log("   ✅ Handshake & Authentication Successful!");
  } catch (err) {
    console.error("   ❌ SMTP Handshake Failed:", err.message);
    process.exit(1);
  }

  console.log("\n2. Sending Live Test Message via SMTP...");
  try {
    const info = await transporter.sendMail({
      from,
      to: user,
      subject: "PlaceFlow SMTP Dispatch: Live Verification",
      text: "PlaceFlow SMTP verification: Connection established and email delivered successfully.",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0A0A0A; color: #FFFFFF; border: 1px solid #44403C; border-radius: 12px;">
          <h2 style="color: #A3E635; margin: 0 0 12px;">PlaceFlow SMTP Live Verification</h2>
          <p style="color: #D6D3D1; font-size: 14px; line-height: 1.6;">
            The PlaceFlow email delivery system is <strong>verified and healthy</strong>.
          </p>
          <div style="background: #141414; padding: 16px; border-radius: 8px; border: 1px solid #44403C; margin: 16px 0;">
            <p style="margin: 0 0 8px; font-size: 13px;"><strong>Provider:</strong> Gmail SMTP (${host})</p>
            <p style="margin: 0 0 8px; font-size: 13px;"><strong>Port:</strong> ${port} (STARTTLS)</p>
            <p style="margin: 0 0 8px; font-size: 13px;"><strong>Authenticated Account:</strong> ${user}</p>
            <p style="margin: 0; font-size: 13px;"><strong>Dispatched At:</strong> ${new Date().toISOString()}</p>
          </div>
          <p style="color: #A3E635; font-size: 12px; margin: 16px 0 0;">PlaceFlow Institutional Placement Platform</p>
        </div>
      `,
    });
    console.log("   ✅ Email Dispatched Successfully!");
    console.log("   Message ID:", info.messageId);
    console.log("   Accepted:", info.accepted);
    console.log("\n🎉 ALL SMTP CHECKS PASSED!");
  } catch (err) {
    console.error("   ❌ Email Dispatch Failed:", err.message);
    process.exit(1);
  }
}

main();
