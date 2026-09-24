import { ReactNode } from "react";
import { StudentNav } from "@/components/student-nav";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-muted/20">
      <StudentNav />
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {children}
      </main>
    </div>
  );
}
