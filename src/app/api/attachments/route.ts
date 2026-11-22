import { NextResponse } from "next/server";
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

function getS3Client() {
  const region = process.env.S3_REGION || process.env.AWS_REGION || "ap-south-1";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID || "";
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY || "";
  const bucket = process.env.S3_BUCKET_NAME || process.env.AWS_S3_BUCKET_NAME || "placeflow-storage-prod-2026";

  if (!accessKeyId || !secretAccessKey) return null;

  const client = new S3Client({
    region,
    credentials: { accessKeyId, secretAccessKey },
  });

  return { client, bucket, region };
}

function detectMimeType(filenameOrUrl: string, fallback = "application/octet-stream"): string {
  const lower = filenameOrUrl.toLowerCase();
  if (lower.endsWith(".pdf")) return "application/pdf";
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".webp")) return "image/webp";
  if (lower.endsWith(".gif")) return "image/gif";
  if (lower.endsWith(".svg")) return "image/svg+xml";
  if (lower.endsWith(".html")) return "text/html";
  if (lower.endsWith(".csv")) return "text/csv";
  if (lower.endsWith(".xlsx")) return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  return fallback;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const fileUrl = searchParams.get("url") || "";
    const keyParam = searchParams.get("key") || "";
    const mode = searchParams.get("mode") || "inline"; // "inline" | "download" | "json"
    const requestedName = searchParams.get("filename") || "document";

    if (!fileUrl && !keyParam) {
      return NextResponse.json({ success: false, error: "Missing 'url' or 'key' parameter." }, { status: 400 });
    }

    // =========================================================================
    // CASE 1: Data URI (base64)
    // =========================================================================
    if (fileUrl.startsWith("data:")) {
      const match = fileUrl.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        return NextResponse.json({ success: false, error: "Invalid Data URI format." }, { status: 400 });
      }
      const mimeType = match[1] || "application/octet-stream";
      const buffer = Buffer.from(match[2], "base64");
      const cleanFilename = requestedName.includes(".") ? requestedName : `${requestedName}.${mimeType.split("/")[1] || "bin"}`;

      if (mode === "json") {
        return NextResponse.json({
          success: true,
          mimeType,
          filename: cleanFilename,
          dataUri: fileUrl,
        });
      }

      return new Response(buffer, {
        headers: {
          "Content-Type": mimeType,
          "Content-Length": buffer.length.toString(),
          "Content-Disposition": mode === "download" ? `attachment; filename="${cleanFilename}"` : `inline; filename="${cleanFilename}"`,
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    // =========================================================================
    // CASE 2: Local public storage file (/uploads/...)
    // =========================================================================
    if (fileUrl.startsWith("/uploads/") || fileUrl.includes("/uploads/")) {
      const relativePath = fileUrl.startsWith("/") ? fileUrl.slice(1) : fileUrl;
      const fullPath = path.join(process.cwd(), "public", relativePath);

      try {
        const buffer = await fs.readFile(fullPath);
        const mimeType = detectMimeType(fullPath);
        const cleanFilename = requestedName.includes(".") ? requestedName : path.basename(fullPath);

        if (mode === "json") {
          return NextResponse.json({
            success: true,
            mimeType,
            filename: cleanFilename,
            url: fileUrl,
          });
        }

        return new Response(buffer, {
          headers: {
            "Content-Type": mimeType,
            "Content-Length": buffer.length.toString(),
            "Content-Disposition": mode === "download" ? `attachment; filename="${cleanFilename}"` : `inline; filename="${cleanFilename}"`,
            "Cache-Control": "public, max-age=86400",
          },
        });
      } catch {
        // Fall through to other handlers if file not on disk
      }
    }

    // =========================================================================
    // CASE 3: AWS S3 Document
    // =========================================================================
    const s3 = getS3Client();
    let s3Key = keyParam;

    if (!s3Key && fileUrl.includes(".amazonaws.com/")) {
      try {
        const parsed = new URL(fileUrl);
        s3Key = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
      } catch {}
    }

    if (s3 && s3Key) {
      try {
        // Generate pre-signed URL (valid for 1 hour)
        const getCmd = new GetObjectCommand({
          Bucket: s3.bucket,
          Key: s3Key,
          ResponseContentDisposition: mode === "download" ? `attachment; filename="${requestedName}"` : `inline; filename="${requestedName}"`,
        });

        const presignedUrl = await getSignedUrl(s3.client, getCmd, { expiresIn: 3600 });

        if (mode === "json") {
          return NextResponse.json({
            success: true,
            url: presignedUrl,
            s3Key,
            filename: requestedName,
            mimeType: detectMimeType(s3Key),
          });
        }

        // If inline or download, redirect directly to the signed S3 URL with pre-authorized access
        return NextResponse.redirect(presignedUrl, 302);
      } catch (s3Err: any) {
        console.warn("Failed to generate S3 presigned URL:", s3Err.message);
      }
    }

    // =========================================================================
    // CASE 4: External URL Fallback (redirect directly)
    // =========================================================================
    if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
      if (mode === "json") {
        return NextResponse.json({
          success: true,
          url: fileUrl,
          filename: requestedName,
          mimeType: detectMimeType(fileUrl),
        });
      }
      return NextResponse.redirect(fileUrl, 302);
    }

    return NextResponse.json({ success: false, error: "Unable to resolve attachment location." }, { status: 404 });
  } catch (err: any) {
    console.error("Attachment resolver error:", err);
    return NextResponse.json({ success: false, error: err.message || "Failed to serve attachment." }, { status: 500 });
  }
}
