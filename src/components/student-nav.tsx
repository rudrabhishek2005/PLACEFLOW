"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import {
  Briefcase,
  Compass,
  User,
  Bell,
  CheckCircle2,
  Sparkles,
  ListChecks,
  Building2,
  Calendar,
  Megaphone,
  ShieldCheck,
  ClipboardCheck,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Calculator,
  HelpCircle,
  FileText,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  GraduationCap,
} from "lucide-react";
import { TenantLogo } from "@/components/tenant-logo";
import { ThemeToggle } from "@/components/theme-toggle";

interface StudentNavProps {
  children?: React.ReactNode;
}

export function StudentNav({ children }: StudentNavProps) {
  const pathname = usePathname();
  const {
    currentUser,
    tenants,
    setCurrentTenantId,
    activeTenant,
    activeStudent,
    selectedStudentId,
    setSelectedStudentId,
    students,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    logout,
  } = useAppState();

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  // Read collapsed preference from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem("placeflow_student_sidebar_collapsed");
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
        localStorage.setItem("placeflow_student_sidebar_collapsed", String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const unreadNotifs = notifications.filter((n) => !n.isRead);

  // Filter students for active tenant
  const campusStudents = students.filter(
    (s) => !activeTenant?.id || activeTenant.id === "default" || s.tenantId === activeTenant.id
  );

  const navCategories = [
    {
      category: "Career Desk",
      items: [
        { href: "/student", label: "Dashboard", icon: Compass },
        { href: "/student/drives", label: "Drives", icon: Briefcase },
        { href: "/student/tracker", label: "Application Tracker", icon: ListChecks },
        { href: "/student/resume-builder", label: "AI Resume Builder", icon: FileText },
      ],
    },
    {
      category: "Campus & Prep",
      items: [
        { href: "/student/companies", label: "Companies", icon: Building2 },
        { href: "/student/calendar", label: "Calendar", icon: Calendar },
        { href: "/student/notices", label: "Notices", icon: Megaphone },
        { href: "/student/salary-calculator", label: "CTC Analyzer", icon: Calculator },
      ],
    },
    {
      category: "Support & Account",
      items: [
        { href: "/student/enquiries", label: "Enquiries", icon: HelpCircle },
        { href: "/student/surveys", label: "Surveys", icon: ClipboardCheck },
        { href: "/student/policies", label: "Policies", icon: ShieldCheck },
        { href: "/student/profile", label: "My Profile", icon: User },
      ],
    },
  ];

  // Core 4 items for mobile bottom bar
  const bottomBarItems = [
    { href: "/student", label: "Home", icon: Compass },
    { href: "/student/drives", label: "Drives", icon: Briefcase },
    { href: "/student/tracker", label: "Tracker", icon: ListChecks },
    { href: "/student/notices", label: "Notices", icon: Megaphone },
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
            href="/student"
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
                    PlaceFlow
                  </span>
                  <span className="text-[9px] uppercase font-mono font-bold px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                    Student
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground truncate block font-mono">
                  {activeTenant.name}
                </span>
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

        {/* Placed Status Ribbon in Sidebar */}
        {activeStudent?.isPlaced && (
          <div className="px-3 pt-3 pb-0.5">
            <div className={`p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center ${isCollapsed ? 'justify-center' : 'gap-2'} text-xs font-bold`}>
              <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
              {!isCollapsed && <span className="truncate">Placed @ {activeStudent.placedCompany}</span>}
            </div>
          </div>
        )}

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
                  pathname === item.href || (item.href !== "/student" && pathname?.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={isCollapsed ? item.label : undefined}
                    className={`group flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-150 ${
                      isActive
                        ? "bg-primary text-primary-foreground font-bold shadow-xs shadow-primary/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                    } ${isCollapsed ? "justify-center px-0 py-2.5" : ""}`}
                  >
                    <Icon className={`shrink-0 ${isCollapsed ? "w-5 h-5" : "w-4 h-4"} ${isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground"}`} />
                    {!isCollapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </div>

        {/* Sidebar Footer: Profile Info, Switchers, Expand/Collapse & Logout */}
        <div className="p-2.5 border-t border-border/70 space-y-1 bg-card/40">
          {/* Quick link back to admin if college officer / superadmin is previewing */}
          {(currentUser?.role === "COLLEGE_ADMIN" || currentUser?.role === "SUPER_ADMIN") && (
            <Link
              href="/admin"
              className={`flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-xs font-bold text-primary bg-primary/10 hover:bg-primary/20 border border-primary/20 transition-colors ${
                isCollapsed ? "justify-center px-0" : ""
              }`}
              title="Return to TPO Console"
            >
              <Building2 className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="truncate">TPO Console →</span>}
            </Link>
          )}

          <Link
            href="/student/profile"
            className={`flex items-center gap-2.5 p-2 rounded-2xl border border-border/60 bg-muted/30 hover:bg-muted/70 transition-all ${
              isCollapsed ? "justify-center p-1.5" : ""
            }`}
            title="My Profile & Academic Details"
          >
            <div className="w-8 h-8 rounded-xl bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
              {activeStudent?.name?.charAt(0) || "S"}
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-foreground truncate leading-tight">{activeStudent?.name || "Student"}</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" title="Active & Ready" />
                </div>
                <div className="text-[10px] text-muted-foreground font-mono truncate flex items-center gap-1 mt-0.5">
                  <span>{activeStudent?.rollNo || "Roll No"}</span>
                  <span>•</span>
                  <span className="font-semibold text-primary">{activeStudent?.branch || "B.Tech"}</span>
                </div>
              </div>
            )}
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
        {/* Super Admin Top Banner with Campus & Student Switcher */}
        {currentUser?.role === "SUPER_ADMIN" && (
          <div className="bg-purple-950 text-purple-200 border-b border-purple-800/80 px-3 sm:px-6 py-1.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 backdrop-blur-md shadow-xs z-20 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold uppercase tracking-wider text-[10px] bg-purple-500/20 text-purple-200 border border-purple-500/30 px-2 py-0.5 rounded-md inline-flex items-center gap-1 shrink-0">
                <ShieldAlert className="w-3.5 h-3.5" /> Super Admin Mode
              </span>

              {/* Campus Switcher */}
              <div className="flex items-center gap-1.5">
                <span className="text-purple-300 font-medium text-[11px]">Campus:</span>
                <select
                  value={activeTenant.id}
                  onChange={(e) => {
                    setCurrentTenantId(e.target.value);
                    setSelectedStudentId(null);
                  }}
                  className="bg-purple-900 text-white font-bold border border-purple-600 rounded-lg px-2 py-0.5 text-xs shadow-inner cursor-pointer"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id} className="bg-purple-950 text-white">
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Candidate Switcher */}
              <div className="flex items-center gap-1.5">
                <span className="text-purple-300 font-medium text-[11px]">Student:</span>
                <select
                  value={activeStudent?.id || ""}
                  onChange={(e) => setSelectedStudentId(e.target.value || null)}
                  className="bg-purple-900 text-emerald-300 font-bold border border-purple-600 rounded-lg px-2 py-0.5 text-xs shadow-inner cursor-pointer max-w-[200px] truncate"
                >
                  {campusStudents.length === 0 ? (
                    <option value="">No enrolled students</option>
                  ) : (
                    campusStudents.map((s) => (
                      <option key={s.id} value={s.id} className="bg-purple-950 text-white">
                        {s.name} ({s.rollNo})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Link
                href="/admin"
                className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 transition-colors text-xs"
              >
                Campus Admin View →
              </Link>
              <Link
                href="/superadmin/tenants"
                className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-3 py-0.5 rounded-lg shadow-xs transition-all text-xs"
              >
                Console
              </Link>
            </div>
          </div>
        )}

        {/* TPO / College Admin Top Banner with Campus Student Switcher */}
        {currentUser?.role === "COLLEGE_ADMIN" && (
          <div className="bg-slate-900 text-slate-100 border-b border-indigo-500/40 px-3 sm:px-6 py-1.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 backdrop-blur-md shadow-xs z-20 shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold uppercase tracking-wider text-[10px] bg-indigo-500/20 text-indigo-200 border border-indigo-500/30 px-2 py-0.5 rounded-md inline-flex items-center gap-1 shrink-0">
                <GraduationCap className="w-3.5 h-3.5" /> TPO Student Preview
              </span>

              {/* Student Candidate Switcher */}
              <div className="flex items-center gap-1.5">
                <span className="text-indigo-200 font-medium text-[11px]">
                  Viewing:
                </span>
                <select
                  value={activeStudent?.id || ""}
                  onChange={(e) => setSelectedStudentId(e.target.value || null)}
                  className="bg-slate-800 text-emerald-400 font-bold border border-indigo-500/60 rounded-lg px-2 py-0.5 text-xs shadow-inner cursor-pointer max-w-[240px] truncate"
                >
                  {campusStudents.length === 0 ? (
                    <option value="">No enrolled students</option>
                  ) : (
                    campusStudents.map((s) => (
                      <option key={s.id} value={s.id} className="bg-slate-900 text-white font-normal">
                        {s.name} ({s.rollNo}) · CGPA {s.cgpa} {s.isPlaced ? "✓" : ""}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/admin"
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-0.5 rounded-lg shadow-xs transition-all text-xs flex items-center gap-1"
              >
                ← Return to TPO Admin
              </Link>
            </div>
          </div>
        )}

        {/* Top Header Navigation Bar */}
        <header className="h-14 sm:h-16 border-b border-border/70 bg-background/90 backdrop-blur-md flex items-center justify-between px-3 sm:px-6 gap-2 sm:gap-4 shrink-0 z-20 shadow-2xs">
          {/* Left: Sidebar Toggle Button (Desktop & Mobile) + Student & College Badge */}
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

            {/* College & Student Info Header */}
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
                  <span className="font-extrabold text-xs sm:text-sm leading-tight tracking-tight text-foreground truncate max-w-[140px] sm:max-w-[240px]">
                    {activeTenant.name}
                  </span>
                  <span className="text-[9px] uppercase font-mono font-bold tracking-wider px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 shrink-0">
                    Student Desk
                  </span>
                </div>
                <span className="text-[10px] sm:text-[11px] text-muted-foreground font-mono truncate block">
                  {activeStudent ? `${activeStudent.name} (${activeStudent.rollNo})` : `${activeTenant.subdomain}.placeflow.in`}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Placed Badge, Notifications, User Avatar & Sign Out */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {activeStudent?.isPlaced && (
              <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 animate-pulse shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
                Placed @ {activeStudent.placedCompany}
              </div>
            )}

            {/* Light / Dark Theme Toggle */}
            <ThemeToggle />

            {/* Notifications Dropdown */}
            {pathname !== "/student/reset-password" && (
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
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-card border border-border shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95">
                    <div className="flex items-center justify-between pb-3 border-b border-border">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                          Placement Alerts
                        </span>
                        {unreadNotifs.length > 0 && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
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
                                <span>View update →</span>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Student Avatar & Sign Out */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-border">
              <Link href="/student/profile" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xs shadow-xs">
                  {activeStudent?.name?.charAt(0) || "S"}
                </div>
              </Link>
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
                  <div className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-extrabold text-sm shadow-sm">
                    {activeStudent?.name?.charAt(0) || "S"}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-foreground leading-tight">{activeStudent?.name || "Student Portal"}</div>
                    <div className="text-[11px] text-muted-foreground">{activeStudent?.rollNo || activeTenant.name}</div>
                  </div>
                </div>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Status pill if placed */}
              {activeStudent?.isPlaced && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 flex items-center gap-2 text-xs font-bold">
                  <Sparkles className="w-4 h-4 shrink-0 text-amber-500" />
                  <span>Placed at {activeStudent.placedCompany}</span>
                </div>
              )}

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
                        pathname === item.href || (item.href !== "/student" && pathname?.startsWith(item.href));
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

            {/* Drawer Footer / TPO switch & Logout */}
            <div className="pt-4 border-t border-border mt-6 space-y-2.5">
              {(currentUser?.role === "COLLEGE_ADMIN" || currentUser?.role === "SUPER_ADMIN") && (
                <Link
                  href="/admin"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 bg-indigo-500/5 text-xs font-semibold"
                >
                  <Building2 className="w-4 h-4" /> Return to TPO Admin
                </Link>
              )}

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
          const isActive = pathname === item.href || (item.href !== "/student" && pathname?.startsWith(item.href));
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

        {/* Menu toggle */}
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
