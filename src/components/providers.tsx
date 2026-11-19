"use client";

import { SessionProvider } from "next-auth/react";
import { AppStateProvider } from "@/lib/store-context";
import { LiveNotificationToaster } from "@/components/live-notification-toaster";
import { ToastProvider } from "@/components/ui/toast";
import { ThemeProvider } from "@/components/theme-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider defaultTheme="dark">
        <AppStateProvider>
          <ToastProvider>
            {children}
            <LiveNotificationToaster />
          </ToastProvider>
        </AppStateProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
