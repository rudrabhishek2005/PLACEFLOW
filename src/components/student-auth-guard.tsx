"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { ShieldAlert, Loader2 } from "lucide-react";

export function StudentAuthGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, isLoading } = useAppState();

  useEffect(() => {
    if (isLoading) return;

    if (currentUser?.role === "STUDENT" && currentUser.mustChangePassword) {
      if (pathname !== "/student/reset-password") {
        router.replace("/student/reset-password");
      }
    } else if (currentUser?.role === "STUDENT" && !currentUser.mustChangePassword) {
      if (pathname === "/student/reset-password") {
        router.replace("/student");
      }
    }
  }, [currentUser, isLoading, pathname, router]);

  // If student must change password and is NOT on the reset password page, block access completely
  if (currentUser?.role === "STUDENT" && currentUser.mustChangePassword && pathname !== "/student/reset-password") {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center border border-amber-500/20 shadow-lg">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2 max-w-md">
          <h2 className="text-xl font-bold tracking-tight">Security Action Required</h2>
          <p className="text-sm text-muted-foreground">
            You must change your temporary password before accessing PlaceFlow portal features.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-primary pt-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Redirecting to password reset...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
