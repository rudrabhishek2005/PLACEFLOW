"use client";

import React, { useEffect, useState } from "react";
import { useAppState } from "@/lib/store-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  FileCheck,
  CheckCircle2,
  Clock,
  Award,
  Sparkles,
  Download,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Upload,
  FileText,
  Loader2,
  Check,
} from "lucide-react";
import confetti from "canvas-confetti";
import { downloadFile } from "@/lib/download";
import { EmptyState } from "@/components/ui/empty-state";
import { Building2 } from "lucide-react";

export default function StudentApplicationsPage() {
  const { activeStudent, drives, applications, uploadOfferLetter } = useAppState();

  const [uploadingAppId, setUploadingAppId] = useState<string | null>(null);
  const [uploadFeedback, setUploadFeedback] = useState<{
    appId: string;
    success: boolean;
    message: string;
  } | null>(null);

  const studentApps = applications.filter((a) => a.studentId === activeStudent.id);
  const selectedApp = studentApps.find((a) => a.status === "SELECTED");

  // Fire celebratory confetti if student is selected
  useEffect(() => {
    if (selectedApp) {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  }, [selectedApp]);

  const handleFileUpload = async (applicationId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be reselected if needed
    event.target.value = "";

    // File validation: PDF/DOCX only, max 5MB
    const validExtensions = [".pdf", ".docx", ".doc"];
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (!validExtensions.includes(ext)) {
      setUploadFeedback({
        appId: applicationId,
        success: false,
        message: "Invalid file type. Only PDF and DOCX files are allowed.",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadFeedback({
        appId: applicationId,
        success: false,
        message: "File exceeds the 5MB size limit. Please upload a smaller file.",
      });
      return;
    }

    setUploadingAppId(applicationId);
    setUploadFeedback(null);

    const res = await uploadOfferLetter(applicationId, file);
    setUploadingAppId(null);

    if (res.success) {
      setUploadFeedback({
        appId: applicationId,
        success: true,
        message: "Offer letter uploaded successfully! Your Campus Admin has been notified.",
      });
    } else {
      setUploadFeedback({
        appId: applicationId,
        success: false,
        message: res.error || "Failed to upload offer letter.",
      });
    }
  };

  const downloadOfferLetter = (companyName: string) => {
    const content = `OFFICIAL CAMPUS PLACEMENT OFFER LETTER
-------------------------------------------
Date: ${new Date().toLocaleDateString()}
Candidate: ${activeStudent.name}
Roll No: ${activeStudent.rollNo}
Branch: ${activeStudent.branch}

We are thrilled to offer you the position at ${companyName}.
Welcome to the team!

Verified by PlaceFlow Campus Portal.`;

    const encodedUri = encodeURI("data:text/plain;charset=utf-8," + content);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${companyName}_Offer_Letter_${activeStudent.rollNo}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Application Tracker</h1>
        <p className="text-sm text-muted-foreground">
          Track real-time hiring progress across interview rounds and access released offer letters.
        </p>
      </div>

      {/* Selected / Placed Celebratory Hero Banner */}
      {selectedApp && (
        <Card className="border-primary/40 bg-card rounded-2xl shadow-xs animate-in zoom-in-95">
          <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-2xl shrink-0 shadow-xs border border-primary/20">
                <Award className="w-7 h-7 text-primary" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-primary">
                    Official Selection Announcement
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-foreground">
                  Congratulations! You are Placed at {drives.find((d) => d.id === selectedApp.driveId)?.companyName || "Partner Recruiter"}!
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5 font-mono">
                  Package: <strong className="text-primary font-bold">₹{drives.find((d) => d.id === selectedApp.driveId)?.ctcLpa ? `${drives.find((d) => d.id === selectedApp.driveId)?.ctcLpa} LPA` : "Standard CTC"}</strong> • Role: {drives.find((d) => d.id === selectedApp.driveId)?.roleTitle || "Graduate Trainee"}
                </p>
              </div>
            </div>

            {selectedApp.offerLetterUrl ? (
              <a
                href={selectedApp.offerLetterUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-4 py-2.5 rounded-xl shadow-xs text-xs transition-colors"
              >
                <Download className="w-4 h-4" /> Download Official Offer Letter
              </a>
            ) : (
              <Button
                onClick={() =>
                  downloadOfferLetter(drives.find((d) => d.id === selectedApp.driveId)?.companyName || "Company")
                }
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-2 rounded-xl text-xs shadow-sm"
              >
                <Download className="w-4 h-4" /> Download Confirmation
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Applications List */}
      <div className="space-y-4">
        {studentApps.length === 0 ? (
          <div className="py-12">
            <EmptyState
              icon={FileCheck}
              title="No Submitted Applications"
              description="You haven't submitted applications to any campus recruitment drives yet. Explore eligible drives and apply with one click."
              action={
                <Link href="/student/drives">
                  <Button className="rounded-xl text-xs font-bold gap-1.5 shadow-md shadow-primary/25">
                    Browse Active Drives →
                  </Button>
                </Link>
              }
            />
          </div>
        ) : (
          studentApps.map((app) => {
            const drive = drives.find((d) => d.id === app.driveId);
            if (!drive) return null;

            return (
              <Card key={app.id} className="shadow-xs hover:border-primary/40 transition-all rounded-3xl">
                <CardContent className="p-6 space-y-5">
                  {/* Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-card border border-border p-2 flex items-center justify-center shrink-0 shadow-xs">
                        {drive.companyLogo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={drive.companyLogo} alt={drive.companyName} className="w-full h-full object-contain" />
                        ) : (
                          <Building2 className="w-6 h-6 text-primary" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-foreground">{drive.companyName}</h3>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-secondary text-secondary-foreground font-semibold">
                            {drive.roleTitle}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          CTC: <strong className="text-foreground">₹{drive.ctcLpa ? `${drive.ctcLpa} LPA` : "Competitive"}</strong> • Applied on {new Date(app.appliedAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                        </div>
                      </div>
                    </div>

                    <div>
                      {app.status === "SELECTED" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-primary/10 text-primary border border-primary/20">
                          <CheckCircle2 className="w-3.5 h-3.5 text-primary" /> Selected / Placed
                        </span>
                      ) : app.status === "SHORTLISTED" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold bg-primary/15 text-primary border border-primary/30">
                          <Sparkles className="w-3.5 h-3.5 text-primary" /> Shortlisted for Round {app.currentRound}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground border border-border">
                          <Clock className="w-3.5 h-3.5" /> Under Review (Round {app.currentRound})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Stage-by-Stage Stepper */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground font-mono">
                      Interview & Hiring Pipeline Progress
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                      {drive.rounds.map((round) => {
                        const isPast = round.roundNumber < app.currentRound || app.status === "SELECTED";
                        const isCurrent = round.roundNumber === app.currentRound && app.status !== "SELECTED";

                        return (
                          <div
                            key={round.roundNumber}
                            className={`p-3 rounded-xl border text-xs space-y-1 transition-all ${
                              isPast
                                ? "bg-primary/10 border-primary/30 text-primary font-medium"
                                : isCurrent
                                ? "bg-primary/10 border-primary text-primary font-bold shadow-2xs"
                                : "bg-muted/30 border-border text-muted-foreground opacity-60"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-bold font-mono">Round {round.roundNumber}</span>
                              {isPast && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                              {isCurrent && <Clock className="w-3.5 h-3.5 text-primary animate-spin" />}
                            </div>
                            <div className="font-semibold text-foreground truncate">{round.name}</div>
                            <div className="text-[10px] text-muted-foreground">{round.mode}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Feature 8: Offer Letter Upload Section for Placed Candidates */}
                  {app.status === "SELECTED" && (
                    <div className="pt-3 border-t border-border space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-primary/5 border border-primary/20">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0 mt-0.5 border border-primary/25">
                            <FileText className="w-5 h-5" />
                          </div>
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-xs font-bold text-foreground">
                                Official Company Offer Letter
                              </h4>
                              {app.offerLetterUrl ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-primary bg-primary/15 px-2 py-0.5 rounded-full border border-primary/30">
                                  <Check className="w-3 h-3 text-primary" /> Uploaded &amp; Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-amber-500 bg-amber-500/15 px-2 py-0.5 rounded-full border border-amber-500/30">
                                  Action Required: Upload Letter
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground leading-relaxed">
                              {app.offerLetterUrl
                                ? "Your official offer letter is on file. Campus placement coordinators have been notified."
                                : "Please upload your official signed offer letter (PDF or DOCX, max 5MB). Your campus admin will be notified automatically."}
                            </p>
                          </div>
                        </div>

                        {/* Upload / Download Actions */}
                        <div className="flex items-center gap-2 shrink-0">
                          {app.offerLetterUrl && (
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => downloadFile(app.offerLetterUrl, `Offer_Letter_${drive?.companyName || "Company"}_${activeStudent.rollNo}.pdf`)}
                              className="inline-flex items-center gap-1.5 font-bold text-xs shadow-2xs"
                            >
                              <Download className="w-3.5 h-3.5 text-primary" />
                              <span>View / Download</span>
                            </Button>
                          )}

                          <label className="relative cursor-pointer">
                            <input
                              type="file"
                              accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                              className="hidden"
                              onChange={(e) => handleFileUpload(app.id, e)}
                              disabled={uploadingAppId === app.id}
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant={app.offerLetterUrl ? "outline" : "default"}
                              disabled={uploadingAppId === app.id}
                              className={`text-xs gap-1.5 pointer-events-none ${
                                !app.offerLetterUrl
                                  ? "bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                                  : ""
                              }`}
                            >
                              {uploadingAppId === app.id ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  <span>Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>
                                    {app.offerLetterUrl ? "Replace Document" : "Upload Offer Letter"}
                                  </span>
                                </>
                              )}
                            </Button>
                          </label>
                        </div>
                      </div>

                      {/* Upload status feedback */}
                      {uploadFeedback && uploadFeedback.appId === app.id && (
                        <div
                          className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${
                            uploadFeedback.success
                              ? "bg-primary/10 text-primary border border-primary/30"
                              : "bg-red-500/10 text-red-600 border border-red-500/30"
                          }`}
                        >
                          {uploadFeedback.success ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <AlertCircle className="w-4 h-4 shrink-0" />
                          )}
                          <span>{uploadFeedback.message}</span>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
