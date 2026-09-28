import { ReactNode } from "react";
import { StudentNav } from "@/components/student-nav";
import { StudentAuthGuard } from "@/components/student-auth-guard";

export default function StudentLayout({ children }: { children: ReactNode }) {
  return (
    <StudentNav>
      <StudentAuthGuard>
        {children}
      </StudentAuthGuard>
    </StudentNav>
  );
}
