import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

/**
 * GET /api/students/resume?studentId=...
 * Serves the candidate's resume as a clean, stable public link.
 * Handles S3 URLs, local filesystem uploads, and Data URI payloads gracefully.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("studentId") || searchParams.get("id");

    if (!studentId) {
      return new NextResponse(
        `<html><body style="font-family:sans-serif;text-align:center;padding:50px;">
          <h2>Invalid Request</h2>
          <p>No candidate ID was specified in the resume link.</p>
        </body></html>`,
        { status: 400, headers: { "Content-Type": "text/html" } }
      );
    }

    const profile = await prisma.studentProfile.findFirst({
      where: {
        OR: [{ userId: studentId }, { id: studentId }],
      },
      include: {
        user: { select: { name: true, email: true } },
      },
    });

    if (!profile || (!profile.resumeUrl && !profile.resumeName)) {
      return new NextResponse(
        `<html><body style="font-family:sans-serif;text-align:center;padding:50px;">
          <h2>Resume Not Uploaded</h2>
          <p>The student has not yet uploaded a placement resume.</p>
        </body></html>`,
        { status: 404, headers: { "Content-Type": "text/html" } }
      );
    }

    const resumeUrl = profile.resumeUrl;
    const filename = profile.resumeName || `${profile.rollNo || "Student"}_Resume.pdf`;

    // 1. External cloud storage (e.g. AWS S3) -> Stream via attachments endpoint to avoid private bucket 403 AccessDenied
    if (resumeUrl && (resumeUrl.startsWith("http://") || resumeUrl.startsWith("https://"))) {
      return NextResponse.redirect(
        new URL(
          `/api/attachments?url=${encodeURIComponent(resumeUrl)}&filename=${encodeURIComponent(filename)}&mode=inline`,
          request.url
        ),
        302
      );
    }

    // 2. Base64 Data URI -> Decode and stream directly as binary PDF
    if (resumeUrl && resumeUrl.startsWith("data:")) {
      const match = resumeUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        const mimeType = match[1] || "application/pdf";
        const fileBuffer = Buffer.from(match[2], "base64");
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            "Content-Type": mimeType,
            "Content-Disposition": `inline; filename="${encodeURIComponent(filename)}"`,
            "Cache-Control": "public, max-age=3600, s-maxage=3600",
          },
        });
      }
    }

    // 3. Local disk upload (e.g. /uploads/resumes/...)
    if (resumeUrl && (resumeUrl.startsWith("/uploads/") || resumeUrl.startsWith("uploads/"))) {
      const relativePath = resumeUrl.replace(/^\/?uploads\//, "");
      const fullPath = path.join(process.cwd(), "public", "uploads", relativePath);
      try {
        const fileBuffer = await fs.readFile(fullPath);
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="${encodeURIComponent(filename)}"`,
            "Cache-Control": "public, max-age=3600, s-maxage=3600",
          },
        });
      } catch (err) {
        // If file not on local disk, try redirecting relative to server origin
        const origin = new URL(request.url).origin;
        return NextResponse.redirect(`${origin}/${resumeUrl.replace(/^\//, "")}`, 302);
      }
    }

    // Fallback: If resume exists on public uploads directory by filename
    if (profile.resumeName) {
      const potentialPath = path.join(process.cwd(), "public", "uploads", "resumes", profile.resumeName);
      try {
        const fileBuffer = await fs.readFile(potentialPath);
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": `inline; filename="${encodeURIComponent(filename)}"`,
            "Cache-Control": "public, max-age=3600",
          },
        });
      } catch {}
    }

    return new NextResponse(
      `<html><body style="font-family:sans-serif;text-align:center;padding:50px;">
        <h2>Resume Document Missing</h2>
        <p>The document file could not be located on the storage server.</p>
      </body></html>`,
      { status: 404, headers: { "Content-Type": "text/html" } }
    );
  } catch (error: any) {
    console.error("Resume streaming error:", error);
    return new NextResponse("Internal Server Error: " + error.message, { status: 500 });
  }
}
