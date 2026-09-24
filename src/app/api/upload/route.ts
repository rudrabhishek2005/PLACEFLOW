import { NextResponse } from "next/server";
import { generatePresignedUploadUrl } from "@/lib/s3";

export const dynamic = "force-dynamic";

// POST /api/upload - Generates S3 presigned upload URL or handles local file upload
export async function POST(request: Request) {
  try {
    const { filename, contentType, folder } = await request.json();

    if (!filename) {
      return NextResponse.json(
        { success: false, error: "Filename is required." },
        { status: 400 }
      );
    }

    const cleanFolder = folder || "resumes";
    const key = `${cleanFolder}/${Date.now()}-${filename.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

    // If AWS credentials exist, generate presigned S3 upload URL
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
      const { uploadUrl, fileUrl } = await generatePresignedUploadUrl(
        key,
        contentType || "application/pdf"
      );
      return NextResponse.json({ success: true, uploadUrl, fileUrl, key });
    }

    // Fallback URL when S3 keys are not yet provided in .env
    const fallbackUrl = `/uploads/${key}`;
    return NextResponse.json({
      success: true,
      uploadUrl: null,
      fileUrl: fallbackUrl,
      key,
      message: "Direct file key generated.",
    });
  } catch (error: any) {
    console.error("Upload API Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to generate upload URL." },
      { status: 500 }
    );
  }
}
