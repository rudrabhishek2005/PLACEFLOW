import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Enforce HTTPS in production if configured and not direct IP/localhost
  const proto = request.headers.get("x-forwarded-proto");
  const host = request.headers.get("host");
  const isIp = host && /^(\d{1,3}\.){3}\d{1,3}/.test(host);
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ENFORCE_HTTPS === "true" &&
    proto === "http" &&
    host &&
    !host.includes("localhost") &&
    !isIp
  ) {
    return NextResponse.redirect(`https://${host}${request.nextUrl.pathname}${request.nextUrl.search}`, 301);
  }

  // 2. Protect Authenticated Routes with Role-Scoped Simultaneous Session Isolation
  const isStudentRoute = pathname.startsWith("/student");
  const isAdminRoute = pathname.startsWith("/admin");
  const isSuperAdminRoute = pathname.startsWith("/superadmin");

  if (isStudentRoute || isAdminRoute || isSuperAdminRoute) {
    // If accessing /student/reset-password with a token query param, redirect to public /reset-password
    if (pathname === "/student/reset-password" && request.nextUrl.searchParams.has("token")) {
      const redirectUrl = new URL("/reset-password", request.url);
      request.nextUrl.searchParams.forEach((val, key) => redirectUrl.searchParams.set(key, val));
      return NextResponse.redirect(redirectUrl);
    }

    // Role-Scoped Cookie Check:
    // To allow simultaneous login of Super Admin, TPO, and Student across tabs,
    // check the role-scoped session cookie first, then fall back to the general cookie.
    let userCookie = null;
    let tokenCookie = null;

    if (isSuperAdminRoute) {
      userCookie = request.cookies.get("placeflow_user_superadmin") || request.cookies.get("placeflow_user");
      tokenCookie = request.cookies.get("placeflow_access_token_superadmin") || request.cookies.get("placeflow_access_token");
    } else if (isAdminRoute) {
      userCookie =
        request.cookies.get("placeflow_user_admin") ||
        request.cookies.get("placeflow_user_superadmin") ||
        request.cookies.get("placeflow_user");
      tokenCookie =
        request.cookies.get("placeflow_access_token_admin") ||
        request.cookies.get("placeflow_access_token_superadmin") ||
        request.cookies.get("placeflow_access_token");
    } else if (isStudentRoute) {
      userCookie =
        request.cookies.get("placeflow_user_student") ||
        request.cookies.get("placeflow_user_admin") ||
        request.cookies.get("placeflow_user_superadmin") ||
        request.cookies.get("placeflow_user");
      tokenCookie =
        request.cookies.get("placeflow_access_token_student") ||
        request.cookies.get("placeflow_access_token_admin") ||
        request.cookies.get("placeflow_access_token");
    }

    // If no session indicators present, redirect to login
    if (!userCookie?.value && !tokenCookie?.value) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("from", pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Role-based route guard
    if (userCookie?.value) {
      try {
        let rawVal = userCookie.value;
        if (rawVal.startsWith("%") || rawVal.includes("%22") || rawVal.includes("%7B")) {
          try {
            rawVal = decodeURIComponent(rawVal);
          } catch {}
        }
        const userData = JSON.parse(rawVal);

        if (isSuperAdminRoute && userData.role !== "SUPER_ADMIN") {
          const loginUrl = new URL("/login", request.url);
          loginUrl.searchParams.set("from", pathname);
          return NextResponse.redirect(loginUrl);
        }

        if (isAdminRoute && userData.role !== "COLLEGE_ADMIN" && userData.role !== "SUPER_ADMIN") {
          const loginUrl = new URL("/login", request.url);
          loginUrl.searchParams.set("from", pathname);
          return NextResponse.redirect(loginUrl);
        }
      } catch {
        // If cookie parsing failed but token is present, allow request to proceed to /api/auth/me
        if (!tokenCookie?.value) {
          const loginUrl = new URL("/login", request.url);
          loginUrl.searchParams.set("from", pathname);
          return NextResponse.redirect(loginUrl);
        }
      }
    }
  }

  const response = NextResponse.next();

  // Apply enterprise security headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
