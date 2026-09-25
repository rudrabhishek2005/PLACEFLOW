import crypto from "crypto";

export interface TokenPayload {
  sub: string; // User ID
  email: string;
  role: string;
  tenantId?: string | null;
  tokenVersion?: number;
  type: "access" | "refresh";
  iat: number;
  exp: number;
}

const DEFAULT_SECRET =
  process.env.JWT_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  "placeflow-super-secure-jwt-signing-secret-2026-production-entropy";

// In-memory revocation set for revoked JWTs (token IDs / user revocation timestamps)
const revokedTokens = new Set<string>();
const userRevocationTimestamps = new Map<string, number>();

function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return Buffer.from(base64, "base64").toString("utf8");
}

/**
 * Signs a payload with HMAC-SHA256
 */
export function signJwt(payload: Omit<TokenPayload, "iat" | "exp">, expiresInSeconds: number): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + expiresInSeconds;

  const header = { alg: "HS256", typ: "JWT" };
  const fullPayload: TokenPayload = { ...payload, iat, exp };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));

  const signature = crypto
    .createHmac("sha256", DEFAULT_SECRET)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

/**
 * Verifies and decodes a JWT token using constant-time comparison
 */
export function verifyJwt(token: string): { valid: boolean; payload?: TokenPayload; error?: string } {
  try {
    if (!token || typeof token !== "string") {
      return { valid: false, error: "Missing or invalid token string." };
    }

    if (revokedTokens.has(token)) {
      return { valid: false, error: "Token has been revoked." };
    }

    const parts = token.split(".");
    if (parts.length !== 3) {
      return { valid: false, error: "Malformed JWT structure." };
    }

    const [encodedHeader, encodedPayload, signature] = parts;

    // Verify signature using timingSafeEqual
    const expectedSignature = crypto
      .createHmac("sha256", DEFAULT_SECRET)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSignature);

    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return { valid: false, error: "Invalid token signature." };
    }

    const payload: TokenPayload = JSON.parse(base64UrlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);

    // Expiration check
    if (payload.exp < now) {
      return { valid: false, error: "Token has expired." };
    }

    // Check user-level revocation (e.g. after password change)
    const userRevokedAt = userRevocationTimestamps.get(payload.sub);
    if (userRevokedAt && payload.iat <= userRevokedAt) {
      return { valid: false, error: "Session invalidated due to password change or logout." };
    }

    return { valid: true, payload };
  } catch (err: any) {
    return { valid: false, error: err.message || "Failed to verify token." };
  }
}

/**
 * Issue standard Access Token (15 minutes) and Refresh Token (7 days) pair
 */
export function issueAuthTokens(user: { id: string; email: string; role: string; tenantId?: string | null }) {
  const accessToken = signJwt(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      type: "access",
    },
    15 * 60 // 15 minutes
  );

  const refreshToken = signJwt(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      type: "refresh",
    },
    7 * 24 * 60 * 60 // 7 days
  );

  return { accessToken, refreshToken };
}

/**
 * Revoke a specific token (e.g. upon logout or single token rotation)
 */
export function revokeToken(token: string) {
  if (token) {
    revokedTokens.add(token);
    // Cleanup old revoked tokens periodically
    if (revokedTokens.size > 10000) {
      revokedTokens.clear();
    }
  }
}

/**
 * Revoke all active sessions for a user (e.g. after password change)
 */
export function revokeAllUserSessions(userId: string) {
  userRevocationTimestamps.set(userId, Math.floor(Date.now() / 1000));
}
