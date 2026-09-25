import crypto from "crypto";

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

  // Fill up to 10 characters with mixed random characters
  const allChars = upper + lower + numbers + specials;
  let remaining = "";
  for (let i = 0; i < 6; i++) {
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

export function validatePasswordStrength(password: string): { valid: boolean; error?: string } {
  if (!password || password.length < 8) {
    return { valid: false, error: "Password must be at least 8 characters long." };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: "Password must contain at least one uppercase letter (A-Z)." };
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: "Password must contain at least one lowercase letter (a-z)." };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: "Password must contain at least one number (0-9)." };
  }
  if (!/[!@#$%^&*(),.?":{}|<>_~-]/.test(password)) {
    return { valid: false, error: "Password must contain at least one special character (!@#$%^&* etc.)." };
  }
  return { valid: true };
}
