import "dotenv/config";
import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);
import { sendEmail } from "../src/lib/email";

async function testEmailDispatch() {
  console.log("==================================================================");
  console.log("📧 TESTING REAL SMTP EMAIL DISPATCH WITH MOCK STUDENT DATA");
  console.log("==================================================================\n");

  const mockCandidate = {
    name: "Palisetty Rudrabhishek",
    email: "rudrabhishekpalisetty2005@gmail.com",
    rollNo: "AV.SC.U4CSE23233",
    college: "Amrita Vishwa Vidyapeetham",
    tempPassword: "PlaceFlow#2026@Secure",
    portalUrl: "https://placeflow-a889.onrender.com/login",
  };

  console.log(`Mock Candidate Data:`);
  console.log(`- Candidate Name:     ${mockCandidate.name}`);
  console.log(`- Recipient Email:    ${mockCandidate.email}`);
  console.log(`- College:            ${mockCandidate.college}`);
  console.log(`- Roll Number:        ${mockCandidate.rollNo}`);
  console.log(`- Generated Temp Pwd: ${mockCandidate.tempPassword}\n`);

  console.log("Attempting SMTP dispatch via nodemailer...");

  try {
    const result = await sendEmail({
      to: mockCandidate.email,
      subject: `Welcome to PlaceFlow — Your Student Account Credentials (${mockCandidate.college})`,
      text: `Hello ${mockCandidate.name},

Your student placement account has been created on PlaceFlow for ${mockCandidate.college}.

Login Details:
• Student Email: ${mockCandidate.email}
• Roll Number: ${mockCandidate.rollNo}
• Temporary Password: ${mockCandidate.tempPassword}

Please sign in at: ${mockCandidate.portalUrl}

Security Notice: For your account security, you are required to change your password immediately upon your first login.

Best regards,
Placement Admissions & Corporate Relations Cell
PlaceFlow Campus Management Platform`,
      link: mockCandidate.portalUrl,
    });

    console.log("\n==================================================================");
    console.log("✅ EMAIL DISPATCH TEST RESULT:");
    console.log(`   Success:    ${result.success}`);
    console.log(`   Message ID: ${result.id}`);
    console.log("==================================================================");
    console.log("\n📬 Check your inbox at rudrabhishekpalisetty2005@gmail.com!");
    console.log("Notice that:");
    console.log('1. The sender name displays as: "PlaceFlow Campus Admissions & Placement Cell"');
    console.log('2. The From / Reply-To is: <no-reply@placeflow.in>');
    console.log("3. The body contains only the PlaceFlow official branding.\n");
  } catch (error) {
    console.error("❌ Email dispatch failed with error:", error);
  }
}

testEmailDispatch();
