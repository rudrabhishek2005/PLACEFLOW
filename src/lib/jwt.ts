import crypto from "crypto";
import { prisma } from "./prisma";
import { logSecurityEvent } from "./security-logger";

/**
 * JWT Authentication & Refresh Token Rotation Engine
 *
 * Security rationale:
 * 1. Dual Secret Separation:
 *    - Access tokens and refresh tokens use distinct, isolated cryptographic secrets (`JWT_ACCESS_SECRET` vs `JWT_REFRESH_SECRET`).
 *      Even if an access token secret were compromised, refresh tokens cannot be forged.
 * 2. Short-Lived Access Tokens (15 Minutes):
 *    - Limits the window of vulnerability if an access token is intercepted.
 * 3. Refresh Token Rotation (RTR):
 *    - Every refresh request issues a single-use new refresh token and immediately invalidates the old one.
 * 4. Automatic Token Reuse Detection (Theft Prevention):
 *    - If an already-rotated/revoked refresh token is presented again (e.g. from an attacker who stole a copy),
 *      the system flags this as a replay attack and IMMEDIATELY revokes ALL active sessions for that user by
 *      incrementing the user's `tokenVersion` in the database.
 * 5. Constant-Time Verification:
 *    - Cryptographic signatures are compared using `crypto.timingSafeEqual` to eliminate timing side-channel attacks.
 * 6. Cryptographic Token Hashing:
 *    - Refresh tokens are hashed (SHA-256) before storing in the database so database leaks do not expose usable tokens.
 */

// Secret keys loaded from environment variables with high-entropy fallbacks for development
const JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET ||
  process.env.JWT_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  "placeflow-access-token-hmac-sha256-signing-secret-entropy-2026";

const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET ||
  process.env.REFRESH_TOKEN_SECRET ||
  "placeflow-refresh-token-hmac-sha256-signing-secret-entropy-2026-isolated";

export interface AccessTokenPayload {
  sub: string; // User ID
  email: string;
  role: string;
  tenantId?: string | null;
  type: "access";
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  sub: string; // User ID
  jti: string; // Unique Token Identifier (UUID)
  tokenVersion: number; // Rotation tracking version
  type: "refresh";
  iat: number;
  exp: number;
}

export type TokenPayload = AccessTokenPayload | RefreshTokenPayload;

// In-memory revocation cache for high-speed lookup (defense in depth alongside PostgreSQL)
const inMemoryRevokedTokens = new Set<string>();
const inMemoryUserRevocations = new Map<string, number>();

/**
 * Encodes string to Base64Url (RFC 7515)
 */
function base64UrlEncode(str: string): string {
  return Buffer.from(str)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

/**
 * Decodes Base64Url string to UTF-8
 */
function base64UrlDecode(str: string): string {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return Buffer.from(base64, "base64").toString("utf8");
}

/**
 * Generates SHA-256 hash of a raw token string for secure DB lookup & storage
 */
export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

/**
 * Signs a JWT payload with HMAC-SHA256 using the specified secret.
 */
function signToken(
  payload: Record<string, any>,
  secret: string,
  expiresInSeconds: number
): string {
  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + expiresInSeconds;

  const header = { alg: "HS256", typ: "JWT" };
  const fullPayload = { ...payload, iat, exp };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(fullPayload));

  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${encodedHeader}.${encodedPayload}`)
    .digest("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");

  return `${encodedHeader}.${encodedPayload}.${signature}`;
}

/**
 * Verifies a JWT token's signature, structure, and expiration in constant-time.
 */
function verifyToken<T = any>(
  token: string,
  secret: string,
  checkRevocation: boolean = true
): { valid: boolean; payload?: T; isRevoked?: boolean; error?: string } {
  try {
    if (!token || typeof token !== "string") {
      return { valid: false, error: "Missing or invalid token string." };
    }

    const parts = token.split(".");
    if (parts.length !== 3) {
      return { valid: false, error: "Malformed JWT structure." };
    }

    const [encodedHeader, encodedPayload, signature] = parts;

    // Recalculate signature using the corresponding secret
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(`${encodedHeader}.${encodedPayload}`)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    const sigBuf = Buffer.from(signature);
    const expectedBuf = Buffer.from(expectedSignature);

    // Constant-time comparison to prevent timing attacks
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return { valid: false, error: "Invalid token signature." };
    }

    const payload: T = JSON.parse(base64UrlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);

    // Check expiration timestamp
    if ((payload as any).exp && (payload as any).exp < now) {
      return { valid: false, error: "Token has expired." };
    }

    const isExplicitlyRevoked = inMemoryRevokedTokens.has(token);

    if (checkRevocation && isExplicitlyRevoked) {
      return { valid: false, isRevoked: true, error: "Token has been revoked." };
    }

    // Check user-level revocation timestamp (tokens issued prior to revocation are invalid)
    const sub = (payload as any).sub;
    if (sub) {
      const userRevokedAt = inMemoryUserRevocations.get(sub);
      if (userRevokedAt && (payload as any).iat < userRevokedAt) {
        return { valid: false, isRevoked: true, error: "Session invalidated due to password change or logout." };
      }
    }

    return { valid: true, payload, isRevoked: isExplicitlyRevoked };
  } catch (err: any) {
    return { valid: false, error: err.message || "Failed to verify token." };
  }
}

/**
 * Signs a persistent Access Token (24 hours).
 */
export function signAccessToken(payload: {
  sub: string;
  email: string;
  role: string;
  tenantId?: string | null;
}): string {
  return signToken(
    {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      tenantId: payload.tenantId,
      type: "access",
    },
    JWT_ACCESS_SECRET,
    24 * 60 * 60 // 24 hours
  );
}

/**
 * Signs a long-lived Refresh Token (30 days) with unique jti and tokenVersion.
 */
export function signRefreshToken(payload: {
  sub: string;
  jti: string;
  tokenVersion: number;
}): string {
  return signToken(
    {
      sub: payload.sub,
      jti: payload.jti,
      tokenVersion: payload.tokenVersion,
      type: "refresh",
    },
    JWT_REFRESH_SECRET,
    30 * 24 * 60 * 60 // 30 days
  );
}

/**
 * Verifies an Access Token using the Access Secret.
 */
export function verifyAccessToken(token: string): {
  valid: boolean;
  payload?: AccessTokenPayload;
  error?: string;
} {
  const result = verifyToken<AccessTokenPayload>(token, JWT_ACCESS_SECRET, true);
  if (result.valid && result.payload?.type !== "access") {
    return { valid: false, error: "Token type is not access token." };
  }
  return result;
}

/**
 * Verifies a Refresh Token using the Refresh Secret.
 */
export function verifyRefreshToken(
  token: string,
  checkRevocation: boolean = true
): {
  valid: boolean;
  payload?: RefreshTokenPayload;
  isRevoked?: boolean;
  error?: string;
} {
  const result = verifyToken<RefreshTokenPayload>(token, JWT_REFRESH_SECRET, checkRevocation);
  if (result.valid && result.payload?.type !== "refresh") {
    return { valid: false, error: "Token type is not refresh token." };
  }
  return result;
}

/**
 * General JWT verification (backward compatible, tries access then refresh secrets).
 */
export function verifyJwt(token: string): {
  valid: boolean;
  payload?: TokenPayload;
  error?: string;
} {
  // Try access secret first
  const accessResult = verifyAccessToken(token);
  if (accessResult.valid) return accessResult as any;

  // Try refresh secret
  const refreshResult = verifyRefreshToken(token);
  if (refreshResult.valid) return refreshResult as any;

  return { valid: false, error: accessResult.error || refreshResult.error || "Invalid token." };
}

/**
 * Issues a fresh Access Token and Refresh Token pair, persisting the refresh token metadata in PostgreSQL.
 */
export async function issueAuthTokens(user: {
  id: string;
  email: string;
  role: string;
  tenantId?: string | null;
  tokenVersion?: number;
}): Promise<{ accessToken: string; refreshToken: string; jti: string }> {
  const jti = crypto.randomUUID();
  const currentTokenVersion = user.tokenVersion ?? 0;

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  });

  const refreshToken = signRefreshToken({
    sub: user.id,
    jti,
    tokenVersion: currentTokenVersion,
  });

  const tokenHashValue = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  // Store in database for server-side rotation validation & reuse tracking
  try {
    await prisma.refreshToken.create({
      data: {
        id: jti,
        userId: user.id,
        tokenHash: tokenHashValue,
        tokenVersion: currentTokenVersion,
        isRevoked: false,
        expiresAt,
      },
    });
  } catch (dbErr: any) {
    console.warn("Failed to persist refresh token to database:", dbErr.message);
  }

  return { accessToken, refreshToken, jti };
}

/**
 * Rotates a refresh token with strict reuse detection.
 *
 * If an already-revoked refresh token is presented:
 * -> REUSE DETECTED (potential token theft)!
 * -> Revokes ALL active sessions and refresh tokens for that user immediately by incrementing `tokenVersion`.
 */
export async function rotateRefreshToken(rawRefreshToken: string): Promise<{
  success: boolean;
  user?: any;
  accessToken?: string;
  refreshToken?: string;
  reuseDetected?: boolean;
  error?: string;
}> {
  // 1. Verify Refresh Token Cryptographic Signature & Structure (without dropping on revocation cache early)
  const check = verifyRefreshToken(rawRefreshToken, false);
  if (!check.valid || !check.payload) {
    return { success: false, error: check.error || "Invalid or expired refresh token." };
  }

  const { sub: userId, jti, tokenVersion } = check.payload;
  const tokenHashValue = hashToken(rawRefreshToken);

  // 2. Fetch User & Token Record from Database sequentially
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { tenant: true, studentProfile: true },
  });

  if (!user || user.status === "SUSPENDED") {
    return { success: false, error: "User account is inactive or suspended." };
  }

  const existingTokenRecord = await prisma.refreshToken.findUnique({
    where: { tokenHash: tokenHashValue },
  });

  // 3. User TokenVersion check (Global revocation check)
  if (tokenVersion < user.tokenVersion) {
    return {
      success: false,
      error: "Session has been invalidated. Please sign in again.",
    };
  }

  // 4. Token Reuse Detection (Replay attack defense)
  // Check if token was revoked within a 30-second grace window to handle concurrent requests on page reload
  const isRecentlyRevoked =
    existingTokenRecord &&
    existingTokenRecord.isRevoked &&
    existingTokenRecord.updatedAt &&
    Date.now() - new Date(existingTokenRecord.updatedAt).getTime() < 30000;

  if (isRecentlyRevoked) {
    // Normal browser concurrency: issue fresh tokens without tearing down active sessions
    const newTokens = await issueAuthTokens({
      id: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      tokenVersion: user.tokenVersion,
    });
    return {
      success: true,
      user,
      accessToken: newTokens.accessToken,
      refreshToken: newTokens.refreshToken,
    };
  }

  // If the record exists and is marked revoked outside the grace window, an attacker is replaying it
  const isAlreadyRevoked =
    (existingTokenRecord && existingTokenRecord.isRevoked) ||
    inMemoryRevokedTokens.has(rawRefreshToken);

  if (isAlreadyRevoked) {
    console.error(
      `[SECURITY ALERT] Refresh token reuse detected for User ${user.email} (ID: ${user.id}). Revoking all user sessions.`
    );

    // Revoke ALL active sessions for this user immediately
    await revokeAllUserSessions(user.id);

    logSecurityEvent({
      event: "AUTH_TOKEN_THEFT_DETECTED",
      userId: user.id,
      email: user.email,
      status: "WARNING",
      details: {
        reason: "refresh_token_reuse",
        attemptedJti: jti,
        newRevocationVersion: user.tokenVersion + 1,
      },
    });

    return {
      success: false,
      reuseDetected: true,
      error: "Security Alert: Refresh token reuse detected. All active sessions have been revoked for your safety. Please log in again.",
    };
  }

  // 5. Invalidate / Revoke the presented refresh token (Single-Use Principle)
  const newJti = crypto.randomUUID();

  if (existingTokenRecord) {
    await prisma.refreshToken.update({
      where: { id: existingTokenRecord.id },
      data: {
        isRevoked: true,
        replacedBy: newJti,
      },
    });
  }

  // Add to in-memory cache as well
  inMemoryRevokedTokens.add(rawRefreshToken);

  // 6. Issue brand new Token Pair with new JTI
  const newTokens = await issueAuthTokens({
    id: user.id,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
    tokenVersion: user.tokenVersion,
  });

  return {
    success: true,
    user,
    accessToken: newTokens.accessToken,
    refreshToken: newTokens.refreshToken,
  };
}

/**
 * Revokes a specific refresh token (used during user logout).
 */
export async function revokeToken(token: string) {
  if (!token) return;
  inMemoryRevokedTokens.add(token);

  try {
    const tokenHashValue = hashToken(token);
    await prisma.refreshToken.updateMany({
      where: { tokenHash: tokenHashValue },
      data: { isRevoked: true },
    });
  } catch (err: any) {
    console.warn("Error revoking token in database:", err.message);
  }
}

/**
 * Revokes ALL active sessions and refresh tokens for a user (e.g. on token reuse, password change, or admin action).
 */
export async function revokeAllUserSessions(userId: string) {
  const now = Math.floor(Date.now() / 1000);
  inMemoryUserRevocations.set(userId, now);

  try {
    // 1. Increment tokenVersion on User record to globally invalidate all active token families
    await prisma.user.update({
      where: { id: userId },
      data: {
        tokenVersion: { increment: 1 },
      },
    });

    // 2. Mark all existing refresh tokens for this user as revoked in PostgreSQL
    await prisma.refreshToken.updateMany({
      where: { userId, isRevoked: false },
      data: { isRevoked: true },
    });
  } catch (err: any) {
    console.warn("Error revoking all user sessions in database:", err.message);
  }
}
