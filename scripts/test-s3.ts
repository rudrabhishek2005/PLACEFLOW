import "dotenv/config";
import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: process.env.S3_REGION || "ap-south-1",
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
  },
});

async function testS3() {
  console.log("Testing S3 connection to bucket:", process.env.S3_BUCKET_NAME);
  try {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: process.env.S3_BUCKET_NAME, MaxKeys: 5 }));
    console.log("✅ AWS S3 Connected Successfully! Bucket contents count:", res.KeyCount || 0);
  } catch (err: any) {
    console.error("❌ S3 Error:", err.message);
  }
}

testS3();
