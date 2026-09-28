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
  Menu,
  X,
  LogOut,
  ChevronRight,
  HelpCircle,
} from "lucide-react";

import { TenantLogo } from "@/components/tenant-logo";

export function AdminNav() {
  const pathname = usePathname();
  const { currentUser, tenants, setCurrentTenantId, activeTenant, notifications, markNotificationAsRead, markAllNotificationsAsRead, logout } = useAppState();
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const unreadNotifs = notifications.filter((n) => !n.isRead);

  const navItems = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/drives", label: "Drives", icon: Briefcase },
    { href: "/admin/companies", label: "Companies", icon: Building2 },
    { href: "/admin/students", label: "Students", icon: Users },
    { href: "/admin/enquiries", label: "Enquiries", icon: HelpCircle },
    { href: "/admin/notices", label: "Notices", icon: Bell },
    { href: "/admin/calendar", label: "Calendar", icon: Calendar },
    { href: "/admin/attendance", label: "Attendance & QR", icon: QrCode },
    { href: "/admin/policies", label: "Policies", icon: ShieldCheck },
    { href: "/admin/surveys", label: "Surveys", icon: ClipboardCheck },
    { href: "/admin/cgpa-requests", label: "CGPA", icon: GraduationCap },
    { href: "/admin/analytics", label: "NAAC", icon: BarChart3 },
    { href: "/admin/settings", label: "Settings", icon: Settings },
  ];

  // Core 4 items for mobile bottom bar
  const bottomBarItems = [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/drives", label: "Drives", icon: Briefcase },
    { href: "/admin/students", label: "Students", icon: Users },
    { href: "/admin/attendance", label: "QR Pass", icon: QrCode },
  ];

  return (
    <>
      {/* Super Admin Campus Switcher Top Banner */}
      {currentUser?.role === "SUPER_ADMIN" && (
        <div className="bg-purple-950/90 text-purple-200 border-b border-purple-800/60 px-3 sm:px-6 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 backdrop-blur-md shadow-sm z-50">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold uppercase tracking-wider text-[10px] bg-purple-500/25 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-md shadow-xs">
              👑 Super Admin Mode
            </span>
            <span className="text-purple-300 font-medium">Campus Workspace:</span>
            <select
              value={activeTenant.id}
              onChange={(e) => setCurrentTenantId(e.target.value)}
              className="bg-purple-900/95 text-white font-bold border border-purple-600 rounded-lg px-2.5 py-1 text-xs shadow-inner cursor-pointer"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id} className="bg-purple-950 text-white">
                  {t.name} ({t.subdomain}.placeflow.in)
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/student"
              className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 transition-colors"
            >
              <GraduationCap className="w-3.5 h-3.5" /> Preview Student View →
            </Link>
            <Link
              href="/superadmin/tenants"
              className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-3 py-1 rounded-lg shadow-xs transition-all text-xs"
            >
              Super Admin Console
            </Link>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 shadow-2xs">
        <div className="flex h-14 sm:h-16 items-center justify-between px-3 sm:px-6 gap-2 sm:gap-3">
          {/* Left: College Brand & Desktop Scrollable Navigation */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
            <Link href="/admin" className="flex items-center gap-2 group shrink-0 transition-transform duration-200 hover:opacity-90">
              <TenantLogo
                name={activeTenant.name}
                logoUrl={activeTenant.logoUrl}
                primaryColor={activeTenant.primaryColor}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-xs sm:text-sm leading-tight tracking-tight truncate max-w-[130px] sm:max-w-[180px] xl:max-w-[240px]">
                    {activeTenant.name}
                  </span>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 sm:px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                    Officer
                  </span>
                </div>
                <span className="text-[10px] sm:text-[11px] text-muted-foreground font-mono truncate block">
                  {activeTenant.subdomain}.placeflow.in
                </span>
              </div>
            </Link>

            {/* Desktop Navigation Bar */}
            <nav
              tabIndex={0}
              className="hidden md:flex items-center gap-1 pl-3 border-l border-border/70 overflow-x-auto flex-1 min-w-0 py-1.5 focus:outline-none select-none scrollbar-thin"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 shrink-0 whitespace-nowrap ${
                      isActive
                        ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Quick actions, notifications, student view & Mobile menu button */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <Link
              href="/admin/drives?action=new"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm shadow-primary/25 transition-all duration-200 hover:scale-[1.02]"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Post Drive
            </Link>

            <Link
              href="/student"
              className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Preview as Student"
            >
              <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />
              <span>Student View</span>
            </Link>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-red-500 text-white font-bold text-[9px] shadow-sm animate-pulse">
                    {unreadNotifs.length > 9 ? "9+" : unreadNotifs.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-card/95 backdrop-blur-xl border border-border shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                        Officer Alerts
                      </span>
                      {unreadNotifs.length > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                          {unreadNotifs.length} new
                        </span>
                      )}
                    </div>
                    {unreadNotifs.length > 0 && (
                      <button
                        onClick={markAllNotificationsAsRead}
                        className="text-[11px] text-primary hover:underline flex items-center gap-1 font-semibold"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Mark all read
                      </button>
                    )}
                  </div>

                  <div className="py-2 space-y-2 max-h-80 overflow-y-auto divide-y divide-border/40">
                    {notifications.length === 0 ? (
                      <div className="text-center py-6 text-muted-foreground">
                        <Bell className="w-6 h-6 mx-auto mb-2 opacity-30" />
                        <p className="text-xs">No notifications yet.</p>
                      </div>
                    ) : (
                      notifications.slice(0, 8).map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            if (!n.isRead) markNotificationAsRead(n.id);
                            if (n.link) {
                              setShowNotifications(false);
                              window.location.href = n.link;
                            }
                          }}
                          className={`pt-2.5 pb-2 px-2 rounded-xl text-xs space-y-1 transition-all cursor-pointer ${
                            n.isRead
                              ? "opacity-75 hover:opacity-100 hover:bg-muted/40"
                              : "bg-primary/5 border border-primary/20 hover:bg-primary/10"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-bold text-foreground leading-snug">{n.title}</span>
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1" />
                            )}
                          </div>
                          <div className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                            {n.message}
                          </div>
                          {n.link && (
                            <div className="text-[10px] text-primary font-semibold flex items-center gap-1 pt-0.5">
                              <span>Action required →</span>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Avatar & Sign Out */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-border">
              <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                PO
              </div>
              <button
                onClick={logout}
                title="Sign Out"
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors ml-1"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile Hamburger Drawer Trigger */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-xl bg-muted/60 text-foreground hover:bg-muted transition-colors"
              aria-label="Open Navigation Menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden animate-in fade-in-50 duration-200">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="fixed right-0 top-0 bottom-0 w-[84vw] max-w-sm bg-card border-l border-border shadow-2xl p-5 flex flex-col justify-between z-50 overflow-y-auto animate-in slide-in-from-right duration-300">
            <div className="space-y-5">
              {/* Header inside drawer */}
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
                    PO
                  </div>
                  <div>
                    <div className="font-bold text-sm text-foreground leading-tight">Placement Officer</div>
                    <div className="text-[11px] text-muted-foreground">{activeTenant.name}</div>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Quick Post Drive Button */}
              <Link
                href="/admin/drives?action=new"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-bold text-xs shadow-md shadow-primary/25"
              >
                <PlusCircle className="w-4 h-4" /> Create New Drive
              </Link>

              {/* Navigation Links */}
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 py-1">
                  Officer Modules
                </div>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                        isActive
                          ? "bg-primary text-primary-foreground font-bold shadow-sm shadow-primary/25"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/80"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.label}</span>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 opacity-60" />
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Drawer Footer / Student Switch & Logout */}
            <div className="pt-4 border-t border-border mt-6 space-y-2.5">
              <Link
                href="/student"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/5 text-xs font-semibold"
              >
                <GraduationCap className="w-4 h-4" /> Switch to Student Portal
              </Link>

              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 bg-red-500/5 hover:bg-red-500/10 text-xs font-bold transition-colors"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Mobile Bottom Navigation Bar (md:hidden) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur-lg border-t border-border/80 px-2 py-1.5 flex items-center justify-around shadow-2xl supports-[backdrop-filter]:bg-background/80">
        {bottomBarItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[58px] transition-all ${
                isActive
                  ? "text-primary font-bold scale-105"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <div className={`p-1 rounded-lg ${isActive ? "bg-primary/10" : ""}`}>
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </Link>
          );
        })}

        {/* Menu toggle button */}
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[58px] text-muted-foreground hover:text-foreground transition-all"
        >
          <div className="p-1 rounded-lg">
            <Menu className="w-4 h-4" />
          </div>
          <span className="text-[10px] mt-0.5">More</span>
        </button>
      </nav>
    </>
  );
}
