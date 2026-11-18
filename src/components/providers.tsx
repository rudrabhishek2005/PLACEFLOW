"use client";

import { SessionProvider } from "next-auth/react";
import { AppStateProvider } from "@/lib/store-context";
import { LiveNotificationToaster } from "@/components/live-notification-toaster";
import { ToastProvider } from "@/components/ui/toast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AppStateProvider>
        <ToastProvider>
          {children}
          <LiveNotificationToaster />
        </ToastProvider>
      </AppStateProvider>
    </SessionProvider>
  );
}
