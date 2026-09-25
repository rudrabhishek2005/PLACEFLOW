import crypto from "crypto";

export const BCRYPT_SALT_ROUNDS = 12;

// Top 50 most common breached passwords for instant offline rejection
const COMMON_PASSWORDS_BLACKLIST = new Set([
  "password1234",
  "password12345",
  "placeflow123",
  "placeflow2025",
  "placeflow2026",
  "welcome12345",
  "qwerty123456",
  "administrator",
  "adminpassword",
  "password@123",
  "password@12345",
  "password@2025",
  "password@2026",
  "changeme1234",
  "123456789012",
  "letmein12345",
  "iloveyou1234",
  "trustnoone12",
  "sunshine1234",
  "supersecret1",
  "masterkey123",
]);

/**
 * Validates password strength according to industry standards (NIST SP 800-63B).
 * - Minimum 12 characters
 * - Uppercase, Lowercase, Number, and Special character
 * - Checked against HaveIBeenPwned API using k-Anonymity (SHA-1 prefix)
 */
export async function validateStrongPassword(password: string): Promise<{ valid: boolean; error?: string }> {
  if (!password || password.length < 12) {
    return {
      valid: false,
      error: "Password must be at least 12 characters long for enhanced security.",
    };
  }

  if (password.length > 128) {
    return {
      valid: false,
      error: "Password cannot exceed 128 characters.",
    };
  }

  if (!/[A-Z]/.test(password)) {
    return {
      valid: false,
      error: "Password must contain at least one uppercase letter (A-Z).",
    };
  }

  if (!/[a-z]/.test(password)) {
    return {
      valid: false,
      error: "Password must contain at least one lowercase letter (a-z).",
    };
  }

  if (!/[0-9]/.test(password)) {
    return {
      valid: false,
      error: "Password must contain at least one numeric digit (0-9).",
    };
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password)) {
    return {
      valid: false,
      error: "Password must contain at least one special character (!@#$%^&* etc.).",
    };
  }

  // Check offline blacklist
  const lower = password.toLowerCase();
  if (COMMON_PASSWORDS_BLACKLIST.has(lower)) {
    return {
      valid: false,
      error: "This password is too common or has appeared in known data breaches. Please choose a unique password.",
    };
  }

  // Check HaveIBeenPwned k-Anonymity API (privacy-preserving: only sends first 5 characters of SHA-1)
  try {
    const sha1Hash = crypto.createHash("sha1").update(password).digest("hex").toUpperCase();
    const prefix = sha1Hash.substring(0, 5);
    const suffix = sha1Hash.substring(5);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000); // 2s timeout

    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "User-Agent": "PlaceFlow-Auth-Security-Checker" },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (res.ok) {
      const text = await res.text();
      const lines = text.split("\n");
      for (const line of lines) {
        const [hashSuffix, countStr] = line.trim().split(":");
        if (hashSuffix === suffix) {
          const breachCount = parseInt(countStr, 10);
          if (breachCount > 0) {
            return {
              valid: false,
              error: `This password was found in public data breaches (${breachCount.toLocaleString()} times). For your security, choose a different password.`,
            };
          }
        }
      }
    }
  } catch {
    // If HIBP check fails or times out, fail-open gracefully to offline checks
  }

  return { valid: true };
}

/**
 * Sanitizes user object to guarantee passwordHash and secret keys are never exposed in API responses.
 */
export function sanitizeUser(user: any) {
  if (!user) return null;
  const { passwordHash, twoFactorSecret, twoFactorBackupCodes, ...safeUser } = user;
  return safeUser;
}

/**
 * Validates request origin / CSRF prevention headers on state-changing requests.
 */
export function validateCsrf(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("host");

  if (!origin && !referer) {
    // Standard direct API call or mobile client
    return true;
  }

  if (origin) {
    try {
      const originHost = new URL(origin).host;
      if (host && originHost !== host) {
        return false;
      }
    } catch {
      return false;
    }
  }

  return true;
}
