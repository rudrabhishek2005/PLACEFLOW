const nodemailer = require("nodemailer");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config({ path: path.join(__dirname, "../.env") });

async function verifyAndTest() {
  console.log("=== PLACEFLOW SMTP VERIFICATION ===");
  console.log("Host:", process.env.SMTP_HOST || "smtp.gmail.com");
  console.log("Port:", process.env.SMTP_PORT || 587);
  console.log("User:", process.env.SMTP_USER);
  console.log("Secure:", process.env.SMTP_SECURE);

  const cleanPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: cleanPass,
    },
    tls: {
      rejectUnauthorized: false,
    },
  });

  try {
    console.log("Verifying SMTP connection...");
    await transporter.verify();
    console.log("✅ SMTP Server Connection & Authentication: SUCCESSFUL!");

    // Send a real test email
    const recipient = process.env.SMTP_USER;
    console.log(`Sending diagnostic test email to ${recipient}...`);
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `PlaceFlow <${process.env.SMTP_USER}>`,
      to: recipient,
      subject: "PlaceFlow SMTP Verification Test",
      text: "This is a verified test email sent from the PlaceFlow placement platform via Gmail SMTP.",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; background: #0A0A0A; color: #FFFFFF; border-radius: 8px;">
          <h2 style="color: #A3E635; margin-bottom: 10px;">PlaceFlow SMTP Live Verification</h2>
          <p>This automated message confirms that the SMTP email delivery subsystem is <strong>fully operational</strong>.</p>
          <ul style="color: #D6D3D1;">
            <li><strong>SMTP Server:</strong> ${process.env.SMTP_HOST || "smtp.gmail.com"}</li>
            <li><strong>Port:</strong> ${process.env.SMTP_PORT || 587}</li>
            <li><strong>Sender:</strong> ${process.env.SMTP_USER}</li>
            <li><strong>Timestamp:</strong> ${new Date().toISOString()}</li>
          </ul>
          <p style="color: #A3E635; font-size: 12px; margin-top: 20px;">PlaceFlow Institutional Recruitment Platform</p>
        </div>
      `,
    });

    console.log("✅ Test Email Dispatched Successfully!");
    console.log("Message ID:", info.messageId);
    console.log("Accepted:", info.accepted);
    return true;
  } catch (err) {
    console.error("❌ SMTP Verification FAILED:", err);
    return false;
  }
}

verifyAndTest();
