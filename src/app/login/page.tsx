"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Lock,
  Mail,
  AlertCircle,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  CheckCircle2,
  X,
  HelpCircle,
} from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const { setCurrentUser, refreshData } = useAppState();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // CAPTCHA / Bot mitigation state
  const [requiresCaptcha, setRequiresCaptcha] = useState(false);
  const [captchaChallenge, setCaptchaChallenge] = useState<{ token: string; question: string } | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState("");

  // 2FA / MFA Challenge state
  const [requires2FA, setRequires2FA] = useState(false);
  const [temp2FAToken, setTemp2FAToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [backupCode, setBackupCode] = useState("");
  const [useBackupCode, setUseBackupCode] = useState(false);
  const [is2FASubmitting, setIs2FASubmitting] = useState(false);
  const [twoFactorError, setTwoFactorError] = useState<string | null>(null);

  // Forgot Password Modal State
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [isForgotLoading, setIsForgotLoading] = useState(false);
  const [forgotFeedback, setForgotFeedback] = useState<{ success: boolean; message: string } | null>(null);

  // Google OAuth Modal State
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);
  const [googleEmail, setGoogleEmail] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [googleSuccessMessage, setGoogleSuccessMessage] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          captchaToken: captchaChallenge?.token,
          captchaAnswer: captchaAnswer.trim(),
        }),
      });

      const data = await res.json();

      // Handle CAPTCHA Challenge requirement
      if (data.requiresCaptcha) {
        setRequiresCaptcha(true);
        setCaptchaChallenge(data.captchaChallenge);
        setCaptchaAnswer("");
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Invalid credentials.");
      }

      // Handle 2FA Challenge requirement
      if (data.requires2FA) {
        setRequires2FA(true);
        setTemp2FAToken(data.tempToken);
        setTwoFactorError(null);
        return;
      }

      setCurrentUser(data.user);
      await refreshData();
      router.push(data.redirectUrl || "/student");
    } catch (err: any) {
      setErrorMessage(err.message || "Authentication failed.");
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!temp2FAToken) return;

    try {
      setIs2FASubmitting(true);
      setTwoFactorError(null);

      const res = await fetch("/api/auth/2fa/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tempToken: temp2FAToken,
          token: useBackupCode ? undefined : twoFactorCode.trim(),
          backupCode: useBackupCode ? backupCode.trim() : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Verification failed. Check your code and try again.");
      }

      setCurrentUser(data.user);
      await refreshData();
      setRequires2FA(false);
      router.push(data.redirectUrl || "/student");
    } catch (err: any) {
      setTwoFactorError(err.message || "Failed to verify 2FA code.");
    } finally {
      setIs2FASubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;

    try {
      setIsForgotLoading(true);
      setForgotFeedback(null);

      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });

      const data = await res.json();
      setForgotFeedback({
        success: data.success,
        message: data.message || data.error || "Password reset request completed.",
      });
    } catch {
      setForgotFeedback({
        success: true,
        message: "If an account matching that email address exists in PlaceFlow, a password reset link has been dispatched to your inbox.",
      });
    } finally {
      setIsForgotLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!googleEmail.trim()) return;
    setIsGoogleLoading(true);
    setGoogleError(null);
    setGoogleSuccessMessage(null);

    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: googleEmail.trim() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Google verification failed.");
      }

      setGoogleSuccessMessage(data.message || "Registration verified! Redirecting to Campus Admin Portal...");
      setCurrentUser(data.user);
      await refreshData();
      setTimeout(() => {
        router.push(data.redirectUrl || "/admin");
      }, 1000);
    } catch (err: any) {
      setGoogleError(err.message || "Google authentication failed.");
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-muted/20">
      <div className="w-full max-w-md space-y-6">
        {/* Brand */}
        <div className="text-center space-y-1">
          <Link href="/" className="inline-flex items-center gap-2 font-black text-2xl">
            <img src="/logo.png?v=2" alt="PlaceFlow Logo" className="w-10 h-10 rounded-xl object-cover shadow-md" />
            PlaceFlow
          </Link>
          <p className="text-xs text-muted-foreground">Campus Placement Management Platform</p>
        </div>

        {/* Credentials Form */}
        <Card className="shadow-lg border-border">
          <CardHeader className="bg-primary/5 border-b border-border">
            <CardTitle className="text-lg">Unified Sign In</CardTitle>
            <CardDescription className="text-xs">
              Enter your provisioned email and password to access your designated portal.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-6">
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {errorMessage}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs">Official Email Address</Label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="student@university.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9 h-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-xs">Password</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(email);
                      setForgotFeedback(null);
                      setIsForgotModalOpen(true);
                    }}
                    className="text-[11px] text-primary hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-2.5 top-2.5 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 h-9 text-xs"
                    required
                  />
                </div>
              </div>

              {/* Bot Mitigation / CAPTCHA Challenge */}
              {requiresCaptcha && captchaChallenge && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                  <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                    {captchaChallenge.question}
                  </div>
                  <Input
                    placeholder="Enter the correct answer"
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    className="h-8 text-xs bg-background"
                    required
                  />
                </div>
              )}

              <Button type="submit" disabled={isLoading} className="w-full text-xs font-semibold shadow-sm">
                {isLoading ? "Authenticating..." : "Sign In to Portal"}
              </Button>

              {/* Google / Gmail Sign In for Campus Admins */}
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-[10px] uppercase">
                  <span className="bg-card px-2 text-muted-foreground font-semibold">
                    Campus Admin Activation
                  </span>
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setErrorMessage(null);
                  setIsGoogleModalOpen(true);
                }}
                disabled={isLoading}
                className="w-full text-xs font-semibold gap-2 border-border hover:bg-muted shadow-2xs"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.35 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.35 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                  />
                </svg>
                Sign In with Google / Gmail (Campus Admin)
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* 2FA / MFA Challenge Modal */}
        {requires2FA && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <Card className="w-full max-w-sm shadow-2xl border-indigo-500/30">
              <CardHeader className="bg-indigo-500/10 border-b border-border pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                    <CardTitle className="text-base">Two-Factor Authentication</CardTitle>
                  </div>
                  <button
                    onClick={() => setRequires2FA(false)}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <CardDescription className="text-xs">
                  {useBackupCode
                    ? "Enter one of your 10-character emergency backup recovery codes."
                    : "Enter the 6-digit verification code from your authenticator app."}
                </CardDescription>
              </CardHeader>

              <form onSubmit={handle2FASubmit}>
                <CardContent className="p-6 space-y-4">
                  {twoFactorError && (
                    <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-medium flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" /> {twoFactorError}
                    </div>
                  )}

                  {!useBackupCode ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="totpCode" className="text-xs font-semibold">6-Digit Authenticator Code</Label>
                      <Input
                        id="totpCode"
                        maxLength={6}
                        placeholder="123456"
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                        className="text-center font-mono text-lg tracking-widest h-11"
                        autoFocus
                        required
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label htmlFor="backupCode" className="text-xs font-semibold">Emergency Backup Code</Label>
                      <Input
                        id="backupCode"
                        placeholder="e.g. a1b2-c3d4"
                        value={backupCode}
                        onChange={(e) => setBackupCode(e.target.value)}
                        className="text-center font-mono text-sm h-10"
                        autoFocus
                        required
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUseBackupCode(!useBackupCode);
                        setTwoFactorError(null);
                      }}
                      className="text-primary hover:underline font-medium text-[11px]"
                    >
                      {useBackupCode ? "Use Authenticator App instead" : "Lost device? Use emergency backup code"}
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setRequires2FA(false)}
                      disabled={is2FASubmitting}
                      className="text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={is2FASubmitting || (!twoFactorCode && !backupCode)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      {is2FASubmitting ? "Verifying..." : "Verify & Continue"}
                    </Button>
                  </div>
                </CardContent>
              </form>
            </Card>
          </div>
        )}

        {/* Forgot Password Modal */}
        {isForgotModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <Card className="w-full max-w-sm shadow-2xl border-primary/30">
              <CardHeader className="bg-primary/5 border-b border-border pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-primary" />
                    <CardTitle className="text-base">Reset Password</CardTitle>
                  </div>
                  <button
                    onClick={() => setIsForgotModalOpen(false)}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <CardDescription className="text-xs">
                  We will send a single-use password reset link to your registered email.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handleForgotPasswordSubmit}>
                <CardContent className="p-6 space-y-4">
                  {forgotFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                        forgotFeedback.success
                          ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30"
                          : "bg-red-500/10 text-red-600 border border-red-500/30"
                      }`}
                    >
                      {forgotFeedback.success ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{forgotFeedback.message}</span>
                    </div>
                  )}

                  {!forgotFeedback?.success && (
                    <div className="space-y-1.5">
                      <Label htmlFor="forgotEmailInput" className="text-xs">Your Account Email</Label>
                      <Input
                        id="forgotEmailInput"
                        type="email"
                        placeholder="you@university.edu"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="h-9 text-xs"
                        required
                        autoFocus
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsForgotModalOpen(false)}
                      className="text-xs"
                    >
                      Close
                    </Button>
                    {!forgotFeedback?.success && (
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isForgotLoading || !forgotEmail.trim()}
                        className="text-xs font-semibold"
                      >
                        {isForgotLoading ? "Sending..." : "Send Reset Link"}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </form>
            </Card>
          </div>
        )}

        {/* Google Activation Modal */}
        {isGoogleModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <Card className="w-full max-w-sm shadow-2xl border-indigo-500/30">
              <CardHeader className="bg-indigo-500/5 border-b border-border pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-indigo-600" />
                    <CardTitle className="text-base">Google Activation</CardTitle>
                  </div>
                  <button
                    onClick={() => {
                      setIsGoogleModalOpen(false);
                      setGoogleError(null);
                    }}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <CardDescription className="text-xs">
                  Verify your pre-authorized Gmail address to activate your Campus Admin portal.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-6 space-y-4">
                {googleError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{googleError}</span>
                  </div>
                )}

                {googleSuccessMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 text-xs font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{googleSuccessMessage}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="googleEmail" className="text-xs font-semibold">Authorized Gmail Address</Label>
                  <Input
                    id="googleEmail"
                    type="email"
                    placeholder="admin.placement@gmail.com"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    className="h-9 text-xs"
                    autoFocus
                  />
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Must match the exact official email entered by the Super Administrator when creating your Campus Admin account.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsGoogleModalOpen(false);
                      setGoogleError(null);
                    }}
                    className="text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isGoogleLoading || !googleEmail.trim()}
                    className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white gap-2 shadow-sm"
                  >
                    {isGoogleLoading ? "Verifying..." : "Verify & Sign In"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
