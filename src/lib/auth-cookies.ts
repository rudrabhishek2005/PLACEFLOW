import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { setCsrfCookie } from "./csrf";
import { verifyAccessToken } from "./jwt";
import { prisma } from "./prisma";

/**
 * Centralized Multi-Role Authentication Cookie Management
 *
 * Architecture & Simultaneous Multi-Role Session Support:
 * To enable simultaneous login of Super Admin, College Admin (TPO), and Student
 * on the same browser (or multiple tabs) without overwriting or logging each other out,
 * we store role-scoped cookies alongside standard fallbacks:
 *
 * 1. Role-Scoped Cookies:
 *    - Super Admin: `placeflow_access_token_superadmin`, `placeflow_user_superadmin`
 *    - College Admin (TPO): `placeflow_access_token_admin`, `placeflow_user_admin`
 *    - Student: `placeflow_access_token_student`, `placeflow_user_student`
 *
 * 2. Shared Fallback Cookies:
 *    - `placeflow_access_token`, `placeflow_user`, `placeflow_refresh_token`
 *    (for seamless backward compatibility with existing API endpoints).
 *
 * 3. Dynamic HTTPS detection to prevent premature cookie dropping on IP/HTTP connections.
 */

export const AUTH_COOKIE_NAMES = {
  ACCESS_TOKEN: "placeflow_access_token",
  REFRESH_TOKEN: "placeflow_refresh_token",
  USER_SESSION: "placeflow_user",
  CSRF_TOKEN: "placeflow_csrf_token",

  // Role-Scoped Cookies for Independent Simultaneous Sessions
  ACCESS_TOKEN_SUPERADMIN: "placeflow_access_token_superadmin",
  ACCESS_TOKEN_ADMIN: "placeflow_access_token_admin",
  ACCESS_TOKEN_STUDENT: "placeflow_access_token_student",

  REFRESH_TOKEN_SUPERADMIN: "placeflow_refresh_token_superadmin",
  REFRESH_TOKEN_ADMIN: "placeflow_refresh_token_admin",
  REFRESH_TOKEN_STUDENT: "placeflow_refresh_token_student",

  USER_SESSION_SUPERADMIN: "placeflow_user_superadmin",
  USER_SESSION_ADMIN: "placeflow_user_admin",
  USER_SESSION_STUDENT: "placeflow_user_student",
} as const;

export const TOKEN_EXPIRY = {
  ACCESS_TOKEN_SECONDS: 24 * 60 * 60, // 24 hours
  REFRESH_TOKEN_SECONDS: 30 * 24 * 60 * 60, // 30 days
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
    tenant?: any;
    twoFactorEnabled?: boolean;
    studentProfile?: any;
  };
}

export function getRoleCookieSuffix(role?: string | null): "superadmin" | "admin" | "student" | null {
  if (!role) return null;
  const upper = role.toUpperCase();
  if (upper === "SUPER_ADMIN") return "superadmin";
  if (upper === "COLLEGE_ADMIN") return "admin";
  if (upper === "STUDENT") return "student";
  return null;
}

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
 * Sets both role-scoped cookies and global fallback cookies.
 */
export function setAuthCookies(
  response: NextResponse,
  params: SetAuthCookiesParams,
  request?: Request
) {
  const isSecure = isCookieSecure(request);
  const roleSuffix = getRoleCookieSuffix(params.user?.role);

  const cookieDefaults = {
    path: "/",
    secure: isSecure,
    sameSite: "lax" as const,
  };

  // 1. Primary Global Access Token Cookie
  response.cookies.set(AUTH_COOKIE_NAMES.ACCESS_TOKEN, params.accessToken, {
    ...cookieDefaults,
    maxAge: TOKEN_EXPIRY.ACCESS_TOKEN_SECONDS,
    httpOnly: true,
  });

  // 2. Global Refresh Token Cookie
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, params.refreshToken, {
    ...cookieDefaults,
    maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
    httpOnly: true,
  });

  // 3. Global User Session Cookie
  if (params.user) {
    const serializedUser = encodeURIComponent(JSON.stringify(params.user));
    response.cookies.set(AUTH_COOKIE_NAMES.USER_SESSION, serializedUser, {
      ...cookieDefaults,
      maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
      httpOnly: false,
    });
  }

  // 4. Role-Scoped Cookies for Simultaneous Multi-Role Sessions
  if (roleSuffix) {
    const roleAccessTokenName = `placeflow_access_token_${roleSuffix}`;
    const roleRefreshTokenName = `placeflow_refresh_token_${roleSuffix}`;
    const roleUserName = `placeflow_user_${roleSuffix}`;

    response.cookies.set(roleAccessTokenName, params.accessToken, {
      ...cookieDefaults,
      maxAge: TOKEN_EXPIRY.ACCESS_TOKEN_SECONDS,
      httpOnly: true,
    });

    response.cookies.set(roleRefreshTokenName, params.refreshToken, {
      ...cookieDefaults,
      maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
      httpOnly: true,
    });

    if (params.user) {
      const serializedUser = encodeURIComponent(JSON.stringify(params.user));
      response.cookies.set(roleUserName, serializedUser, {
        ...cookieDefaults,
        maxAge: TOKEN_EXPIRY.REFRESH_TOKEN_SECONDS,
        httpOnly: false,
      });
    }
  }

  // 5. CSRF Token Cookie
  if (params.csrfToken) {
    setCsrfCookie(response, params.csrfToken, request);
  }
}

/**
 * Clears authentication and session cookies on logout.
 * If a role is specified, only that role's cookies and the global cookie are cleared,
 * leaving other active role sessions on the same browser intact.
 */
export function clearAuthCookies(response: NextResponse, role?: string | null) {
  const cookieOptions = {
    expires: new Date(0),
    maxAge: 0,
    sameSite: "lax" as const,
    path: "/",
  };

  const roleSuffix = getRoleCookieSuffix(role);

  if (roleSuffix) {
    // Clear only this specific role's cookies
    response.cookies.set(`placeflow_access_token_${roleSuffix}`, "", { ...cookieOptions, httpOnly: true });
    response.cookies.set(`placeflow_refresh_token_${roleSuffix}`, "", { ...cookieOptions, httpOnly: true });
    response.cookies.set(`placeflow_user_${roleSuffix}`, "", { ...cookieOptions, httpOnly: false });
  } else {
    // Clear all role-scoped cookies if logging out globally
    ["superadmin", "admin", "student"].forEach((s) => {
      response.cookies.set(`placeflow_access_token_${s}`, "", { ...cookieOptions, httpOnly: true });
      response.cookies.set(`placeflow_refresh_token_${s}`, "", { ...cookieOptions, httpOnly: true });
      response.cookies.set(`placeflow_user_${s}`, "", { ...cookieOptions, httpOnly: false });
    });
  }

  // Clear global cookies
  response.cookies.set(AUTH_COOKIE_NAMES.ACCESS_TOKEN, "", { ...cookieOptions, httpOnly: true });
  response.cookies.set(AUTH_COOKIE_NAMES.REFRESH_TOKEN, "", { ...cookieOptions, httpOnly: true });
  response.cookies.set(AUTH_COOKIE_NAMES.USER_SESSION, "", { ...cookieOptions, httpOnly: false });
  response.cookies.set(AUTH_COOKIE_NAMES.CSRF_TOKEN, "", { ...cookieOptions, httpOnly: false });
}

export interface CallerSession {
  userId: string;
  id: string;
  role: string;
  tenantId?: string | null;
}

/**
 * Robust Multi-Role Session Resolver for API Route Handlers.
 * Discovers the active caller identity respecting simultaneous tabs
 * (Super Admin, College Admin, Student) using role hints and cookies.
 */
export async function getCallerSession(request?: Request): Promise<CallerSession | null> {
  try {
    const cookieStore = await cookies();

    // 1. Detect role hint from request headers, referer, or search parameters
    let roleHint: string | null = null;
    if (request) {
      roleHint = request.headers.get("x-placeflow-role");
      if (!roleHint) {
        const referer = request.headers.get("referer") || "";
        if (referer.includes("/superadmin")) roleHint = "SUPER_ADMIN";
        else if (referer.includes("/admin")) roleHint = "COLLEGE_ADMIN";
        else if (referer.includes("/student")) roleHint = "STUDENT";
      }
      if (!roleHint) {
        try {
          const url = new URL(request.url);
          roleHint = url.searchParams.get("roleHint") || url.searchParams.get("role");
        } catch {}
      }
    }

    const roleSuffix = getRoleCookieSuffix(roleHint);

    // 2. Candidate tokens in priority order:
    // First, role-scoped token if role hint is known
    const candidateTokens: string[] = [];
    if (roleSuffix) {
      const roleToken = cookieStore.get(`placeflow_access_token_${roleSuffix}`)?.value;
      if (roleToken) candidateTokens.push(roleToken);
    }

    // Next, global access token
    const globalToken = cookieStore.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN)?.value;
    if (globalToken) candidateTokens.push(globalToken);

    // Next, try role tokens if global is missing or mismatched
    if (!roleSuffix) {
      const adminTok = cookieStore.get("placeflow_access_token_admin")?.value;
      const saTok = cookieStore.get("placeflow_access_token_superadmin")?.value;
      const stTok = cookieStore.get("placeflow_access_token_student")?.value;
      if (adminTok) candidateTokens.push(adminTok);
      if (saTok) candidateTokens.push(saTok);
      if (stTok) candidateTokens.push(stTok);
    }

    // Header bearer token fallback
    if (request) {
      const authHeader = request.headers.get("authorization");
      if (authHeader && authHeader.startsWith("Bearer ")) {
        candidateTokens.unshift(authHeader.substring(7).trim());
      }
    }

    for (const tok of candidateTokens) {
      const verified = verifyAccessToken(tok);
      if (verified.valid && verified.payload) {
        let tenantId = verified.payload.tenantId || null;
        if (verified.payload.role === "COLLEGE_ADMIN" && !tenantId) {
          const u = await prisma.user.findUnique({
            where: { id: verified.payload.sub },
            select: { tenantId: true },
          });
          tenantId = u?.tenantId || null;
        }
        return {
          userId: verified.payload.sub,
          id: verified.payload.sub,
          role: verified.payload.role,
          tenantId,
        };
      }
    }

    // 3. Fallback to user cookie if available
    const candidateUserCookies: string[] = [];
    if (roleSuffix) {
      const uCookie = cookieStore.get(`placeflow_user_${roleSuffix}`)?.value;
      if (uCookie) candidateUserCookies.push(uCookie);
    }
    const globalUserCookie = cookieStore.get(AUTH_COOKIE_NAMES.USER_SESSION)?.value;
    if (globalUserCookie) candidateUserCookies.push(globalUserCookie);

    for (const rawCookie of candidateUserCookies) {
      try {
        let val = rawCookie;
        if (val.startsWith("%") || val.includes("%22") || val.includes("%7B")) {
          try { val = decodeURIComponent(val); } catch {}
        }
        const u = JSON.parse(val);
        if (u && u.id) {
          let tenantId = u.tenantId || null;
          if (u.role === "COLLEGE_ADMIN" && !tenantId) {
            const dbU = await prisma.user.findUnique({
              where: { id: u.id },
              select: { tenantId: true },
            });
            tenantId = dbU?.tenantId || null;
          }
          return {
            userId: u.id,
            id: u.id,
            role: u.role,
            tenantId,
          };
        }
      } catch {}
    }
  } catch (err) {
    console.warn("getCallerSession error:", err);
  }
  return null;
}
