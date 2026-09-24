import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";

// GET /api/students?tenantId=...
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tenantId = searchParams.get("tenantId");

    const whereClause: any = { role: "STUDENT" };
    if (tenantId) whereClause.tenantId = tenantId;

    const students = await prisma.user.findMany({
      where: whereClause,
      include: {
        studentProfile: true,
        applications: {
          include: {
            drive: { select: { companyName: true, roleTitle: true, ctcLpa: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ success: true, data: students });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST /api/students - Bulk onboarding from CSV or single student create
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { tenantId, students, singleStudent } = body;

    if (students && Array.isArray(students)) {
      const results = [];
      for (const item of students) {
        const studentEmail = item.email.toLowerCase().trim();
        const studentPasswordHash = await bcrypt.hash(studentEmail, 10);

        const user = await prisma.user.upsert({
          where: { email: studentEmail },
          update: { name: item.name },
          create: {
            email: studentEmail,
            name: item.name,
            passwordHash: studentPasswordHash,
            role: "STUDENT",
            tenantId,
          },
        });

        await prisma.studentProfile.upsert({
          where: { userId: user.id },
          update: {
            rollNo: item.rollNo,
            branch: item.branch,
            cgpa: parseFloat(item.cgpa) || 0,
            activeBacklogs: parseInt(item.activeBacklogs) || 0,
          },
          create: {
            userId: user.id,
            rollNo: item.rollNo,
            branch: item.branch,
            batch: parseInt(item.batch) || 2025,
            cgpa: parseFloat(item.cgpa) || 0,
            activeBacklogs: parseInt(item.activeBacklogs) || 0,
            tenthPercentage: parseFloat(item.tenthPercentage) || 0,
            twelfthPercentage: parseFloat(item.twelfthPercentage) || 0,
            skills: item.skills ? (Array.isArray(item.skills) ? item.skills : item.skills.split(",")) : [],
          },
        });

        results.push(user);
      }

      return NextResponse.json({
        success: true,
        message: `Successfully onboarded ${results.length} students into PostgreSQL!`,
        count: results.length,
      });
    }

    if (singleStudent) {
      const studentEmail = singleStudent.email.toLowerCase().trim();
      const studentPasswordHash = await bcrypt.hash(studentEmail, 10);

      const user = await prisma.user.create({
        data: {
          email: studentEmail,
          name: singleStudent.name,
          passwordHash: studentPasswordHash,
          role: "STUDENT",
          tenantId,
          studentProfile: {
            create: {
              rollNo: singleStudent.rollNo,
              branch: singleStudent.branch,
              batch: parseInt(singleStudent.batch) || 2025,
              cgpa: parseFloat(singleStudent.cgpa) || 0,
              activeBacklogs: parseInt(singleStudent.activeBacklogs) || 0,
            },
          },
        },
        include: { studentProfile: true },
      });

      return NextResponse.json({ success: true, data: user }, { status: 201 });
    }

    return NextResponse.json({ success: false, error: "Invalid payload" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
