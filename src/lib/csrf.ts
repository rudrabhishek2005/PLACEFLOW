import crypto from "crypto";
import { NextResponse } from "next/server";

/**
 * CSRF Protection System (Double-Submit Cookie Pattern with HMAC Signature)
 *
 * Security rationale:
 * 1. Double-Submit Cookie Pattern: The client receives a random token in a cookie
 *    and must submit that exact token in a custom HTTP header (e.g. 'x-csrf-token')
 *    on all state-changing requests (POST, PUT, PATCH, DELETE).
 * 2. Cross-Origin Defense: Even if a malicious site initiates a forged request with
 *    ambient credentials (cookies), the malicious script cannot read the CSRF cookie
 *    due to the browser's Same-Origin Policy, and therefore cannot supply the matching
 *    header.
 * 3. Cryptographic HMAC Binding: We sign the CSRF token with a server secret to prevent
 *    attacker-controlled subdomains from injecting arbitrary valid CSRF cookie values.
 * 4. Timing-Safe Comparison: Comparison between header and cookie is executed in constant
 *    time via `crypto.timingSafeEqual` to eliminate timing side-channel attacks.
 */

const CSRF_SECRET =
  process.env.CSRF_SECRET ||
  process.env.JWT_ACCESS_SECRET ||
  process.env.JWT_SECRET ||
  "placeflow-secure-csrf-hmac-signing-secret-entropy-2026";

export const CSRF_COOKIE_NAME = "placeflow_csrf_token";
export const CSRF_HEADER_NAME = "x-csrf-token";

/**
 * Generates a cryptographically secure random CSRF token with an attached HMAC signature.
 * Format: `<randomBytesHex>.<hmacSignature>`
 */
export function generateCsrfToken(): string {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const signature = crypto
    .createHmac("sha256", CSRF_SECRET)
    .update(rawToken)
    .digest("hex");

  return `${rawToken}.${signature}`;
}

/**
 * Validates whether a given raw token has a valid HMAC signature.
 */
export function verifyCsrfTokenSignature(token: string): boolean {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;

  const [rawToken, signature] = parts;
  const expectedSignature = crypto
    .createHmac("sha256", CSRF_SECRET)
    .update(rawToken)
    .digest("hex");

  const sigBuf = Buffer.from(signature);
  const expectedBuf = Buffer.from(expectedSignature);

  if (sigBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expectedBuf);
}

/**
 * Validates CSRF for incoming HTTP requests.
 * - Safe HTTP methods (GET, HEAD, OPTIONS) are exempt from CSRF checks.
 * - State-changing methods (POST, PUT, PATCH, DELETE) require:
 *   a) Origin/Referer check against Host.
 *   b) 'x-csrf-token' header present and signed.
 *   c) Matching 'placeflow_csrf_token' cookie present with constant-time equality.
 */
export function validateCsrfRequest(request: Request): { valid: boolean; error?: string } {
  const method = request.method.toUpperCase();

  // Safe idempotent methods do not require CSRF token validation
  if (["GET", "HEAD", "OPTIONS"].includes(method)) {
    return { valid: true };
  }

  // 1. Origin / Referer validation (Header verification)
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return { valid: false, error: "CSRF check failed: Origin header mismatch." };
      }
    } catch {
      return { valid: false, error: "CSRF check failed: Malformed Origin header." };
    }
  } else if (referer && host) {
    try {
      const refererHost = new URL(referer).host;
      if (refererHost !== host) {
        return { valid: false, error: "CSRF check failed: Referer header mismatch." };
      }
    } catch {
      return { valid: false, error: "CSRF check failed: Malformed Referer header." };
    }
  }

  // 2. Extract CSRF token from header and cookie
  const headerToken =
    request.headers.get(CSRF_HEADER_NAME) ||
    request.headers.get("X-CSRF-Token") ||
    request.headers.get("csrf-token");

  // Read cookie from request headers
  const cookieHeader = request.headers.get("cookie") || "";
  const cookiesMap = new Map<string, string>();
  cookieHeader.split(";").forEach((pair) => {
    const [k, ...v] = pair.trim().split("=");
    if (k) cookiesMap.set(k, decodeURIComponent(v.join("=")));
  });

  const cookieToken = cookiesMap.get(CSRF_COOKIE_NAME);

  if (!headerToken) {
    return { valid: false, error: "Missing required CSRF token header ('x-csrf-token')." };
  }

  if (!cookieToken) {
    return { valid: false, error: "Missing CSRF verification cookie." };
  }

  // 3. Verify HMAC signature of the token
  if (!verifyCsrfTokenSignature(headerToken)) {
    return { valid: false, error: "Invalid CSRF token signature." };
  }

  // 4. Constant-time equality check between header token and cookie token
  const headerBuf = Buffer.from(headerToken);
  const cookieBuf = Buffer.from(cookieToken);

  if (headerBuf.length !== cookieBuf.length || !crypto.timingSafeEqual(headerBuf, cookieBuf)) {
    return { valid: false, error: "CSRF token mismatch between header and cookie." };
  }

  return { valid: true };
}

function isCsrfCookieSecure(request?: Request): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.ENFORCE_HTTPS === "true") return true;
  if (request) {
    const proto = request.headers.get("x-forwarded-proto");
    if (proto === "https") return true;
    if (proto === "http") return false;
    const url = request.url || "";
    if (url.startsWith("https://")) return true;
    if (url.startsWith("http://")) return false;
  }
  return false;
}

/**
 * Attaches the CSRF token cookie to an outgoing response.
 * Note: httpOnly is set to `false` specifically so client-side JavaScript
 * can read the token and attach it to outgoing fetch/XHR 'x-csrf-token' request headers.
 */
export function setCsrfCookie(response: NextResponse, csrfToken: string, request?: Request) {
  const isSecure = isCsrfCookieSecure(request);
  response.cookies.set(CSRF_COOKIE_NAME, csrfToken, {
    path: "/",
    maxAge: 30 * 24 * 60 * 60, // 30 days (matches refresh session lifetime)
    httpOnly: false, // Must be readable by client JS for double-submit header attachment
    secure: isSecure,
    sameSite: "lax",
  });
}
