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
  Filter,
  Sparkles,
  Download,
} from "lucide-react";
import * as XLSX from "xlsx";
import { saveWorkbookAsXlsx } from "@/lib/excel";

export default function SuperAdminUsersPage() {
  const { tenants } = useAppState();

  const [users, setUsers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("ALL");

  // Create User Form State
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"SUPER_ADMIN" | "COLLEGE_ADMIN" | "STUDENT">("COLLEGE_ADMIN");
  const [tenantId, setTenantId] = useState("");
  const [rollNo, setRollNo] = useState("");
  const [branch, setBranch] = useState("CSE");
  const [batch, setBatch] = useState("2025");
  const [cgpa, setCgpa] = useState("8.5");
  const [activeBacklogs, setActiveBacklogs] = useState("0");
  const [skills, setSkills] = useState("React, Python, SQL");

  const [feedback, setFeedback] = useState<{ success: boolean; message: string } | null>(null);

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
    }
  }, [tenants, tenantId]);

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
          batch,
          cgpa,
          activeBacklogs,
          skills,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create user.");
      }

      setFeedback({ success: true, message: data.message });
      await fetchUsers();
      setTimeout(() => {
        setIsModalOpen(false);
        setFeedback(null);
        setName("");
        setEmail("");
      }, 1500);
    } catch (err: any) {
      setFeedback({ success: false, message: err.message });
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!confirm(`Are you sure you want to permanently delete account for ${userName}?`)) return;

    try {
      const res = await fetch(`/api/superadmin/users?id=${userId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setUsers((prev) => prev.filter((u) => u.id !== userId));
      }
    } catch (e) {
      console.error("Failed to delete user:", e);
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      searchTerm === "" ||
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.tenantName?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = filterRole === "ALL" || u.role === filterRole;

    return matchesSearch && matchesRole;
  });

  const handleExportUsersToExcel = () => {
    const exportData = (filteredUsers.length > 0 ? filteredUsers : users).map((u, idx) => ({
      "S.No": idx + 1,
      "Name": u.name,
      "Email Address (Username)": u.email,
      "Role": u.role,
      "Assigned Workspace": u.tenantName || "Global Platform",
      "Roll No": u.studentProfile?.rollNo || "N/A",
      "Branch": u.studentProfile?.branch || "N/A",
      "CGPA": u.studentProfile?.cgpa || "N/A",
      "Backlogs": u.studentProfile?.activeBacklogs ?? "N/A",
      "Created At": new Date(u.createdAt).toLocaleDateString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    worksheet["!cols"] = [
      { wch: 6 },
      { wch: 25 },
      { wch: 32 },
      { wch: 18 },
      { wch: 28 },
      { wch: 18 },
      { wch: 12 },
      { wch: 10 },
      { wch: 10 },
      { wch: 15 },
    ];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Platform Users");
    saveWorkbookAsXlsx(workbook, `PlaceFlow_Platform_Users_${new Date().toISOString().split("T")[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Platform User Management</h1>
          <p className="text-sm text-muted-foreground">
            Exclusive super administrator console to provision, manage, and audit accounts for all roles.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={handleExportUsersToExcel}
            variant="outline"
            className="gap-2 shadow-xs border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
          >
            <Download className="w-4 h-4 text-emerald-600" /> Download Excel (.xlsx)
          </Button>
          <Button onClick={() => setIsModalOpen(true)} className="gap-2 shadow-sm">
            <UserPlus className="w-4 h-4" /> Provision New Account
          </Button>
        </div>
      </div>

      {/* PROVISION USER MODAL */}
      {isModalOpen && (
        <Card className="border-primary/40 shadow-2xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <CardTitle className="text-lg">Provision New Platform Account</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Directly creates an account and provisions permissions in the Neon PostgreSQL database.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <form onSubmit={handleCreateUser} className="space-y-4">
              {feedback && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    feedback.success
                      ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-600"
                      : "bg-red-500/10 border border-red-500/30 text-red-600"
                  }`}
                >
                  {feedback.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {feedback.message}
                </div>
              )}

              {/* Role & Tenant Select */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="roleSelect" className="text-xs font-bold">User Role *</Label>
                  <select
                    id="roleSelect"
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as any)}
                    className="w-full h-9 rounded-md border border-input bg-background px-3 text-xs shadow-2xs"
                  >
                    <option value="COLLEGE_ADMIN">College Placement Officer (Admin)</option>
                    <option value="STUDENT">Student (Placement Candidate)</option>
                    <option value="SUPER_ADMIN">Super Administrator (Platform Owner)</option>
                  </select>
                </div>

                {role !== "SUPER_ADMIN" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="tenantSelect" className="text-xs font-bold">Assigned University Workspace *</Label>
                    <select
                      id="tenantSelect"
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

              {/* Basic Credentials */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="name" className="text-xs">Full Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g. Dr. Ramesh Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-xs">Email ID *</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@university.edu"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-xs">Initial Password *</Label>
                  <Input
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={role === "SUPER_ADMIN" ? "cc_123" : "Same as email ID"}
                    className="h-9 text-xs font-mono"
                    required
                  />
                  <div className="text-[10px] text-muted-foreground">
                    {role === "SUPER_ADMIN" ? "Default: cc_123" : "Default: User's Email / Username"}
                  </div>
                </div>
              </div>

              {/* Student Specific Fields */}
              {role === "STUDENT" && (
                <div className="p-4 rounded-xl bg-muted/40 border border-border space-y-3 animate-in fade-in">
                  <div className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Student Academic Profile
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="roll" className="text-xs">Roll No</Label>
                      <Input
                        id="roll"
                        placeholder="CB.EN.U4CSE21099"
                        value={rollNo}
                        onChange={(e) => setRollNo(e.target.value)}
                        className="h-8 text-xs font-mono uppercase"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="br" className="text-xs">Branch</Label>
                      <Input
                        id="br"
                        placeholder="CSE"
                        value={branch}
                        onChange={(e) => setBranch(e.target.value)}
                        className="h-8 text-xs uppercase"
                        required
                      />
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
                <Button type="submit">Create User in PostgreSQL</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Filters Bar */}
      <Card className="shadow-2xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search user by name, email, or university..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-2xs"
            >
              <option value="ALL">All User Roles</option>
              <option value="SUPER_ADMIN">Super Admins Only</option>
              <option value="COLLEGE_ADMIN">College Placement Officers Only</option>
              <option value="STUDENT">Students Only</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card className="shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
              <tr>
                <th className="p-3.5">User Details</th>
                <th className="p-3.5">Role</th>
                <th className="p-3.5">University Workspace</th>
                <th className="p-3.5">Academic Record</th>
                <th className="p-3.5">Created Date</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    Loading users from Neon PostgreSQL...
                  </td>
                </tr>
              ) : filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    No users match the search criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary shrink-0">
                          {u.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{u.name}</div>
                          <div className="text-[11px] text-muted-foreground">{u.email}</div>
                        </div>
                      </div>
                    </td>

                    <td className="p-3.5">
                      {u.role === "SUPER_ADMIN" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-600 border border-purple-500/20">
                          <Shield className="w-3 h-3" /> Super Admin
                        </span>
                      ) : u.role === "COLLEGE_ADMIN" ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                          <School className="w-3 h-3" /> Placement Officer
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          <GraduationCap className="w-3 h-3" /> Student
                        </span>
                      )}
                    </td>

                    <td className="p-3.5 font-medium text-foreground">
                      {u.tenantName || "Global Platform"}
                    </td>

                    <td className="p-3.5">
                      {u.studentProfile ? (
                        <div className="text-[11px] text-muted-foreground">
                          <span className="font-mono font-bold text-foreground">{u.studentProfile.rollNo}</span> ({u.studentProfile.branch}) • CGPA: <strong className="text-foreground">{u.studentProfile.cgpa}</strong>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>

                    <td className="p-3.5 text-muted-foreground font-mono text-[11px]">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>

                    <td className="p-3.5 text-right">
                      <button
                        onClick={() => handleDeleteUser(u.id, u.name)}
                        title="Delete User"
                        className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
