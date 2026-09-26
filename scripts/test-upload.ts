import "dotenv/config";

async function testUploadEndpoint() {
  console.log("Testing POST /api/upload resilient file upload handler...");

  const dummyBuffer = Buffer.from("%PDF-1.4 Mock Official Job Description Content for Placement Drive");
  const blob = new Blob([dummyBuffer], { type: "application/pdf" });
  const formData = new FormData();
  formData.append("file", blob, "Sample_Zoho_JD_2026.pdf");
  formData.append("folder", "job_descriptions");

  // Call the Next.js API route handler directly
  const { POST } = await import("../src/app/api/upload/route");
  const req = new Request("http://localhost:3000/api/upload", {
    method: "POST",
    body: formData,
  });

  const res = await POST(req);
  const data = await res.json();

  console.log("Upload Response:", data);

  if (res.status === 200 && data.success && (data.url || data.fileUrl)) {
    console.log("✅ PASS: Upload handler successfully processed file and returned valid URL:", data.url || data.fileUrl);
  } else {
    console.error("❌ FAIL: Upload handler failed:", data);
    process.exit(1);
  }
}

testUploadEndpoint().catch(console.error);
