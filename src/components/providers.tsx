"use client";

import { SessionProvider } from "next-auth/react";
import { AppStateProvider } from "@/lib/store-context";
import { LiveNotificationToaster } from "@/components/live-notification-toaster";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AppStateProvider>
        {children}
        <LiveNotificationToaster />
      </AppStateProvider>
    </SessionProvider>
  );
}
