/**
 * PlaceFlow Security & Authentication Verification Suite
 * Tests NIST SP 800-63B / OWASP ASVS compliance across all upgraded auth components.
 */

import bcrypt from "bcryptjs";
import crypto from "crypto";
import {
  BCRYPT_SALT_ROUNDS,
  validateStrongPassword,
  sanitizeUser,
} from "../src/lib/security";
import {
  issueAuthTokens,
  verifyJwt,
  revokeToken,
  revokeAllUserSessions,
} from "../src/lib/jwt";
import {
  checkRateLimit,
  recordFailedAttempt,
  recordSuccessfulAttempt,
} from "../src/lib/rate-limit";
import {
  generateTotpSecret,
  generateOtpAuthUri,
  computeTotp,
  verifyTotp,
  generateBackupCodes,
  verifyBackupCode,
} from "../src/lib/totp";
import {
  generateCaptchaChallenge,
  verifyCaptchaResponse,
} from "../src/lib/auth-protection";

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`  ✅ [PASS] ${testName}`);
  } else {
    console.error(`  ❌ [FAIL] ${testName}${detail ? ` - ${detail}` : ""}`);
  }
}

async function runTestSuite() {
  console.log("\n=======================================================");
  console.log("🔒 PLACEFLOW AUTHENTICATION SECURITY VERIFICATION SUITE");
  console.log("=======================================================\n");

  // 1. PASSWORD HANDLING & BCRYPT COST FACTOR
  console.log("1. Password Handling & NIST SP 800-63B Standards");
  assert(BCRYPT_SALT_ROUNDS >= 12, "Bcrypt salt rounds >= 12 configured", `Actual: ${BCRYPT_SALT_ROUNDS}`);

  const testPassword = "PlaceFlow#Secure2026!";
  const hash = await bcrypt.hash(testPassword, BCRYPT_SALT_ROUNDS);
  assert(hash.startsWith("$2a$12$") || hash.startsWith("$2b$12$"), "Bcrypt hash generated with cost factor 12 ($2b$12$)");

  const shortCheck = await validateStrongPassword("Short1!");
  assert(!shortCheck.valid && shortCheck.error?.includes("12 characters"), "Rejects passwords shorter than 12 characters");

  const noSpecialCheck = await validateStrongPassword("AllLettersAndNoSpecial123");
  assert(!noSpecialCheck.valid && noSpecialCheck.error?.includes("special character"), "Rejects passwords without special characters");

  const noUpperCheck = await validateStrongPassword("alllowercase123#longpass");
  assert(!noUpperCheck.valid && noUpperCheck.error?.includes("uppercase letter"), "Rejects passwords without uppercase characters");

  const blacklistCheck = await validateStrongPassword("Password@12345");
  assert(!blacklistCheck.valid && blacklistCheck.error?.includes("common or has appeared in known data breaches"), "Rejects known common/breached passwords via offline blacklist");

  const validCheck = await validateStrongPassword("My#Custom!Passphrase987");
  assert(validCheck.valid, "Accepts compliant 12+ character high-entropy password");

  // 2. USER DATA SANITIZATION (ZERO CREDENTIAL LEAKAGE)
  console.log("\n2. Zero Credential Exposure & User Sanitization");
  const rawUser = {
    id: "user_test_123",
    email: "student@university.edu",
    role: "STUDENT",
    passwordHash: "$2b$12$sampleSampleHashThatShouldNeverLeak",
    twoFactorSecret: "JBSWY3DPEHPK3PXP",
    twoFactorBackupCodes: ["hash1", "hash2"],
    name: "Test Student",
  };
  const sanitized = sanitizeUser(rawUser);
  assert(!("passwordHash" in sanitized), "Sanitized user strips passwordHash");
  assert(!("twoFactorSecret" in sanitized), "Sanitized user strips twoFactorSecret");
  assert(!("twoFactorBackupCodes" in sanitized), "Sanitized user strips twoFactorBackupCodes");
  assert(sanitized.email === rawUser.email && sanitized.id === rawUser.id, "Sanitized user preserves public profile fields");

  // 3. JWT ACCESS & REFRESH TOKEN ROTATION
  console.log("\n3. Session & Token Security (JWT HS256, Rotation & Revocation)");
  const tokens = issueAuthTokens({
    id: "usr_999",
    email: "admin@college.edu",
    role: "COLLEGE_ADMIN",
    tenantId: "ten_001",
  });

  assert(!!tokens.accessToken && !!tokens.refreshToken, "Generates access and refresh token pair");

  const accessVerify = verifyJwt(tokens.accessToken);
  assert(accessVerify.valid && accessVerify.payload?.type === "access", "Access token is valid and typed as 'access'");

  const accessDuration = accessVerify.payload ? accessVerify.payload.exp - accessVerify.payload.iat : 0;
  assert(accessDuration === 15 * 60, "Access token lifetime is exactly 15 minutes (short-lived)", `Got: ${accessDuration}s`);

  const refreshVerify = verifyJwt(tokens.refreshToken);
  assert(refreshVerify.valid && refreshVerify.payload?.type === "refresh", "Refresh token is valid and typed as 'refresh'");

  const refreshDuration = refreshVerify.payload ? refreshVerify.payload.exp - refreshVerify.payload.iat : 0;
  assert(refreshDuration === 7 * 24 * 60 * 60, "Refresh token lifetime is 7 days", `Got: ${refreshDuration}s`);

  // Tampered token verification
  const tamperedToken = tokens.accessToken.slice(0, -6) + "xxxxxx";
  const tamperedCheck = verifyJwt(tamperedToken);
  assert(!tamperedCheck.valid, "Rejects tampered JWT signatures");

  // Token Revocation
  revokeToken(tokens.accessToken);
  const revokedCheck = verifyJwt(tokens.accessToken);
  assert(!revokedCheck.valid && revokedCheck.error?.includes("revoked"), "Revoked token is rejected on subsequent verification");

  // User-wide session revocation (password reset / logout all devices)
  const freshTokens = issueAuthTokens({
    id: "usr_password_change",
    email: "changed@college.edu",
    role: "STUDENT",
  });
  revokeAllUserSessions("usr_password_change");
  const sessionCheck = verifyJwt(freshTokens.accessToken);
  assert(!sessionCheck.valid && sessionCheck.error?.includes("Session invalidated"), "User session revocation invalidates all active tokens");

  // 4. BRUTE-FORCE PROTECTION, RATE LIMITING & ACCOUNT LOCKOUT
  console.log("\n4. Brute-Force & Abuse Protection (Rate Limiting & Lockout)");
  // Rate Limiting (5 failures in 15 mins blocks next attempt)
  const testIp = `192.168.1.${Math.floor(Math.random() * 200 + 10)}`;
  const testEmail = `victim_${Date.now()}@college.edu`;

  let initialAllowed = checkRateLimit(testIp, testEmail).allowed;
  assert(initialAllowed, "Initial request before any failures is permitted");

  // Record 4 failed attempts - still allowed
  for (let i = 0; i < 4; i++) {
    recordFailedAttempt(testIp, testEmail);
  }
  const fourFailsCheck = checkRateLimit(testIp, testEmail);
  assert(fourFailsCheck.allowed, "4 failures within window still allows 5th attempt");

  // 5th failure triggers block
  recordFailedAttempt(testIp, testEmail);
  const fifthCheck = checkRateLimit(testIp, testEmail);
  assert(!fifthCheck.allowed, "5th failed attempt blocks subsequent attempts (5 per 15 min)");

  // CAPTCHA trigger after 3 failed attempts
  const captchaEmail = `captcha_test_${Date.now()}@college.edu`;
  const captchaIp = `10.0.0.${Math.floor(Math.random() * 200 + 10)}`;
  recordFailedAttempt(captchaIp, captchaEmail);
  recordFailedAttempt(captchaIp, captchaEmail);
  assert(!checkRateLimit(captchaIp, captchaEmail).requiresCaptcha, "Does not trigger CAPTCHA on 2 failures");
  recordFailedAttempt(captchaIp, captchaEmail);
  assert(checkRateLimit(captchaIp, captchaEmail).requiresCaptcha, "Triggers CAPTCHA requirement after 3 consecutive failures");

  // Account Lockout after 5 failed attempts
  const lockoutEmail = `lockout_test_${Date.now()}@college.edu`;
  const lockoutIp = `10.0.1.${Math.floor(Math.random() * 200 + 10)}`;
  for (let i = 0; i < 4; i++) {
    recordFailedAttempt(lockoutIp, lockoutEmail);
  }
  assert(!checkRateLimit(lockoutIp, lockoutEmail).locked, "Account is not locked after 4 failures");
  recordFailedAttempt(lockoutIp, lockoutEmail);
  const lockoutStatus = checkRateLimit(lockoutIp, lockoutEmail);
  assert(lockoutStatus.locked, "Account is locked out after 5 consecutive failures");
  assert(lockoutStatus.retryAfterSeconds !== undefined && lockoutStatus.retryAfterSeconds > 0, "Account lockout specifies retryAfter cooldown seconds");

  // Successful login resets failure counter
  recordSuccessfulAttempt(captchaIp, captchaEmail);
  assert(!checkRateLimit(captchaIp, captchaEmail).requiresCaptcha, "Successful authentication resets failure streak");

  // 5. BOT MITIGATION & HMAC CAPTCHA CHALLENGES
  console.log("\n5. Bot Mitigation & Cryptographic HMAC Challenges");
  const challenge = generateCaptchaChallenge();
  assert(!!challenge.token && !!challenge.question, "Generates signed HMAC math challenge");

  const match = challenge.question.match(/What is (\d+) \+ (\d+)\?/);
  const expectedAnswer = match ? String(parseInt(match[1], 10) + parseInt(match[2], 10)) : "0";

  const validHmac = verifyCaptchaResponse(challenge.token, expectedAnswer);
  assert(validHmac, "Validates correct response to HMAC challenge");

  const invalidHmac = verifyCaptchaResponse(challenge.token, "999");
  assert(!invalidHmac, "Rejects incorrect response to HMAC challenge");

  // 6. MULTI-FACTOR AUTHENTICATION (TOTP RFC 6238 & RECOVERY CODES)
  console.log("\n6. Multi-Factor Authentication (RFC 6238 TOTP & Backup Codes)");
  const totpSecret = generateTotpSecret();
  assert(totpSecret.length === 32, "Generates standard RFC 6238 Base32 secret key (160-bit entropy)");

  const otpauthUri = generateOtpAuthUri("student@university.edu", totpSecret);
  assert(otpauthUri.startsWith("otpauth://totp/PlaceFlow:"), "Generates valid otpauth:// URI for Google/Microsoft Authenticator");

  const currentCode = computeTotp(totpSecret);
  assert(/^\d{6}$/.test(currentCode), "Generates standard 6-digit TOTP code");

  const totpVerify = verifyTotp(currentCode, totpSecret);
  assert(totpVerify, "Verifies authentic 6-digit TOTP code against secret");

  const bogusVerify = verifyTotp("000000", totpSecret);
  assert(!bogusVerify, "Rejects incorrect 6-digit TOTP code");

  // Backup codes
  const backupSetup = generateBackupCodes();
  assert(backupSetup.plainCodes.length === 8, "Generates 8 single-use emergency backup recovery codes");
  assert(backupSetup.hashedCodes.length === 8, "Hashes backup codes for secure database storage");

  const singleUseCode = backupSetup.plainCodes[0];
  const backupCheck = verifyBackupCode(singleUseCode, backupSetup.hashedCodes);
  assert(backupCheck.valid && backupCheck.remainingHashedCodes.length === 7, "Validates emergency backup code and removes used code");

  // 7. SUMMARY
  console.log("\n=======================================================");
  console.log(`🎯 RESULTS: ${passedTests} / ${totalTests} TESTS PASSED`);
  if (passedTests === totalTests) {
    console.log("🏆 100% SECURITY & AUTHENTICATION COMPLIANCE ACHIEVED");
  } else {
    console.log("⚠️ SOME TESTS FAILED. PLEASE REVIEW LOGS ABOVE.");
  }
  console.log("=======================================================\n");
}

runTestSuite().catch(console.error);
