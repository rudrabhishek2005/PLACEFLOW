import { NextResponse } from "next/server";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { generatePresignedUploadUrl } from "@/lib/s3";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

// Maximum upload limit (15MB)
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;

// POST /api/upload - Handles both multipart/form-data and JSON pre-signed/fallback URL requests
export async function POST(request: Request) {
  try {
    const contentTypeHeader = request.headers.get("content-type") || "";

    // Case 1: FormData multipart upload (actual file attached)
    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;
      const folder = (formData.get("folder") as string) || "job_descriptions";

      if (!file) {
        return NextResponse.json(
          { success: false, error: "No file provided in form-data." },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { success: false, error: "File exceeds the 15MB upload limit." },
          { status: 413 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const safeFilename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const fileMimeType = file.type || "application/pdf";

      // 1. Attempt upload to AWS S3 if credentials are provided in environment
      const s3AccessKey = process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
      const s3SecretKey = process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
      const s3Bucket = process.env.S3_BUCKET_NAME || process.env.AWS_S3_BUCKET_NAME;
      const s3Region = process.env.S3_REGION || process.env.AWS_REGION || "us-east-1";

      if (s3AccessKey && s3SecretKey && s3Bucket) {
        try {
          const s3 = new S3Client({
            region: s3Region,
            credentials: {
              accessKeyId: s3AccessKey,
              secretAccessKey: s3SecretKey,
            },
          });

          const s3Key = `${folder}/${safeFilename}`;
          await s3.send(
            new PutObjectCommand({
              Bucket: s3Bucket,
              Key: s3Key,
              Body: buffer,
              ContentType: fileMimeType,
            })
          );

          const s3Url = `https://${s3Bucket}.s3.${s3Region}.amazonaws.com/${s3Key}`;
          return NextResponse.json({
            success: true,
            url: s3Url,
            fileUrl: s3Url,
            filename: file.name,
            key: s3Key,
          });
        } catch (s3Err: any) {
          console.warn("S3 direct upload failed, falling back to reliable Base64/Data URI storage:", s3Err.message);
        }
      }

      // 2. For images, logos, and documents when S3 is unavailable:
      // Always generate a permanent Base64 Data URI alongside local disk write.
      // This ensures 100% visibility & downloadability on Render/Vercel without static 404s or filesystem wipeouts
      const base64Data = buffer.toString("base64");
      const dataUri = `data:${fileMimeType};base64,${base64Data}`;

      try {
        const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
        await fs.mkdir(uploadDir, { recursive: true });
        const filePath = path.join(uploadDir, safeFilename);
        await fs.writeFile(filePath, buffer);
      } catch (fsErr) {
        // Continue with dataUri fallback
      }

      return NextResponse.json({
        success: true,
        url: dataUri,
        fileUrl: dataUri,
        filename: file.name,
        key: `${folder}/${safeFilename}`,
      });
    }

    // Case 2: JSON payload for pre-signed URL negotiation
    const { filename, contentType, folder } = await request.json();

    if (!filename) {
      return NextResponse.json(
        { success: false, error: "Filename is required." },
        { status: 400 }
      );
    }

    const cleanFolder = folder || "resumes";
    const key = `${cleanFolder}/${Date.now()}-${filename.replace(/[^a-zA-Z0-9.-]/g, "_")}`;

    // If S3 / AWS credentials exist, generate presigned S3 upload URL
    const hasS3Creds =
      (process.env.S3_ACCESS_KEY_ID && process.env.S3_SECRET_ACCESS_KEY) ||
      (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);

    if (hasS3Creds) {
      const { uploadUrl, fileUrl } = await generatePresignedUploadUrl(
        key,
        contentType || "application/pdf"
      );
      return NextResponse.json({ success: true, uploadUrl, fileUrl, url: fileUrl, key });
    }

    // Fallback URL when S3 keys are not provided
    const fallbackUrl = `/uploads/${key}`;
    return NextResponse.json({
      success: true,
      uploadUrl: null,
      fileUrl: fallbackUrl,
      url: fallbackUrl,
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
