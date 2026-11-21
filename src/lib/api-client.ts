/**
 * Secure API Client for Client-Side Next.js Components
 *
 * Security Features:
 * 1. Automatic CSRF Protection:
 *    - Automatically reads `placeflow_csrf_token` from document.cookie and attaches
 *      `x-csrf-token` on state-changing requests (POST, PUT, PATCH, DELETE).
 * 2. Transparent Token Refresh:
 *    - If an API request returns 401 (access token expired), it silently calls `/api/auth/refresh`
 *      to rotate the refresh token and re-issues the original request.
 * 3. Token Reuse / Expiry Safeguard:
 *    - If refresh fails (e.g. session expired or reuse detected), gracefully redirects user to `/login`.
 * 4. Zero Token Exposure:
 *    - Relies purely on httpOnly cookies (`credentials: 'same-origin'`). No access or refresh
 *      tokens are ever accessible to client JavaScript.
 */

/**
 * Helper to retrieve CSRF token from document.cookie
 */
function getCsrfTokenFromCookie(): string | null {
  if (typeof document === "undefined") return null;

  const match = document.cookie.match(/(^|;\s*)placeflow_csrf_token=([^;]+)/);
  return match ? decodeURIComponent(match[2]) : null;
}

let isRefreshing = false;
let refreshSubscribers: Array<(success: boolean) => void> = [];

function subscribeTokenRefresh(cb: (success: boolean) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(success: boolean) {
  refreshSubscribers.forEach((cb) => cb(success));
  refreshSubscribers = [];
}

/**
 * Authenticated Fetch wrapper with CSRF injection and auto-refresh retry
 */
export async function secureFetch(
  input: RequestInfo | URL,
  init: RequestInit = {}
): Promise<Response> {
  const method = (init.method || "GET").toUpperCase();
  const headers = new Headers(init.headers || {});

  // 1. Double-Submit CSRF Header for mutations
  if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
    const csrfToken = getCsrfTokenFromCookie();
    if (csrfToken && !headers.has("x-csrf-token")) {
      headers.set("x-csrf-token", csrfToken);
    }
  }

  // Ensure same-origin credentials (cookies) are transmitted
  const fetchConfig: RequestInit = {
    ...init,
    headers,
    credentials: init.credentials || "same-origin",
  };

  const response = await fetch(input, fetchConfig);

  // 2. Handle Access Token Expiration (401)
  if (response.status === 401) {
    const urlString = typeof input === "string" ? input : input.toString();

    // Do not attempt to refresh if the failed request was already /login or /refresh
    if (urlString.includes("/api/auth/login") || urlString.includes("/api/auth/refresh")) {
      return response;
    }

    // If another request is already refreshing, wait for it
    if (isRefreshing) {
      return new Promise<Response>((resolve) => {
        subscribeTokenRefresh(async (success) => {
          if (success) {
            // Retry original request with updated CSRF header
            const retryHeaders = new Headers(init.headers || {});
            const newCsrf = getCsrfTokenFromCookie();
            if (newCsrf && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
              retryHeaders.set("x-csrf-token", newCsrf);
            }
            resolve(fetch(input, { ...init, headers: retryHeaders, credentials: "same-origin" }));
          } else {
            resolve(response);
          }
        });
      });
    }

    isRefreshing = true;

    try {
      // Call refresh endpoint (httpOnly refresh token cookie sent automatically)
      const refreshRes = await fetch("/api/auth/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
      });

      if (refreshRes.ok) {
        isRefreshing = false;
        onRefreshed(true);

        // Retry original request
        const retryHeaders = new Headers(init.headers || {});
        const newCsrf = getCsrfTokenFromCookie();
        if (newCsrf && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
          retryHeaders.set("x-csrf-token", newCsrf);
        }

        return fetch(input, { ...init, headers: retryHeaders, credentials: "same-origin" });
      } else {
        // Refresh failed (reuse detected or session expired)
        isRefreshing = false;
        onRefreshed(false);

        if (typeof window !== "undefined") {
          const currentPath = window.location.pathname;
          const hasLocalSession = Boolean(localStorage.getItem("placeflow_user"));
          // Only redirect if explicitly rejected (401/403) and no local session is active
          if (!currentPath.startsWith("/login") && !hasLocalSession && [401, 403].includes(refreshRes.status)) {
            window.location.href = `/login?from=${encodeURIComponent(currentPath)}`;
          }
        }
        return response;
      }
    } catch (err) {
      isRefreshing = false;
      onRefreshed(false);
      return response;
    }
  }

  return response;
}
