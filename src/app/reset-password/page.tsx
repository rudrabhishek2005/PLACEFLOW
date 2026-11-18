"use client";

import React, { useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Lock,
  KeyRound,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowRight,
  Loader2,
} from "lucide-react";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Strict 12-char password criteria
  const hasMinLength = newPassword.length >= 12;
  const hasUppercase = /[A-Z]/.test(newPassword);
  const hasLowercase = /[a-z]/.test(newPassword);
  const hasNumber = /[0-9]/.test(newPassword);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>_~-]/.test(newPassword);
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;

  const isFormValid =
    token.length > 0 &&
    email.length > 0 &&
    hasMinLength &&
    hasUppercase &&
    hasLowercase &&
    hasNumber &&
    hasSpecial &&
    passwordsMatch;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || isLoading) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token,
          email,
          newPassword,
          confirmPassword,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to reset password. The link may have expired.");
      }

      setSuccess(true);
      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred while resetting your password.");
    } finally {
      setIsLoading(false);
    }
  };

  // If token or email is missing from URL
  if (!token || !email) {
    return (
      <Card className="shadow-xl border border-border/80 rounded-3xl bg-card overflow-hidden">
        <CardHeader className="bg-rose-500/5 border-b border-border/60 p-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-foreground">Invalid Reset Link</CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                This password recovery link is either expired or missing security credentials.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Password reset links are time-limited (15 minutes) and single-use. Please return to the login page to request a fresh reset email.
          </p>
          <div className="pt-2">
            <Link href="/login" className="block">
              <Button className="w-full h-11 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground">
                Back to Sign In
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-xl border border-border/80 rounded-3xl bg-card overflow-hidden">
      <CardHeader className="bg-primary/5 border-b border-border/60 p-6">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0 shadow-xs">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <CardTitle className="text-lg font-bold text-foreground">Set New Password</CardTitle>
            <CardDescription className="text-xs text-muted-foreground mt-0.5">
              Account: <span className="font-semibold text-foreground">{email}</span>
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-6 sm:p-7 space-y-5">
        {errorMessage && (
          <div className="flex items-start gap-3 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {success ? (
          <div className="space-y-4 py-3 text-center animate-in fade-in">
            <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">Password Reset Successfully!</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                All existing active sessions have been secured. Redirecting you to sign in...
              </p>
            </div>
            <Link href="/login" className="inline-block pt-2">
              <Button size="sm" className="h-10 px-4 rounded-xl text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground gap-1.5">
                Sign In Now <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4.5">
            {/* New Password */}
            <div className="space-y-2">
              <Label htmlFor="newPasswordInput" className="text-xs font-bold text-foreground">
                New Password
              </Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3.5 top-3.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="newPasswordInput"
                  type={showNew ? "text" : "password"}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 12 characters"
                  className="pl-10 pr-11 h-12 text-sm rounded-xl border-border/80 bg-card focus-visible:border-primary"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showNew ? "Hide password" : "Show password"}
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-2">
              <Label htmlFor="confirmPasswordInput" className="text-xs font-bold text-foreground">
                Confirm New Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-muted-foreground" />
                <Input
                  id="confirmPasswordInput"
                  type={showConfirm ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="pl-10 pr-11 h-12 text-sm rounded-xl border-border/80 bg-card focus-visible:border-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3.5 top-3.5 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showConfirm ? "Hide password" : "Show password"}
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Security Criteria Checklist */}
            <div className="p-4 bg-muted/40 rounded-2xl border border-border/60 space-y-2.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Password Security Checklist
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <div className="flex items-center gap-2">
                  {hasMinLength ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={hasMinLength ? "text-foreground font-semibold" : "text-muted-foreground"}>
                    12+ characters
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hasUppercase ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={hasUppercase ? "text-foreground font-semibold" : "text-muted-foreground"}>
                    Uppercase letter (A-Z)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hasLowercase ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={hasLowercase ? "text-foreground font-semibold" : "text-muted-foreground"}>
                    Lowercase letter (a-z)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hasNumber ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={hasNumber ? "text-foreground font-semibold" : "text-muted-foreground"}>
                    Number (0-9)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {hasSpecial ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={hasSpecial ? "text-foreground font-semibold" : "text-muted-foreground"}>
                    Special character
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {passwordsMatch ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-muted-foreground/50 shrink-0" />
                  )}
                  <span className={passwordsMatch ? "text-foreground font-semibold" : "text-muted-foreground"}>
                    Passwords match
                  </span>
                </div>
              </div>
            </div>

            <Button
              type="submit"
              disabled={!isFormValid || isLoading}
              className="w-full h-12 text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl shadow-md shadow-primary/20 transition-all hover:scale-[1.01]"
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating Password...</span>
                </div>
              ) : (
                <div className="flex items-center justify-center gap-1.5">
                  <span>Save New Password</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              )}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen flex flex-col justify-between p-6 sm:p-10 bg-background text-foreground antialiased selection:bg-primary/20 selection:text-primary">
      <header className="max-w-md w-full mx-auto flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shadow-xs">
            <img src="/logo.png?v=2" alt="PlaceFlow Logo" className="w-5 h-5 rounded-lg object-contain" />
          </div>
          <span className="font-extrabold text-lg text-foreground tracking-tight">PlaceFlow</span>
        </Link>
        <Link href="/login" className="text-xs font-semibold text-muted-foreground hover:text-foreground">
          Sign In
        </Link>
      </header>

      <main className="my-auto py-8 w-full max-w-md mx-auto space-y-6">
        <Suspense
          fallback={
            <Card className="shadow-xl border border-border/80 rounded-3xl p-10 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </Card>
          }
        >
          <ResetPasswordForm />
        </Suspense>

        <div className="text-center">
          <Link href="/login" className="text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors">
            ← Return to Sign In
          </Link>
        </div>
      </main>

      <footer className="text-xs text-muted-foreground text-center pt-4 border-t border-border/40 max-w-md w-full mx-auto">
        © 2026 PlaceFlow Inc. • Secured Account Recovery
      </footer>
    </div>
  );
}
