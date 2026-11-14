"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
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
  setCurrentUser: (user: AuthenticatedUser | null) => void;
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
  freezeStudent: (studentId: string, isFrozen: boolean, reason?: string) => Promise<{ success: boolean; error?: string }>;
  bulkFreezeStudents: (studentIds: string[], isFrozen: boolean, reason?: string) => Promise<{ success: boolean; count?: number; error?: string }>;
  applyToDrive: (driveId: string, studentId: string) => Promise<{ success: boolean; message: string }>;
  updateApplicationStatus: (applicationId: string, status: ApplicationData["status"], currentRound?: number) => Promise<void>;
  uploadOfferLetter: (applicationId: string, file: File) => Promise<{ success: boolean; offerLetterUrl?: string; error?: string }>;
  markNotificationAsRead: (notificationId: string) => void;
  markAllNotificationsAsRead: () => void;
}

const AppStateContext = createContext<AppStateContextType | undefined>(undefined);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthenticatedUser | null>(null);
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

  // 1. Fetch Current Logged-in User Session
  const fetchSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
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
  }, []);

  // 2. Refresh Real Data from PostgreSQL Database (Parallel High-Performance Fetch)
  const refreshData = useCallback(async (silent = false) => {
    if (!silent && !tenants.length) setIsLoading(true);
    try {
      // Role-aware data fetching: Students never need the campus-wide student directory
      const isStudentUser = currentUser?.role === "STUDENT";
      const [tenantsRes, drivesRes, studentsRes, appsRes, notifsRes] = await Promise.all([
        fetch("/api/tenants").catch(() => null),
        fetch("/api/drives").catch(() => null),
        isStudentUser ? Promise.resolve(null) : fetch("/api/students").catch(() => null),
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
            branch: u.studentProfile?.branch || "GENERAL",
            batch: u.studentProfile?.batch || 2025,
            gender: u.studentProfile?.gender || "Any",
            cgpa: u.studentProfile?.cgpa || 0.0,
            activeBacklogs: u.studentProfile?.activeBacklogs || 0,
            skills: u.studentProfile?.skills || [],
            resumeName: u.studentProfile?.resumeName || null,
            resumeUrl: u.studentProfile?.resumeUrl || null,
            linkedInUrl: u.studentProfile?.linkedInUrl || null,
            githubUrl: u.studentProfile?.githubUrl || null,
            isPlaced: Boolean(u.studentProfile?.isPlaced),
            placedCompany: u.studentProfile?.placedCompany || null,
            placedPackageLpa: u.studentProfile?.placedPackageLpa || null,
            isFrozen: Boolean(u.studentProfile?.isFrozen),
            frozenReason: u.studentProfile?.frozenReason || null,
            frozenAt: u.studentProfile?.frozenAt || null,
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
  }, [tenants.length]);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
          setNotifications(json.data);
          try { localStorage.setItem("placeflow_cache_notifs", JSON.stringify(json.data)); } catch {}
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    // Instant silent sync on mount
    fetchSession();
    refreshData(true);
  }, [fetchSession, refreshData]);

  useEffect(() => {
    // Background polling for notifications every 3 seconds
    const interval = setInterval(() => {
      refreshNotifications();
    }, 3000);

    return () => clearInterval(interval);
  }, [refreshNotifications]);

  const currentRole = currentUser?.role || null;
  const currentTenantId = selectedTenantId || currentUser?.tenantId || tenants[0]?.id || null;

  const activeTenant: TenantData =
    tenants.find((t) => t.id === currentTenantId) || tenants[0] || DEFAULT_TENANT;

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
          branch: currentUser.studentProfile.branch || "CSE",
          batch: currentUser.studentProfile.batch || 2025,
          gender: currentUser.studentProfile.gender || "Any",
          cgpa: currentUser.studentProfile.cgpa || 0.0,
          activeBacklogs: currentUser.studentProfile.activeBacklogs || 0,
          skills: currentUser.studentProfile.skills || [],
          resumeName: currentUser.studentProfile.resumeName || null,
          resumeUrl: currentUser.studentProfile.resumeUrl || null,
          linkedInUrl: currentUser.studentProfile.linkedInUrl || null,
          githubUrl: currentUser.studentProfile.githubUrl || null,
          isPlaced: Boolean(currentUser.studentProfile.isPlaced),
          placedCompany: currentUser.studentProfile.placedCompany || null,
          placedPackageLpa: currentUser.studentProfile.placedPackageLpa || null,
          isFrozen: Boolean(currentUser.studentProfile.isFrozen),
          frozenReason: currentUser.studentProfile.frozenReason || null,
          frozenAt: currentUser.studentProfile.frozenAt || null,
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
    await fetch("/api/auth/logout", { method: "POST" });
    setCurrentUser(null);
    window.location.href = "/login";
  };

  // Real Database Actions
  const addTenant = async (tenantInput: any) => {
    try {
      const res = await fetch("/api/tenants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tenantInput),
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        return { success: true, data: data.data };
      }
      return { success: false, error: data.error };
    } catch (e: any) {
      return { success: false, error: e.message };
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
        await refreshData();
        return { success: true, count: data.count };
      }
      return { success: false, error: data.error };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const deleteTenant = async (tenantId: string) => {
    try {
      const res = await fetch(`/api/tenants?id=${tenantId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        await refreshData();
        return { success: true, message: data.message };
      }
      return { success: false, error: data.error };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const updateTenantSettings = async (tenantId: string, updates: Partial<TenantData>) => {
    try {
      await fetch("/api/tenants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: tenantId, ...updates }),
      });
      await refreshData();
    } catch (e) {
      console.error("Failed to update tenant in PostgreSQL:", e);
    }
  };

  const addDrive = async (driveInput: any) => {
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
      if (data.success) {
        await refreshData();
        refreshNotifications();
        return { success: true, data: data.data };
      }
      return { success: false, error: data.error };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const updateDrive = async (driveId: string, updates: Partial<DriveData> | any) => {
    // Optimistically update local drive in memory for instantaneous UI response
    setDrives((prev) =>
      prev.map((d) => (d.id === driveId ? { ...d, ...updates } : d))
    );
    try {
      const res = await fetch("/api/drives", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: driveId, ...updates }),
      });
      const data = await res.json();
      if (data.success) {
        refreshData(true);
        refreshNotifications();
        return { success: true, data: data.data };
      }
      refreshData(true);
      refreshNotifications();
      return { success: false, error: data.error };
    } catch (e: any) {
      console.error("Failed to update drive:", e);
      refreshData(true);
      refreshNotifications();
      return { success: false, error: e.message };
    }
  };

  const deleteDrive = async (driveId: string) => {
    // Optimistically remove drive from state
    setDrives((prev) => prev.filter((d) => d.id !== driveId));
    try {
      await fetch(`/api/drives?id=${driveId}`, { method: "DELETE" });
      refreshData(true);
      refreshNotifications();
    } catch (e) {
      console.error("Failed to delete drive:", e);
      refreshData(true);
      refreshNotifications();
    }
  };

  const updateStudentProfile = async (studentId: string, updates: Partial<StudentData>) => {
    // Optimistically update student profile in state
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, ...updates } : s))
    );
    try {
      await fetch("/api/students", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, ...updates }),
      });
      refreshData(true);
      refreshNotifications();
    } catch (e) {
      console.error("Failed to update student profile in PostgreSQL:", e);
      refreshData(true);
      refreshNotifications();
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
        await refreshData(true);
        refreshNotifications();
        return { success: true, count: data.count };
      }
      return { success: false, error: data.error };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  };

  const freezeStudent = async (studentId: string, isFrozen: boolean, reason?: string) => {
    // Optimistically toggle frozen state
    setStudents((prev) =>
      prev.map((s) => (s.id === studentId ? { ...s, isFrozen, frozenReason: reason || null } : s))
    );
    try {
      const res = await fetch("/api/students/freeze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, isFrozen, reason }),
      });
      const data = await res.json();
      if (data.success) {
        refreshData(true);
        refreshNotifications();
        return { success: true };
      }
      refreshData(true);
      refreshNotifications();
      return { success: false, error: data.error || "Failed to update freeze status" };
    } catch (e: any) {
      refreshData(true);
      refreshNotifications();
      return { success: false, error: e.message || "Network error" };
    }
  };

  const bulkFreezeStudents = async (studentIds: string[], isFrozen: boolean, reason?: string) => {
    // Optimistically toggle frozen state for list
    setStudents((prev) =>
      prev.map((s) => (studentIds.includes(s.id) ? { ...s, isFrozen, frozenReason: reason || null } : s))
    );
    try {
      const res = await fetch("/api/students/freeze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentIds, isFrozen, reason }),
      });
      const data = await res.json();
      if (data.success) {
        refreshData(true);
        refreshNotifications();
        return { success: true, count: data.count };
      }
      refreshData(true);
      refreshNotifications();
      return { success: false, error: data.error || "Failed to bulk update freeze status" };
    } catch (e: any) {
      refreshData(true);
      refreshNotifications();
      return { success: false, error: e.message || "Network error" };
    }
  };

  const applyToDrive = async (driveId: string, studentId: string) => {
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driveId, studentId }),
      });
      const data = await res.json();
      if (data.success) {
        refreshData(true);
        refreshNotifications();
        return { success: true, message: "Application submitted successfully to PostgreSQL!" };
      }
      return { success: false, message: data.error || "Failed to submit application." };
    } catch (e: any) {
      return { success: false, message: e.message || "Network error" };
    }
  };

  const updateApplicationStatus = async (
    applicationId: string,
    status: ApplicationData["status"],
    currentRound?: number
  ) => {
    // Optimistically update application in memory
    setApplications((prev) =>
      prev.map((a) =>
        a.id === applicationId
          ? {
              ...a,
              status,
              currentRound: currentRound !== undefined ? currentRound : a.currentRound,
            }
          : a
      )
    );
    try {
      await fetch("/api/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ applicationId, status, currentRound }),
      });
      refreshData(true);
      refreshNotifications();
    } catch (e) {
      console.error("Failed to update application status in PostgreSQL:", e);
      refreshData(true);
      refreshNotifications();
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
      if (data.success) {
        await refreshData();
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
