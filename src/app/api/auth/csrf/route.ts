import { NextResponse } from "next/server";
import { generateCsrfToken, setCsrfCookie } from "@/lib/csrf";

export const dynamic = "force-dynamic";

/**
 * GET /api/auth/csrf
 * Issues a fresh cryptographically signed CSRF token and sets the double-submit cookie.
 */
export async function GET() {
  const csrfToken = generateCsrfToken();
  const response = NextResponse.json({
    success: true,
    csrfToken,
  });

  setCsrfCookie(response, csrfToken);
  return response;
}
