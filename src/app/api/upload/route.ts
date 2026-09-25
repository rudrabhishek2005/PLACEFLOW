import { NextResponse } from "next/server";
import { generatePresignedUploadUrl } from "@/lib/s3";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

// POST /api/upload - Handles both multipart/form-data and JSON pre-signed/fallback URL requests
export async function POST(request: Request) {
  try {
    const contentTypeHeader = request.headers.get("content-type") || "";

    // Case 1: FormData multipart upload (actual file attached)
    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      const folder = (formData.get("folder") as string) || "proofs";

      if (!file) {
        return NextResponse.json(
          { success: false, error: "No file provided in form-data." },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const safeFilename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
      await fs.mkdir(uploadDir, { recursive: true });

      const filePath = path.join(uploadDir, safeFilename);
      await fs.writeFile(filePath, buffer);

      const fileUrl = `/uploads/${folder}/${safeFilename}`;
      return NextResponse.json({
        success: true,
        fileUrl,
        filename: file.name,
        key: `${folder}/${safeFilename}`,
      });
    }

    // Case 2: JSON payload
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

    // Fallback URL when S3 keys are not provided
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
      { success: false, error: error.message || "Failed to process upload." },
      { status: 500 }
    );
  }
}
