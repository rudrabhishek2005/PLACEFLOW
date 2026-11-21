"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent } from "@/components/ui/card";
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
  Eye,
  EyeOff,
  Loader2,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Building2,
  Target,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LoginPage() {
  const router = useRouter();
  const { setCurrentUser, refreshData } = useAppState();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          captchaToken: captchaChallenge?.token,
          captchaAnswer: captchaAnswer.trim(),
        }),
      });

      let data: any = null;
      const contentType = res.headers.get("content-type") || "";
      if (contentType.includes("application/json")) {
        try {
          data = await res.json();
        } catch {
          data = null;
        }
      }

      if (!data) {
        if (res.status >= 500) {
          throw new Error("Authentication service is busy. Please retry in a moment.");
        }
        throw new Error("Unable to authenticate. Please check your credentials.");
      }

      if (data.requiresCaptcha) {
        setRequiresCaptcha(true);
        setCaptchaChallenge(data.captchaChallenge);
        setCaptchaAnswer("");
      }

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Invalid email or password.");
      }

      if (data.requires2FA) {
        setRequires2FA(true);
        setTemp2FAToken(data.tempToken);
        setTwoFactorError(null);
        return;
      }

      setCurrentUser(data.user);
      if (typeof window !== "undefined") {
        try {
          const serialized = JSON.stringify(data.user);
          localStorage.setItem("placeflow_user", serialized);
          const cookieVal = encodeURIComponent(serialized);
          document.cookie = `placeflow_user=${cookieVal}; path=/; max-age=2592000; SameSite=Lax`;
        } catch {}
      }
      refreshData().catch((refreshErr) => {
        console.warn("Background data refresh deferred:", refreshErr);
      });
      router.push(data.redirectUrl || "/student");
    } catch (err: any) {
      setErrorMessage(err.message || "Authentication failed. Please verify your email and password.");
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
      if (typeof window !== "undefined") {
        try {
          const serialized = JSON.stringify(data.user);
          localStorage.setItem("placeflow_user", serialized);
          const cookieVal = encodeURIComponent(serialized);
          document.cookie = `placeflow_user=${cookieVal}; path=/; max-age=2592000; SameSite=Lax`;
        } catch {}
      }
      refreshData().catch((refreshErr) => {
        console.warn("Background data refresh deferred:", refreshErr);
      });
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
        message: "If an account matching that email address exists, a password reset link has been dispatched to your inbox.",
      });
    } finally {
      setIsForgotLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      {/* Left Column: Focused Authentication Form */}
      <div className="flex-1 flex flex-col justify-between p-6 sm:p-12 lg:p-16 max-w-xl mx-auto lg:max-w-none lg:w-1/2">
        {/* Brand Header */}
        <header className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-xs transition-transform group-hover:scale-105">
              <img src="/logo.png?v=2" alt="PlaceFlow" className="w-6 h-6 rounded-lg object-contain" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-foreground">
              PlaceFlow
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="/" className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
              Back to Home
            </Link>
          </div>
        </header>

        {/* Center Auth Form */}
        <div className="my-auto py-10 max-w-md w-full mx-auto space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight text-foreground">
              Welcome back
            </h1>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Sign in with your official university credentials to enter your placement workspace.
            </p>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium flex items-start gap-3 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4.5">
            {/* Email Field */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-bold text-foreground">
                University Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@university.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 h-12 text-sm rounded-xl border-border/80 bg-card focus-visible:border-primary"
                  required
                  autoFocus
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-xs font-bold text-foreground">
                  Password
                </Label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotEmail(email);
                    setForgotFeedback(null);
                    setIsForgotModalOpen(true);
                  }}
                  className="text-xs font-semibold text-primary hover:underline transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-11 h-12 text-sm rounded-xl border-border/80 bg-card focus-visible:border-primary"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Bot Mitigation / CAPTCHA */}
            {requiresCaptcha && captchaChallenge && (
              <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2.5">
                <div className="text-xs font-bold text-amber-600 dark:text-amber-400 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Security verification: {captchaChallenge.question}</span>
                </div>
                <Input
                  placeholder="Your answer"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  className="h-11 text-xs bg-background rounded-xl border-amber-500/30"
                  required
                />
              </div>
            )}

            {/* Primary Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-md shadow-primary/20 transition-all hover:scale-[1.01] mt-2"
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing In...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5">
                  <span>Sign In to Portal</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              )}
            </Button>
          </form>

          {/* First-time helper text */}
          <div className="pt-4 border-t border-border/60 text-center">
            <p className="text-xs text-muted-foreground leading-relaxed">
              First time signing in? Check your official university email for your initial login details, or contact your college placement office.
            </p>
          </div>
        </div>

        {/* Footer */}
        <footer className="text-xs text-muted-foreground flex items-center justify-between pt-6 border-t border-border">
          <span>© 2026 PlaceFlow Inc.</span>
          <span className="flex items-center gap-1 text-[11px] font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
            256-bit TLS Encrypted
          </span>
        </footer>
      </div>

      {/* Right Column: Branded Visual Showcase (Desktop Only) */}
      <div className="hidden lg:flex flex-1 flex-col justify-between p-12 lg:p-16 bg-muted/20 border-l border-border relative overflow-hidden">
        {/* Subtle Brand Ambient Glow */}
        <div className="absolute top-1/4 left-1/4 w-[360px] h-[360px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-[320px] h-[320px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground relative z-10">
          <span className="px-3 py-1 rounded-full bg-card border border-border shadow-2xs font-mono text-[11px] text-primary">
            University Placement Platform
          </span>
          <span className="font-mono text-[11px]">Version 2.0 Production</span>
        </div>

        {/* Feature Highlights Card */}
        <div className="relative z-10 max-w-md mx-auto space-y-6 my-auto">
          <div className="space-y-3">
            <div className="w-12 h-12 rounded-xl bg-card border border-border text-primary flex items-center justify-center shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground font-heading">
              Everything you need to secure your next career step.
            </h2>
            <p className="text-xs text-muted-foreground leading-relaxed">
              PlaceFlow connects your college placement office directly to students and recruiters with verified criteria and real-time round updates.
            </p>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-card border border-border shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-muted border border-border text-primary flex items-center justify-center shrink-0">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-xs text-foreground">Instant Eligibility Check</div>
                <div className="text-[11px] text-muted-foreground">Automated checks on CGPA, department, and active backlog rules.</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-muted border border-border text-primary flex items-center justify-center shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-xs text-foreground">Real-Time Shortlist Alerts</div>
                <div className="text-[11px] text-muted-foreground">Direct notices for assessments, interview slots, and selections.</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-card border border-border shadow-xs flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-lg bg-muted border border-border text-primary flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="font-semibold text-xs text-foreground">Isolated Campus Security</div>
                <div className="text-[11px] text-muted-foreground">Each college operates in its own verified, secure academic workspace.</div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-[11px] font-mono text-muted-foreground relative z-10 text-center">
          ISO/IEC 27001 standard data isolation • Multi-tenant university cloud
        </div>
      </div>

      {/* 2FA Modal */}
      {requires2FA && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-sm shadow-2xl border-border bg-card rounded-3xl overflow-hidden">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-base text-foreground">Two-Factor Authentication</h3>
              </div>
              <button
                onClick={() => setRequires2FA(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handle2FASubmit}>
              <CardContent className="p-6 space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {useBackupCode
                    ? "Enter one of your emergency recovery backup codes."
                    : "Enter the 6-digit code generated by your authenticator app."}
                </p>

                {twoFactorError && (
                  <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {twoFactorError}
                  </div>
                )}

                {!useBackupCode ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="totpCode" className="text-xs font-bold">
                      Authenticator Code
                    </Label>
                    <Input
                      id="totpCode"
                      maxLength={6}
                      placeholder="123456"
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                      className="text-center font-mono text-xl tracking-widest h-12 rounded-xl"
                      autoFocus
                      required
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="backupCode" className="text-xs font-bold">
                      Backup Code
                    </Label>
                    <Input
                      id="backupCode"
                      placeholder="e.g. a1b2-c3d4"
                      value={backupCode}
                      onChange={(e) => setBackupCode(e.target.value)}
                      className="text-center font-mono text-sm h-12 rounded-xl"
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
                    className="text-primary hover:underline font-semibold text-xs"
                  >
                    {useBackupCode ? "Use Authenticator App" : "Use emergency backup code"}
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setRequires2FA(false)}
                    className="h-10 text-xs font-semibold rounded-xl"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={is2FASubmitting || (!twoFactorCode && !backupCode)}
                    className="h-10 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                  >
                    {is2FASubmitting ? "Verifying..." : "Verify Code"}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}

      {/* Forgot Password Modal */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-sm shadow-2xl border-border bg-card rounded-3xl overflow-hidden">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-primary" />
                <h3 className="font-bold text-base text-foreground">Reset Password</h3>
              </div>
              <button
                onClick={() => setIsForgotModalOpen(false)}
                className="p-1 rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleForgotPasswordSubmit}>
              <CardContent className="p-6 space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Enter your registered campus email address. We will dispatch a secure reset link to your inbox.
                </p>

                {forgotFeedback && (
                  <div
                    className={`p-3.5 rounded-2xl text-xs font-medium flex items-start gap-2.5 ${
                      forgotFeedback.success
                        ? "bg-primary/10 border border-primary/20 text-primary"
                        : "bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {forgotFeedback.success ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span className="leading-relaxed">{forgotFeedback.message}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="forgotEmail" className="text-xs font-bold">
                    Official Email Address
                  </Label>
                  <Input
                    id="forgotEmail"
                    type="email"
                    placeholder="name@university.edu"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="h-11 text-xs rounded-xl"
                    required
                    autoFocus
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="h-10 text-xs font-semibold rounded-xl"
                  >
                    Close
                  </Button>
                  <Button
                    type="submit"
                    disabled={isForgotLoading || !forgotEmail.trim()}
                    className="h-10 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl"
                  >
                    {isForgotLoading ? (
                      <div className="flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Sending...</span>
                      </div>
                    ) : (
                      "Send Reset Link"
                    )}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
