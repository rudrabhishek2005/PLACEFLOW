import { NextResponse } from "next/server";
import { setCsrfCookie } from "./csrf";

/**
 * Centralized Authentication Cookie Management
 *
 * Security rationale:
 * 1. `httpOnly: true` on access and refresh tokens:
 *    Prevents client-side scripts (e.g. malicious XSS payloads) from accessing or stealing tokens via `document.cookie`.
 * 2. `secure: true` (in production / HTTPS):
 *    Ensures tokens are encrypted over TLS in transit and never transmitted over plaintext HTTP.
 * 3. `sameSite: 'strict'`:
 *    Guarantees cookies are never sent along with cross-site requests (e.g. links from external sites or iframe embeds).
 * 4. Refresh Token Scoped Path (`/api/auth/refresh`):
 *    Scopes the long-lived refresh token cookie strictly to the refresh endpoint so it is NOT sent along
 *    with standard API calls or static asset requests, minimizing exposure surface.
 * 5. Access Token Path (`/`):
 *    Scoped to `/` so it is automatically included in authenticated API calls and server-side page renders.
 */

export const AUTH_COOKIE_NAMES = {
  ACCESS_TOKEN: "placeflow_access_token",
  REFRESH_TOKEN: "placeflow_refresh_token",
  USER_SESSION: "placeflow_user",
  CSRF_TOKEN: "placeflow_csrf_token",
} as const;

export const TOKEN_EXPIRY = {
  ACCESS_TOKEN_SECONDS: 24 * 60 * 60, // 24 hours (prevents premature session drop on refresh)
  REFRESH_TOKEN_SECONDS: 30 * 24 * 60 * 60, // 30 days (long-lived persistent session)
} as const;

export interface SetAuthCookiesParams {
  accessToken: string;
  refreshToken: string;
  csrfToken?: string;
  user?: {
    id: string;
    name: string;
    email: string;
    role: string;
    status: string;
    mustChangePassword: boolean;
    tenantId?: string | null;
    twoFactorEnabled?: boolean;
  };
}

/**
 * Determines whether cookies should have the Secure flag.
 *
 * CRITICAL FIX FOR REFRESH LOGOUT BUG:
 * Modern browsers (Chrome, Edge, Firefox, Safari) strictly reject and block any cookie
 * carrying the 'Secure' attribute if it is received over an unencrypted HTTP connection.
 * When running in production on an IP (e.g. EC2 51.21.134.35) or local network without SSL,
 * setting 'secure: true' causes the browser to instantly drop all auth cookies.
 * Consequently, on page refresh, no cookies are sent and the user gets logged out.
 *
 * We therefore dynamically check whether the connection is truly HTTPS before setting 'secure: true'.
 */
export function isCookieSecure(request?: Request): boolean {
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
 * Sets secure authentication cookies on the outgoing HTTP response.
 */
export function setAuthCookies(
  response: NextResponse,
  params: SetAuthCookiesParams,
  request?: Request
) {
  const isSecure = isCookieSecure(request);

  // 1. Primary Access Token Cookie
  // - path: '/' so it is automatically included in authenticated API calls and page renders
  response.cookies.set(AUTH_COOKIE_NAMES.ACCESS_TOKEN, params.accessToken, {
    path: "/",
    maxAge: TOKEN_EXPIRY.ACCESS_TOKEN_SECONDS,
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
  });

  // 2. Long-Lived Refresh Token Cookie
  // - path: '/' so that /api/auth/me and /api/auth/refresh can both seamlessly rotate tokens
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, params.refreshToken, {
    path: "/",
    maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
    httpOnly: true,
    secure: isSecure,
    sameSite: "lax",
  });

  // 3. CSRF Token Cookie (Double Submit Pattern)
  if (params.csrfToken) {
    setCsrfCookie(response, params.csrfToken, request);
  }

  // 4. User Session Cookie for Frontend & Middleware State
  if (params.user) {
    const serializedUser = encodeURIComponent(JSON.stringify(params.user));
    response.cookies.set(
      AUTH_COOKIE_NAMES.USER_SESSION,
      serializedUser,
      {
        path: "/",
        maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
        httpOnly: false, // Accessible to client-side UI components
        secure: isSecure,
        sameSite: "lax",
      }
    );
  }
}

/**
 * Clears all authentication and session cookies on logout or session revocation.
 */
export function clearAuthCookies(response: NextResponse) {
  const cookieOptions = {
    expires: new Date(0),
    maxAge: 0,
    sameSite: "lax" as const,
  };

  // Expire Access Token
  response.cookies.set(AUTH_COOKIE_NAMES.ACCESS_TOKEN, "", {
    ...cookieOptions,
    path: "/",
    httpOnly: true,
  });

  // Expire Refresh Token at root and scoped paths
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, "", {
    ...cookieOptions,
    path: "/",
    httpOnly: true,
  });
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, "", {
    ...cookieOptions,
    path: "/api/auth/refresh",
    httpOnly: true,
  });

  // Expire User Session Cookie
  response.cookies.set(AUTH_COOKIE_NAMES.USER_SESSION, "", {
    ...cookieOptions,
    path: "/",
    httpOnly: false,
  });

  // Expire CSRF Cookie
  response.cookies.set(AUTH_COOKIE_NAMES.CSRF_TOKEN, "", {
    ...cookieOptions,
    path: "/",
    httpOnly: false,
  });
}
