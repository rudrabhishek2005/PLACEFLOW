import crypto from "crypto";

interface AttemptRecord {
  count: number;
  firstAttemptAt: number;
  lastAttemptAt: number;
  lockedUntil?: number;
}

// In-memory sliding window stores for IP and Account
const ipAttempts = new Map<string, AttemptRecord>();
const accountAttempts = new Map<string, AttemptRecord>();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5; // Max 5 attempts per window
const CAPTCHA_THRESHOLD = 3; // Trigger CAPTCHA requirement after 3 failures
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15-minute account lockout

/**
 * Extracts client IP from request headers
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) {
    return realIp.trim();
  }
  return "127.0.0.1";
}

/**
 * Checks if an attempt is currently permitted for the given IP and target account.
 */
export function checkRateLimit(ip: string, email?: string): {
  allowed: boolean;
  locked: boolean;
  requiresCaptcha: boolean;
  remainingAttempts: number;
  retryAfterSeconds?: number;
} {
  const isDev = process.env.NODE_ENV !== "production";
  if (isDev && (ip === "127.0.0.1" || ip === "::1" || ip === "localhost" || ip.startsWith("::ffff:127.0.0.1"))) {
    return {
      allowed: true,
      locked: false,
      requiresCaptcha: false,
      remainingAttempts: 100,
    };
  }

  const now = Date.now();

  // 1. Check Account Lockout if email provided
  if (email) {
    const cleanEmail = email.toLowerCase().trim();
    const accountRec = accountAttempts.get(cleanEmail);

    if (accountRec) {
      if (accountRec.lockedUntil && accountRec.lockedUntil > now) {
        const retryAfterSeconds = Math.ceil((accountRec.lockedUntil - now) / 1000);
        return {
          allowed: false,
          locked: true,
          requiresCaptcha: true,
          remainingAttempts: 0,
          retryAfterSeconds,
        };
      }

      // Expired lockout
      if (accountRec.lockedUntil && accountRec.lockedUntil <= now) {
        accountAttempts.delete(cleanEmail);
      }
    }
  }

  // 2. Check IP Rate Limit
  const ipRec = ipAttempts.get(ip);
  if (ipRec) {
    // Window expired, reset
    if (now - ipRec.firstAttemptAt > WINDOW_MS) {
      ipAttempts.delete(ip);
    } else if (ipRec.count >= MAX_ATTEMPTS) {
      const retryAfterSeconds = Math.ceil((ipRec.firstAttemptAt + WINDOW_MS - now) / 1000);
      return {
        allowed: false,
        locked: false,
        requiresCaptcha: true,
        remainingAttempts: 0,
        retryAfterSeconds,
      };
    }
  }

  // Calculate remaining attempts & whether CAPTCHA is required
  const accountFailures = email ? (accountAttempts.get(email.toLowerCase().trim())?.count || 0) : 0;
  const ipFailures = ipRec?.count || 0;
  const currentFailures = Math.max(accountFailures, ipFailures);

  const remaining = Math.max(0, MAX_ATTEMPTS - currentFailures);
  const requiresCaptcha = currentFailures >= CAPTCHA_THRESHOLD;

  return {
    allowed: true,
    locked: false,
    requiresCaptcha,
    remainingAttempts: remaining,
  };
}

/**
 * Records a failed attempt for the given IP and email
 */
export function recordFailedAttempt(ip: string, email?: string) {
  const now = Date.now();

  // Record IP attempt
  const ipRec = ipAttempts.get(ip);
  if (!ipRec || now - ipRec.firstAttemptAt > WINDOW_MS) {
    ipAttempts.set(ip, {
      count: 1,
      firstAttemptAt: now,
      lastAttemptAt: now,
    });
  } else {
    ipRec.count++;
    ipRec.lastAttemptAt = now;
  }

  // Record Account attempt
  if (email) {
    const cleanEmail = email.toLowerCase().trim();
    const accRec = accountAttempts.get(cleanEmail);
    if (!accRec || now - accRec.firstAttemptAt > WINDOW_MS) {
      accountAttempts.set(cleanEmail, {
        count: 1,
        firstAttemptAt: now,
        lastAttemptAt: now,
      });
    } else {
      accRec.count++;
      accRec.lastAttemptAt = now;

      // Lockout trigger if consecutive failures reach MAX_ATTEMPTS
      if (accRec.count >= MAX_ATTEMPTS) {
        accRec.lockedUntil = now + LOCKOUT_DURATION_MS;
      }
    }
  }
}

/**
 * Clears failed attempts upon successful authentication
 */
export function recordSuccessfulAttempt(ip: string, email?: string) {
  ipAttempts.delete(ip);
  if (email) {
    accountAttempts.delete(email.toLowerCase().trim());
  }
}

// Periodic cleanup of stale records every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, rec] of ipAttempts.entries()) {
    if (now - rec.firstAttemptAt > WINDOW_MS) {
      ipAttempts.delete(key);
    }
  }
  for (const [key, rec] of accountAttempts.entries()) {
    if (!rec.lockedUntil && now - rec.firstAttemptAt > WINDOW_MS) {
      accountAttempts.delete(key);
    } else if (rec.lockedUntil && rec.lockedUntil <= now) {
      accountAttempts.delete(key);
    }
  }
}, 10 * 60 * 1000);
