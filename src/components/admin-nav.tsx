"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  BarChart3,
  Settings,
  Bell,
  CheckCircle2,
  ExternalLink,
  PlusCircle,
  GraduationCap,
  Building2,
  Calendar,
  ShieldCheck,
  ClipboardCheck,
  QrCode,
} from "lucide-react";

export function AdminNav() {
  const pathname = usePathname();
  const { activeTenant, notifications, markAllNotificationsAsRead } = useAppState();
  const [showNotifications, setShowNotifications] = useState(false);

  const unreadNotifs = notifications.filter((n) => !n.isRead);

  const navItems = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/drives", label: "Drives", icon: Briefcase },
    { href: "/admin/companies", label: "Companies", icon: Building2 },
    { href: "/admin/students", label: "Students", icon: Users },
    { href: "/admin/notices", label: "Notices", icon: Bell },
    { href: "/admin/calendar", label: "Calendar", icon: Calendar },
    { href: "/admin/attendance", label: "Attendance & QR", icon: QrCode },
    { href: "/admin/policies", label: "Policies", icon: ShieldCheck },
    { href: "/admin/surveys", label: "Surveys", icon: ClipboardCheck },
    { href: "/admin/cgpa-requests", label: "CGPA", icon: GraduationCap },
    { href: "/admin/analytics", label: "NAAC", icon: BarChart3 },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/60 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="flex h-16 items-center justify-between px-6">
        {/* Left: College Brand */}
        <div className="flex items-center gap-6">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="relative">
              {activeTenant.logoUrl ? (
                <div className="w-9 h-9 rounded-xl overflow-hidden bg-background border border-border/80 shadow-xs flex items-center justify-center transition-transform group-hover:scale-105">
                  <img
                    src={activeTenant.logoUrl}
                    alt={activeTenant.name}
                    className="w-full h-full object-contain p-0.5"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/logo.png?v=2";
                    }}
                  />
                </div>
              ) : (
                <img
                  src="/logo.png?v=2"
                  alt="PlaceFlow Logo"
                  className="w-9 h-9 rounded-xl object-cover shadow-xs transition-transform group-hover:scale-105"
                />
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base leading-tight tracking-tight line-clamp-1 max-w-[260px]">
                  {activeTenant.name}
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 shrink-0">
                  Officer
                </span>
              </div>
              <span className="text-xs text-muted-foreground font-mono">
                {activeTenant.subdomain}.placeflow.in
              </span>
            </div>
          </Link>

          {/* Navigation Links */}
          <nav className="hidden lg:flex items-center gap-0.5 pl-3 border-l border-border overflow-x-auto max-w-4xl scrollbar-none">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? "bg-secondary text-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Quick actions, notifications, student view */}
        <div className="flex items-center gap-3">
          <Link
            href="/admin/drives?action=new"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold shadow-sm hover:opacity-90 transition-opacity"
          >
            <PlusCircle className="w-3.5 h-3.5" /> Post Drive
          </Link>

          <Link
            href="/student"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            title="Preview as Student"
          >
            <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
            <span className="hidden sm:inline">Student View</span>
          </Link>

          {/* Notifications Dropdown */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifs.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-background" />
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-background/95 backdrop-blur-md border border-border shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Notifications
                  </span>
                  <button
                    onClick={markAllNotificationsAsRead}
                    className="text-[11px] text-primary hover:underline flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Mark read
                  </button>
                </div>
                <div className="py-2 space-y-2 max-h-64 overflow-y-auto">
                  {notifications.slice(0, 4).map((n) => (
                    <div
                      key={n.id}
                      className={`p-2.5 rounded-xl text-xs space-y-1 transition-colors ${
                        n.isRead ? "bg-muted/40 text-muted-foreground" : "bg-primary/5 border border-primary/20 text-foreground"
                      }`}
                    >
                      <div className="font-semibold">{n.title}</div>
                      <div className="text-[11px] text-muted-foreground leading-relaxed">{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Admin Avatar & Logout */}
          <div className="flex items-center gap-2 pl-2 border-l border-border">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
              PO
            </div>
            <button
              onClick={useAppState().logout}
              title="Sign Out"
              className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors ml-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
