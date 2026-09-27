import { prisma } from '../src/lib/prisma';
import { sendEmail, generateStudentWelcomeHtml } from '../src/lib/email';

async function testEmailDispatch() {
  console.log('--- TESTING SMTP AND CREDENTIALS DISPATCH SYSTEM ---');

  // 1. Verify students exist in DB
  const students = await prisma.user.findMany({
    where: { role: 'STUDENT' },
    include: { tenant: true, studentProfile: true },
    take: 3
  });

  console.log(`Found ${students.length} student account(s) in PostgreSQL:`);
  for (const s of students) {
    console.log(`- ${s.name} (${s.email}) | Tenant: ${s.tenant?.name || 'Default'}`);
  }

  // 2. Test sending a verified credentials email to the configured email
  const testRecipient = 'rudrabhishekpalisetty2005@gmail.com';
  console.log(`\nDispatching real credentials test email to: ${testRecipient}...`);

  const html = generateStudentWelcomeHtml({
    name: 'Palisetty Rudrabhishek',
    email: testRecipient,
    tempPassword: 'PlaceFlow#2026@Secure',
    collegeName: 'AMRITA VISHWA VIDYAPEETHAM',
    rollNo: 'AV.SC.U4CSE23233',
    branch: 'CSE',
    batch: 2026,
    loginUrl: 'http://localhost:3000/login',
  });

  const result = await sendEmail({
    to: testRecipient,
    subject: 'Welcome to PlaceFlow — Verified Student Account Credentials (AMRITA VISHWA VIDYAPEETHAM)',
    html,
    link: 'http://localhost:3000/login',
    notificationType: 'INFO',
  });

  console.log('Dispatch result:', result);
  if (result.success) {
    console.log('✅ Real SMTP Email Dispatch SUCCESS! Message ID:', result.id);
  } else {
    console.error('❌ Email dispatch failed:', result.error);
  }
}

testEmailDispatch().finally(() => prisma.$disconnect());
