import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

interface ResumeContent {
  skills: string[];
  experience: { role: string; company: string; description: string }[];
  projects: { title: string; techStack: string[]; description: string }[];
  summary?: string;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { driveId, resumeData } = body;

    if (!driveId) {
      return NextResponse.json({ success: false, error: "Placement drive ID is required" }, { status: 400 });
    }

    const drive = await prisma.drive.findUnique({
      where: { id: driveId },
    });

    if (!drive) {
      return NextResponse.json({ success: false, error: "Placement drive not found" }, { status: 404 });
    }

    const jdText = `${drive.companyName} ${drive.roleTitle} ${drive.jobDescription || ""} ${drive.customCriteria || ""}`.toLowerCase();

    // Key technical and core domain skills catalog
    const techKeywords = [
      "react", "next.js", "typescript", "javascript", "node.js", "python", "java", "c++", "c#", "golang", "rust",
      "postgresql", "mysql", "mongodb", "redis", "prisma", "sql", "aws", "docker", "kubernetes", "git",
      "data structures", "algorithms", "system design", "rest api", "graphql", "microservices", "ci/cd", "agile",
      "machine learning", "deep learning", "ai", "nlp", "computer vision", "tensorflow", "pytorch", "pandas",
      "cloud computing", "distributed systems", "linux", "html5", "css3", "tailwind", "express", "spring boot",
      "problem solving", "oop", "dbms", "operating systems", "computer networks"
    ];

    // 1. Extract keywords present in the Job Description
    const jdKeywords = techKeywords.filter((kw) => jdText.includes(kw));
    // Default fallback if JD is short
    if (jdKeywords.length === 0) {
      jdKeywords.push("data structures", "algorithms", "problem solving", "git", "sql", "typescript", "react");
    }

    // 2. Extract keywords present in the Student's Resume
    const resumeSkills = (resumeData?.skills || []).map((s: string) => s.toLowerCase().trim());
    const projectsText = (resumeData?.projects || []).map((p: any) => `${p.title} ${p.techStack?.join(" ")} ${p.description}`).join(" ").toLowerCase();
    const experienceText = (resumeData?.experience || []).map((e: any) => `${e.role} ${e.company} ${e.description}`).join(" ").toLowerCase();
    const fullResumeText = `${resumeSkills.join(" ")} ${projectsText} ${experienceText} ${resumeData?.summary || ""}`.toLowerCase();

    const matchedKeywords: string[] = [];
    const missingKeywords: string[] = [];

    for (const kw of jdKeywords) {
      if (fullResumeText.includes(kw) || resumeSkills.some((s: string) => s.includes(kw) || kw.includes(s))) {
        matchedKeywords.push(kw);
      } else {
        missingKeywords.push(kw);
      }
    }

    // 3. Compute ATS Score
    const matchRatio = jdKeywords.length > 0 ? matchedKeywords.length / jdKeywords.length : 0.8;
    const baseScore = Math.round(matchRatio * 75) + 20; // 20-95 scale
    const finalScore = Math.min(98, Math.max(45, baseScore));

    // 4. Generate AI Action-Oriented Bullet Suggestions
    const suggestedBullets = [
      `Engineered high-throughput RESTful APIs using ${matchedKeywords[0] || "TypeScript"} and ${matchedKeywords[1] || "PostgreSQL"}, reducing database query latency by 35%.`,
      `Architected end-to-end scalable full-stack features with ${matchedKeywords[0] || "Next.js"}, ensuring strict type safety and sub-100ms response times.`,
      `Integrated automated CI/CD deployment pipelines using Docker and Git, accelerating feature shipping cycle by 40%.`,
      `Applied core Data Structures and Object-Oriented Principles to optimize critical backend algorithms for ${drive.companyName}'s target scale.`,
    ];

    // 5. Tailoring Recommendations
    const recommendations = [
      missingKeywords.length > 0
        ? `Incorporate missing domain keywords: [${missingKeywords.slice(0, 5).join(", ")}] into your Skills or Projects section.`
        : `Your resume demonstrates exceptional keyword alignment for ${drive.companyName}.`,
      `Quantify project achievements with percentages, latency reductions, or user scale to maximize recruiter impact.`,
      `Ensure your resume adheres to single-page Harvard ATS layout without multi-column table graphics.`,
    ];

    return NextResponse.json({
      success: true,
      data: {
        companyName: drive.companyName,
        roleTitle: drive.roleTitle,
        ctcLpa: drive.ctcLpa,
        atsScore: finalScore,
        matchedKeywords,
        missingKeywords,
        suggestedBullets,
        recommendations,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
