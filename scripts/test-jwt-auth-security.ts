import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import {
  issueAuthTokens,
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  rotateRefreshToken,
  revokeToken,
  revokeAllUserSessions,
  hashToken,
} from "../src/lib/jwt";
import { generateCsrfToken, verifyCsrfTokenSignature, validateCsrfRequest, setCsrfCookie } from "../src/lib/csrf";
import { setAuthCookies, clearAuthCookies, AUTH_COOKIE_NAMES } from "../src/lib/auth-cookies";
import { authenticateRequest } from "../src/lib/auth-middleware";
import { NextResponse } from "next/server";

async function runTests() {
  console.log("=================================================");
  console.log("🔒 SECURE JWT AUTHENTICATION VERIFICATION SUITE");
  console.log("=================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName} ${detail ? `(${detail})` : ""}`);
      failed++;
    }
  }

  async function getTestUser() {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        let user = await prisma.user.findFirst({
          where: { email: "student.test@placeflow.local" },
        });

        if (!user) {
          user = await prisma.user.create({
            data: {
              email: "student.test@placeflow.local",
              name: "Security Test Student",
              role: "STUDENT",
              status: "ACTIVE",
              tokenVersion: 0,
            },
          });
        } else {
          user = await prisma.user.update({
            where: { id: user.id },
            data: { tokenVersion: 0 },
          });
        }
        return user;
      } catch (err: any) {
        if (attempt === 3) throw err;
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    throw new Error("Failed to get test user");
  }

  const testUser = await getTestUser();

  console.log(`\n--- 1. TOKEN GENERATION & EXPIRATION TEST ---`);
  const initialTokenPair = await issueAuthTokens({
    id: testUser.id,
    email: testUser.email,
    role: testUser.role,
    tenantId: testUser.tenantId,
    tokenVersion: testUser.tokenVersion,
  });

  assert(Boolean(initialTokenPair.accessToken), "Access token generated successfully");
  assert(Boolean(initialTokenPair.refreshToken), "Refresh token generated successfully");

  const accessCheck = verifyAccessToken(initialTokenPair.accessToken);
  assert(accessCheck.valid === true, "Access token signature is valid");
  assert(accessCheck.payload?.type === "access", "Access token type claim is 'access'");
  assert(
    accessCheck.payload?.exp! - accessCheck.payload?.iat! === 15 * 60,
    "Access token expiry is exactly 15 minutes (900 seconds)"
  );

  const refreshCheck = verifyRefreshToken(initialTokenPair.refreshToken);
  assert(refreshCheck.valid === true, "Refresh token signature is valid");
  assert(refreshCheck.payload?.type === "refresh", "Refresh token type claim is 'refresh'");
  assert(
    refreshCheck.payload?.exp! - refreshCheck.payload?.iat! === 7 * 24 * 60 * 60,
    "Refresh token expiry is exactly 7 days (604,800 seconds)"
  );
  assert(
    typeof refreshCheck.payload?.tokenVersion === "number",
    "Refresh token includes tokenVersion claim for rotation tracking"
  );
  assert(Boolean(refreshCheck.payload?.jti), "Refresh token includes unique JTI claim");

  console.log(`\n--- 2. SEPARATE SECRETS VALIDATION ---`);
  // Try to verify access token with refresh secret (should fail)
  const crossSecretCheck1 = verifyRefreshToken(initialTokenPair.accessToken);
  assert(crossSecretCheck1.valid === false, "Access token rejected by refresh token secret verification");

  // Try to verify refresh token with access secret (should fail)
  const crossSecretCheck2 = verifyAccessToken(initialTokenPair.refreshToken);
  assert(crossSecretCheck2.valid === false, "Refresh token rejected by access token secret verification");

  console.log(`\n--- 3. REFRESH TOKEN ROTATION (RTR) ---`);
  const firstRotation = await rotateRefreshToken(initialTokenPair.refreshToken);
  assert(firstRotation.success === true, "First refresh token rotation succeeded");
  assert(
    Boolean(firstRotation.refreshToken && firstRotation.refreshToken !== initialTokenPair.refreshToken),
    "A brand new refresh token was issued (rotated on use)"
  );
  assert(
    Boolean(firstRotation.accessToken && firstRotation.accessToken !== initialTokenPair.accessToken),
    "A brand new access token was issued"
  );

  console.log(`\n--- 4. TOKEN REUSE DETECTION (THEFT PREVENTION) ---`);
  // Replaying the old (now rotated) initialTokenPair.refreshToken
  console.log("Attempting to reuse old refresh token (simulating replay/stolen token attack)...");
  const replayAttempt = await rotateRefreshToken(initialTokenPair.refreshToken);
  assert(replayAttempt.success === false, "Old refresh token reuse was blocked");
  assert(replayAttempt.reuseDetected === true, "Reuse was flagged as security theft attempt");

  // Verify that all user sessions were revoked by checking user tokenVersion in database
  const userAfterTheft = await prisma.user.findUnique({ where: { id: testUser.id } });
  assert(
    userAfterTheft!.tokenVersion > testUser.tokenVersion,
    `User tokenVersion was incremented (from ${testUser.tokenVersion} to ${userAfterTheft!.tokenVersion}) to revoke all active sessions`
  );

  // Verify that subsequent attempts with even the rotated token are now invalid due to tokenVersion increment
  const subsequentAttempt = await rotateRefreshToken(firstRotation.refreshToken!);
  assert(
    subsequentAttempt.success === false,
    "Previously valid token in lineage is now revoked because user tokenVersion was bumped"
  );

  console.log(`\n--- 5. CSRF PROTECTION (DOUBLE-SUBMIT PATTERN) ---`);
  const csrfToken = generateCsrfToken();
  assert(Boolean(csrfToken), "CSRF token generated");
  assert(verifyCsrfTokenSignature(csrfToken) === true, "CSRF HMAC cryptographic signature verified");
  assert(verifyCsrfTokenSignature("fake-tampered-token.12345") === false, "Tampered CSRF token rejected");

  // Test state-changing POST request validation
  const validCsrfReq = new Request("http://localhost:3000/api/student/profile", {
    method: "POST",
    headers: {
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "x-csrf-token": csrfToken,
      cookie: `${AUTH_COOKIE_NAMES.CSRF_TOKEN}=${csrfToken}`,
    },
  });
  const csrfValidationPass = validateCsrfRequest(validCsrfReq);
  assert(csrfValidationPass.valid === true, "Valid CSRF double-submit request passed");

  const invalidCsrfReq = new Request("http://localhost:3000/api/student/profile", {
    method: "POST",
    headers: {
      host: "localhost:3000",
      origin: "http://attacker.com",
      "x-csrf-token": csrfToken,
      cookie: `${AUTH_COOKIE_NAMES.CSRF_TOKEN}=${csrfToken}`,
    },
  });
  const csrfValidationFail = validateCsrfRequest(invalidCsrfReq);
  assert(csrfValidationFail.valid === false, "Cross-origin CSRF request rejected");

  console.log(`\n--- 6. COOKIE CONFIGURATION & SCOPING ---`);
  const dummyRes = NextResponse.json({ ok: true });
  setAuthCookies(dummyRes, {
    accessToken: initialTokenPair.accessToken,
    refreshToken: initialTokenPair.refreshToken,
    csrfToken,
  });

  const accessCookie = dummyRes.cookies.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN);
  const refreshCookie = dummyRes.cookies.get(AUTH_COOKIE_NAMES.REFRESH_TOKEN);
  const csrfCookie = dummyRes.cookies.get(AUTH_COOKIE_NAMES.CSRF_TOKEN);

  assert(accessCookie?.httpOnly === true, "Access token cookie has httpOnly: true");
  assert(accessCookie?.sameSite === "strict", "Access token cookie has sameSite: 'strict'");
  assert(accessCookie?.path === "/", "Access token cookie has path: '/'");

  assert(refreshCookie?.httpOnly === true, "Refresh token cookie has httpOnly: true");
  assert(refreshCookie?.sameSite === "strict", "Refresh token cookie has sameSite: 'strict'");
  assert(
    refreshCookie?.path === "/api/auth/refresh",
    "Refresh token cookie is strictly scoped to path: '/api/auth/refresh'"
  );

  assert(csrfCookie?.httpOnly === false, "CSRF token cookie has httpOnly: false for client JS header attachment");

  console.log(`\n--- 7. LOGOUT & SERVER-SIDE REVOCATION ---`);
  const logoutTokenPair = await issueAuthTokens({
    id: testUser.id,
    email: testUser.email,
    role: testUser.role,
    tenantId: testUser.tenantId,
    tokenVersion: userAfterTheft!.tokenVersion,
  });

  await revokeToken(logoutTokenPair.refreshToken);
  const refreshAfterLogout = await rotateRefreshToken(logoutTokenPair.refreshToken);
  assert(refreshAfterLogout.success === false, "Revoked refresh token cannot be refreshed after logout");

  const clearRes = NextResponse.json({ ok: true });
  clearAuthCookies(clearRes);
  const clearedAccess = clearRes.cookies.get(AUTH_COOKIE_NAMES.ACCESS_TOKEN);
  assert(clearedAccess?.maxAge === 0, "Logout expires access token cookie (maxAge = 0)");

  console.log(`\n--- 8. AUTH MIDDLEWARE & RBAC VALIDATION ---`);
  // Re-issue active tokens
  const activeTokens = await issueAuthTokens({
    id: testUser.id,
    email: testUser.email,
    role: "STUDENT",
    tenantId: testUser.tenantId,
    tokenVersion: userAfterTheft!.tokenVersion,
  });

  const authReq = new Request("http://localhost:3000/api/student/dashboard", {
    method: "GET",
    headers: {
      cookie: `${AUTH_COOKIE_NAMES.ACCESS_TOKEN}=${activeTokens.accessToken}`,
    },
  });

  const authStudentResult = await authenticateRequest(authReq, { requiredRoles: ["STUDENT"] });
  assert(authStudentResult.success === true, "Auth middleware verified STUDENT access");

  const authAdminResult = await authenticateRequest(authReq, { requiredRoles: ["COLLEGE_ADMIN", "SUPER_ADMIN"] });
  assert(authAdminResult.success === false, "Auth middleware blocked unauthorized role (RBAC enforced)");

  console.log("\n=================================================");
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
