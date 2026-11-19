"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Settings,
  Bell,
  CheckCircle2,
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
  ChevronLeft,
  HelpCircle,
  PanelLeftClose,
  PanelLeftOpen,
  MessageSquare,
  Sparkles,
  TrendingUp,
  History,
  Globe,
  LayoutGrid,
  FileText,
  FileCheck,
} from "lucide-react";
import { TenantLogo } from "@/components/tenant-logo";
import { ThemeToggle } from "@/components/theme-toggle";

interface AdminNavProps {
  children?: React.ReactNode;
}

export function AdminNav({ children }: AdminNavProps) {
  const pathname = usePathname();
  const {
    currentUser,
    tenants,
    setCurrentTenantId,
    activeTenant,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    logout,
  } = useAppState();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showAppLauncher, setShowAppLauncher] = useState(false);

  // Read collapsed preference from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("placeflow_admin_sidebar_collapsed");
      if (saved !== null) {
        setIsCollapsed(saved === "true");
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("placeflow_admin_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const unreadNotifs = notifications.filter((n) => !n.isRead);

  // Haveloc Top Header Pills
  const havelocTopTabs = [
    { href: "/admin", label: "Home", exact: true },
    { href: "/admin/companies", label: "Companies" },
    {
      href: "/admin/drives",
      label: "Jobs",
      matchPrefixes: [
        "/admin/drives",
        "/admin/job-inf-jnf",
        "/admin/job-stats",
        "/admin/job-activity",
        "/admin/jobs-haveloc",
      ],
    },
    { href: "/admin/students", label: "Students" },
    { href: "/admin/chat", label: "Chat" },
    { href: "/admin/skills-matrix", label: "Skills" },
    { href: "/admin/calendar", label: "Calendar" },
    { href: "/admin/notices", label: "Notice" },
    { href: "/admin/configs", label: "Configs" },
  ];

  // App Launcher Grid Modules
  const appLauncherModules = [
    { href: "/admin/drives", label: "Jobs", desc: "Live Campus Drives", icon: Briefcase, color: "text-primary bg-primary/10" },
    { href: "/admin/companies", label: "Companies", desc: "Recruiter Directory", icon: Building2, color: "text-primary bg-primary/10" },
    { href: "/admin/students", label: "Students", desc: "Talent Roster", icon: Users, color: "text-primary bg-primary/10" },
    { href: "/admin/chat", label: "Chat", desc: "Direct Messaging", icon: MessageSquare, color: "text-primary bg-primary/10" },
    { href: "/admin/skills-matrix", label: "Skills Matrix", desc: "Institutional Rankings", icon: Sparkles, color: "text-primary bg-primary/10" },
    { href: "/admin/job-inf-jnf", label: "INF & JNF", desc: "Recruiter Intake", icon: FileCheck, color: "text-primary bg-primary/10" },
    { href: "/admin/job-stats", label: "Job Stats", desc: "Cohort Distributions", icon: TrendingUp, color: "text-primary bg-primary/10" },
    { href: "/admin/job-activity", label: "Job Activity", desc: "Hiring Audit Trail", icon: History, color: "text-primary bg-primary/10" },
    { href: "/admin/jobs-haveloc", label: "Partner Network", desc: "Consortium Drives", icon: Globe, color: "text-primary bg-primary/10" },
    { href: "/admin/calendar", label: "Calendar", desc: "Tests & Interviews", icon: Calendar, color: "text-primary bg-primary/10" },
    { href: "/admin/notices", label: "Notice", desc: "Announcements & Circulars", icon: Bell, color: "text-primary bg-primary/10" },
    { href: "/admin/configs", label: "Configs", desc: "Eligibility & Cycles", icon: Settings, color: "text-primary bg-primary/10" },
  ];

  const navCategories = [
    {
      category: "Main",
      items: [
        { href: "/admin", label: "Home", icon: LayoutDashboard },
        { href: "/admin/drives", label: "Jobs", icon: Briefcase },
        { href: "/admin/companies", label: "Companies", icon: Building2 },
        { href: "/admin/students", label: "Students", icon: Users },
        { href: "/admin/chat", label: "Chat", icon: MessageSquare },
        { href: "/admin/skills-matrix", label: "Skills Matrix", icon: Sparkles },
      ],
    },
    {
      category: "Haveloc Hiring Operations",
      items: [
        { href: "/admin/job-inf-jnf", label: "INF & JNF Requests", icon: FileCheck },
        { href: "/admin/job-stats", label: "Job Stats", icon: TrendingUp },
        { href: "/admin/job-activity", label: "Job Activity", icon: History },
        { href: "/admin/jobs-haveloc", label: "Partner Network", icon: Globe },
      ],
    },
    {
      category: "Campus Operations",
      items: [
        { href: "/admin/calendar", label: "Calendar", icon: Calendar },
        { href: "/admin/notices", label: "Notice Board", icon: Bell },
        { href: "/admin/attendance", label: "Attendance & QR", icon: QrCode },
        { href: "/admin/enquiries", label: "Enquiries", icon: HelpCircle },
      ],
    },
    {
      category: "Management & Configs",
      items: [
        { href: "/admin/configs", label: "Configs", icon: Settings },
        { href: "/admin/policies", label: "Policies", icon: ShieldCheck },
        { href: "/admin/surveys", label: "Surveys", icon: ClipboardCheck },
        { href: "/admin/cgpa-requests", label: "CGPA Requests", icon: GraduationCap },
      ],
    },
  ];

  // Flat array of all navigation items
  const allNavItems = navCategories.flatMap((c) => c.items);

  // Bottom navigation items on mobile devices
  const bottomBarItems = [
    { href: "/admin", label: "Home", icon: LayoutDashboard },
    { href: "/admin/drives", label: "Jobs", icon: Briefcase },
    { href: "/admin/students", label: "Students", icon: Users },
    { href: "/admin/chat", label: "Chat", icon: MessageSquare },
  ];

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background">
      {/* ========================================================= */}
      {/* DESKTOP VERTICAL SIDEBAR (HIDDEN ON MOBILE)              */}
      {/* ========================================================= */}
      <aside
        className={`hidden md:flex flex-col border-r border-border/80 bg-card/60 backdrop-blur-md shrink-0 select-none transition-all duration-300 ease-in-out relative z-30 ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Sidebar Header: College Branding & Toggle Button */}
        <div className="h-16 flex items-center justify-between px-3.5 border-b border-border/70">
          <Link
            href="/admin"
            className={`flex items-center gap-2.5 overflow-hidden group transition-all duration-200 ${
              isCollapsed ? "justify-center w-full" : "min-w-0 flex-1"
            }`}
            title={activeTenant.name}
          >
            <TenantLogo
              name={activeTenant.name}
              logoUrl={activeTenant.logoUrl}
              primaryColor={activeTenant.primaryColor}
              size="sm"
            />
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm leading-tight tracking-tight text-foreground truncate block">
                    {activeTenant.name}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-muted-foreground font-mono truncate">
                    {activeTenant.subdomain}
                  </span>
                  <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-primary/10 text-primary border border-primary/20">
                    TPO
                  </span>
                </div>
              </div>
            )}
          </Link>

          {!isCollapsed && (
            <button
              onClick={toggleCollapse}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors shrink-0"
              title="Collapse Sidebar"
              aria-label="Collapse Sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Quick Post Drive CTA in Sidebar */}
        <div className="px-3 pt-3.5 pb-1">
          {isCollapsed ? (
            <Link
              href="/admin/drives?action=new"
              className="w-full flex items-center justify-center p-2.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/20 transition-transform active:scale-95"
              title="Post New Drive"
            >
              <PlusCircle className="w-5 h-5" />
            </Link>
          ) : (
            <Link
              href="/admin/drives?action=new"
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs shadow-sm shadow-primary/20 transition-transform active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Post New Drive</span>
            </Link>
          )}
        </div>

        {/* Vertical Navigation Links */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4 scrollbar-thin">
          {navCategories.map((group, groupIdx) => (
            <div key={groupIdx} className="space-y-1">
              {!isCollapsed && (
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70">
                  {group.category}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 relative ${
                      isActive
                        ? "bg-primary text-primary-foreground font-bold shadow-md shadow-primary/30 ring-1 ring-primary/40"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/80 hover:translate-x-0.5"
                    } ${isCollapsed ? "justify-center px-0 py-3" : ""}`}
                  >
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-primary-foreground rounded-r-full shadow-xs" />
                    )}
                    <Icon className={`shrink-0 transition-transform group-hover:scale-110 ${isCollapsed ? "w-5 h-5" : "w-4 h-4"} ${isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-primary"}`} />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Sidebar Footer: Student Portal Switch, Expand/Collapse & Logout */}
        <div className="p-2.5 border-t border-border/70 space-y-1 bg-card/40">
          <Link
            href="/student"
            className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-primary hover:bg-primary/10 border border-primary/20 transition-colors ${
              isCollapsed ? "justify-center px-0" : ""
            }`}
            title="Preview Student Portal"
          >
            <GraduationCap className="w-4 h-4 shrink-0 text-primary" />
            {!isCollapsed && <span className="truncate">Student Portal</span>}
          </Link>

          <button
            onClick={logout}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors ${
              isCollapsed ? "justify-center px-0" : ""
            }`}
            title="Sign Out"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>

          {isCollapsed && (
            <button
              onClick={toggleCollapse}
              className="w-full flex items-center justify-center py-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted/70 transition-colors"
              title="Expand Sidebar"
              aria-label="Expand Sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
        </div>
      </aside>

      {/* ========================================================= */}
      {/* MAIN CONTAINER: TOP BAR + SCROLLABLE BODY                */}
      {/* ========================================================= */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Super Admin Campus Switcher Top Banner */}
        {currentUser?.role === "SUPER_ADMIN" && (
          <div className="bg-card/95 text-foreground border-b border-primary/20 px-3 sm:px-6 py-1.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 backdrop-blur-md shadow-xs z-20 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-extrabold uppercase tracking-wider text-[10px] bg-primary/15 text-primary border border-primary/30 px-2 py-0.5 rounded-md shadow-xs">
                👑 Super Admin Mode
              </span>
              <span className="text-muted-foreground font-medium">Campus:</span>
              <select
                value={activeTenant.id}
                onChange={(e) => setCurrentTenantId(e.target.value)}
                className="bg-muted text-foreground font-bold border border-border rounded-lg px-2.5 py-0.5 text-xs shadow-inner cursor-pointer"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id} className="bg-card text-foreground">
                    {t.name} ({t.subdomain}.placeflow.in)
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/student"
                className="text-primary hover:underline font-semibold flex items-center gap-1 transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5" /> Preview Student View →
              </Link>
              <Link
                href="/superadmin/tenants"
                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-3 py-0.5 rounded-lg shadow-xs transition-all text-xs"
              >
                Console
              </Link>
            </div>
          </div>
        )}

        {/* Top Header Navigation Bar */}
        <header className="h-14 sm:h-16 border-b border-border/70 bg-background/90 backdrop-blur-md flex items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4 shrink-0 z-20 shadow-2xs">
          {/* Left: Sidebar Toggle Button (Desktop & Mobile) + Campus Badge */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            {/* Desktop Sidebar Toggle Button */}
            <button
              onClick={toggleCollapse}
              className="hidden md:flex items-center justify-center p-2 rounded-xl border border-border/70 bg-card hover:bg-muted text-muted-foreground hover:text-foreground transition-all duration-200 shadow-2xs"
              title={isCollapsed ? "Open Sidebar" : "Close Sidebar"}
              aria-label="Toggle Sidebar"
            >
              {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

            {/* Mobile Hamburger Drawer Trigger */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden p-2 rounded-xl border border-border/70 bg-card text-foreground hover:bg-muted transition-colors"
              aria-label="Open Navigation Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Current Campus Info Header */}
            <div className="flex items-center gap-2 min-w-0">
              <div className="hidden sm:block">
                <TenantLogo
                  name={activeTenant.name}
                  logoUrl={activeTenant.logoUrl}
                  primaryColor={activeTenant.primaryColor}
                  size="sm"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-xs sm:text-sm leading-tight tracking-tight text-foreground truncate max-w-[150px] sm:max-w-[260px]">
                    {activeTenant.name}
                  </span>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                    TPO Admin
                  </span>
                </div>
                <span className="text-[10px] sm:text-[11px] text-muted-foreground font-mono truncate block">
                  {activeTenant.subdomain}.placeflow.in
                </span>
              </div>
            </div>
          </div>

          {/* Center: Haveloc Top Navigation Tabs (Desktop / Tablet) */}
          <nav className="hidden lg:flex items-center gap-1 bg-muted/40 p-1 rounded-full border border-border/60 shadow-2xs">
            {havelocTopTabs.map((tab) => {
              const isActive = tab.exact
                ? pathname === tab.href
                : tab.matchPrefixes
                ? tab.matchPrefixes.some((p) => pathname === p || pathname?.startsWith(p + "/"))
                : pathname === tab.href || pathname?.startsWith(tab.href + "/");

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? "bg-primary text-primary-foreground font-bold shadow-xs"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Quick actions, App Launcher, notifications, student view & Admin Profile */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* 3x3 App Launcher matching Haveloc Top Right */}
            <div className="relative">
              <button
                onClick={() => setShowAppLauncher(!showAppLauncher)}
                className={`p-2 rounded-xl border transition-colors ${
                  showAppLauncher
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border/60 bg-card hover:bg-muted text-muted-foreground hover:text-foreground"
                }`}
                title="Haveloc App Launcher"
                aria-label="App Launcher"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>

              {showAppLauncher && (
                <div className="absolute right-0 mt-2 w-72 sm:w-80 rounded-2xl bg-card border border-border shadow-2xl p-3 z-50 animate-in fade-in zoom-in-95">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border px-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono">
                      PlaceFlow / Haveloc Modules
                    </span>
                    <span className="text-[10px] font-mono font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">
                      12 Modules
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {appLauncherModules.map((mod) => {
                      const Icon = mod.icon;
                      const isCurrent = pathname === mod.href || pathname?.startsWith(mod.href + "/");
                      return (
                        <Link
                          key={mod.href}
                          href={mod.href}
                          onClick={() => setShowAppLauncher(false)}
                          className={`p-2.5 rounded-xl border flex flex-col items-center text-center transition-all group ${
                            isCurrent
                              ? "border-primary bg-primary/5 shadow-2xs"
                              : "border-border/50 hover:border-border hover:bg-muted/40"
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center mb-1.5 ${mod.color} group-hover:scale-105 transition-transform`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="font-bold text-[11px] text-foreground group-hover:text-primary transition-colors truncate w-full">
                            {mod.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/admin/drives?action=new"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shadow-sm shadow-primary/25 transition-all duration-200 hover:scale-[1.02]"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Post Drive
            </Link>

            <Link
              href="/student"
              className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title="Preview as Student"
            >
              <GraduationCap className="w-3.5 h-3.5 text-primary" />
              <span>Student View</span>
            </Link>

            {/* Light / Dark Theme Toggle */}
            <ThemeToggle />

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifs.length > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold text-[9px] shadow-sm animate-pulse">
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
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shadow-xs font-mono">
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
          </div>
        </header>

        {/* Scrollable Content Body */}
        <main className="flex-1 overflow-y-auto p-3.5 sm:p-6 pb-24 md:pb-8 bg-muted/20">
          <div className="max-w-7xl mx-auto w-full space-y-6">
            {children}
          </div>
        </main>
      </div>

      {/* ========================================================= */}
      {/* MOBILE SLIDE-OVER DRAWER                                  */}
      {/* ========================================================= */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden animate-in fade-in-50 duration-200">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-background/80 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="fixed left-0 top-0 bottom-0 w-[84vw] max-w-sm bg-card border-r border-border shadow-2xl p-5 flex flex-col justify-between z-50 overflow-y-auto animate-in slide-in-from-left duration-300">
            <div className="space-y-5">
              {/* Header inside drawer */}
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <TenantLogo
                    name={activeTenant.name}
                    logoUrl={activeTenant.logoUrl}
                    primaryColor={activeTenant.primaryColor}
                    size="sm"
                  />
                  <div>
                    <div className="font-bold text-sm text-foreground leading-tight">{activeTenant.name}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">{activeTenant.subdomain}.placeflow.in</div>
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

              {/* Navigation Links Grouped */}
              <div className="space-y-4">
                {navCategories.map((group, gIdx) => (
                  <div key={gIdx} className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 py-1">
                      {group.category}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive =
                        pathname === item.href || (item.href !== "/admin" && pathname?.startsWith(item.href));
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={`flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${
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
                ))}
              </div>
            </div>

            {/* Drawer Footer / Student Switch & Logout */}
            <div className="pt-4 border-t border-border mt-6 space-y-2.5">
              <Link
                href="/student"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-primary/30 text-primary bg-primary/5 text-xs font-semibold"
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

      {/* ========================================================= */}
      {/* STICKY MOBILE BOTTOM NAVIGATION BAR (md:hidden)          */}
      {/* ========================================================= */}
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
    </div>
  );
}
