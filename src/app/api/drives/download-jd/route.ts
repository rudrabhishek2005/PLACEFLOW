import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

// GET /api/drives/download-jd?id=<driveId>
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const driveId = searchParams.get("id") || searchParams.get("driveId");

    if (!driveId) {
      return NextResponse.json(
        { success: false, error: "Drive ID is required." },
        { status: 400 }
      );
    }

    const drive = await prisma.drive.findUnique({
      where: { id: driveId },
      include: {
        tenant: true,
        company: true,
        rounds: { orderBy: { roundNumber: "asc" } },
      },
    });

    if (!drive) {
      return NextResponse.json(
        { success: false, error: "Placement Drive not found." },
        { status: 404 }
      );
    }

    // 1. If attachmentUrl is a valid data URI, decode and return it directly
    if (drive.attachmentUrl && drive.attachmentUrl.startsWith("data:")) {
      const matches = drive.attachmentUrl.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        const mimeType = matches[1];
        const buffer = Buffer.from(matches[2], "base64");
        const filename = drive.attachmentName || `${drive.companyName.replace(/[^a-zA-Z0-9]/g, "_")}_JD.pdf`;

        return new Response(buffer, {
          headers: {
            "Content-Type": mimeType,
            "Content-Disposition": `attachment; filename="${filename}"`,
          },
        });
      }
    } else if (drive.attachmentUrl && (drive.attachmentUrl.startsWith("http") || drive.attachmentUrl.startsWith("/"))) {
      return NextResponse.redirect(drive.attachmentUrl);
    }

    // 2. Generate an official, branded Job Description document (HTML / Printable PDF view)
    const collegeName = drive.tenant?.name || "Campus Placement Cell";
    const cleanCompany = drive.companyName.replace(/[^a-zA-Z0-9]/g, "_");
    const cleanRole = drive.roleTitle.replace(/[^a-zA-Z0-9]/g, "_");
    const deadlineStr = drive.deadline ? new Date(drive.deadline).toLocaleString("en-US", {
      dateStyle: "full",
      timeStyle: "short",
    }) : "Open";

    const ctcStr = drive.isCtcConfidential
      ? "Confidential / Best in Industry"
      : drive.ctcLpa
      ? `₹${drive.ctcLpa} LPA`
      : drive.stipendPerMonth
      ? `₹${drive.stipendPerMonth.toLocaleString()} / month (Stipend)`
      : "As per company standards";

    const offerTypesStr = drive.offerTypes?.length > 0 ? drive.offerTypes.join(", ") : "FULL_TIME";
    const branchesStr = drive.eligibleBranches?.length > 0 ? drive.eligibleBranches.join(", ") : "All Branches Eligible";
    const batchesStr = drive.eligibleBatches?.length > 0 ? drive.eligibleBatches.map((b) => `Class of ${b}`).join(", ") : "All Registered Batches";

    const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${drive.companyName} — Official Job Description (${drive.roleTitle})</title>
  <style>
    @media print {
      body { margin: 0; background: #fff; }
      .no-print { display: none !important; }
      .doc-card { box-shadow: none !important; border: none !important; }
    }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      background: #f8fafc;
      color: #0f172a;
      line-height: 1.6;
      margin: 0;
      padding: 30px 15px;
    }
    .container {
      max-width: 800px;
      margin: 0 auto;
    }
    .header-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    .brand-title {
      font-size: 20px;
      font-weight: 800;
      color: #4f46e5;
    }
    .print-btn {
      background: #4f46e5;
      color: #ffffff;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .doc-card {
      background: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      padding: 36px;
      box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
    }
    .doc-banner {
      border-bottom: 2px solid #f1f5f9;
      padding-bottom: 24px;
      margin-bottom: 24px;
    }
    .doc-badge {
      display: inline-block;
      padding: 4px 12px;
      background: #e0e7ff;
      color: #4338ca;
      font-size: 11px;
      font-weight: 800;
      border-radius: 9999px;
      text-transform: uppercase;
      margin-bottom: 12px;
    }
    h1 {
      margin: 0 0 6px 0;
      font-size: 26px;
      font-weight: 800;
      color: #0f172a;
    }
    .sub-title {
      font-size: 15px;
      color: #64748b;
      margin: 0;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
      margin-bottom: 28px;
    }
    .info-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px 16px;
    }
    .info-label {
      font-size: 11px;
      font-weight: 700;
      color: #64748b;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .info-val {
      font-size: 14px;
      font-weight: 700;
      color: #1e293b;
    }
    .section-title {
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 8px;
      margin: 28px 0 14px 0;
    }
    .content-box {
      background: #f8fafc;
      border-left: 4px solid #4f46e5;
      padding: 18px 20px;
      border-radius: 6px;
      font-size: 13.5px;
      color: #334155;
      white-space: pre-line;
      line-height: 1.7;
    }
    .round-item {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      padding: 12px 16px;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      margin-bottom: 10px;
    }
    .round-num {
      width: 28px;
      height: 28px;
      border-radius: 50%;
      background: #4f46e5;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
      font-weight: 800;
      flex-shrink: 0;
    }
    .footer-notice {
      margin-top: 36px;
      padding-top: 20px;
      border-top: 1px solid #f1f5f9;
      font-size: 11px;
      color: #94a3b8;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header-bar no-print">
      <div class="brand-title">PlaceFlow • Campus Placement Management</div>
      <button class="print-btn" onclick="window.print()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><path d="M6 14h12v8H6z"/></svg>
        Print / Save as PDF
      </button>
    </div>

    <div class="doc-card">
      <div class="doc-banner">
        <span class="doc-badge">Official Campus Placement Specification</span>
        <h1>${drive.companyName}</h1>
        <p class="sub-title">Role: <strong>${drive.roleTitle}</strong> • Verified by ${collegeName}</p>
      </div>

      <div class="grid-2">
        <div class="info-box">
          <div class="info-label">Package (CTC / Stipend)</div>
          <div class="info-val">${ctcStr}</div>
        </div>
        <div class="info-box">
          <div class="info-label">Offer Type</div>
          <div class="info-val">${offerTypesStr}</div>
        </div>
        <div class="info-box">
          <div class="info-label">Work Location</div>
          <div class="info-val">${drive.location || "Bangalore / Hybrid"}</div>
        </div>
        <div class="info-box">
          <div class="info-label">Application Cutoff</div>
          <div class="info-val">${deadlineStr}</div>
        </div>
      </div>

      <div class="section-title">Academic Eligibility Criteria</div>
      <div class="grid-2">
        <div class="info-box">
          <div class="info-label">Minimum CGPA Required</div>
          <div class="info-val">${drive.minCgpa ? `${drive.minCgpa} CGPA` : "No Cutoff"}</div>
        </div>
        <div class="info-box">
          <div class="info-label">Max Active Backlogs Permitted</div>
          <div class="info-val">${drive.maxBacklogs} active backlog(s)</div>
        </div>
        <div class="info-box">
          <div class="info-label">Eligible Branches</div>
          <div class="info-val">${branchesStr}</div>
        </div>
        <div class="info-box">
          <div class="info-label">Eligible Batches</div>
          <div class="info-val">${batchesStr}</div>
        </div>
      </div>

      <div class="section-title">Job Description &amp; Requirements</div>
      <div class="content-box">${drive.jobDescription}</div>

      ${
        drive.rounds && drive.rounds.length > 0
          ? `
      <div class="section-title">Hiring Process &amp; Evaluation Rounds</div>
      <div>
        ${drive.rounds
          .map(
            (r) => `
          <div class="round-item">
            <div class="round-num">${r.roundNumber}</div>
            <div>
              <div style="font-weight:700;font-size:13px;color:#0f172a">${r.name} <span style="font-size:10px;font-weight:700;color:#4f46e5;margin-left:6px">(${r.mode})</span></div>
              ${r.description ? `<div style="font-size:12px;color:#64748b;margin-top:2px">${r.description}</div>` : ""}
            </div>
          </div>
        `
          )
          .join("")}
      </div>
      `
          : ""
      }

      <div class="footer-notice">
        © ${new Date().getFullYear()} ${collegeName} • Powered by PlaceFlow Placement Automation Engine.
        This is an official document dispatched to registered campus candidates.
      </div>
    </div>
  </div>
</body>
</html>`;

    return new Response(htmlContent, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="PlaceFlow_${cleanCompany}_${cleanRole}_JD.html"`,
      },
    });
  } catch (error: any) {
    console.error("Error downloading JD document:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to download JD document." },
      { status: 500 }
    );
  }
}
