import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

// Allowed extensions and MIME types for offer letters
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".doc"];
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "application/octet-stream", // Fallback from some browsers
];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export async function POST(request: Request) {
  try {
    const contentTypeHeader = request.headers.get("content-type") || "";

    let applicationId: string | null = null;
    let offerLetterUrl: string | null = null;
    let originalFilename: string = "offer_letter.pdf";

    // Case 1: FormData multipart upload (standard file upload)
    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      applicationId = formData.get("applicationId") as string;
      const file = formData.get("file") as File | null;

      if (!applicationId) {
        return NextResponse.json(
          { success: false, error: "Application ID is required." },
          { status: 400 }
        );
      }

      if (!file) {
        return NextResponse.json(
          { success: false, error: "No offer letter file provided." },
          { status: 400 }
        );
      }

      // 1. File size validation (max 5MB)
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { success: false, error: "File exceeds the maximum allowed size of 5MB." },
          { status: 400 }
        );
      }

      // 2. File type validation (PDF / DOCX only)
      originalFilename = file.name;
      const ext = path.extname(file.name).toLowerCase();
      const isValidExt = ALLOWED_EXTENSIONS.includes(ext);
      const isValidMime = ALLOWED_MIME_TYPES.includes(file.type);

      if (!isValidExt && !isValidMime) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid file format. Only PDF and DOCX documents are accepted.",
          },
          { status: 400 }
        );
      }

      // Save file locally to public/uploads/offer-letters
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const safeFilename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
      const uploadDir = path.join(process.cwd(), "public", "uploads", "offer-letters");
      await fs.mkdir(uploadDir, { recursive: true });

      const filePath = path.join(uploadDir, safeFilename);
      await fs.writeFile(filePath, buffer);

      offerLetterUrl = `/uploads/offer-letters/${safeFilename}`;
    } else {
      // Case 2: JSON payload (pre-uploaded or test automation)
      const body = await request.json();
      applicationId = body.applicationId;
      offerLetterUrl = body.offerLetterUrl;
      originalFilename = body.filename || "offer_letter.pdf";

      if (!applicationId || !offerLetterUrl) {
        return NextResponse.json(
          { success: false, error: "Application ID and offerLetterUrl are required." },
          { status: 400 }
        );
      }

      // File extension validation
      const ext = path.extname(originalFilename).toLowerCase();
      if (ext && !ALLOWED_EXTENSIONS.includes(ext)) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid file format. Only PDF and DOCX documents are accepted.",
          },
          { status: 400 }
        );
      }
    }

    // 3. Find Application in Neon database
    const application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: {
        drive: {
          include: {
            tenant: {
              include: {
                users: {
                  where: { role: "COLLEGE_ADMIN", status: "ACTIVE" },
                },
              },
            },
          },
        },
        student: {
          include: { studentProfile: true },
        },
      },
    });

    if (!application) {
      return NextResponse.json(
        { success: false, error: "Application record not found." },
        { status: 404 }
      );
    }

    // 4. Verify candidate is marked "Placed" (status: SELECTED)
    if (application.status !== "SELECTED") {
      return NextResponse.json(
        {
          success: false,
          error: "Only candidates marked as Placed (SELECTED) are permitted to upload an offer letter.",
        },
        { status: 403 }
      );
    }

    // 5. Update Application record with offerLetterUrl
    const updatedApplication = await prisma.application.update({
      where: { id: applicationId },
      data: {
        offerLetterUrl,
      },
      include: {
        drive: true,
        student: { include: { studentProfile: true } },
      },
    });

    // 6. Immediately create in-app notifications for student and campus admins
    try {
      const studentName = application.student.name;
      const rollNo = application.student.studentProfile?.rollNo || "N/A";
      const companyName = application.drive.companyName;

      // Notification for Student
      await prisma.notification.create({
        data: {
          userId: application.studentId,
          tenantId: application.drive.tenantId,
          title: `📄 Offer Letter Uploaded: ${companyName}`,
          message: `Your official offer letter for ${companyName} (${application.drive.roleTitle}) has been stored. TPO has been notified.`,
          type: "SUCCESS",
          link: "/student/applications",
        },
      });

      // Notification for Campus Admins
      const campusAdmins = application.drive.tenant?.users || [];
      if (campusAdmins.length > 0) {
        await prisma.notification.createMany({
          data: campusAdmins.map((admin) => ({
            userId: admin.id,
            tenantId: application.drive.tenantId,
            title: `📄 Offer Letter Uploaded: ${studentName}`,
            message: `${studentName} (${rollNo}) uploaded their offer letter for ${companyName} (${application.drive.roleTitle}).`,
            type: "INFO",
            link: `/admin/drives?driveId=${application.driveId}`,
          })),
        });
      }
    } catch (notifErr) {
      console.error("Failed to create offer letter notifications:", notifErr);
    }

    // 7. Email Notification to Campus Admin(s)
    const { sendEmail } = await import("@/lib/email");
    const campusAdmins = application.drive.tenant?.users || [];
    const studentName = application.student.name;
    const rollNo = application.student.studentProfile?.rollNo || "N/A";
    const branch = application.student.studentProfile?.branch || "N/A";
    const companyName = application.drive.companyName;
    const roleTitle = application.drive.roleTitle;
    const ctc = application.drive.ctcLpa ? `₹${application.drive.ctcLpa} LPA` : "Competitive";

    for (const admin of campusAdmins) {
      sendEmail({
        to: admin.email,
        userId: admin.id,
        tenantId: application.drive.tenantId,
        subject: `Offer Letter Uploaded: ${studentName} (${rollNo}) - ${companyName}`,
        text: `Hello ${admin.name},\n\nStudent ${studentName} (Roll No: ${rollNo}, Branch: ${branch}) has uploaded their official offer letter for ${companyName} (${roleTitle}).\n\nPackage: ${ctc}\nOffer Letter Document: ${offerLetterUrl}\n\nYou can review, verify, and download the candidate's offer letter directly in your Campus Admin Placement portal.`,
        notificationType: "STATUS",
      }).catch(() => null);
    }

    return NextResponse.json({
      success: true,
      data: updatedApplication,
      offerLetterUrl,
      message: "Offer letter uploaded successfully and Campus Admin notified.",
    });
  } catch (error: any) {
    console.error("Offer Letter Upload Error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to upload offer letter." },
      { status: 500 }
    );
  }
}
