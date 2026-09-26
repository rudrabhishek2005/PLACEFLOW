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
  ACCESS_TOKEN_SECONDS: 15 * 60, // 15 minutes (short-lived)
  REFRESH_TOKEN_SECONDS: 7 * 24 * 60 * 60, // 7 days (long-lived)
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
 * Sets secure authentication cookies on the outgoing HTTP response.
 */
export function setAuthCookies(response: NextResponse, params: SetAuthCookiesParams) {
  const isProduction = process.env.NODE_ENV === "production";

  // 1. Short-Lived Access Token Cookie
  // - httpOnly: Prevents JavaScript access (XSS mitigation)
  // - path: '/' needed across all protected API requests
  response.cookies.set(AUTH_COOKIE_NAMES.ACCESS_TOKEN, params.accessToken, {
    path: "/",
    maxAge: TOKEN_EXPIRY.ACCESS_TOKEN_SECONDS,
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
  });

  // 2. Long-Lived Refresh Token Cookie
  // - httpOnly: Prevents JavaScript access
  // - path: Scoped specifically to '/api/auth/refresh' so it is never sent on arbitrary API requests
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, params.refreshToken, {
    path: "/api/auth/refresh",
    maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
  });

  // 3. CSRF Token Cookie (Double Submit Pattern)
  if (params.csrfToken) {
    setCsrfCookie(response, params.csrfToken);
  }

  // 4. Non-sensitive User Session Cookie for Frontend UI State
  if (params.user) {
    response.cookies.set(
      AUTH_COOKIE_NAMES.USER_SESSION,
      JSON.stringify(params.user),
      {
        path: "/",
        maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
        httpOnly: false, // Accessible to client-side UI components for rendering name/role/avatar
        secure: isProduction,
        sameSite: "strict",
      }
    );
  }
}

/**
 * Clears all authentication and session cookies on logout or session revocation.
 */
export function clearAuthCookies(response: NextResponse) {
  const isProduction = process.env.NODE_ENV === "production";

  // Expire Access Token
  response.cookies.set(AUTH_COOKIE_NAMES.ACCESS_TOKEN, "", {
    path: "/",
    expires: new Date(0),
    maxAge: 0,
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
  });

  // Expire Refresh Token (must match exact scoped path '/api/auth/refresh')
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, "", {
    path: "/api/auth/refresh",
    expires: new Date(0),
    maxAge: 0,
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
  });

  // Also clear root path refresh token if any legacy cookie existed
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, "", {
    path: "/",
    expires: new Date(0),
    maxAge: 0,
    httpOnly: true,
    secure: isProduction,
    sameSite: "strict",
  });

  // Expire User Session Cookie
  response.cookies.set(AUTH_COOKIE_NAMES.USER_SESSION, "", {
    path: "/",
    expires: new Date(0),
    maxAge: 0,
    httpOnly: false,
    secure: isProduction,
    sameSite: "strict",
  });

  // Expire CSRF Cookie
  response.cookies.set(AUTH_COOKIE_NAMES.CSRF_TOKEN, "", {
    path: "/",
    expires: new Date(0),
    maxAge: 0,
    httpOnly: false,
    secure: isProduction,
    sameSite: "strict",
  });
}
