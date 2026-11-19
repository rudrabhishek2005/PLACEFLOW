"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { Briefcase, Building2, LayoutDashboard, Users, LogOut, Menu, X, ChevronRight } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { logout } = useAppState();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    { href: "/superadmin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/superadmin/tenants", label: "Colleges (Tenants)", icon: Building2 },
    { href: "/superadmin/users", label: "User Accounts", icon: Users },
  ];

  return (
    <div className="flex h-screen bg-muted/40 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 border-r bg-background flex-col shrink-0">
        <div className="p-6">
          <Link href="/superadmin" className="flex items-center gap-2 font-bold text-xl">
            <img src="/logo.png?v=2" alt="PlaceFlow Logo" className="w-8 h-8 rounded-lg object-cover shadow-sm" />
            PlaceFlow
          </Link>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mt-1">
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

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden animate-in fade-in-50 duration-200">
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)} />
          <div className="fixed left-0 top-0 bottom-0 w-[80vw] max-w-xs bg-card border-r border-border shadow-2xl p-5 flex flex-col justify-between z-50 animate-in slide-in-from-left duration-300">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <Link href="/superadmin" className="flex items-center gap-2 font-bold text-lg">
                  <img src="/logo.png?v=2" alt="PlaceFlow Logo" className="w-7 h-7 rounded-lg object-cover" />
                  PlaceFlow
                </Link>
                <button onClick={() => setIsMobileMenuOpen(false)} className="p-1.5 rounded-full hover:bg-muted">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold ${
                        isActive ? "bg-primary text-primary-foreground font-bold" : "text-muted-foreground hover:bg-muted"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </Link>
                  );
                })}
              </div>
            </div>
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                logout();
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-red-500/30 text-red-600 bg-red-500/5 text-xs font-bold"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 sm:h-16 border-b bg-background flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl bg-muted/60 text-foreground"
              aria-label="Open SuperAdmin Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-base sm:text-lg truncate">Super Admin Console</h1>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle />
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shadow-2xs">
                SA
              </div>
              <span className="text-xs font-semibold hidden sm:inline">Platform Owner</span>
            </div>

            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors ml-1"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-3.5 sm:p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
