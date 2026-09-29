import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const startTime = Date.now();
    const userCount = await prisma.user.count();
    const latency = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      status: "HEALTHY",
      dbConnected: true,
      userCount,
      latencyMs: latency,
      env: {
        hasDbUrl: !!process.env.DATABASE_URL,
        hasJwtSecret: !!process.env.JWT_SECRET,
        hasNextAuthUrl: !!process.env.NEXTAUTH_URL,
        hasS3Bucket: !!(process.env.S3_BUCKET_NAME || process.env.AWS_S3_BUCKET_NAME),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        status: "UNHEALTHY",
        dbConnected: false,
        error: error.message || "Database connection failed",
        code: error.code || null,
      },
      { status: 500 }
    );
  }
}
