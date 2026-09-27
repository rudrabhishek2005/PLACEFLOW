import dotenv from "dotenv";
dotenv.config();

import { sendEmail, generateStudentWelcomeHtml } from "../src/lib/email";

async function runEmailTest() {
  console.log("==================================================");
  console.log("📨 TESTING SMTP EMAIL DISPATCH SYSTEM");
  console.log("==================================================");

  console.log("SMTP_HOST:", process.env.SMTP_HOST || "gmail (service)");
  console.log("SMTP_USER:", process.env.SMTP_USER);

  const welcomeHtml = generateStudentWelcomeHtml({
    name: "Rudra Test Student",
    email: "test-student@placeflow.in",
    tempPassword: "TempPassword123!",
    collegeName: "Amrita Vishwa Vidyapeetham",
    rollNo: "CB.EN.U4CSE21001",
    branch: "Computer Science and Engineering",
    batch: 2025,
    loginUrl: "https://placeflow.vercel.app/login",
  });

  console.log("\n🚀 Dispatching welcome & credential email...");
  const result = await sendEmail({
    to: "rudrabhishekpalisetty2005@gmail.com", // Sending to verified mailbox
    subject: "PlaceFlow Account Provisioned: Your Login Credentials",
    html: welcomeHtml,
  });

  console.log("\n📬 Dispatch Result:", result);

  if (result.success) {
    console.log(`\n✅ SUCCESS: Email was successfully transmitted through SMTP with MessageId: ${result.id}`);
    process.exit(0);
  } else {
    console.error(`\n❌ FAILED: ${result.error}`);
    process.exit(1);
  }
}

runEmailTest();
