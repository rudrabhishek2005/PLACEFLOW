import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { analyzeResumeAgainstJd } from "@/lib/ats-scanner";

export const dynamic = "force-dynamic";

/**
 * POST /api/ai/resume-score
 * Computes live ATS match score between a student's profile/resume and a campus drive JD
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { driveId, studentId, customJobDescription, customRoleTitle, customSkills } = body;

    let roleTitle = customRoleTitle || "Software Engineer";
    let jobDescription = customJobDescription || "";
    let studentSkills: string[] = customSkills || [];
    let resumeSource: string | undefined = body.resumeText || body.resumeUrl;
    let studentCgpa: number | undefined;
    let minCgpa: number | undefined;
    let studentBranch: string | undefined;
    let eligibleBranches: string[] | undefined;

    // 1. If driveId is provided, fetch official drive details from database
    if (driveId) {
      const drive = await prisma.drive.findUnique({
        where: { id: driveId },
      });

      if (drive) {
        roleTitle = drive.roleTitle;
        jobDescription = drive.jobDescription;
        minCgpa = drive.minCgpa ? Number(drive.minCgpa) : undefined;
        eligibleBranches = drive.eligibleBranches || [];
      }
    }

    // 2. If studentId is provided, fetch student profile from database
    if (studentId) {
      const user = await prisma.user.findUnique({
        where: { id: studentId },
        include: { studentProfile: true },
      });

      if (user?.studentProfile) {
        studentSkills = studentSkills.length > 0 ? studentSkills : (Array.isArray(user.studentProfile.skills) ? user.studentProfile.skills : []);
        studentCgpa = user.studentProfile.cgpa ? Number(user.studentProfile.cgpa) : undefined;
        studentBranch = user.studentProfile.branch || undefined;
        if (!resumeSource && user.studentProfile.resumeUrl) {
          resumeSource = user.studentProfile.resumeUrl;
        }
      }
    }

    // Run ATS Engine Analysis
    const atsResult = analyzeResumeAgainstJd(
      jobDescription,
      roleTitle,
      studentSkills,
      resumeSource,
      {
        cgpa: studentCgpa,
        minCgpa,
        branch: studentBranch,
        eligibleBranches,
      }
    );

    return NextResponse.json({
      success: true,
      data: atsResult,
      meta: {
        roleTitle,
        driveId,
        studentSkillsCount: studentSkills.length,
      },
    });
  } catch (error: any) {
    console.error("ATS Resume Score API error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to analyze ATS score." },
      { status: 500 }
    );
  }
}
