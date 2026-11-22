"use client";

import React, { useState, useEffect } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Users,
  UserPlus,
  Shield,
  School,
  GraduationCap,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  Sparkles,
  Download,
  FileSpreadsheet,
  Upload,
  Loader2,
  X,
  AlertTriangle,
  CheckSquare,
  Square,
  Mail,
  Clock,
  ChevronDown,
  Filter,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import {
  saveWorkbookAsXlsx,
  downloadPlatformUsersExcelTemplate,
  parsePlatformUsersExcelFile,
  exportPlatformUsersToExcel,
  ParsedPlatformUserInput,
} from "@/lib/excel";
import { BTECH_BRANCHES, MTECH_BRANCHES } from "@/lib/branches";

export default function SuperAdminUsersPage() {
  const { tenants } = useAppState();

  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("ALL");
  const [filterTenantId, setFilterTenantId] = useState("ALL");

  // Selection state for bulk actions
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);

  // Bulk Excel Upload state
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [parsedBulkUsers, setParsedBulkUsers] = useState<ParsedPlatformUserInput[]>([]);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [isSubmittingBulk, setIsSubmittingBulk] = useState(false);
  const [bulkDefaultTenantId, setBulkDefaultTenantId] = useState("");

  // Delete modal state
  const [userToDelete, setUserToDelete] = useState<{ id: string; name: string; email: string } | null>(null);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Single Create User Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"SUPER_ADMIN" | "COLLEGE_ADMIN" | "STUDENT">("COLLEGE_ADMIN");
  const [tenantId, setTenantId] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [branch, setBranch] = useState("CSE");
  const [batch, setBatch] = useState(new Date().getFullYear().toString());
  const [cgpa, setCgpa] = useState("8.5");
  const [activeBacklogs, setActiveBacklogs] = useState("0");
  const [skills, setSkills] = useState("React, Python, SQL");

  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);
  const [resendingUserId, setResendingUserId] = useState<string | null>(null);

  const showFeedback = (success: boolean, message: string) => {
    setFeedback({ success, message });
    setTimeout(() => setFeedback(null), 6000);
  };

  const handleResendUserEmail = async (u: any) => {
    setResendingUserId(u.id);
    try {
      const res = await fetch("/api/auth/resend-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: u.id }),
      });
      const data = await res.json();
      if (data.success) {
        showFeedback(true, data.message);
      } else {
        showFeedback(false, data.error || "Failed to deliver email.");
      }
    } catch (err: any) {
      showFeedback(false, err.message || "Network error.");
    } finally {
      setResendingUserId(null);
    }
  };

  const [isBulkSendingEmails, setIsBulkSendingEmails] = useState(false);
  const [isBulkResendModalOpen, setIsBulkResendModalOpen] = useState(false);

  const handleBulkResendUserEmails = async () => {
    if (selectedUserIds.length === 0) return;
    setIsBulkSendingEmails(true);
    try {
      const res = await fetch("/api/auth/resend-credentials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userIds: selectedUserIds }),
      });
      const data = await res.json();
      if (data.success) {
        showFeedback(true, data.message);
        toast.success(`Dispatched credentials to ${selectedUserIds.length} user(s).`);
        setSelectedUserIds([]);
      } else {
        showFeedback(false, data.error || "Failed to deliver emails.");
        toast.error(data.error || "Failed to deliver emails.");
      }
    } catch (err: any) {
      showFeedback(false, err.message || "Network error.");
      toast.error(err.message || "Network error.");
    } finally {
      setIsBulkSendingEmails(false);
      setIsBulkResendModalOpen(false);
    }
  };

  // Sync password default when role or email changes
  const handleRoleChange = (newRole: "SUPER_ADMIN" | "COLLEGE_ADMIN" | "STUDENT") => {
    setRole(newRole);
    if (newRole === "SUPER_ADMIN") {
      setPassword("cc_123");
    } else {
      setPassword(email || "");
    }
  };

  const handleEmailChange = (newEmail: string) => {
    setEmail(newEmail);
    if (role !== "SUPER_ADMIN") {
      setPassword(newEmail);
    }
  };

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/superadmin/users");
      const data = await res.json();
      if (data.success) {
        setUsers(data.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
    if (tenants.length > 0 && !tenantId) {
      setTenantId(tenants[0].id);
      setBulkDefaultTenantId(tenants[0].id);
    }
  }, [tenants, tenantId]);

  // Handle single user create
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    try {
      const res = await fetch("/api/superadmin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          tenantId: role === "SUPER_ADMIN" ? null : tenantId,
          rollNo,
          branch,
          batch: parseInt(batch) || new Date().getFullYear(),
          cgpa,
          activeBacklogs,
          skills,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create user.");
      }

      showFeedback(true, data.message);
      await fetchUsers();
      setIsModalOpen(false);
      setName("");
      setEmail("");
      setPassword("");
      setRollNo("");
      setBatch(new Date().getFullYear().toString());
    } catch (err: any) {
      showFeedback(false, err.message);
    }
  };

  // Handle bulk Excel file parse
  const handleExcelFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsParsingExcel(true);
    setUploadedFileName(file.name);

    try {
      const parsed = await parsePlatformUsersExcelFile(file);
      if (parsed.length === 0) {
        showFeedback(false, "No valid user records found in spreadsheet. Ensure columns like Name and Email exist.");
        setParsedBulkUsers([]);
      } else {
        setParsedBulkUsers(parsed);
      }
    } catch (err: any) {
      console.error("Excel parse error:", err);
      showFeedback(false, "Could not parse Excel file. Please use the provided template.");
    } finally {
      setIsParsingExcel(false);
    }
  };

  // Handle bulk user submit
  const handleBulkUsersSubmit = async () => {
    if (parsedBulkUsers.length === 0) return;

    setIsSubmittingBulk(true);
    try {
      const res = await fetch("/api/superadmin/users/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          users: parsedBulkUsers,
          defaultTenantId: bulkDefaultTenantId || (tenants[0]?.id ?? null),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to bulk import users.");
      }

      showFeedback(true, `Successfully imported ${data.count} user accounts into PostgreSQL!`);
      setIsBulkModalOpen(false);
      setParsedBulkUsers([]);
      setUploadedFileName(null);
      await fetchUsers();
    } catch (err: any) {
      showFeedback(false, err.message);
    } finally {
      setIsSubmittingBulk(false);
    }
  };

  // Single user delete (optimistic with Undo)
  const handleConfirmSingleDelete = () => {
    if (!userToDelete) return;
    const target = userToDelete;
    setUserToDelete(null);

    const previousUsers = [...users];
    const previousSelected = [...selectedUserIds];

    setUsers((prev) => prev.filter((u) => u.id !== target.id));
    setSelectedUserIds((prev) => prev.filter((id) => id !== target.id));

    let undone = false;
    toast.action(`Account for ${target.name} deleted`, {
      label: "Undo",
      onClick: () => {
        undone = true;
        setUsers(previousUsers);
        setSelectedUserIds(previousSelected);
        toast.info("User deletion undone");
      },
    });

    setTimeout(async () => {
      if (undone) return;
      try {
        const res = await fetch(`/api/superadmin/users?id=${target.id}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (!data.success) {
          setUsers(previousUsers);
          setSelectedUserIds(previousSelected);
          toast.error(data.error || "Failed to delete user");
        }
      } catch (e: any) {
        setUsers(previousUsers);
        setSelectedUserIds(previousSelected);
        toast.error(e.message || "Failed to delete user");
      }
    }, 5000);
  };

  // Bulk delete selected users (optimistic with Undo)
  const handleConfirmBulkDelete = () => {
    if (selectedUserIds.length === 0) return;
    const targetIds = [...selectedUserIds];
    setIsBulkDeleteModalOpen(false);
    setSelectedUserIds([]);

    const previousUsers = [...users];

    setUsers((prev) => prev.filter((u) => !targetIds.includes(u.id)));

    let undone = false;
    toast.action(`Deleted ${targetIds.length} user accounts`, {
      label: "Undo",
      onClick: () => {
        undone = true;
        setUsers(previousUsers);
        setSelectedUserIds(targetIds);
        toast.info("Bulk deletion undone");
      },
    });

    setTimeout(async () => {
      if (undone) return;
      try {
        const res = await fetch("/api/superadmin/users", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: targetIds }),
        });
        const data = await res.json();
        if (!data.success) {
          setUsers(previousUsers);
          setSelectedUserIds(targetIds);
          toast.error(data.error || "Failed to delete selected users");
        }
      } catch (e: any) {
        setUsers(previousUsers);
        setSelectedUserIds(targetIds);
        toast.error(e.message || "Failed to delete selected users");
      }
    }, 5000);
  };

  // Selection toggles
  const handleToggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      searchTerm === "" ||
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.tenantName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (u.studentProfile?.rollNo && u.studentProfile.rollNo.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (u.studentProfile?.branch && u.studentProfile.branch.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesRole = filterRole === "ALL" || u.role === filterRole;

    const matchesCollege =
      filterTenantId === "ALL" ||
      (filterTenantId === "NO_TENANT" ? !u.tenantId : u.tenantId === filterTenantId);

    return matchesSearch && matchesRole && matchesCollege;
  });

  const handleToggleSelectAll = () => {
    const selectableUsers = filteredUsers.filter((u) => u.email.toLowerCase() !== "cc@placeflow.in");
    const allSelectableIds = selectableUsers.map((u) => u.id);

    const isAllSelected =
      allSelectableIds.length > 0 &&
      allSelectableIds.every((id) => selectedUserIds.includes(id));

    if (isAllSelected) {
      setSelectedUserIds((prev) => prev.filter((id) => !allSelectableIds.includes(id)));
    } else {
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...allSelectableIds])));
    }
  };

  const handleExportUsersToExcel = async () => {
    try {
      const usersToExport = filteredUsers.length > 0 ? filteredUsers : users;
      await exportPlatformUsersToExcel(usersToExport);
      toast.success("Users exported successfully");
    } catch (err) {
      console.error("Export users failed:", err);
      toast.error("Failed to export users");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Platform User Accounts</h1>
          <p className="text-sm text-muted-foreground">
            Manage Super Admins, College Placement Officers, and Students with bulk Excel onboarding and deletion.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportUsersToExcel}
            className="text-xs gap-1.5 shadow-2xs border-primary/40 text-foreground hover:bg-primary/10"
          >
            <Download className="w-4 h-4 text-primary" /> Export Excel
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (filterTenantId !== "ALL" && filterTenantId !== "NO_TENANT") {
                setBulkDefaultTenantId(filterTenantId);
              }
              setIsBulkModalOpen(true);
            }}
            className="text-xs gap-1.5 shadow-2xs border-primary/40 text-foreground hover:bg-primary/10"
          >
            <FileSpreadsheet className="w-4 h-4 text-primary" /> Bulk Upload Users (.xlsx)
          </Button>

          <Button
            size="sm"
            onClick={() => {
              if (filterTenantId !== "ALL" && filterTenantId !== "NO_TENANT") {
                setTenantId(filterTenantId);
              }
              setIsModalOpen(true);
            }}
            className="text-xs gap-1.5 shadow-xs bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
          >
            <UserPlus className="w-4 h-4" /> Add User Account
          </Button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-3.5 rounded-xl border flex items-center justify-between text-xs animate-in fade-in ${feedback.success
              ? "bg-primary/10 border-primary/30 text-primary"
              : "bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300"
            }`}
        >
          <div className="flex items-center gap-2">
            {feedback.success ? (
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="p-1 hover:opacity-75">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* BULK EXCEL UPLOAD MODAL */}
      {isBulkModalOpen && (
        <Card className="border-primary/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Bulk Upload Users via Excel (.xlsx, .csv)</CardTitle>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setIsBulkModalOpen(false);
                  setParsedBulkUsers([]);
                  setUploadedFileName(null);
                }}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <CardDescription className="text-xs">
              Onboard hundreds of Students or Placement Officers at once across any college tenant.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-muted/40 border border-border">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-foreground">Need the User Excel Template?</div>
                <div className="text-[11px] text-muted-foreground">
                  Headers: Name, Email, Role, College, RollNo, Branch, Batch, CGPA, ActiveBacklogs, Skills.
                </div>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <a
                  href="/api/templates/download?type=users&format=xlsx"
                  download="PlaceFlow_Users_Bulk_Template.xlsx"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 shadow-2xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-primary" /> Download Template (.xlsx)
                </a>
                <a
                  href="/api/templates/download?type=users&format=csv"
                  download="PlaceFlow_Users_Bulk_Template.csv"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border border-input bg-background hover:bg-muted text-muted-foreground hover:text-foreground shadow-2xs transition-colors"
                >
                  Download CSV (.csv)
                </a>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Fallback College Workspace</Label>
                <select
                  value={bulkDefaultTenantId}
                  onChange={(e) => setBulkDefaultTenantId(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-2xs"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.subdomain}.placeflow.in)
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground">
                  Applied to rows where the &ldquo;College&rdquo; column is blank.
                </p>
              </div>
            </div>

            {/* Dropzone */}
            <div className="relative border-2 border-dashed border-border hover:border-primary/50 rounded-xl p-6 text-center transition-all bg-muted/20">
              <input
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleExcelFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                disabled={isParsingExcel || isSubmittingBulk}
              />
              <div className="flex flex-col items-center justify-center gap-2">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  {isParsingExcel ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Upload className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-semibold text-foreground">
                    {uploadedFileName ? uploadedFileName : "Click or drag & drop Excel workbook"}
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Supports Microsoft Excel (.xlsx, .xls) and CSV spreadsheets
                  </p>
                </div>
              </div>
            </div>

            {/* Parsed Preview Table */}
            {parsedBulkUsers.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-primary/10 text-primary border border-primary/20">
                    {parsedBulkUsers.length} Account(s) Ready to Onboard
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground"
                    onClick={() => {
                      setParsedBulkUsers([]);
                      setUploadedFileName(null);
                    }}
                  >
                    Clear File
                  </Button>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-lg border border-border">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-muted/80 text-muted-foreground font-semibold border-b border-border sticky top-0">
                      <tr>
                        <th className="p-2.5">Name</th>
                        <th className="p-2.5">Email</th>
                        <th className="p-2.5">Role</th>
                        <th className="p-2.5">College</th>
                        <th className="p-2.5">Academic Record</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {parsedBulkUsers.map((u, idx) => (
                        <tr key={idx} className="hover:bg-muted/30">
                          <td className="p-2.5 font-medium text-foreground">{u.name}</td>
                          <td className="p-2.5 font-mono text-[11px] text-muted-foreground">{u.email}</td>
                          <td className="p-2.5">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${u.role === "SUPER_ADMIN"
                                  ? "bg-primary/15 text-primary border border-primary/25"
                                  : u.role === "COLLEGE_ADMIN"
                                    ? "bg-muted text-foreground border border-border"
                                    : "bg-card text-muted-foreground border border-border"
                                }`}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="p-2.5 text-[11px] text-foreground font-medium">
                            {u.college || "Default Workspace"}
                          </td>
                          <td className="p-2.5 text-[11px] text-muted-foreground">
                            {u.role === "STUDENT" ? (
                              <span>
                                {u.rollNo || "No Roll"} • {u.branch} • CGPA: {u.cgpa}
                              </span>
                            ) : (
                              <span>—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsBulkModalOpen(false);
                  setParsedBulkUsers([]);
                  setUploadedFileName(null);
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleBulkUsersSubmit}
                disabled={parsedBulkUsers.length === 0 || isSubmittingBulk}
                className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
              >
                {isSubmittingBulk ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Importing Accounts...
                  </>
                ) : (
                  <>Import {parsedBulkUsers.length} Users into PostgreSQL</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* SINGLE CREATE USER MODAL */}
      {isModalOpen && (
        <Card className="border-primary/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <CardTitle className="text-lg">Add User Account</CardTitle>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
            <CardDescription className="text-xs">
              Provision single administrative or student accounts into PostgreSQL database.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="role">Account Role *</Label>
                  <select
                    id="role"
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-2xs font-medium"
                  >
                    <option value="COLLEGE_ADMIN">College Placement Officer (TPO)</option>
                    <option value="STUDENT">Student (Candidate)</option>
                    <option value="SUPER_ADMIN">Global Platform Super Admin</option>
                  </select>
                </div>

                {role !== "SUPER_ADMIN" && (
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="tenantId">Assign to College Workspace *</Label>
                    <select
                      id="tenantId"
                      value={tenantId}
                      onChange={(e) => setTenantId(e.target.value)}
                      className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-2xs"
                      required
                    >
                      {tenants.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.subdomain}.placeflow.in)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {role === "COLLEGE_ADMIN" && (
                <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 text-primary text-xs flex items-start gap-2.5">
                  <Mail className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
                  <div className="leading-relaxed">
                    <strong>Campus Placement Officer Welcome Dispatch:</strong> This account will be created with <code className="font-bold bg-primary/20 text-primary px-1 py-0.5 rounded-sm">ACTIVE</code> status. An automated official email containing login credentials (email &amp; secure temporary password) and portal sign-in instructions will be sent directly to their email address.
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g. Dr. Rajesh Kumar or Sneha Rao"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Official Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="e.g. rajesh@university.edu"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Student specific fields */}
              {role === "STUDENT" && (
                <div className="p-3.5 rounded-xl border border-primary/20 bg-primary/5 space-y-3">
                  <div className="text-xs font-semibold text-primary flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4" /> Student Academic Profile
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="rn" className="text-xs">Roll Number</Label>
                      <Input
                        id="rn"
                        placeholder="CB.EN.U4CSE21001"
                        value={rollNo}
                        onChange={(e) => setRollNo(e.target.value)}
                        className="h-8 text-xs font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="br" className="text-xs">Branch</Label>
                      <select
                        id="br"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="w-full h-8 rounded-md border border-input bg-background px-2 text-xs shadow-2xs font-medium focus:outline-none focus:ring-1 focus:ring-primary"
                        required
                      >
                        <optgroup label="B.Tech Branches (Undergraduate)">
                          {BTECH_BRANCHES.map((b) => (
                            <option key={b.code} value={b.code}>
                              {b.code} — {b.name}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label="M.Tech Branches (Postgraduate)">
                          {MTECH_BRANCHES.map((b) => (
                            <option key={b.code} value={b.code}>
                              {b.code} — {b.name}
                            </option>
                          ))}
                        </optgroup>
                        {branch &&
                          !BTECH_BRANCHES.some((b) => b.code === branch) &&
                          !MTECH_BRANCHES.some((b) => b.code === branch) && (
                            <optgroup label="Custom / Other">
                              <option value={branch}>{branch}</option>
                            </optgroup>
                          )}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="batch" className="text-xs">Graduation Batch</Label>
                      <Input
                        id="batch"
                        type="number"
                        placeholder="e.g. 2026"
                        value={batch}
                        onChange={(e) => setBatch(e.target.value)}
                        className="h-8 text-xs font-semibold font-mono"
                        required
                      />
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {[2024, 2025, 2026, 2027, 2028, 2029].map((yr) => (
                          <button
                            type="button"
                            key={yr}
                            onClick={() => setBatch(yr.toString())}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors ${batch === yr.toString()
                                ? "bg-primary text-primary-foreground border-primary font-bold"
                                : "bg-muted/50 text-muted-foreground border-border hover:bg-muted"
                              }`}
                          >
                            {yr}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="cg" className="text-xs">CGPA</Label>
                      <Input
                        id="cg"
                        type="number"
                        step="0.01"
                        value={cgpa}
                        onChange={(e) => setCgpa(e.target.value)}
                        className="h-8 text-xs"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="back" className="text-xs">Active Backlogs</Label>
                      <Input
                        id="back"
                        type="number"
                        value={activeBacklogs}
                        onChange={(e) => setActiveBacklogs(e.target.value)}
                        className="h-8 text-xs"
                        required
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Create User in Database</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* SINGLE DELETE CONFIRMATION DIALOG */}
      <ConfirmDialog
        open={!!userToDelete}
        onOpenChange={(open) => !open && setUserToDelete(null)}
        title="Permanently Delete User Account?"
        description={
          userToDelete
            ? `Are you sure you want to permanently delete the account for ${userToDelete.name} (${userToDelete.email})? This action cannot be undone.`
            : ""
        }
        confirmText="Delete Account"
        onConfirm={handleConfirmSingleDelete}
      />

      {/* BULK DELETE CONFIRMATION DIALOG */}
      <ConfirmDialog
        open={isBulkDeleteModalOpen}
        onOpenChange={setIsBulkDeleteModalOpen}
        title={`Delete ${selectedUserIds.length} Selected Account(s)?`}
        description={`You have selected ${selectedUserIds.length} user account(s) for permanent deletion. Any primary Super Admin accounts will be automatically protected. This action cannot be undone.`}
        confirmText={`Delete ${selectedUserIds.length} Accounts`}
        onConfirm={handleConfirmBulkDelete}
      />

      {/* BULK RESEND CREDENTIALS CONFIRMATION DIALOG */}
      <ConfirmDialog
        open={isBulkResendModalOpen}
        onOpenChange={setIsBulkResendModalOpen}
        title="Email User Login Credentials"
        itemName={`${selectedUserIds.length} Accounts`}
        description={`Generate and email fresh login credentials and portal access instructions to ${selectedUserIds.length} selected user account(s)?`}
        confirmText="Send Login Credentials"
        destructive={false}
        isLoading={isBulkSendingEmails}
        onConfirm={handleBulkResendUserEmails}
      />

      {/* Filters Bar */}
      <Card className="shadow-2xs border border-border">
        <CardContent className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
            {/* Search Input */}
            <div className="lg:col-span-5 relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, roll no, branch, or university..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-8 h-9 text-xs"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* College / Tenant Filter Dropdown */}
            <div className="lg:col-span-4 relative">
              <div className="relative flex items-center">
                <School className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={filterTenantId}
                  onChange={(e) => setFilterTenantId(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background pl-9 pr-8 text-xs shadow-2xs font-medium appearance-none cursor-pointer text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="ALL">All Colleges ({users.length} Users)</option>
                  <option value="NO_TENANT">
                    Global Super Admins ({users.filter((u) => !u.tenantId).length})
                  </option>
                  {tenants.map((t) => {
                    const count = users.filter((u) => u.tenantId === t.id).length;
                    return (
                      <option key={t.id} value={t.id}>
                        {t.name} ({count} users)
                      </option>
                    );
                  })}
                </select>
                <ChevronDown className="w-3.5 h-3.5 absolute right-3 pointer-events-none text-muted-foreground" />
              </div>
            </div>

            {/* Role Filter Dropdown */}
            <div className="lg:col-span-3 relative">
              <div className="relative flex items-center">
                <Shield className="absolute left-3 w-4 h-4 text-muted-foreground pointer-events-none" />
                <select
                  value={filterRole}
                  onChange={(e) => setFilterRole(e.target.value)}
                  className="w-full h-9 rounded-md border border-input bg-background pl-9 pr-8 text-xs shadow-2xs font-medium appearance-none cursor-pointer text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="ALL">All User Roles</option>
                  <option value="SUPER_ADMIN">Super Admins Only</option>
                  <option value="COLLEGE_ADMIN">Placement Officers Only</option>
                  <option value="STUDENT">Students Only</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 absolute right-3 pointer-events-none text-muted-foreground" />
              </div>
            </div>
          </div>

          {/* Active Filters Pill Bar & Results Counter */}
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border/50 flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-foreground">
                Showing <strong className="text-primary font-bold">{filteredUsers.length}</strong> of {users.length} accounts
              </span>
              {filterTenantId !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary font-semibold text-[11px] border border-primary/20">
                  <School className="w-3 h-3" />
                  {filterTenantId === "NO_TENANT"
                    ? "Global Super Admins"
                    : tenants.find((t) => t.id === filterTenantId)?.name || "Selected College"}
                  <button
                    type="button"
                    onClick={() => setFilterTenantId("ALL")}
                    className="hover:opacity-75 ml-0.5"
                    title="Remove college filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {filterRole !== "ALL" && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-secondary-foreground font-semibold text-[11px] border border-border">
                  <Shield className="w-3 h-3" />
                  {filterRole === "SUPER_ADMIN"
                    ? "Super Admin"
                    : filterRole === "COLLEGE_ADMIN"
                      ? "Placement Officer"
                      : "Student"}
                  <button
                    type="button"
                    onClick={() => setFilterRole("ALL")}
                    className="hover:opacity-75 ml-0.5"
                    title="Remove role filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {searchTerm && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted text-muted-foreground font-medium text-[11px] border border-border">
                  &ldquo;{searchTerm}&rdquo;
                  <button
                    type="button"
                    onClick={() => setSearchTerm("")}
                    className="hover:opacity-75 ml-0.5"
                    title="Clear search"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            {(filterTenantId !== "ALL" || filterRole !== "ALL" || searchTerm) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setFilterTenantId("ALL");
                  setFilterRole("ALL");
                  setSearchTerm("");
                }}
                className="h-7 text-xs text-muted-foreground hover:text-foreground px-2"
              >
                Reset All Filters
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sticky Bulk Action Bar */}
      {selectedUserIds.length > 0 && (
        <div className="sticky top-4 z-20 p-3 rounded-xl bg-primary text-primary-foreground shadow-lg flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <CheckSquare className="w-4 h-4" />
            <span>{selectedUserIds.length} user account(s) selected</span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsBulkResendModalOpen(true)}
              disabled={isBulkSendingEmails}
              className="text-xs h-7 gap-1.5 bg-white text-primary hover:bg-white/90 font-semibold"
            >
              {isBulkSendingEmails ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Dispatching...
                </>
              ) : (
                <>
                  <Mail className="w-3.5 h-3.5" /> Email Credentials to Selected ({selectedUserIds.length})
                </>
              )}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedUserIds([])}
              className="text-xs h-7 bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground"
            >
              Deselect All
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="text-xs h-7 gap-1.5 bg-red-600 hover:bg-red-700 text-white"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({selectedUserIds.length})
            </Button>
          </div>
        </div>
      )}

      {/* Users Table */}
      <Card className="shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
              <tr>
                <th className="p-3.5 w-10 text-center">
                  <button
                    onClick={handleToggleSelectAll}
                    title="Select / Deselect All"
                    className="text-muted-foreground hover:text-foreground"
                  >
                    {filteredUsers.length > 0 &&
                      filteredUsers
                        .filter((u) => u.email.toLowerCase() !== "cc@placeflow.in")
                        .every((u) => selectedUserIds.includes(u.id)) ? (
                      <CheckSquare className="w-4 h-4 text-primary" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </button>
                </th>
                <th className="p-3.5">User Details</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">University Workspace</th>
                <th className="p-3.5">Academic Record</th>
                <th className="p-3.5">Created Date</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2 opacity-50" />
                    Loading users from database...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-muted-foreground">
                    <div className="max-w-md mx-auto space-y-3">
                      <School className="w-9 h-9 mx-auto text-muted-foreground/40" />
                      <div className="font-semibold text-foreground text-sm">No Accounts Found</div>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {filterTenantId !== "ALL"
                          ? `No user accounts found under ${
                              filterTenantId === "NO_TENANT"
                                ? "Global Platform"
                                : tenants.find((t) => t.id === filterTenantId)?.name || "this college"
                            }.`
                          : "No users match your active search and filter criteria."}
                      </p>
                      {(filterTenantId !== "ALL" || filterRole !== "ALL" || searchTerm) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setFilterTenantId("ALL");
                            setFilterRole("ALL");
                            setSearchTerm("");
                          }}
                          className="text-xs mt-1"
                        >
                          Clear All Filters
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const isPrimarySuperAdmin = u.email.toLowerCase() === "cc@placeflow.in";
                  const isSelected = selectedUserIds.includes(u.id);

                  return (
                    <tr
                      key={u.id}
                      className={`hover:bg-muted/30 transition-colors ${isSelected ? "bg-primary/5" : ""
                        }`}
                    >
                      <td className="p-3.5 text-center">
                        {!isPrimarySuperAdmin && (
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelectUser(u.id)}
                            className="w-4 h-4 rounded-sm border-gray-300 text-primary cursor-pointer"
                          />
                        )}
                      </td>

                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary shrink-0">
                            {u.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground flex items-center gap-1.5">
                              {u.name}
                              {isPrimarySuperAdmin && (
                                <span className="text-[10px] text-amber-600 bg-amber-500/10 px-1.5 py-0.2 rounded-xs font-mono font-medium">
                                  Primary Root
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-muted-foreground">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="p-3.5">
                        {u.role === "SUPER_ADMIN" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/15 text-primary border border-primary/25">
                            <Shield className="w-3 h-3" /> Super Admin
                          </span>
                        ) : u.role === "COLLEGE_ADMIN" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-muted text-foreground border border-border">
                            <School className="w-3 h-3" /> Placement Officer
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-card text-muted-foreground border border-border">
                            <GraduationCap className="w-3 h-3" /> Student
                          </span>
                        )}
                      </td>

                      <td className="p-3.5">
                        {u.status === "PENDING" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 border border-amber-500/20">
                            <Clock className="w-3 h-3" /> Pending Gmail
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/20">
                            <CheckCircle2 className="w-3 h-3" /> Active
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 font-medium text-foreground">
                        {u.tenantName || "Global Platform"}
                      </td>

                      <td className="p-3.5">
                        {u.studentProfile ? (
                          <div className="text-[11px] text-muted-foreground flex flex-col gap-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-mono font-bold text-foreground">
                                {u.studentProfile.rollNo}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-primary/10 text-primary font-semibold text-[10px]">
                                {u.studentProfile.branch}
                              </span>
                              <span className="px-1.5 py-0.2 rounded bg-secondary text-secondary-foreground font-semibold text-[10px]">
                                Class of {u.studentProfile.batch || "2026"}
                              </span>
                            </div>
                            <div className="text-[11px]">
                              CGPA: <strong className="text-foreground">{u.studentProfile.cgpa}</strong> • Backlogs: <strong className="text-foreground">{u.studentProfile.activeBacklogs || 0}</strong>
                            </div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="p-3.5 text-muted-foreground font-mono text-[11px]">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>

                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleResendUserEmail(u)}
                            disabled={resendingUserId === u.id}
                            title="Resend welcome login credentials email"
                            className="p-1.5 rounded-lg hover:bg-primary/10 text-primary transition-colors disabled:opacity-50"
                          >
                            {resendingUserId === u.id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Mail className="w-4 h-4" />
                            )}
                          </button>
                          {isPrimarySuperAdmin ? (
                            <span className="text-[10px] text-muted-foreground italic px-2">
                              Protected
                            </span>
                          ) : (
                            <button
                              onClick={() =>
                                setUserToDelete({
                                  id: u.id,
                                  name: u.name,
                                  email: u.email,
                                })
                              }
                              title="Delete User"
                              className="p-1.5 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 text-muted-foreground hover:text-red-600 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
