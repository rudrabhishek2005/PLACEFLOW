"use client";

import { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { Briefcase, Building2, LayoutDashboard, Users, LogOut } from "lucide-react";

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { logout } = useAppState();

  const navItems = [
    { href: "/superadmin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/superadmin/tenants", label: "Colleges (Tenants)", icon: Building2 },
    { href: "/superadmin/users", label: "User Accounts", icon: Users },
  ];

  return (
    <div className="flex h-screen bg-muted/40">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-background flex flex-col">
        <div className="p-6">
          <Link href="/superadmin" className="flex items-center gap-2 font-bold text-xl">
            <img src="/logo.png?v=2" alt="PlaceFlow Logo" className="w-8 h-8 rounded-lg object-cover shadow-sm" />
            PlaceFlow
          </Link>
          <p className="text-xs text-muted-foreground mt-1 font-semibold uppercase tracking-wider text-purple-600">
            Super Administrator
          </p>
        </div>
        <nav className="flex-1 px-4 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-secondary text-foreground font-bold shadow-2xs"
                    : "hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-16 border-b bg-background flex items-center justify-between px-6">
          <h1 className="font-semibold text-lg">Super Admin Console</h1>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-purple-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                SA
              </div>
              <span className="text-xs font-semibold hidden sm:inline">Platform Owner</span>
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors ml-2"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
