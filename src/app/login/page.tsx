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
  Eye,
  EyeOff,
  Sparkles,
  ArrowRight,
  GraduationCap,
  Building2,
  Zap,
  Check,
  Loader2,
  Shield,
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
          email: email.trim(),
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
      setErrorMessage(err.message || "Authentication failed. Please check your credentials.");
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
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden bg-slate-950 selection:bg-primary selection:text-white">
      {/* Background Decorative Ambient Glows */}
      <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[550px] h-[550px] rounded-full bg-purple-600/20 blur-[140px] pointer-events-none" />
      <div className="absolute top-[35%] right-[20%] w-[350px] h-[350px] rounded-full bg-cyan-500/10 blur-[120px] pointer-events-none" />

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b15_1px,transparent_1px),linear-gradient(to_bottom,#1e293b15_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-5xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* LEFT SIDE: Platform Showcase & Value Prop */}
          <div className="lg:col-span-6 space-y-6 text-slate-100 hidden sm:block">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 p-[1.5px] shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-transform duration-300">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center overflow-hidden">
                  <img src="/logo.png?v=2" alt="PlaceFlow Logo" className="w-9 h-9 object-cover" />
                </div>
              </div>
              <div>
                <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent">
                  PlaceFlow
                </span>
                <span className="block text-[11px] font-semibold text-indigo-400 tracking-wider uppercase">
                  Enterprise Placement Cloud
                </span>
              </div>
            </Link>

            <div className="space-y-3">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                <span>Zero-Trust Enterprise Placement Platform</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Streamline campus recruitment with{" "}
                <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-cyan-300 bg-clip-text text-transparent">
                  intelligent automation
                </span>
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Connect university placement cells, corporate recruiters, and eligible student batches into one seamless, verified recruitment workflow.
              </p>
            </div>

            {/* Feature Highlights Grid */}
            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md hover:border-slate-700 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0 mt-0.5">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-200">Automated Eligibility Screening</h4>
                  <p className="text-[11px] text-slate-400">
                    Precision matching against CGPA, active backlogs, academic branches, and graduation batches.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md hover:border-slate-700 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 shrink-0 mt-0.5">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-200">Hardened NIST SP 800-63B Security</h4>
                  <p className="text-[11px] text-slate-400">
                    Rotating JWT sessions, token reuse detection, 2FA MFA, and automated password lifecycle.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 backdrop-blur-md hover:border-slate-700 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0 mt-0.5">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-200">Multi-Tenant University Workspaces</h4>
                  <p className="text-[11px] text-slate-400">
                    Dedicated portals for Super Admins, Placement Officers, and Student Candidates.
                  </p>
                </div>
              </div>
            </div>

            {/* Trust badge */}
            <div className="pt-2 flex items-center gap-4 text-[11px] text-slate-500 font-medium">
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> 256-bit TLS Encrypted
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> PostgreSQL Backed
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5 text-emerald-400" /> ISO Compliant
              </span>
            </div>
          </div>

          {/* RIGHT SIDE: Unified Sign In Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            {/* Mobile Header */}
            <div className="text-center space-y-1 mb-6 sm:hidden">
              <Link href="/" className="inline-flex items-center gap-2">
                <img src="/logo.png?v=2" alt="PlaceFlow" className="w-10 h-10 rounded-xl shadow-md" />
                <span className="text-2xl font-black text-white">PlaceFlow</span>
              </Link>
              <p className="text-xs text-slate-400">Campus Placement Management Platform</p>
            </div>

            <div className="relative group">
              {/* Card Ambient Glow border effect */}
              <div className="absolute -inset-0.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 rounded-3xl blur-md opacity-30 group-hover:opacity-60 transition duration-1000 group-hover:duration-200" />

              <Card className="relative bg-slate-900/90 border border-slate-800 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden text-slate-100">
                {/* Top decorative gradient bar */}
                <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-400" />

                <CardHeader className="p-6 sm:p-7 pb-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-xl font-extrabold tracking-tight text-white flex items-center gap-2">
                        Unified Sign In
                      </CardTitle>
                      <CardDescription className="text-xs text-slate-400 mt-1">
                        Sign in with your assigned email credentials
                      </CardDescription>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <Lock className="w-4 h-4" />
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="p-6 sm:p-7 pt-2 space-y-5">
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    {errorMessage && (
                      <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-start gap-2.5 animate-in fade-in slide-in-from-top-1">
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                        <span className="leading-relaxed">{errorMessage}</span>
                      </div>
                    )}

                    {/* Email Input */}
                    <div className="space-y-1.5">
                      <Label htmlFor="email" className="text-xs font-semibold text-slate-300">
                        Official Email Address
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="name@university.edu or cc@placeflow.in"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="pl-9.5 h-10 text-xs bg-slate-950/60 border-slate-700/80 text-white placeholder:text-slate-500 focus-visible:ring-indigo-500 focus-visible:border-indigo-500 rounded-xl transition-all"
                          required
                        />
                      </div>
                    </div>

                    {/* Password Input */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-xs font-semibold text-slate-300">
                          Password
                        </Label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotEmail(email);
                            setForgotFeedback(null);
                            setIsForgotModalOpen(true);
                          }}
                          className="text-[11px] text-indigo-400 hover:text-indigo-300 hover:underline font-medium transition-colors cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-500" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="••••••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="pl-9.5 pr-10 h-10 text-xs bg-slate-950/60 border-slate-700/80 text-white placeholder:text-slate-500 focus-visible:ring-indigo-500 focus-visible:border-indigo-500 rounded-xl transition-all"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-300 focus:outline-none transition-colors cursor-pointer"
                          title={showPassword ? "Hide password" : "Show password"}
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Bot Mitigation / CAPTCHA Challenge */}
                    {requiresCaptcha && captchaChallenge && (
                      <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                        <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                          <span>{captchaChallenge.question}</span>
                        </div>
                        <Input
                          placeholder="Enter the correct answer"
                          value={captchaAnswer}
                          onChange={(e) => setCaptchaAnswer(e.target.value)}
                          className="h-9 text-xs bg-slate-950 border-amber-500/40 text-white placeholder:text-slate-600 rounded-lg"
                          required
                        />
                      </div>
                    )}

                    {/* Submit Button */}
                    <Button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-10 text-xs font-bold bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:via-indigo-400 hover:to-purple-500 text-white rounded-xl shadow-lg shadow-indigo-600/25 transition-all duration-200 transform active:scale-[0.98] cursor-pointer"
                    >
                      {isLoading ? (
                        <div className="flex items-center gap-2">
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Authenticating securely...</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2">
                          <span>Sign In to Portal</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </Button>

                    {/* Google / Gmail Sign In for Campus Admins */}
                    <div className="relative my-4 pt-1">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-slate-800" />
                      </div>
                      <div className="relative flex justify-center text-[10px] uppercase">
                        <span className="bg-slate-900 px-3 text-slate-500 font-semibold tracking-wider">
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
                      className="w-full h-10 text-xs font-semibold gap-2.5 bg-slate-950/40 border-slate-800 hover:bg-slate-800/80 hover:text-white text-slate-300 rounded-xl transition-all shadow-xs cursor-pointer"
                    >
                      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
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
                      <span>Sign In with Google / Gmail (Campus Admin)</span>
                    </Button>
                  </form>

                  {/* Security Footer Note */}
                  <div className="pt-2 border-t border-slate-800/80 text-center">
                    <p className="text-[10px] text-slate-500 flex items-center justify-center gap-1.5">
                      <Shield className="w-3 h-3 text-slate-500" />
                      Protected by PlaceFlow Shield & JWT Access Control
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

        </div>

        {/* 2FA / MFA Challenge Modal */}
        {requires2FA && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
            <Card className="w-full max-w-sm shadow-2xl border-indigo-500/40 bg-slate-900 text-slate-100 rounded-2xl overflow-hidden">
              <CardHeader className="bg-indigo-500/10 border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <ShieldCheck className="w-5 h-5" />
                    <CardTitle className="text-base text-white">Two-Factor Authentication</CardTitle>
                  </div>
                  <button
                    onClick={() => setRequires2FA(false)}
                    className="p-1 rounded-md text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <CardDescription className="text-xs text-slate-400">
                  {useBackupCode
                    ? "Enter one of your 10-character emergency backup recovery codes."
                    : "Enter the 6-digit verification code from your authenticator app."}
                </CardDescription>
              </CardHeader>

              <form onSubmit={handle2FASubmit}>
                <CardContent className="p-6 space-y-4">
                  {twoFactorError && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" /> {twoFactorError}
                    </div>
                  )}

                  {!useBackupCode ? (
                    <div className="space-y-1.5">
                      <Label htmlFor="totpCode" className="text-xs font-semibold text-slate-300">
                        6-Digit Authenticator Code
                      </Label>
                      <Input
                        id="totpCode"
                        maxLength={6}
                        placeholder="123456"
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, ""))}
                        className="text-center font-mono text-xl tracking-widest h-11 bg-slate-950 border-slate-700 text-white"
                        autoFocus
                        required
                      />
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <Label htmlFor="backupCode" className="text-xs font-semibold text-slate-300">
                        Emergency Backup Code
                      </Label>
                      <Input
                        id="backupCode"
                        placeholder="e.g. a1b2-c3d4"
                        value={backupCode}
                        onChange={(e) => setBackupCode(e.target.value)}
                        className="text-center font-mono text-sm h-10 bg-slate-950 border-slate-700 text-white"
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
                      className="text-indigo-400 hover:underline font-medium text-[11px]"
                    >
                      {useBackupCode ? "Use Authenticator App instead" : "Lost device? Use emergency backup code"}
                    </button>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setRequires2FA(false)}
                      disabled={is2FASubmitting}
                      className="text-xs border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={is2FASubmitting || (!twoFactorCode && !backupCode)}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
            <Card className="w-full max-w-sm shadow-2xl border-indigo-500/40 bg-slate-900 text-slate-100 rounded-2xl overflow-hidden">
              <CardHeader className="bg-indigo-500/10 border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <KeyRound className="w-5 h-5" />
                    <CardTitle className="text-base text-white">Reset Password</CardTitle>
                  </div>
                  <button
                    onClick={() => setIsForgotModalOpen(false)}
                    className="p-1 rounded-md text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <CardDescription className="text-xs text-slate-400">
                  We will send a single-use password reset link to your registered email.
                </CardDescription>
              </CardHeader>

              <form onSubmit={handleForgotPasswordSubmit}>
                <CardContent className="p-6 space-y-4">
                  {forgotFeedback && (
                    <div
                      className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
                        forgotFeedback.success
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : "bg-rose-500/10 text-rose-300 border border-rose-500/30"
                      }`}
                    >
                      {forgotFeedback.success ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                      )}
                      <span>{forgotFeedback.message}</span>
                    </div>
                  )}

                  {!forgotFeedback?.success && (
                    <div className="space-y-1.5">
                      <Label htmlFor="forgotEmailInput" className="text-xs text-slate-300">Your Account Email</Label>
                      <Input
                        id="forgotEmailInput"
                        type="email"
                        placeholder="you@university.edu"
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="h-9 text-xs bg-slate-950 border-slate-700 text-white placeholder:text-slate-500"
                        required
                        autoFocus
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setIsForgotModalOpen(false)}
                      className="text-xs border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      Close
                    </Button>
                    {!forgotFeedback?.success && (
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isForgotLoading || !forgotEmail.trim()}
                        className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white"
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in">
            <Card className="w-full max-w-sm shadow-2xl border-indigo-500/40 bg-slate-900 text-slate-100 rounded-2xl overflow-hidden">
              <CardHeader className="bg-indigo-500/10 border-b border-slate-800 pb-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-indigo-400">
                    <ShieldCheck className="w-5 h-5" />
                    <CardTitle className="text-base text-white">Google Activation</CardTitle>
                  </div>
                  <button
                    onClick={() => {
                      setIsGoogleModalOpen(false);
                      setGoogleError(null);
                    }}
                    className="p-1 rounded-md text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <CardDescription className="text-xs text-slate-400">
                  Verify your pre-authorized Gmail address to activate your Campus Admin portal.
                </CardDescription>
              </CardHeader>

              <CardContent className="p-6 space-y-4">
                {googleError && (
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{googleError}</span>
                  </div>
                )}

                {googleSuccessMessage && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                    <span>{googleSuccessMessage}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="googleEmail" className="text-xs font-semibold text-slate-300">
                    Authorized Gmail Address
                  </Label>
                  <Input
                    id="googleEmail"
                    type="email"
                    placeholder="admin.placement@gmail.com"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    className="h-9 text-xs bg-slate-950 border-slate-700 text-white placeholder:text-slate-500"
                    autoFocus
                  />
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Must match the exact official email entered by the Super Administrator when creating your Campus Admin account.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsGoogleModalOpen(false);
                      setGoogleError(null);
                    }}
                    className="text-xs border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleGoogleSignIn}
                    disabled={isGoogleLoading || !googleEmail.trim()}
                    className="text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white gap-2 shadow-sm"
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
