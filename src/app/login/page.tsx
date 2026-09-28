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
  GraduationCap,
  Building2,
  Shield,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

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

  const fillDemoCredentials = (demoEmail: string, demoPass: string = "Password@123") => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setErrorMessage(null);
  };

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
          throw new Error("Login service is warming up or temporarily busy. Please retry in a few seconds.");
        }
        throw new Error("Unable to authenticate. Please check your credentials and try again.");
      }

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
      try {
        await refreshData();
      } catch (refreshErr) {
        console.warn("Background data refresh deferred:", refreshErr);
      }
      router.push(data.redirectUrl || "/student");
    } catch (err: any) {
      setErrorMessage(err.message || "Authentication failed. Please check your email and password.");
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

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary relative overflow-hidden">
      {/* Dynamic Ambient Background Decorative Gradients */}
      <div className="absolute -top-40 -left-40 w-[500px] h-[500px] rounded-full bg-indigo-500/15 blur-[120px] pointer-events-none" />
      <div className="absolute top-1/2 -right-40 w-[450px] h-[450px] rounded-full bg-cyan-500/12 blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] rounded-full bg-purple-500/15 blur-[120px] pointer-events-none" />

      {/* Top Navbar Header */}
      <header className="w-full border-b border-border/70 bg-background/80 backdrop-blur-md py-3.5 px-6 sm:px-10 flex items-center justify-between relative z-10">
        <Link href="/" className="flex items-center gap-2.5 group transition-transform duration-200 hover:opacity-90">
          <img
            src="/logo.png?v=2"
            alt="PlaceFlow"
            className="w-8 h-8 rounded-xl object-cover shadow-sm ring-2 ring-primary/20"
          />
          <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-foreground via-foreground to-primary bg-clip-text">
            PlaceFlow
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            University Portal
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-auto relative z-10">
        <div className="w-full max-w-[440px] space-y-5">
          {/* Header text */}
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-primary/10 text-primary border border-primary/20 mb-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              Secure Campus Access
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
              Sign in to PlaceFlow
            </h1>
            <p className="text-xs text-muted-foreground">
              Enter your official university credentials to enter your workspace
            </p>
          </div>

          {/* Quick 1-Click Demo Login Helper Chips */}
          <div className="p-3.5 rounded-2xl bg-card/80 border border-border/80 shadow-xs backdrop-blur-md space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between px-0.5">
              <span>🚀 1-Click Quick Demo Login</span>
              <span className="text-[10px] text-primary font-normal">Click to auto-fill</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemoCredentials("rahul.cse25@amrita.edu")}
                className="p-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/15 text-left transition-all hover:scale-[1.02] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <GraduationCap className="w-3.5 h-3.5" /> Student
                </div>
                <div className="text-[10px] text-muted-foreground truncate mt-0.5">Rahul Sharma</div>
              </button>

              <button
                type="button"
                onClick={() => fillDemoCredentials("placement.dean@amrita.edu")}
                className="p-2 rounded-xl border border-indigo-500/30 bg-indigo-500/5 hover:bg-indigo-500/15 text-left transition-all hover:scale-[1.02] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  <Building2 className="w-3.5 h-3.5" /> TPO Officer
                </div>
                <div className="text-[10px] text-muted-foreground truncate mt-0.5">Dr. Venkat</div>
              </button>

              <button
                type="button"
                onClick={() => fillDemoCredentials("admin@placeflow.in")}
                className="p-2 rounded-xl border border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/15 text-left transition-all hover:scale-[1.02] cursor-pointer"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-purple-600 dark:text-purple-400">
                  <Shield className="w-3.5 h-3.5" /> SuperAdmin
                </div>
                <div className="text-[10px] text-muted-foreground truncate mt-0.5">Platform Owner</div>
              </button>
            </div>
          </div>

          {/* Form Card */}
          <Card className="border border-border/80 bg-card/95 backdrop-blur-md shadow-2xl shadow-primary/5 rounded-2xl overflow-hidden">
            <CardContent className="p-6 sm:p-7 space-y-4.5">
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {/* Error Banner */}
                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs font-medium flex items-start gap-2.5 animate-in fade-in">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />
                    <span className="leading-relaxed">{errorMessage}</span>
                  </div>
                )}

                {/* Email Address */}
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs font-semibold text-foreground">
                    Official Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="name@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="pl-9.5 h-10 text-xs rounded-xl border-border bg-background/80 focus-visible:ring-primary"
                      required
                      autoFocus
                    />
                  </div>
                </div>

                {/* Password */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="password" className="text-xs font-semibold text-foreground">
                      Password
                    </Label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(email);
                        setForgotFeedback(null);
                        setIsForgotModalOpen(true);
                      }}
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="••••••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9.5 pr-10 h-10 text-xs rounded-xl border-border bg-background/80 focus-visible:ring-primary"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground focus:outline-none"
                      title={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Bot Mitigation / CAPTCHA Challenge */}
                {requiresCaptcha && captchaChallenge && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 space-y-2">
                    <div className="text-xs font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>{captchaChallenge.question}</span>
                    </div>
                    <Input
                      placeholder="Enter answer"
                      value={captchaAnswer}
                      onChange={(e) => setCaptchaAnswer(e.target.value)}
                      className="h-9 text-xs bg-background border-amber-300 dark:border-amber-700"
                      required
                    />
                  </div>
                )}

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-10 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-md shadow-primary/20 transition-all duration-200 hover:scale-[1.01] cursor-pointer"
                >
                  {isLoading ? (
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Authenticating...</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Enter Workspace Portal</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </div>
                  )}
                </Button>
              </form>

              {/* First-time helper */}
              <div className="pt-2 text-center border-t border-border/60">
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  Default Demo Password for all accounts: <code className="font-mono font-bold text-foreground bg-muted px-1.5 py-0.5 rounded">Password@123</code>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-5 text-center text-xs text-muted-foreground border-t border-border/70 bg-background/80">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 PlaceFlow Inc. All rights reserved.</span>
          <div className="flex items-center gap-4 text-muted-foreground">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              Enterprise 256-bit Encryption
            </span>
            <span>•</span>
            <Link href="/" className="hover:text-primary transition-colors">Return to Home</Link>
          </div>
        </div>
      </footer>

      {/* 2FA / MFA Challenge Modal */}
      {requires2FA && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-sm shadow-2xl border-border bg-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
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
                <p className="text-xs text-muted-foreground">
                  {useBackupCode
                    ? "Enter one of your emergency recovery backup codes."
                    : "Enter the 6-digit code from your authenticator app."}
                </p>

                {twoFactorError && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {twoFactorError}
                  </div>
                )}

                {!useBackupCode ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="totpCode" className="text-xs font-semibold">
                      Authenticator Code
                    </Label>
                    <Input
                      id="totpCode"
                      maxLength={6}
                      placeholder="123456"
                      value={twoFactorCode}
                      onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                      className="text-center font-mono text-xl tracking-widest h-11 rounded-xl"
                      autoFocus
                      required
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="backupCode" className="text-xs font-semibold">
                      Backup Code
                    </Label>
                    <Input
                      id="backupCode"
                      placeholder="e.g. a1b2-c3d4"
                      value={backupCode}
                      onChange={(e) => setBackupCode(e.target.value)}
                      className="text-center font-mono text-sm h-10 rounded-xl"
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
                    {useBackupCode ? "Use Authenticator App instead" : "Use emergency backup code"}
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRequires2FA(false)}
                    disabled={is2FASubmitting}
                    className="text-xs rounded-xl"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={is2FASubmitting || (!twoFactorCode && !backupCode)}
                    className="bg-primary text-primary-foreground text-xs font-semibold rounded-xl"
                  >
                    {is2FASubmitting ? "Verifying..." : "Verify"}
                  </Button>
                </div>
              </CardContent>
            </form>
          </Card>
        </div>
      )}

      {/* Forgot Password Modal */}
      {isForgotModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <Card className="w-full max-w-sm shadow-2xl border-border bg-card rounded-2xl overflow-hidden">
            <div className="p-6 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-foreground" />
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
                <p className="text-xs text-muted-foreground">
                  Enter your official email and we will send you a password reset link.
                </p>

                {forgotFeedback && (
                  <div
                    className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                      forgotFeedback.success
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                        : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                    }`}
                  >
                    {forgotFeedback.success ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    )}
                    <span>{forgotFeedback.message}</span>
                  </div>
                )}

                {!forgotFeedback?.success && (
                  <div className="space-y-1.5">
                    <Label htmlFor="forgotEmailInput" className="text-xs font-semibold text-foreground">
                      Official Email Address
                    </Label>
                    <Input
                      id="forgotEmailInput"
                      type="email"
                      placeholder="you@university.edu"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="h-10 text-xs rounded-xl border-border bg-background"
                      required
                      autoFocus
                    />
                  </div>
                )}

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsForgotModalOpen(false)}
                    className="text-xs rounded-xl"
                  >
                    Close
                  </Button>
                  {!forgotFeedback?.success && (
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isForgotLoading || !forgotEmail.trim()}
                      className="text-xs font-semibold bg-primary text-primary-foreground rounded-xl"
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
    </div>
  );
}
