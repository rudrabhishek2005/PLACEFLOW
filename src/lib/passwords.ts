import crypto from "crypto";
import { validateStrongPassword } from "./security";

/**
 * Generates a cryptographically strong temporary password conforming to the 12+ character policy.
 * Example format: PF#kR9!xL4$mQ2@ (15 characters)
 */
export function generateTempPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghjkmnpqrstuvwxyz";
  const numbers = "23456789";
  const specials = "!@#$%*?";

  // Pick at least 1 of each required category
  const u = upper[crypto.randomInt(0, upper.length)];
  const l = lower[crypto.randomInt(0, lower.length)];
  const n = numbers[crypto.randomInt(0, numbers.length)];
  const s = specials[crypto.randomInt(0, specials.length)];

  // Fill 8 more characters with mixed random characters (total 12 chars + prefix = 15 chars)
  const allChars = upper + lower + numbers + specials;
  let remaining = "";
  for (let i = 0; i < 8; i++) {
    remaining += allChars[crypto.randomInt(0, allChars.length)];
  }

  // Shuffle together
  const combined = (u + l + n + s + remaining).split("");
  for (let i = combined.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [combined[i], combined[j]] = [combined[j], combined[i]];
  }

  return "PF#" + combined.join("");
}

/**
 * Validates password strength according to industry standards:
 * - Minimum 12 characters
 * - Uppercase, lowercase, numeric digit, and special character
 * - Checked against HaveIBeenPwned API and common breached password blacklist
 */
export async function validatePasswordStrength(password: string): Promise<{ valid: boolean; error?: string }> {
  return validateStrongPassword(password);
}
