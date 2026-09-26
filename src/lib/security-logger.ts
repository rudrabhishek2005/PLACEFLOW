export type SecurityEventType =
  | "AUTH_LOGIN_SUCCESS"
  | "AUTH_LOGIN_FAILED"
  | "AUTH_ACCOUNT_LOCKED"
  | "AUTH_PASSWORD_CHANGE"
  | "AUTH_2FA_CHALLENGE"
  | "AUTH_2FA_ENABLED"
  | "AUTH_2FA_DISABLED"
  | "AUTH_2FA_VERIFIED"
  | "AUTH_PASSWORD_RESET_REQ"
  | "AUTH_PASSWORD_RESET_SUCCESS"
  | "AUTH_LOGOUT"
  | "AUTH_TOKEN_THEFT_DETECTED"
  | "AUTH_RATE_LIMIT_EXCEEDED";

export interface SecurityEventData {
  event: SecurityEventType;
  userId?: string;
  email?: string;
  ip?: string;
  userAgent?: string | null;
  status: "SUCCESS" | "FAILURE" | "WARNING";
  details?: Record<string, any>;
}

/**
 * Anonymizes/masks IP address for privacy compliance (GDPR/SOC2)
 */
function maskIp(ip?: string): string {
  if (!ip) return "unknown";
  if (ip.includes(":")) {
    // IPv6
    const parts = ip.split(":");
    return parts.slice(0, 3).join(":") + ":****";
  }
  // IPv4
  const parts = ip.split(".");
  if (parts.length === 4) {
    return `${parts[0]}.${parts[1]}.***.***`;
  }
  return ip;
}

/**
 * Records a structured security audit event
 */
export function logSecurityEvent(data: SecurityEventData) {
  const timestamp = new Date().toISOString();
  const maskedIp = maskIp(data.ip);

  // Redact any potentially sensitive keys from details
  const safeDetails: Record<string, any> = {};
  if (data.details) {
    for (const [key, val] of Object.entries(data.details)) {
      if (/password|token|secret|hash|credential/i.test(key)) {
        safeDetails[key] = "[REDACTED]";
      } else {
        safeDetails[key] = val;
      }
    }
  }

  const logPayload = {
    timestamp,
    service: "placeflow-auth",
    event: data.event,
    status: data.status,
    userId: data.userId || null,
    email: data.email ? `${data.email.charAt(0)}***@${data.email.split("@")[1] || "unknown"}` : null,
    clientIp: maskedIp,
    userAgent: data.userAgent ? data.userAgent.substring(0, 100) : null,
    ...safeDetails,
  };

  if (data.status === "FAILURE" || data.status === "WARNING") {
    console.warn(`[SECURITY_ALERT] ${data.event}:`, JSON.stringify(logPayload));
  } else {
    console.info(`[SECURITY_AUDIT] ${data.event}:`, JSON.stringify(logPayload));
  }
}
