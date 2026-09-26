import { NextResponse } from "next/server";
import { verifyAccessToken, AccessTokenPayload } from "./jwt";
import { AUTH_COOKIE_NAMES } from "./auth-cookies";
import { validateCsrfRequest } from "./csrf";
import { prisma } from "./prisma";

export interface AuthenticatedUserContext {
  id: string;
  email: string;
  role: string;
  tenantId?: string | null;
  status: string;
}

export interface AuthGuardOptions {
  requiredRoles?: string[];
  checkCsrf?: boolean; // Default true for mutation requests
  allowSuspended?: boolean;
}

/**
 * Extracts and verifies the access token from the request.
 * Checks both `placeflow_access_token` httpOnly cookie and `Authorization: Bearer <token>` header.
 */
export async function authenticateRequest(
  request: Request,
  options: AuthGuardOptions = {}
): Promise<
  | { success: true; user: AuthenticatedUserContext; payload: AccessTokenPayload }
  | { success: false; response: NextResponse }
> {
  const { requiredRoles, checkCsrf = true, allowSuspended = false } = options;

  // 1. CSRF Protection for state-changing methods (POST, PUT, PATCH, DELETE)
  if (checkCsrf) {
    const csrfCheck = validateCsrfRequest(request);
    if (!csrfCheck.valid) {
      return {
        success: false,
        response: NextResponse.json(
          {
            success: false,
            error: csrfCheck.error || "CSRF verification failed. Request rejected.",
          },
          { status: 403 }
        ),
      };
    }
  }

  // 2. Extract Access Token from Cookies or Authorization Header
  let token: string | undefined;

  // Read from cookie header
  const cookieHeader = request.headers.get("cookie") || "";
  cookieHeader.split(";").forEach((pair) => {
    const [k, ...v] = pair.trim().split("=");
    if (k === AUTH_COOKIE_NAMES.ACCESS_TOKEN) {
      token = decodeURIComponent(v.join("="));
    }
  });

  // Fallback to Bearer token header if cookie is missing
  if (!token) {
    const authHeader = request.headers.get("authorization");
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7).trim();
    }
  }

  if (!token) {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, error: "Authentication required. No access token provided." },
        { status: 401 }
      ),
    };
  }

  // 3. Verify Access Token Signature & Expiry
  const verification = verifyAccessToken(token);
  if (!verification.valid || !verification.payload) {
    return {
      success: false,
      response: NextResponse.json(
        {
          success: false,
          error: verification.error || "Invalid or expired access token.",
          code: "TOKEN_EXPIRED",
        },
        { status: 401 }
      ),
    };
  }

  const payload = verification.payload;

  // 4. Verify User in Database (ensures user still exists and is active)
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      tenantId: true,
    },
  });

  if (!user) {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, error: "User account no longer exists." },
        { status: 401 }
      ),
    };
  }

  if (!allowSuspended && user.status === "SUSPENDED") {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, error: "Your account is suspended. Please contact administrator." },
        { status: 403 }
      ),
    };
  }

  // 5. Role-Based Access Control (RBAC)
  if (requiredRoles && requiredRoles.length > 0) {
    if (!requiredRoles.includes(user.role)) {
      return {
        success: false,
        response: NextResponse.json(
          {
            success: false,
            error: "Forbidden: You do not have sufficient permissions to access this resource.",
          },
          { status: 403 }
        ),
      };
    }
  }

  return {
    success: true,
    user,
    payload,
  };
}

/**
 * Higher-order wrapper to protect Next.js App Router route handlers.
 *
 * Example usage:
 * ```ts
 * export const POST = withAuth(async (req, { user }) => {
 *   return NextResponse.json({ message: `Hello, ${user.email}` });
 * }, { requiredRoles: ['SUPER_ADMIN', 'COLLEGE_ADMIN'] });
 * ```
 */
export function withAuth<T = any>(
  handler: (
    request: Request,
    context: { user: AuthenticatedUserContext; payload: AccessTokenPayload; params?: T }
  ) => Promise<NextResponse>,
  options: AuthGuardOptions = {}
) {
  return async (request: Request, routeCtx?: { params: Promise<T> | T }) => {
    const authResult = await authenticateRequest(request, options);

    if (!authResult.success) {
      return authResult.response;
    }

    const resolvedParams = routeCtx?.params
      ? routeCtx.params instanceof Promise
        ? await routeCtx.params
        : routeCtx.params
      : undefined;

    return handler(request, {
      user: authResult.user,
      payload: authResult.payload,
      params: resolvedParams as T,
    });
  };
}
