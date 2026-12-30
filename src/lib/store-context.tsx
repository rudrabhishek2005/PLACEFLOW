"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";
import {
  TenantData,
  DriveData,
  StudentData,
  ApplicationData,
  NotificationItem,
} from "./mock-data";

export type CurrentUserRole = "SUPER_ADMIN" | "COLLEGE_ADMIN" | "STUDENT";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: CurrentUserRole;
  status?: string;
  mustChangePassword?: boolean;
  tenantId?: string | null;
  tenant?: TenantData | null;
  studentProfile?: any;
}

const DEFAULT_TENANT: TenantData = {
  id: "default",
  name: "PlaceFlow University",
  subdomain: "campus",
  primaryColor: "#4f46e5",
  accentColor: "#06b6d4",
  allowedDomains: [],
  branches: ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"],
  maxOffersAllowed: 2,
  totalStudents: 0,
  placedStudents: 0,
  activeDrives: 0,
  avgPackageLpa: 0,
  highestPackageLpa: 0,
};

const DEFAULT_STUDENT: StudentData = {
  id: "default-student",
  tenantId: "default",
  name: "Student",
  email: "student@university.edu",
  rollNo: "NOT_SET",
  branch: "CSE",
  batch: 2025,
  gender: "Any",
  cgpa: 0.0,
  activeBacklogs: 0,
  skills: [],
  resumeName: null,
  resumeUrl: null,
  linkedInUrl: null,
  githubUrl: null,
  isPlaced: false,
};

interface AppStateContextType {
  currentUser: AuthenticatedUser | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<AuthenticatedUser | null>>;
  currentRole: CurrentUserRole | null;
  currentTenantId: string | null;
  setCurrentTenantId: (tenantId: string) => void;
  selectedStudentId: string | null;
  setSelectedStudentId: (studentId: string | null) => void;
  
  // Real Database Data State
  tenants: TenantData[];
  drives: DriveData[];
  students: StudentData[];
  applications: ApplicationData[];
  notifications: NotificationItem[];
  isLoading: boolean;
  
  // Helpers & Actions
  activeTenant: TenantData;
  activeStudent: StudentData;
  refreshData: () => Promise<void>;
  logout: () => Promise<void>;
  
  // CRUD Actions executing against PostgreSQL database
  addTenant: (tenant: any) => Promise<{ success: boolean; data?: any; error?: string }>;
  bulkAddTenants: (tenants: any[]) => Promise<{ success: boolean; count?: number; error?: string }>;
  updateTenantSettings: (tenantId: string, updates: Partial<TenantData>) => Promise<void>;
  deleteTenant: (tenantId: string) => Promise<{ success: boolean; message?: string; error?: string }>;
  addDrive: (drive: any) => Promise<{ success: boolean; data?: any; error?: string }>;
  updateDrive: (driveId: string, updates: Partial<DriveData> | any) => Promise<{ success: boolean; data?: any; error?: string }>;
  deleteDrive: (driveId: string) => Promise<void>;
  updateStudentProfile: (studentId: string, updates: Partial<StudentData>) => Promise<void>;
  bulkAddStudents: (tenantId: string, newStudents: any[]) => Promise<{ success: boolean; count?: number; error?: string }>;
  freezeStudent: (studentId: string, isFrozen: boolean, reason?: string, autoUnfreezeAt?: string | null) => Promise<{ success: boolean; error?: string }>;
  bulkFreezeStudents: (studentIds: string[], isFrozen: boolean, reason?: string, autoUnfreezeAt?: string | null) => Promise<{ success: boolean; count?: number; error?: string }>;
  applyToDrive: (driveId: string, studentId: string, customAnswers?: Record<string, string>) => Promise<{ success: boolean; message: string }>;
  updateApplicationStatus: (applicationId: string, status: ApplicationData["status"], currentRound?: number) => Promise<void>;
  bulkUpdateApplicationStatus: (applicationIds: string[], status: ApplicationData["status"], currentRound?: number) => Promise<{ success: boolean; count?: number; error?: string }>;
  bulkSelectOffers: (payload: { driveId: string; studentIds?: string[]; selections?: Array<{ studentId?: string; rollNo?: string; ctcLpa?: number; roleTitle?: string }>; defaultCtcLpa?: number; defaultRoleTitle?: string }) => Promise<{ success: boolean; count?: number; unmatchedRolls?: string[]; message?: string; error?: string }>;
  uploadOfferLetter: (applicationId: string, file: File) => Promise<{ success: boolean; offerLetterUrl?: string; error?: string }>;
  markNotificationAsRead: (notificationId: string) => void;
  markAllNotificationsAsRead: () => void;
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isPublicPage = pathname === "/" || pathname === "/login" || pathname === "/reset-password";

  // Helper to determine role suffix from current pathname or environment
  const getPathRoleSuffix = useCallback((): "superadmin" | "admin" | "student" | null => {
    if (typeof window !== "undefined") {
      const p = window.location.pathname || pathname || "";
      if (p.startsWith("/superadmin")) return "superadmin";
      if (p.startsWith("/admin")) return "admin";
      if (p.startsWith("/student")) return "student";
    }
    if (pathname?.startsWith("/superadmin")) return "superadmin";
    if (pathname?.startsWith("/admin")) return "admin";
    if (pathname?.startsWith("/student")) return "student";
    return null;
  }, [pathname]);

  // Synchronously initialize currentUser from role-scoped localStorage / cookie to prevent unauthenticated flicker on refresh
  const [currentUser, setCurrentUserState] = useState<AuthenticatedUser | null>(() => {
    if (typeof window !== "undefined") {
      const p = window.location.pathname || "";
      const suffix = p.startsWith("/superadmin") ? "superadmin" : p.startsWith("/admin") ? "admin" : p.startsWith("/student") ? "student" : null;

      // 1. Try role-scoped storage first for simultaneous independent sessions
      if (suffix) {
        try {
          const stored = localStorage.getItem(`placeflow_user_${suffix}`);
          if (stored) {
            const parsed = JSON.parse(stored);
            if (parsed && parsed.id) return parsed;
          }
        } catch {}
        try {
          const match = document.cookie.match(new RegExp(`(^|;\\s*)placeflow_user_${suffix}=([^;]+)`));
          if (match) {
            let val = match[2];
            if (val.startsWith("%") || val.includes("%22") || val.includes("%7B")) {
              try { val = decodeURIComponent(val); } catch {}
            }
            const parsed = JSON.parse(val);
            if (parsed && parsed.id) return parsed;
          }
        } catch {}
      }

      // 2. Global fallback
      try {
        const stored = localStorage.getItem("placeflow_user");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && parsed.id) return parsed;
        }
      } catch {}
      try {
        const match = document.cookie.match(/(^|;\s*)placeflow_user=([^;]+)/);
        if (match) {
          let val = match[2];
          if (val.startsWith("%") || val.includes("%22") || val.includes("%7B")) {
            try { val = decodeURIComponent(val); } catch {}
          }
          const parsed = JSON.parse(val);
          if (parsed && parsed.id) return parsed;
        }
      } catch {}
    }
    return null;
  });

  const setCurrentUser: React.Dispatch<React.SetStateAction<AuthenticatedUser | null>> = useCallback(
    (userOrUpdater) => {
      setCurrentUserState((prev) => {
        const nextUser = typeof userOrUpdater === "function" ? (userOrUpdater as any)(prev) : userOrUpdater;
        if (typeof window !== "undefined") {
          const roleSuffix = nextUser?.role === "SUPER_ADMIN" ? "superadmin" : nextUser?.role === "COLLEGE_ADMIN" ? "admin" : nextUser?.role === "STUDENT" ? "student" : null;
          if (nextUser) {
            try {
              const serialized = JSON.stringify(nextUser);
              localStorage.setItem("placeflow_user", serialized);
              if (roleSuffix) localStorage.setItem(`placeflow_user_${roleSuffix}`, serialized);

              const cookieVal = encodeURIComponent(serialized);
              document.cookie = `placeflow_user=${cookieVal}; path=/; max-age=2592000; SameSite=Lax`;
              if (roleSuffix) {
                document.cookie = `placeflow_user_${roleSuffix}=${cookieVal}; path=/; max-age=2592000; SameSite=Lax`;
              }
            } catch {}
          } else {
            try {
              const prevSuffix = prev?.role === "SUPER_ADMIN" ? "superadmin" : prev?.role === "COLLEGE_ADMIN" ? "admin" : prev?.role === "STUDENT" ? "student" : null;
              if (prevSuffix) {
                localStorage.removeItem(`placeflow_user_${prevSuffix}`);
                document.cookie = `placeflow_user_${prevSuffix}=; path=/; max-age=0; SameSite=Lax`;
                document.cookie = `placeflow_access_token_${prevSuffix}=; path=/; max-age=0; SameSite=Lax`;
                document.cookie = `placeflow_refresh_token_${prevSuffix}=; path=/; max-age=0; SameSite=Lax`;
              }
              const storedGlobal = localStorage.getItem("placeflow_user");
              if (storedGlobal) {
                try {
                  const parsed = JSON.parse(storedGlobal);
                  if (!prev || parsed.id === prev.id) {
                    localStorage.removeItem("placeflow_user");
                    document.cookie = "placeflow_user=; path=/; max-age=0; SameSite=Lax";
                    document.cookie = "placeflow_access_token=; path=/; max-age=0; SameSite=Lax";
                    document.cookie = "placeflow_refresh_token=; path=/; max-age=0; SameSite=Lax";
                  }
                } catch {}
              }
            } catch {}
          }
        }
        return nextUser;
      });
    },
    []
  );

  const [selectedTenantId, setSelectedTenantIdState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("placeflow_active_tenant_id") || null;
    }
    return null;
  });

  const setSelectedTenantId = (tenantId: string) => {
    setSelectedTenantIdState(tenantId);
    if (typeof window !== "undefined") {
      localStorage.setItem("placeflow_active_tenant_id", tenantId);
    }
  };

  const [selectedStudentId, setSelectedStudentIdState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("placeflow_active_student_id") || null;
    }
    return null;
  });

  const setSelectedStudentId = (studentId: string | null) => {
    setSelectedStudentIdState(studentId);
    if (typeof window !== "undefined") {
      if (studentId) {
        localStorage.setItem("placeflow_active_student_id", studentId);
      } else {
        localStorage.removeItem("placeflow_active_student_id");
      }
    }
  };

  const [tenants, setTenants] = useState<TenantData[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_cache_tenants");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });

  const [drives, setDrives] = useState<DriveData[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_cache_drives");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });

  const [students, setStudents] = useState<StudentData[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_cache_students");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });

  const [applications, setApplications] = useState<ApplicationData[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_cache_applications");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_cache_notifs");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });
  
  // If cache exists, start with isLoading = false for instant 0ms render
  const [isLoading, setIsLoading] = useState(() => {
    if (typeof window !== "undefined") {
      return !localStorage.getItem("placeflow_cache_tenants");
    }
    return true;
  });

  // 1. Fetch Current Logged-in User Session with Role Hint Support
  const fetchSession = useCallback(async () => {
    try {
      const p = typeof window !== "undefined" ? window.location.pathname : pathname || "";
      let roleParam = "";
      if (p.startsWith("/superadmin")) roleParam = "SUPER_ADMIN";
      else if (p.startsWith("/admin")) roleParam = "COLLEGE_ADMIN";
      else if (p.startsWith("/student")) roleParam = "STUDENT";

      const url = roleParam ? `/api/auth/me?role=${roleParam}` : "/api/auth/me";
      const headers: Record<string, string> = {};
      if (roleParam) headers["x-placeflow-role"] = roleParam;

      const res = await fetch(url, { headers });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.user) {
          setCurrentUser(json.user);
          return json.user;
        }
      }
    } catch (e) {
      console.warn("No active session:", e);
    }
    return null;
  }, [pathname, setCurrentUser]);

  // 2. Refresh Real Data from PostgreSQL Database (Parallel High-Performance Fetch)
  const refreshData = useCallback(async (silent = false) => {
    if (!silent && !tenants.length) setIsLoading(true);
    try {
      const p = typeof window !== "undefined" ? window.location.pathname : pathname || "";
      const isStudent = currentUser?.role === "STUDENT" || p.startsWith("/student");
      const roleHeader = currentUser?.role || (p.startsWith("/superadmin") ? "SUPER_ADMIN" : p.startsWith("/admin") ? "COLLEGE_ADMIN" : p.startsWith("/student") ? "STUDENT" : "");
      const headers = roleHeader ? { "x-placeflow-role": roleHeader } : undefined;

      const [tenantsRes, drivesRes, studentsRes, appsRes, notifsRes] = await Promise.all([
        fetch("/api/tenants", { headers }).catch(() => null),
        fetch("/api/drives", { headers }).catch(() => null),
        !isStudent ? fetch("/api/students", { headers }).catch(() => null) : Promise.resolve(null),
        fetch("/api/applications").catch(() => null),
        fetch("/api/notifications").catch(() => null),
      ]);

      if (tenantsRes && tenantsRes.ok) {
        const tenantsJson = await tenantsRes.json();
        if (tenantsJson.success) {
          const list = tenantsJson.data || [];
          setTenants(list);
          try { localStorage.setItem("placeflow_cache_tenants", JSON.stringify(list)); } catch {}
        }
      }

      if (drivesRes && drivesRes.ok) {
        const drivesJson = await drivesRes.json();
        if (drivesJson.success) {
          const list = (drivesJson.data || []).map((d: any) => ({
            ...d,
            totalApplicants: d._count?.applications || d.applications?.length || 0,
          }));
          setDrives(list);
          try { localStorage.setItem("placeflow_cache_drives", JSON.stringify(list)); } catch {}
        }
      }

      if (studentsRes && studentsRes.ok) {
        const studentsJson = await studentsRes.json();
        if (studentsJson.success) {
          const list = (studentsJson.data || []).map((u: any) => ({
            id: u.id,
            tenantId: u.tenantId,
            name: u.name,
            email: u.email,
            rollNo: u.studentProfile?.rollNo || "N/A",
            phone: u.studentProfile?.phone || null,
            branch: u.studentProfile?.branch || "GENERAL",
            batch: u.studentProfile?.batch || 2025,
            gender: u.studentProfile?.gender || "Any",
            cgpa: u.studentProfile?.cgpa || 0.0,
            activeBacklogs: u.studentProfile?.activeBacklogs || 0,
            historyOfBacklogs: u.studentProfile?.historyOfBacklogs || 0,
            tenthPercentage: u.studentProfile?.tenthPercentage ?? null,
            tenthSchool: u.studentProfile?.tenthSchool ?? null,
            tenthBoard: u.studentProfile?.tenthBoard ?? null,
            tenthPassingYear: u.studentProfile?.tenthPassingYear ?? null,
            twelfthPercentage: u.studentProfile?.twelfthPercentage ?? null,
            twelfthCollege: u.studentProfile?.twelfthCollege ?? null,
            twelfthBoard: u.studentProfile?.twelfthBoard ?? null,
            twelfthPassingYear: u.studentProfile?.twelfthPassingYear ?? null,
            skills: u.studentProfile?.skills || [],
            resumeName: u.studentProfile?.resumeName || null,
            resumeUrl: u.studentProfile?.resumeUrl || null,
            linkedInUrl: u.studentProfile?.linkedInUrl || null,
            githubUrl: u.studentProfile?.githubUrl || null,
            portfolioUrl: u.studentProfile?.portfolioUrl || null,
            isPlaced: Boolean(u.studentProfile?.isPlaced),
            placedCompany: u.studentProfile?.placedCompany || null,
            placedPackageLpa: u.studentProfile?.placedPackageLpa || null,
            isFrozen: Boolean(u.studentProfile?.isFrozen),
            frozenReason: u.studentProfile?.frozenReason || null,
            frozenAt: u.studentProfile?.frozenAt || null,
            autoUnfreezeAt: u.studentProfile?.autoUnfreezeAt || null,
            avatar: u.avatar || null,
          }));
          setStudents(list);
          try { localStorage.setItem("placeflow_cache_students", JSON.stringify(list)); } catch {}
        }
      }

      if (appsRes && appsRes.ok) {
        const appsJson = await appsRes.json();
        if (appsJson.success) {
          const list = appsJson.data || [];
          setApplications(list);
          try { localStorage.setItem("placeflow_cache_applications", JSON.stringify(list)); } catch {}
        }
      }

      if (notifsRes && notifsRes.ok) {
        const notifsJson = await notifsRes.json();
        if (notifsJson.success && Array.isArray(notifsJson.data)) {
          setNotifications(notifsJson.data);
          try { localStorage.setItem("placeflow_cache_notifs", JSON.stringify(notifsJson.data)); } catch {}
        }
      }
    } catch (error) {
      console.error("Failed to load real data from PostgreSQL:", error);
    } finally {
      setIsLoading(false);
    }
  }, [tenants.length, currentUser?.role, pathname]);

  const refreshNotifications = useCallback(async () => {
    if (isPublicPage || !currentUser) return;
    try {
      const p = typeof window !== "undefined" ? window.location.pathname : pathname || "";
      const roleHeader = currentUser?.role || (p.startsWith("/superadmin") ? "SUPER_ADMIN" : p.startsWith("/admin") ? "COLLEGE_ADMIN" : p.startsWith("/student") ? "STUDENT" : "");
      const res = await fetch("/api/notifications", {
        headers: roleHeader ? { "x-placeflow-role": roleHeader } : undefined,
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setNotifications((prev) => {
            if (
              prev.length === json.data.length &&
              prev.every((p, idx) => p.id === json.data[idx]?.id && p.isRead === json.data[idx]?.isRead)
            ) {
              return prev;
            }
            try {
              localStorage.setItem("placeflow_cache_notifs", JSON.stringify(json.data));
            } catch {}
            return json.data;
          });
        }
      }
    } catch {}
  }, [isPublicPage, currentUser, pathname]);

  useEffect(() => {
    // Session check
    fetchSession().then((user) => {
      // Only trigger full campus data sync if not on public landing page or if user is authenticated
      if (!isPublicPage || user) {
        refreshData(true);
      }
    });
  }, [fetchSession, refreshData, isPublicPage]);

  useEffect(() => {
    if (isPublicPage || !currentUser) return;
    // Gentle background polling for notifications every 15 seconds for active users
    const interval = setInterval(() => {
      refreshNotifications();
    }, 15000);

    return () => clearInterval(interval);
  }, [refreshNotifications, isPublicPage, currentUser]);

  const currentRole = currentUser?.role || null;

  // Multi-Tenant Isolation Guarantee:
  // 1. COLLEGE_ADMIN: strictly locked to their assigned university tenant. Never overrides with selectedTenantId.
  // 2. STUDENT: strictly locked to their enrolled college campus.
  // 3. SUPER_ADMIN: permitted to inspect any campus via selectedTenantId or default to the first tenant.
  let currentTenantId: string | null = null;
  if (currentRole === "COLLEGE_ADMIN" || currentRole === "STUDENT") {
    currentTenantId = currentUser?.tenantId || (currentUser?.tenant ? currentUser.tenant.id : null);
  } else {
    currentTenantId = selectedTenantId || currentUser?.tenantId || tenants[0]?.id || null;
  }

  // Active Tenant Resolution:
  // If currentUser has .tenant object already attached from session (e.g. Swamy Adithya Nanda University),
  // immediately use it without waiting for campus list API or falling back to Amrita.
  const activeTenant: TenantData = (() => {
    if (currentRole === "COLLEGE_ADMIN" || currentRole === "STUDENT") {
      if (currentUser?.tenant) return currentUser.tenant;
      if (currentTenantId) {
        const found = tenants.find((t) => t.id === currentTenantId);
        if (found) return found;
      }
      return DEFAULT_TENANT;
    }
    return tenants.find((t) => t.id === currentTenantId) || currentUser?.tenant || tenants[0] || DEFAULT_TENANT;
  })();

  // Scoped active student resolver:
  // 1. If active user is logged in as a STUDENT, use their authentic profile.
  // 2. If Super Admin or College Admin (TPO) is previewing the student view:
  //    Check if a specific student is chosen via selectedStudentId.
  // 3. Otherwise select the first student from that particular campus (tenant).
  // 4. If no student is enrolled in that university yet, generate a realistic preview student scoped to that campus.
  const activeStudent: StudentData =
    (currentUser?.role === "STUDENT" && students.find((s) => s.id === currentUser?.id)) ||
    (currentUser?.studentProfile
      ? {
          id: currentUser.id,
          tenantId: currentUser.tenantId || activeTenant.id,
          name: currentUser.name,
          email: currentUser.email,
          rollNo: currentUser.studentProfile.rollNo || "N/A",
          phone: currentUser.studentProfile.phone || null,
          branch: currentUser.studentProfile.branch || "CSE",
          batch: currentUser.studentProfile.batch || 2025,
          gender: currentUser.studentProfile.gender || "Any",
          cgpa: currentUser.studentProfile.cgpa || 0.0,
          activeBacklogs: currentUser.studentProfile.activeBacklogs || 0,
          historyOfBacklogs: currentUser.studentProfile.historyOfBacklogs || 0,
          tenthPercentage: currentUser.studentProfile.tenthPercentage ?? null,
          tenthSchool: currentUser.studentProfile.tenthSchool ?? null,
          tenthBoard: currentUser.studentProfile.tenthBoard ?? null,
          tenthPassingYear: currentUser.studentProfile.tenthPassingYear ?? null,
          twelfthPercentage: currentUser.studentProfile.twelfthPercentage ?? null,
          twelfthCollege: currentUser.studentProfile.twelfthCollege ?? null,
          twelfthBoard: currentUser.studentProfile.twelfthBoard ?? null,
          twelfthPassingYear: currentUser.studentProfile.twelfthPassingYear ?? null,
          skills: currentUser.studentProfile.skills || [],
          resumeName: currentUser.studentProfile.resumeName || null,
          resumeUrl: currentUser.studentProfile.resumeUrl || null,
          linkedInUrl: currentUser.studentProfile.linkedInUrl || null,
          githubUrl: currentUser.studentProfile.githubUrl || null,
          portfolioUrl: currentUser.studentProfile.portfolioUrl || null,
          isPlaced: Boolean(currentUser.studentProfile.isPlaced),
          placedCompany: currentUser.studentProfile.placedCompany || null,
          placedPackageLpa: currentUser.studentProfile.placedPackageLpa || null,
          isFrozen: Boolean(currentUser.studentProfile.isFrozen),
          frozenReason: currentUser.studentProfile.frozenReason || null,
          frozenAt: currentUser.studentProfile.frozenAt || null,
          autoUnfreezeAt: currentUser.studentProfile.autoUnfreezeAt || null,
        }
      : null) ||
    (selectedStudentId ? students.find((s) => s.id === selectedStudentId && s.tenantId === activeTenant.id) : null) ||
    students.find((s) => s.tenantId === activeTenant.id) ||
    {
      id: `preview-student-${activeTenant.id}`,
      tenantId: activeTenant.id,
      name: `Student (${activeTenant.name})`,
      email: `student@${activeTenant.subdomain || "campus"}.placeflow.in`,
      rollNo: `${(activeTenant.branches?.[0] || "CSE").toUpperCase()}-2025-042`,
      branch: activeTenant.branches?.[0] || "CSE",
      batch: 2025,
      gender: "Any",
      cgpa: 8.42,
      activeBacklogs: 0,
      historyOfBacklogs: 0,
      skills: ["React", "Python", "SQL", "Data Structures"],
      resumeName: "Student_Placement_Resume.pdf",
      resumeUrl: null,
      linkedInUrl: null,
      githubUrl: null,
      isPlaced: false,
    };

  const logout = async () => {
    const role = currentUser?.role;
    try {
      await fetch(`/api/auth/logout${role ? `?role=${role}` : ""}`, {
        method: "POST",
        headers: role ? { "x-placeflow-role": role } : undefined,
      });
    } catch {}

    if (typeof window !== "undefined") {
      try {
        const suffix = role === "SUPER_ADMIN" ? "superadmin" : role === "COLLEGE_ADMIN" ? "admin" : role === "STUDENT" ? "student" : null;
        if (suffix) {
          localStorage.removeItem(`placeflow_user_${suffix}`);
          document.cookie = `placeflow_user_${suffix}=; path=/; max-age=0; SameSite=Lax`;
          document.cookie = `placeflow_access_token_${suffix}=; path=/; max-age=0; SameSite=Lax`;
          document.cookie = `placeflow_refresh_token_${suffix}=; path=/; max-age=0; SameSite=Lax`;
        }
        localStorage.removeItem("placeflow_user");
        localStorage.removeItem("placeflow_cache_tenants");
        localStorage.removeItem("placeflow_cache_drives");
        localStorage.removeItem("placeflow_cache_students");
        localStorage.removeItem("placeflow_cache_applications");
        localStorage.removeItem("placeflow_cache_notifs");
        document.cookie = "placeflow_user=; path=/; max-age=0; SameSite=Lax";
        document.cookie = "placeflow_access_token=; path=/; max-age=0; SameSite=Lax";
        document.cookie = "placeflow_refresh_token=; path=/; max-age=0; SameSite=Lax";
      } catch {}
    }
    setCurrentUser(null);
    window.location.href = "/login";
  };

  // Real Database Actions - 100% Optimistic UI with Automated Error Rollback
  const addTenant = async (tenantInput: any) => {
    const tempId = `temp-${Date.now()}`;
    const optimisticTenant: TenantData = {
      id: tempId,
      name: tenantInput.name,
      subdomain: tenantInput.subdomain || "campus",
      primaryColor: tenantInput.primaryColor || "#4f46e5",
      accentColor: tenantInput.accentColor || "#06b6d4",
      allowedDomains: tenantInput.allowedDomains || [],
      branches: tenantInput.branches || ["CSE", "ECE", "MECH"],
      maxOffersAllowed: tenantInput.maxOffersAllowed || 2,
      totalStudents: 0,
      placedStudents: 0,
      activeDrives: 0,
      avgPackageLpa: 0,
      highestPackageLpa: 0,
    };
    // Instantly add to state
    setTenants((prev) => [optimisticTenant, ...prev]);

    try {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tenantInput),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setTenants((prev) =>
          prev.map((t) => (t.id === tempId ? { ...t, ...data.data } : t))
        );
        return { success: true, data: data.data };
      } else {
        // Rollback
        setTenants((prev) => prev.filter((t) => t.id !== tempId));
        return { success: false, error: data.error || "Failed to add college." };
      }
    } catch (e: any) {
      // Rollback
      setTenants((prev) => prev.filter((t) => t.id !== tempId));
      return { success: false, error: e.message || "Network error" };
    }
  };

  const bulkAddTenants = async (newTenants: any[]) => {
    try {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenants: newTenants }),
      });
      const data = await res.json();
      if (data.success) {
        refreshData(true);
        return { success: true, count: data.count };
      }
      return { success: false, error: data.error };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const deleteTenant = async (tenantId: string) => {
    let deletedTenant: TenantData | undefined;
    // Instantly remove from state
    setTenants((prev) => {
      deletedTenant = prev.find((t) => t.id === tenantId);
      return prev.filter((t) => t.id !== tenantId);
    });

    try {
      const res = await fetch(`/api/tenants?id=${tenantId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        return { success: true, message: data.message };
      } else {
        // Rollback
        if (deletedTenant) {
          setTenants((prev) => [...prev, deletedTenant!]);
        }
        return { success: false, error: data.error || "Failed to delete college." };
      }
    } catch (e: any) {
      // Rollback
      if (deletedTenant) {
        setTenants((prev) => [...prev, deletedTenant!]);
      }
      return { success: false, error: e.message || "Network error" };
    }
  };

  const updateTenantSettings = async (tenantId: string, updates: Partial<TenantData>) => {
    let previous: TenantData | undefined;
    setTenants((prev) => {
      previous = prev.find((t) => t.id === tenantId);
      return prev.map((t) => (t.id === tenantId ? { ...t, ...updates } : t));
    });

    try {
      const res = await fetch("/api/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tenantId, ...updates }),
      });
      if (!res.ok && previous) {
        setTenants((prev) => prev.map((t) => (t.id === tenantId ? previous! : t)));
      }
    } catch (e) {
      console.error("Failed to update tenant in PostgreSQL:", e);
      if (previous) {
        setTenants((prev) => prev.map((t) => (t.id === tenantId ? previous! : t)));
      }
    }
  };

  const addDrive = async (driveInput: any) => {
    const tempId = `temp-drive-${Date.now()}`;
    const optimisticDrive: DriveData = {
      id: tempId,
      tenantId: driveInput.tenantId || activeTenant.id,
      companyName: driveInput.companyName || "New Recruiter",
      roleTitle: driveInput.roleTitle || "Graduate Trainee",
      ctcLpa: driveInput.ctcLpa || 0,
      ctcRange: driveInput.ctcRange || `${driveInput.ctcLpa || 0} LPA`,
      deadline: driveInput.deadline || new Date(Date.now() + 86400000 * 7).toISOString(),
      location: driveInput.location || "On Campus",
      status: driveInput.status || "PUBLISHED",
      isDreamOffer: Boolean(driveInput.isDreamOffer),
      minCgpa: driveInput.minCgpa || 6.0,
      maxBacklogs: driveInput.maxBacklogs || 0,
      eligibleBranches: driveInput.eligibleBranches || ["CSE", "ECE", "MECH"],
      eligibleBatches: driveInput.eligibleBatches || [2026],
      selectionRounds: driveInput.selectionRounds || [],
      totalApplicants: 0,
      createdAt: new Date().toISOString(),
      ...driveInput,
    };

    // Optimistically insert drive at top of list
    setDrives((prev) => [optimisticDrive, ...prev]);

    try {
      const res = await fetch("/api/drives", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...driveInput,
          tenantId: driveInput.tenantId || activeTenant.id,
        }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        // Swap temp ID with real DB record
        setDrives((prev) =>
          prev.map((d) => (d.id === tempId ? { ...d, ...data.data } : d))
        );
        refreshNotifications();
        return { success: true, data: data.data };
      } else {
        // Rollback
        setDrives((prev) => prev.filter((d) => d.id !== tempId));
        return { success: false, error: data.error || "Failed to create placement drive." };
      }
    } catch (e: any) {
      // Rollback
      setDrives((prev) => prev.filter((d) => d.id !== tempId));
      return { success: false, error: e.message || "Network error" };
    }
  };

  const updateDrive = async (driveId: string, updates: Partial<DriveData> | any) => {
    let previous: DriveData | undefined;
    // Optimistically update local drive in memory for instantaneous UI response
    setDrives((prev) => {
      previous = prev.find((d) => d.id === driveId);
      return prev.map((d) => (d.id === driveId ? { ...d, ...updates } : d));
    });

    try {
      const res = await fetch("/api/drives", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: driveId, ...updates }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.data) {
          setDrives((prev) => prev.map((d) => (d.id === driveId ? { ...d, ...data.data } : d)));
        }
        refreshNotifications();
        return { success: true, data: data.data };
      }
      // Rollback on non-success
      if (previous) {
        setDrives((prev) => prev.map((d) => (d.id === driveId ? previous! : d)));
      }
      return { success: false, error: data.error || "Failed to update placement drive." };
    } catch (e: any) {
      // Rollback
      if (previous) {
        setDrives((prev) => prev.map((d) => (d.id === driveId ? previous! : d)));
      }
      return { success: false, error: e.message || "Network error" };
    }
  };

  const deleteDrive = async (driveId: string) => {
    let previous: DriveData | undefined;
    // Optimistically remove drive from state
    setDrives((prev) => {
      previous = prev.find((d) => d.id === driveId);
      return prev.filter((d) => d.id !== driveId);
    });

    try {
      const res = await fetch(`/api/drives?id=${driveId}`, { method: "DELETE" });
      if (!res.ok && previous) {
        // Rollback
        setDrives((prev) => [...prev, previous!]);
      } else {
        refreshNotifications();
      }
    } catch (e) {
      console.error("Failed to delete drive:", e);
      if (previous) {
        setDrives((prev) => [...prev, previous!]);
      }
    }
  };

  const updateStudentProfile = async (studentId: string, updates: Partial<StudentData>) => {
    let previous: StudentData | undefined;
    // Optimistically update student profile in state
    setStudents((prev) => {
      previous = prev.find((s) => s.id === studentId);
      return prev.map((s) => (s.id === studentId ? { ...s, ...updates } : s));
    });

    try {
      const res = await fetch("/api/students", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, ...updates }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => null);
        if (previous) {
          setStudents((prev) => prev.map((s) => (s.id === studentId ? previous! : s)));
        }
        throw new Error(errJson?.error || "Failed to update student profile.");
      } else {
        const json = await res.json().catch(() => null);
        if (json?.profile) {
          setStudents((prev) =>
            prev.map((s) =>
              s.id === studentId
                ? {
                    ...s,
                    ...updates,
                    ...json.profile,
                    name: updates.name !== undefined ? updates.name : (json.user?.name || s.name),
                    email: updates.email !== undefined ? updates.email : (json.user?.email || s.email),
                  }
                : s
            )
          );
          setCurrentUser((prev: any) => {
            if (!prev || prev.id !== studentId) return prev;
            return {
              ...prev,
              name: updates.name || json.user?.name || prev.name,
              email: updates.email || json.user?.email || prev.email,
              studentProfile: {
                ...(prev.studentProfile || {}),
                ...json.profile,
              },
            };
          });
        }
        refreshNotifications();
      }
    } catch (e) {
      console.error("Failed to update student profile in PostgreSQL:", e);
      if (previous) {
        setStudents((prev) => prev.map((s) => (s.id === studentId ? previous! : s)));
      }
      throw e;
    }
  };

  const bulkAddStudents = async (tenantId: string, newStudents: any[]) => {
    try {
      const res = await fetch("/api/students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tenantId, students: newStudents }),
      });
      const data = await res.json();
      if (data.success) {
        refreshData(true);
        refreshNotifications();
        return { success: true, count: data.count };
      }
      return { success: false, error: data.error };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const freezeStudent = async (studentId: string, isFrozen: boolean, reason?: string, autoUnfreezeAt?: string | null) => {
    let previous: StudentData | undefined;
    // Optimistically toggle frozen state
    setStudents((prev) => {
      previous = prev.find((s) => s.id === studentId);
      return prev.map((s) => (s.id === studentId ? { ...s, isFrozen, frozenReason: reason || null, autoUnfreezeAt: isFrozen ? (autoUnfreezeAt || null) : null } : s));
    });

    try {
      const res = await fetch("/api/students/freeze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, isFrozen, reason, autoUnfreezeAt }),
      });
      const data = await res.json();
      if (data.success) {
        refreshNotifications();
        return { success: true };
      }
      // Rollback
      if (previous) {
        setStudents((prev) => prev.map((s) => (s.id === studentId ? previous! : s)));
      }
      return { success: false, error: data.error || "Failed to update freeze status" };
    } catch (e: any) {
      if (previous) {
        setStudents((prev) => prev.map((s) => (s.id === studentId ? previous! : s)));
      }
      return { success: false, error: e.message || "Network error" };
    }
  };

  const bulkFreezeStudents = async (studentIds: string[], isFrozen: boolean, reason?: string, autoUnfreezeAt?: string | null) => {
    const previous = students;
    // Optimistically toggle frozen state for list
    setStudents((prev) =>
      prev.map((s) => (studentIds.includes(s.id) ? { ...s, isFrozen, frozenReason: reason || null, autoUnfreezeAt: isFrozen ? (autoUnfreezeAt || null) : null } : s))
    );

    try {
      const res = await fetch("/api/students/freeze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds, isFrozen, reason, autoUnfreezeAt }),
      });
      const data = await res.json();
      if (data.success) {
        refreshNotifications();
        return { success: true, count: data.count };
      }
      // Rollback
      setStudents(previous);
      return { success: false, error: data.error || "Failed to bulk update freeze status" };
    } catch (e: any) {
      setStudents(previous);
      return { success: false, error: e.message || "Network error" };
    }
  };

  const applyToDrive = async (driveId: string, studentId: string, customAnswers?: Record<string, string>) => {
    const tempAppId = `temp-app-${Date.now()}`;
    const optimisticApp: ApplicationData = {
      id: tempAppId,
      driveId,
      studentId,
      status: "APPLIED",
      currentRound: 1,
      appliedAt: new Date().toISOString(),
      customAnswers: customAnswers || null,
    };

    // Instant optimistic update
    setApplications((prev) => [optimisticApp, ...prev]);
    setDrives((prev) =>
      prev.map((d) => (d.id === driveId ? { ...d, totalApplicants: (d.totalApplicants || 0) + 1 } : d))
    );

    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driveId, studentId, customAnswers }),
      });
      const data = await res.json();
      if (data.success && data.data) {
        setApplications((prev) =>
          prev.map((a) => (a.id === tempAppId ? { ...a, ...data.data } : a))
        );
        refreshNotifications();
        return { success: true, message: "Application submitted successfully!" };
      } else {
        // Rollback
        setApplications((prev) => prev.filter((a) => a.id !== tempAppId));
        setDrives((prev) =>
          prev.map((d) => (d.id === driveId ? { ...d, totalApplicants: Math.max(0, (d.totalApplicants || 1) - 1) } : d))
        );
        return { success: false, message: data.error || "Failed to submit application." };
      }
    } catch (e: any) {
      // Rollback
      setApplications((prev) => prev.filter((a) => a.id !== tempAppId));
      setDrives((prev) =>
        prev.map((d) => (d.id === driveId ? { ...d, totalApplicants: Math.max(0, (d.totalApplicants || 1) - 1) } : d))
      );
      return { success: false, message: e.message || "Network error" };
    }
  };

  const updateApplicationStatus = async (
    applicationId: string,
    status: ApplicationData["status"],
    currentRound?: number
  ) => {
    let previous: ApplicationData | undefined;
    // Optimistically update application in memory
    setApplications((prev) => {
      previous = prev.find((a) => a.id === applicationId);
      return prev.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              status,
              currentRound: currentRound !== undefined ? currentRound : a.currentRound,
            }
          : a
      );
    });

    try {
      const res = await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, status, currentRound }),
      });
      if (!res.ok && previous) {
        setApplications((prev) => prev.map((a) => (a.id === applicationId ? previous! : a)));
      } else {
        refreshNotifications();
      }
    } catch (e) {
      console.error("Failed to update application status in PostgreSQL:", e);
      if (previous) {
        setApplications((prev) => prev.map((a) => (a.id === applicationId ? previous! : a)));
      }
    }
  };

  const bulkUpdateApplicationStatus = async (
    applicationIds: string[],
    status: ApplicationData["status"],
    currentRound?: number
  ) => {
    const previous = applications;
    setApplications((prev) =>
      prev.map((a) =>
        applicationIds.includes(a.id)
          ? {
              ...a,
              status,
              currentRound: currentRound !== undefined ? currentRound : a.currentRound,
            }
          : a
      )
    );

    try {
      const res = await fetch("/api/applications/bulk-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationIds, status, currentRound }),
      });
      const data = await res.json();
      if (data.success) {
        refreshNotifications();
        refreshData(true);
        return { success: true, count: data.count };
      }
      setApplications(previous);
      return { success: false, error: data.error };
    } catch (e: any) {
      setApplications(previous);
      return { success: false, error: e.message };
    }
  };

  const bulkSelectOffers = async (payload: {
    driveId: string;
    studentIds?: string[];
    selections?: Array<{ studentId?: string; rollNo?: string; ctcLpa?: number; roleTitle?: string }>;
    defaultCtcLpa?: number;
    defaultRoleTitle?: string;
  }) => {
    try {
      const res = await fetch("/api/applications/bulk-select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        refreshData(true);
        refreshNotifications();
        return {
          success: true,
          count: data.count,
          unmatchedRolls: data.unmatchedRolls,
          message: data.message,
        };
      }
      return { success: false, error: data.error || "Failed to process bulk offers" };
    } catch (e: any) {
      return { success: false, error: e.message || "Network error" };
    }
  };

  const uploadOfferLetter = async (applicationId: string, file: File) => {
    try {
      const formData = new FormData();
      formData.append("applicationId", applicationId);
      formData.append("file", file);

      const res = await fetch("/api/applications/offer-letter", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success && data.offerLetterUrl) {
        setApplications((prev) =>
          prev.map((a) => (a.id === applicationId ? { ...a, offerLetterUrl: data.offerLetterUrl } : a))
        );
        refreshNotifications();
        return { success: true, offerLetterUrl: data.offerLetterUrl };
      }
      return { success: false, error: data.error || "Failed to upload offer letter." };
    } catch (e: any) {
      return { success: false, error: e.message || "Network error" };
    }
  };

  const markNotificationAsRead = async (notificationId: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
    );
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notificationId }),
      });
    } catch (e) {
      console.error("Failed to mark notification as read:", e);
    }
  };

  const markAllNotificationsAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
    } catch (e) {
      console.error("Failed to mark all notifications as read:", e);
    }
  };

  return (
    <AppStateContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        currentRole,
        currentTenantId,
        setCurrentTenantId: setSelectedTenantId,
        selectedStudentId,
        setSelectedStudentId,
        tenants,
        drives,
        students,
        applications,
        notifications,
        isLoading,
        activeTenant,
        activeStudent,
        refreshData,
        logout,
        addTenant,
        bulkAddTenants,
        updateTenantSettings,
        deleteTenant,
        addDrive,
        updateDrive,
        deleteDrive,
        updateStudentProfile,
        bulkAddStudents,
        freezeStudent,
        bulkFreezeStudents,
        applyToDrive,
        updateApplicationStatus,
        bulkUpdateApplicationStatus,
        bulkSelectOffers,
        uploadOfferLetter,
        markNotificationAsRead,
        markAllNotificationsAsRead,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within an AppStateProvider");
  }
  return context;
}
