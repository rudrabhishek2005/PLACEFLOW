import { prisma } from '../src/lib/prisma';
import bcrypt from 'bcryptjs';

async function seedStudents() {
  const tenant = await prisma.tenant.findFirst({
    where: { name: { contains: 'AMRITA', mode: 'insensitive' } }
  }) || await prisma.tenant.findFirst();

  if (!tenant) {
    console.error('No tenant found.');
    return;
  }

  const hash = await bcrypt.hash('password123', 10);

  const sampleStudents = [
    {
      name: 'Palisetty Rudrabhishek',
      email: 'student@placeflow.on',
      rollNo: 'AV.SC.U4CSE23233',
      branch: 'CSE',
      batch: 2026,
      cgpa: 9.12,
      activeBacklogs: 0,
      skills: ['TypeScript', 'React', 'Next.js', 'PostgreSQL', 'Docker'],
    },
    {
      name: 'Aarav Sharma',
      email: 'aarav.sharma@placeflow.in',
      rollNo: 'AV.SC.U4CSE23001',
      branch: 'CSE',
      batch: 2026,
      cgpa: 8.85,
      activeBacklogs: 0,
      skills: ['Java', 'Spring Boot', 'AWS', 'Data Structures'],
    },
    {
      name: 'Sneha Reddy',
      email: 'sneha.reddy@placeflow.in',
      rollNo: 'AV.SC.U4AIDS23045',
      branch: 'AI & DS',
      batch: 2026,
      cgpa: 9.40,
      activeBacklogs: 0,
      skills: ['Python', 'PyTorch', 'Machine Learning', 'FastAPI'],
    }
  ];

  for (const s of sampleStudents) {
    const user = await prisma.user.upsert({
      where: { email: s.email },
      update: {
        name: s.name,
        tenantId: tenant.id,
        role: 'STUDENT',
        status: 'ACTIVE',
      },
      create: {
        email: s.email,
        name: s.name,
        passwordHash: hash,
        role: 'STUDENT',
        status: 'ACTIVE',
        tenantId: tenant.id,
      }
    });

    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      update: {
        rollNo: s.rollNo,
        branch: s.branch,
        batch: s.batch,
        cgpa: s.cgpa,
        activeBacklogs: s.activeBacklogs,
        skills: s.skills,
      },
      create: {
        userId: user.id,
        rollNo: s.rollNo,
        branch: s.branch,
        batch: s.batch,
        cgpa: s.cgpa,
        activeBacklogs: s.activeBacklogs,
        skills: s.skills,
      }
    });

    console.log(`✅ Student configured: ${user.name} (${user.email}) - Roll No: ${s.rollNo}`);
  }
}

seedStudents().finally(() => prisma.$disconnect());
