"use client";

import React, { useEffect } from "react";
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
} from "lucide-react";
import confetti from "canvas-confetti";

export default function StudentApplicationsPage() {
  const { activeStudent, drives, applications } = useAppState();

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
        <Card className="border-amber-500/40 bg-gradient-to-r from-amber-500/10 via-background to-emerald-500/10 shadow-lg animate-in zoom-in-95">
          <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-600 flex items-center justify-center font-bold text-2xl shrink-0 shadow-xs">
                🏆
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    Official Selection Announcement
                  </span>
                </div>
                <h2 className="text-xl font-extrabold text-foreground">
                  Congratulations! You are Placed at {drives.find((d) => d.id === selectedApp.driveId)?.companyName}!
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Package: <strong className="text-foreground">₹{drives.find((d) => d.id === selectedApp.driveId)?.ctcLpa || "19.5"} LPA</strong> • Role: {drives.find((d) => d.id === selectedApp.driveId)?.roleTitle}
                </p>
              </div>
            </div>

            <Button
              onClick={() =>
                downloadOfferLetter(drives.find((d) => d.id === selectedApp.driveId)?.companyName || "Company")
              }
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-2 shadow-sm"
            >
              <Download className="w-4 h-4" /> Download Offer Letter
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Applications List */}
      <div className="space-y-4">
        {studentApps.length === 0 ? (
          <Card className="p-12 text-center text-muted-foreground">
            <p className="text-sm">You haven&apos;t submitted applications to any drives yet.</p>
            <Link href="/student/drives" className="mt-3 inline-block">
              <Button size="sm">Browse Active Drives</Button>
            </Link>
          </Card>
        ) : (
          studentApps.map((app) => {
            const drive = drives.find((d) => d.id === app.driveId);
            if (!drive) return null;

            return (
              <Card key={app.id} className="shadow-xs hover:border-primary/40 transition-all">
                <CardContent className="p-6 space-y-5">
                  {/* Top Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-muted p-2 flex items-center justify-center border border-border shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={drive.companyLogo || "/placeholder.svg"} alt={drive.companyName} className="w-full h-full object-contain" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-bold text-foreground">{drive.companyName}</h3>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground font-medium">
                            {drive.roleTitle}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          CTC: <strong className="text-foreground">₹{drive.ctcLpa || "12"} LPA</strong> • Applied on {new Date(app.appliedAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div>
                      {app.status === "SELECTED" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Selected / Placed
                        </span>
                      ) : app.status === "SHORTLISTED" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                          <Sparkles className="w-3.5 h-3.5" /> Shortlisted for Round {app.currentRound}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-muted text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" /> Under Review (Round {app.currentRound})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Stage-by-Stage Stepper */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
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
                                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 font-medium"
                                : isCurrent
                                ? "bg-primary/10 border-primary text-primary font-bold shadow-2xs"
                                : "bg-muted/30 border-border text-muted-foreground opacity-60"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] uppercase font-bold">Round {round.roundNumber}</span>
                              {isPast && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                              {isCurrent && <Clock className="w-3.5 h-3.5 text-primary animate-spin" />}
                            </div>
                            <div className="font-semibold text-foreground truncate">{round.name}</div>
                            <div className="text-[10px] text-muted-foreground">{round.mode}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
