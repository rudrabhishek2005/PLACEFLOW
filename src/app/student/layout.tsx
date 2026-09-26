import { ReactNode } from "react";
import { StudentNav } from "@/components/student-nav";
import { StudentAuthGuard } from "@/components/student-auth-guard";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      <StudentNav />
      <main className="flex-1 max-w-7xl w-full mx-auto p-3.5 sm:p-6 pb-24 md:pb-6 space-y-6">
        <StudentAuthGuard>
          {children}
        </StudentAuthGuard>
      </main>
    </div>
  );
}
