import crypto from "crypto";

const CHALLENGE_SECRET = process.env.NEXTAUTH_SECRET || "placeflow-captcha-hmac-secret-key-2026";

export interface CaptchaChallenge {
  token: string;
  question: string;
}

/**
 * Generates a lightweight, tamper-proof cryptographic challenge for bot deterrence
 */
export function generateCaptchaChallenge(): CaptchaChallenge {
  const num1 = crypto.randomInt(1, 15);
  const num2 = crypto.randomInt(1, 15);
  const answer = (num1 + num2).toString();
  const timestamp = Date.now();

  const payload = `${num1}:${num2}:${answer}:${timestamp}`;
  const hmac = crypto.createHmac("sha256", CHALLENGE_SECRET).update(payload).digest("hex");
  const token = Buffer.from(`${payload}:${hmac}`).toString("base64url");

  return {
    token,
    question: `Security Verification: What is ${num1} + ${num2}?`,
  };
}

/**
 * Validates the solution to the cryptographic challenge
 */
export function verifyCaptchaResponse(token: string, userAnswer: string): boolean {
  try {
    if (!token || !userAnswer) return false;

    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 5) return false;

    const [num1, num2, expectedAnswer, timestampStr, signature] = parts;
    const timestamp = parseInt(timestampStr, 10);

    // Challenge expires in 5 minutes
    if (Date.now() - timestamp > 5 * 60 * 1000) {
      return false;
    }

    // Verify HMAC signature
    const payload = `${num1}:${num2}:${expectedAnswer}:${timestampStr}`;
    const expectedHmac = crypto.createHmac("sha256", CHALLENGE_SECRET).update(payload).digest("hex");

    if (
      signature.length !== expectedHmac.length ||
      !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedHmac))
    ) {
      return false;
    }

    return userAnswer.trim() === expectedAnswer.trim();
  } catch {
    return false;
  }
}
