"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import {
  Briefcase,
  Compass,
  FileCheck,
  User,
  Bell,
  CheckCircle2,
  Sparkles,
  School,
  ShieldAlert,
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
} from "lucide-react";

import { TenantLogo } from "@/components/tenant-logo";

export function StudentNav() {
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
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const unreadNotifs = notifications.filter((n) => !n.isRead);

  // Filter students for active tenant
  const campusStudents = students.filter(
    (s) => !activeTenant?.id || activeTenant.id === "default" || s.tenantId === activeTenant.id
  );

  const navItems = [
    { href: "/student", label: "Dashboard", icon: Compass },
    { href: "/student/drives", label: "Drives", icon: Briefcase },
    { href: "/student/resume-builder", label: "AI Resume", icon: FileText },
    { href: "/student/enquiries", label: "Enquiries", icon: HelpCircle },
    { href: "/student/tracker", label: "Tracker", icon: ListChecks },
    { href: "/student/companies", label: "Companies", icon: Building2 },
    { href: "/student/calendar", label: "Calendar", icon: Calendar },
    { href: "/student/notices", label: "Notices", icon: Megaphone },
    { href: "/student/policies", label: "Policies", icon: ShieldCheck },
    { href: "/student/salary-calculator", label: "CTC Analyzer", icon: Calculator },
    { href: "/student/surveys", label: "Surveys", icon: ClipboardCheck },
    { href: "/student/profile", label: "Profile", icon: User },
  ];

  // Core 4 items for mobile bottom bar
  const bottomBarItems = [
    { href: "/student", label: "Home", icon: Compass },
    { href: "/student/drives", label: "Drives", icon: Briefcase },
    { href: "/student/tracker", label: "Tracker", icon: ListChecks },
    { href: "/student/notices", label: "Notices", icon: Megaphone },
  ];

  return (
    <>
      {/* Super Admin Top Banner with Campus & Student Switcher */}
      {currentUser?.role === "SUPER_ADMIN" && (
        <div className="bg-purple-950 text-purple-200 border-b border-purple-800/80 px-3 sm:px-6 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 backdrop-blur-md shadow-sm z-50">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold uppercase tracking-wider text-[10px] bg-purple-500/25 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-md shadow-xs shrink-0">
              👑 Super Admin Mode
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
                className="bg-purple-900 text-white font-bold border border-purple-600 rounded-lg px-2 py-1 text-xs shadow-inner cursor-pointer"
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
              <span className="text-purple-300 font-medium text-[11px]">Viewing Student:</span>
              <select
                value={activeStudent?.id || ""}
                onChange={(e) => setSelectedStudentId(e.target.value || null)}
                className="bg-purple-900 text-emerald-300 font-bold border border-purple-600 rounded-lg px-2.5 py-1 text-xs shadow-inner cursor-pointer max-w-[220px] truncate"
              >
                {campusStudents.length === 0 ? (
                  <option value="">No enrolled students (Demo Preview)</option>
                ) : (
                  campusStudents.map((s) => (
                    <option key={s.id} value={s.id} className="bg-purple-950 text-white">
                      {s.name} ({s.rollNo}) · {s.branch} · CGPA {s.cgpa} {s.isPlaced ? "✓ Placed" : ""}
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
              Enter Campus Admin View →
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

      {/* TPO / College Admin Top Banner with Campus Student Switcher */}
      {currentUser?.role === "COLLEGE_ADMIN" && (
        <div className="bg-slate-900 text-slate-100 border-b border-indigo-500/40 px-3 sm:px-6 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 backdrop-blur-md shadow-md z-50">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-black uppercase tracking-wider text-[10px] bg-indigo-500/25 text-indigo-300 border border-indigo-500/40 px-2.5 py-0.5 rounded-lg shadow-xs flex items-center gap-1 shrink-0">
              🎓 TPO Student Preview Mode
            </span>
            <span className="text-slate-300 font-semibold hidden md:inline text-[11px]">
              {activeTenant.name}:
            </span>
            
            {/* Student Candidate Switcher */}
            <div className="flex items-center gap-1.5">
              <label htmlFor="tpo-student-select" className="text-indigo-200 font-medium text-[11px]">
                Access Candidate View:
              </label>
              <select
                id="tpo-student-select"
                value={activeStudent?.id || ""}
                onChange={(e) => setSelectedStudentId(e.target.value || null)}
                className="bg-slate-800 text-emerald-400 font-bold border border-indigo-500/60 rounded-lg px-2.5 py-1 text-xs shadow-inner cursor-pointer max-w-[260px] sm:max-w-[340px] truncate focus:ring-1 focus:ring-indigo-400"
              >
                {campusStudents.length === 0 ? (
                  <option value="">No enrolled students (Demo Preview)</option>
                ) : (
                  campusStudents.map((s) => (
                    <option key={s.id} value={s.id} className="bg-slate-900 text-white font-normal">
                      {s.name} ({s.rollNo}) · {s.branch} · CGPA {s.cgpa} {s.isPlaced ? "· [Placed]" : ""}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Active Student Badge */}
            {activeStudent && (
              <span className="hidden lg:inline-flex items-center gap-1 text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-md font-mono">
                Active: {activeStudent.name} ({activeStudent.rollNo})
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/admin/students"
              className="text-slate-300 hover:text-white text-xs underline font-medium"
            >
              Students Directory
            </Link>
            <Link
              href="/admin"
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold px-3 py-1 rounded-lg shadow-xs transition-all text-xs flex items-center gap-1"
            >
              ← Return to TPO Console
            </Link>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border/70 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75 shadow-2xs">
        <div className="flex h-14 sm:h-16 items-center justify-between px-3 sm:px-6 max-w-7xl mx-auto gap-2 sm:gap-3">
          {/* Left: Brand & Desktop Nav */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
            <Link href="/student" className="flex items-center gap-2 group shrink-0 transition-transform duration-200 hover:opacity-90">
              <TenantLogo
                name={activeTenant.name}
                logoUrl={activeTenant.logoUrl}
                primaryColor={activeTenant.primaryColor}
                size="sm"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-extrabold text-sm sm:text-base tracking-tight text-foreground truncate">
                    PlaceFlow
                  </span>
                  <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0">
                    Student
                  </span>
                </div>
                <span className="text-[10px] sm:text-xs text-muted-foreground truncate block max-w-[130px] sm:max-w-[200px]">
                  {activeTenant.name}
                </span>
              </div>
            </Link>

            {/* Desktop Nav Items */}
            {pathname === "/student/reset-password" ? (
              <div className="hidden md:flex items-center gap-2 pl-3 border-l border-border/70">
                <span className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 border border-amber-500/20">
                  <ShieldAlert className="w-4 h-4" />
                  Mandatory Security Setup
                </span>
              </div>
            ) : (
              <nav className="hidden md:flex items-center gap-1 pl-3 border-l border-border/70 overflow-x-auto max-w-[480px] lg:max-w-[700px] xl:max-w-[800px] py-1 scrollbar-thin">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href !== "/student" && pathname?.startsWith(item.href));
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-all duration-200 ${
                        isActive
                          ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25 font-bold"
                          : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="whitespace-nowrap">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right: Actions, Notifications, User Info & Mobile Hamburger */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {pathname !== "/student/reset-password" && activeStudent?.isPlaced && (
              <div className="hidden lg:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 border border-amber-500/30 animate-pulse shrink-0">
                <Sparkles className="w-3.5 h-3.5" />
                Placed @ {activeStudent.placedCompany}
              </div>
            )}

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
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-emerald-500 text-white font-bold text-[9px] shadow-sm animate-pulse">
                      {unreadNotifs.length > 9 ? "9+" : unreadNotifs.length}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-card/95 backdrop-blur-xl border border-border shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95">
                    <div className="flex items-center justify-between pb-3 border-b border-border">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                          Placement Alerts
                        </span>
                        {unreadNotifs.length > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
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
                                : "bg-emerald-500/5 border border-emerald-500/20 hover:bg-emerald-500/10"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <span className="font-bold text-foreground leading-snug">{n.title}</span>
                              {!n.isRead && (
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 mt-1" />
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground leading-relaxed line-clamp-2">
                              {n.message}
                            </div>
                            {n.link && (
                              <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 pt-0.5">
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

            {/* Student Profile Avatar */}
            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-border">
              <Link href="/student/profile" className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-2xs">
                  {activeStudent?.name?.charAt(0) || "S"}
                </div>
                <div className="hidden xl:block text-left">
                  <div className="text-xs font-bold leading-tight line-clamp-1">{activeStudent?.name || "Student"}</div>
                  <div className="text-[10px] text-muted-foreground">{activeStudent?.rollNo}</div>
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
          <div className="fixed right-0 top-0 bottom-0 w-[82vw] max-w-sm bg-card border-l border-border shadow-2xl p-5 flex flex-col justify-between z-50 overflow-y-auto animate-in slide-in-from-right duration-300">
            <div className="space-y-5">
              {/* Header inside drawer */}
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center font-extrabold text-sm shadow-sm">
                    {activeStudent?.name?.charAt(0) || "S"}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-foreground leading-tight">{activeStudent?.name || "Student Portal"}</div>
                    <div className="text-[11px] text-muted-foreground">{activeStudent?.rollNo || activeStudent?.email}</div>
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

              {/* Navigation Links */}
              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-3 py-1">
                  Navigation Menu
                </div>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || (item.href !== "/student" && pathname?.startsWith(item.href));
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

            {/* Drawer Footer / Logout */}
            <div className="pt-4 border-t border-border mt-6 space-y-3">
              <div className="text-[11px] text-muted-foreground px-1">
                College: <strong className="text-foreground">{activeTenant.name}</strong>
              </div>
              <button
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 bg-red-500/5 hover:bg-red-500/10 text-xs font-bold transition-colors"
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

        {/* Profile / Menu toggle */}
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[58px] text-muted-foreground hover:text-foreground transition-all"
        >
          <div className="p-1 rounded-lg">
            <Menu className="w-4 h-4" />
          </div>
          <span className="text-[10px] mt-0.5">Menu</span>
        </button>
      </nav>
    </>
  );
}
