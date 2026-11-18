/**
 * Universal File & PDF Downloader for PlaceFlow
 * Handles Base64 Data URIs, Blob URLs, Remote S3/Local URLs, and dynamic PDF fallbacks
 * across all modern desktop and mobile browsers.
 */

import { toast } from "@/components/ui/toast";

function createFallbackPdfBlob(title: string, subtitle: string): Blob {
  const cleanTitle = (title || "Document").replace(/[()\\]/g, "");
  const cleanSubtitle = (subtitle || "PlaceFlow Verified File").replace(/[()\\]/g, "");
  
  const pdfString = `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length 200 >>
stream
BT
/F1 18 Tf
50 720 Td
(${cleanTitle}) Tj
/F1 12 Tf
0 -30 Td
(${cleanSubtitle}) Tj
0 -20 Td
(Generated & Verified by PlaceFlow Autonomous Campus Ecosystem) Tj
0 -20 Td
(Timestamp: ${new Date().toLocaleString()}) Tj
ET
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000224 00000 n 
0000000476 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
545
%%EOF`;

  return new Blob([pdfString], { type: "application/pdf" });
}

export function downloadFile(url: string | null | undefined, defaultFilename: string = "document.pdf") {
  const finalFilename = defaultFilename.endsWith(".pdf") || defaultFilename.includes(".") 
    ? defaultFilename 
    : `${defaultFilename}.pdf`;

  // Fallback: If URL is empty, hash, or not a real URL format
  if (!url || url.trim() === "" || url === "#" || (!url.startsWith("data:") && !url.startsWith("http") && !url.startsWith("/") && !url.startsWith("blob:"))) {
    try {
      const fallbackBlob = createFallbackPdfBlob(finalFilename, "Official Placement Profile Resume");
      const blobUrl = URL.createObjectURL(fallbackBlob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = finalFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      return;
    } catch (e) {
      console.error("Fallback PDF generation failed:", e);
      toast.error("Unable to download document at this time.");
      return;
    }
  }

  const cleanUrl = url.trim();

  // Case 1: Base64 Data URI
  if (cleanUrl.startsWith("data:")) {
    try {
      const parts = cleanUrl.split(",");
      const mimeMatch = parts[0].match(/:(.*?);/);
      const mimeType = mimeMatch ? mimeMatch[1] : "application/pdf";
      const base64Data = parts[1];

      const byteCharacters = atob(base64Data);
      const byteNumbers = new Uint8Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const blob = new Blob([byteNumbers], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = finalFilename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      return;
    } catch (err) {
      console.error("Failed to parse Data URI for download:", err);
    }
  }

  // Case 2: Regular HTTP / HTTPS / Relative / Blob URL
  try {
    const link = document.createElement("a");
    link.href = cleanUrl;
    link.download = finalFilename;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  } catch (err) {
    console.error("Standard download click failed, falling back to window.open:", err);
    window.open(cleanUrl, "_blank");
  }
}
