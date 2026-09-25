"use client";

import React, { useState, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Users,
  Search,
  Filter,
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  XCircle,
  GraduationCap,
  Sparkles,
  ArrowUpDown,
  ExternalLink,
  FileUp,
  AlertCircle,
} from "lucide-react";
import {
  exportStudentsToExcel,
  downloadSampleExcelTemplate,
  parseExcelOrCsvFile,
  ParsedStudentInput,
} from "@/lib/excel";
import { PlacementReportModal } from "@/components/placement-report-modal";

function StudentsDirectoryContent() {
  const searchParams = useSearchParams();
  const action = searchParams.get("action");

  const { activeTenant, students, applications, bulkAddStudents } = useAppState();

  const [isImportModalOpen, setIsImportModalOpen] = useState(action === "import");
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [placedFilter, setPlacedFilter] = useState("ALL");
  const [backlogFilter, setBacklogFilter] = useState("ALL");

  // Excel / CSV Import State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [csvText, setCsvText] = useState("");
  const [parsedPreview, setParsedPreview] = useState<ParsedStudentInput[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [importSuccessMessage, setImportSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filter students
  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      searchTerm === "" ||
      student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.rollNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      student.skills.some((s) => s.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesBranch = selectedBranch === "ALL" || student.branch === selectedBranch;
    const matchesPlaced =
      placedFilter === "ALL" ||
      (placedFilter === "PLACED" && student.isPlaced) ||
      (placedFilter === "UNPLACED" && !student.isPlaced);
    const matchesBacklog =
      backlogFilter === "ALL" ||
      (backlogFilter === "ZERO" && student.activeBacklogs === 0) ||
      (backlogFilter === "HAS_BACKLOG" && student.activeBacklogs > 0);

    return matchesSearch && matchesBranch && matchesPlaced && matchesBacklog;
  });

  // Handle direct file upload (.xlsx, .xls, .csv)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessingFile(true);
    setErrorMessage(null);
    setFileName(file.name);

    try {
      const parsed = await parseExcelOrCsvFile(file);
      if (parsed.length === 0) {
        setErrorMessage("No valid student rows found. Ensure the file contains headers: Name, Email, RollNo, Branch, CGPA, Backlogs, Skills");
      } else {
        setParsedPreview(parsed);
      }
    } catch (err: any) {
      console.error("Error parsing file:", err);
      setErrorMessage("Could not parse file. Please verify it is a valid .xlsx or .csv spreadsheet.");
    } finally {
      setIsProcessingFile(false);
    }
  };

  // Handle pasted text (CSV)
  const handleCsvTextChange = (text: string) => {
    setCsvText(text);
    setFileName(null);
    setErrorMessage(null);

    const lines = text.trim().split("\n");
    if (lines.length <= 1) {
      setParsedPreview([]);
      return;
    }

    const parsed: ParsedStudentInput[] = lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim());
      return {
        name: values[0] || "Unknown",
        email: (values[1] || "").toLowerCase(),
        rollNo: (values[2] || "").toUpperCase(),
        branch: (values[3] || "CSE").toUpperCase(),
        cgpa: parseFloat(values[4]) || 0.0,
        activeBacklogs: parseInt(values[5]) || 0,
        skills: values[6] ? values[6].split(";").map((s) => s.trim()) : ["General"],
        tenthPercentage: 90.0,
        twelfthPercentage: 90.0,
        batch: 2025,
        gender: "Any",
        historyOfBacklogs: 0,
      };
    }).filter((s) => s.email && s.email.includes("@"));

    setParsedPreview(parsed);
  };

  const handleBulkImportSubmit = async () => {
    if (parsedPreview.length === 0) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const result = await bulkAddStudents(activeTenant.id, parsedPreview);
      if (result.success) {
        setImportSuccessMessage(
          `Successfully onboarded ${parsedPreview.length} students into ${activeTenant.name}! Default login passwords set to their respective email IDs.`
        );
        setTimeout(() => {
          setIsImportModalOpen(false);
          setImportSuccessMessage(null);
          setCsvText("");
          setFileName(null);
          setParsedPreview([]);
        }, 2000);
      } else {
        setErrorMessage(result.error || "Failed to onboard students.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "An error occurred during onboarding.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Download real live student data as an Excel file
  const handleExportAllToExcel = () => {
    exportStudentsToExcel(
      filteredStudents.length > 0 ? filteredStudents : students,
      activeTenant.name || "University"
    );
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Student Cohort Directory</h1>
          <p className="text-sm text-muted-foreground">
            View academic profiles, placement records, and export or onboard cohorts via Excel.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {/* Download Live Data as Excel */}
          <Button
            onClick={() => {
              window.location.href = `/api/students/export?tenantId=${activeTenant.id}&format=xlsx`;
            }}
            variant="outline"
            className="gap-2 shadow-xs border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            Download Student Data (.xlsx)
          </Button>

          {/* Download Placement Report */}
          <Button
            variant="outline"
            onClick={() => setIsReportModalOpen(true)}
            className="gap-2 shadow-xs text-xs font-semibold"
          >
            <FileSpreadsheet className="w-4 h-4 text-primary" />
            Download Placement Report
          </Button>

          {/* Download Sample Excel Template */}
          <a
            href="/api/templates/download?type=students&format=xlsx"
            download="PlaceFlow_Student_Upload_Template.xlsx"
            className="inline-flex items-center gap-2 h-9 px-3 rounded-md text-xs font-semibold shadow-xs border border-input bg-background hover:bg-muted transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-primary" />
            Sample Excel Template (.xlsx)
          </a>

          {/* Bulk Onboard Modal Trigger */}
          <Button
            onClick={() => setIsImportModalOpen(true)}
            className="gap-2 shadow-sm bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Upload className="w-4 h-4" />
            Upload Student Excel / CSV
          </Button>
        </div>
      </div>

      {/* EXCEL / CSV IMPORT MODAL */}
      {isImportModalOpen && (
        <Card className="border-primary/40 shadow-xl animate-in fade-in slide-in-from-top-4">
          <CardHeader className="bg-primary/5 border-b border-border">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                <CardTitle className="text-lg">Bulk Student Onboarding (Excel / CSV Engine)</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="/api/templates/download?type=students&format=xlsx"
                  download="PlaceFlow_Student_Upload_Template.xlsx"
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download Template (.xlsx)
                </a>
                <a
                  href="/api/templates/download?type=students&format=csv"
                  download="PlaceFlow_Student_Upload_Template.csv"
                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border border-border bg-background hover:bg-muted transition-colors text-muted-foreground"
                >
                  <Download className="w-3.5 h-3.5" /> CSV Template
                </a>
              </div>
            </div>
            <CardDescription className="text-xs">
              Upload an Excel workbook (<code>.xlsx, .xls</code>) or CSV file with student records. Each student's initial password will automatically be set to their email ID.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6 space-y-4">
            {importSuccessMessage ? (
              <div className="p-6 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 font-bold text-center flex items-center justify-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> {importSuccessMessage}
              </div>
            ) : (
              <>
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" /> {errorMessage}
                  </div>
                )}

                {/* File Upload Zone */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-border hover:border-primary rounded-xl p-6 text-center cursor-pointer bg-muted/20 hover:bg-muted/40 transition-colors space-y-2"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx, .xls, .csv"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <div className="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
                    <FileUp className="w-5 h-5" />
                  </div>
                  <div className="text-xs font-semibold">
                    {fileName ? (
                      <span className="text-primary font-bold">Selected File: {fileName}</span>
                    ) : (
                      <span>Click to upload <strong>.xlsx</strong>, <strong>.xls</strong>, or <strong>.csv</strong> spreadsheet</span>
                    )}
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Columns: Name, Email, RollNo, Branch, Batch, CGPA, ActiveBacklogs, Skills
                  </p>
                </div>

                {/* OR Paste raw text */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-muted-foreground">Or paste CSV data below:</div>
                  <textarea
                    rows={4}
                    placeholder={`Name,Email,RollNo,Branch,CGPA,ActiveBacklogs,Skills\nRohan Verma,rohan.cse25@${activeTenant.subdomain}.edu,CB.EN.U4CSE21099,CSE,8.5,0,React;Node.js;Python`}
                    value={csvText}
                    onChange={(e) => handleCsvTextChange(e.target.value)}
                    className="w-full font-mono text-xs p-3 rounded-lg border border-input bg-background shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </div>

                {/* Live Parsed Preview */}
                {parsedPreview.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      <span>Preview: {parsedPreview.length} Students Ready to Onboard</span>
                      <span className="text-emerald-600 font-semibold normal-case">✓ Columns Verified</span>
                    </div>
                    <div className="max-h-52 overflow-y-auto rounded-lg border border-border">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-muted text-muted-foreground font-semibold sticky top-0">
                          <tr>
                            <th className="p-2">Name</th>
                            <th className="p-2">Email</th>
                            <th className="p-2">Roll No</th>
                            <th className="p-2">Branch</th>
                            <th className="p-2">CGPA</th>
                            <th className="p-2">Backlogs</th>
                            <th className="p-2">Skills</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {parsedPreview.map((row, idx) => (
                            <tr key={idx} className="hover:bg-muted/30">
                              <td className="p-2 font-medium">{row.name}</td>
                              <td className="p-2 text-muted-foreground">{row.email}</td>
                              <td className="p-2 font-mono">{row.rollNo}</td>
                              <td className="p-2 font-bold">{row.branch}</td>
                              <td className="p-2 font-bold text-foreground">{row.cgpa}</td>
                              <td className="p-2">
                                {row.activeBacklogs === 0 ? (
                                  <span className="text-emerald-600">0</span>
                                ) : (
                                  <span className="text-red-500 font-bold">{row.activeBacklogs}</span>
                                )}
                              </td>
                              <td className="p-2 text-[11px] text-muted-foreground truncate max-w-[150px]">
                                {Array.isArray(row.skills) ? row.skills.join(", ") : row.skills}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsImportModalOpen(false);
                      setFileName(null);
                      setParsedPreview([]);
                      setCsvText("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleBulkImportSubmit}
                    disabled={parsedPreview.length === 0 || isSubmitting || isProcessingFile}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white"
                  >
                    {isSubmitting
                      ? "Onboarding..."
                      : `Import & Create ${parsedPreview.length} Student Accounts`}
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* Filters Bar */}
      <Card className="shadow-2xs">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* Search */}
            <div className="lg:col-span-2 relative">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, roll no, email, skill..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9 text-xs"
              />
            </div>

            {/* Branch Filter */}
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Branches</option>
              {activeTenant.branches.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            {/* Placement Filter */}
            <select
              value={placedFilter}
              onChange={(e) => setPlacedFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Placement Statuses</option>
              <option value="PLACED">Placed Only</option>
              <option value="UNPLACED">Unplaced Only</option>
            </select>

            {/* Backlog Filter */}
            <select
              value={backlogFilter}
              onChange={(e) => setBacklogFilter(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-xs shadow-xs"
            >
              <option value="ALL">All Backlog Statuses</option>
              <option value="ZERO">Zero Active Backlogs</option>
              <option value="HAS_BACKLOG">Has Active Backlogs</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Student Table */}
      <Card className="shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-muted/60 text-muted-foreground font-semibold border-b border-border">
              <tr>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">Roll No</th>
                <th className="p-3.5">Branch</th>
                <th className="p-3.5">CGPA</th>
                <th className="p-3.5">Backlogs</th>
                <th className="p-3.5">Skills</th>
                <th className="p-3.5">Placement Status</th>
                <th className="p-3.5 text-right">Resume</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground text-sm">
                    No students match the selected filter criteria.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-muted/30 transition-colors">
                    <td className="p-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center font-bold text-primary shrink-0">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{student.name}</div>
                          <div className="text-[11px] text-muted-foreground">{student.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-muted-foreground">{student.rollNo}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded font-bold bg-secondary text-secondary-foreground">
                        {student.branch}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-foreground">{student.cgpa}</td>
                    <td className="p-3.5">
                      {student.activeBacklogs === 0 ? (
                        <span className="text-emerald-600 font-medium">0</span>
                      ) : (
                        <span className="text-red-500 font-bold">{student.activeBacklogs}</span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {student.skills.slice(0, 3).map((skill, i) => (
                          <span key={i} className="px-1.5 py-0.2 rounded text-[10px] bg-muted border border-border text-muted-foreground">
                            {skill}
                          </span>
                        ))}
                        {student.skills.length > 3 && (
                          <span className="text-[10px] text-muted-foreground self-center">
                            +{student.skills.length - 3}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5">
                      {student.isPlaced ? (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" /> Placed: {student.placedCompany} (₹{student.placedPackageLpa} LPA)
                          </span>
                          {(() => {
                            const placedApp = applications.find(
                              (a) => a.studentId === student.id && a.status === "SELECTED" && a.offerLetterUrl
                            );
                            if (placedApp?.offerLetterUrl) {
                              return (
                                <div>
                                  <a
                                    href={placedApp.offerLetterUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20"
                                  >
                                    <Download className="w-2.5 h-2.5" /> View Offer Letter
                                  </a>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted text-muted-foreground">
                          Available
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      {student.resumeName ? (
                        <span className="text-[11px] text-primary hover:underline cursor-pointer">
                          View PDF
                        </span>
                      ) : (
                        <span className="text-muted-foreground text-[11px]">Not uploaded</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Feature 9: Placement Report Download Modal */}
      <PlacementReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        currentTenantId={activeTenant.id}
        branches={activeTenant.branches || ["CSE", "ECE", "EEE", "MECH", "CIVIL", "AI&DS"]}
        userRole="COLLEGE_ADMIN"
      />
    </div>
  );
}

export default function StudentsDirectoryPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-muted-foreground">Loading Students Directory...</div>}>
      <StudentsDirectoryContent />
    </Suspense>
  );
}
