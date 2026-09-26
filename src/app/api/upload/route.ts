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
      if (
        process.env.AWS_ACCESS_KEY_ID &&
        process.env.AWS_SECRET_ACCESS_KEY &&
        process.env.AWS_S3_BUCKET_NAME
      ) {
        try {
          const region = process.env.AWS_REGION || "us-east-1";
          const s3 = new S3Client({
            region,
            credentials: {
              accessKeyId: process.env.AWS_ACCESS_KEY_ID,
              secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
            },
          });

          const s3Key = `${folder}/${safeFilename}`;
          await s3.send(
            new PutObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET_NAME,
              Key: s3Key,
              Body: buffer,
              ContentType: fileMimeType,
            })
          );

          const s3Url = `https://${process.env.AWS_S3_BUCKET_NAME}.s3.${region}.amazonaws.com/${s3Key}`;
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

      // 2. For images and logos: Always generate a permanent Base64 Data URI when S3 is unavailable
      // This ensures 100% visibility on Render/Vercel without static 404s or filesystem wipeouts
      if (fileMimeType.startsWith("image/") || folder === "college_logos") {
        const base64Data = buffer.toString("base64");
        const dataUri = `data:${fileMimeType};base64,${base64Data}`;

        return NextResponse.json({
          success: true,
          url: dataUri,
          fileUrl: dataUri,
          filename: file.name,
          key: `${folder}/${safeFilename}`,
        });
      }

      // 3. Fallback for non-image documents (PDFs, docs)
      try {
        const uploadDir = path.join(process.cwd(), "public", "uploads", folder);
        await fs.mkdir(uploadDir, { recursive: true });

        const filePath = path.join(uploadDir, safeFilename);
        await fs.writeFile(filePath, buffer);

        const localUrl = `/uploads/${folder}/${safeFilename}`;
        return NextResponse.json({
          success: true,
          url: localUrl,
          fileUrl: localUrl,
          filename: file.name,
          key: `${folder}/${safeFilename}`,
        });
      } catch (fsErr: any) {
        const base64Data = buffer.toString("base64");
        const dataUri = `data:${fileMimeType};base64,${base64Data}`;

        return NextResponse.json({
          success: true,
          url: dataUri,
          fileUrl: dataUri,
          filename: file.name,
          key: `${folder}/${safeFilename}`,
        });
      }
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

    // If AWS credentials exist, generate presigned S3 upload URL
    if (process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY) {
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
