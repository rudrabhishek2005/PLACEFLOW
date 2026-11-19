"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Send,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  X,
  Loader2,
  Phone,
  Radio,
  Clock,
  MapPin,
  Building2,
  AlertCircle,
  Zap,
} from "lucide-react";
import { formatBroadcastMessage, BroadcastPayload } from "@/lib/broadcast";

interface BroadcastModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultType?: BroadcastPayload["type"];
  companyName: string;
  roleTitle: string;
  roundName?: string;
  venue?: string;
  dateTime?: string;
  deadline?: string;
  targetCount?: number;
  targetStudentIds?: string[];
}

export function BroadcastModal({
  isOpen,
  onClose,
  defaultType = "DRIVE_POSTED",
  companyName,
  roleTitle,
  roundName = "Technical Interview Round",
  venue = "Main Placement Auditorium & Lab 3",
  dateTime = "Tomorrow at 09:30 AM",
  deadline = "Tomorrow at 11:59 PM",
  targetCount = 1,
  targetStudentIds,
}: BroadcastModalProps) {
  const [channel, setChannel] = useState<"WHATSAPP" | "TELEGRAM" | "BOTH">("BOTH");
  const [broadcastType, setBroadcastType] = useState<BroadcastPayload["type"]>(defaultType);
  const [customMsg, setCustomMsg] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("+919876543210");
  const [isSending, setIsSending] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const previewPayload: BroadcastPayload = {
    channel,
    type: broadcastType,
    companyName,
    roleTitle,
    roundName,
    venue,
    dateTime,
    deadline,
    customMessage: customMsg.trim() || undefined,
  };

  const previewText = formatBroadcastMessage(previewPayload);

  const handleSendBroadcast = async () => {
    setIsSending(true);
    setResult(null);

    try {
      const res = await fetch("/api/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          type: broadcastType,
          companyName,
          roleTitle,
          roundName,
          venue,
          dateTime,
          deadline,
          customMessage: customMsg.trim() || undefined,
          recipientPhone,
          targetStudents: targetStudentIds,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setResult({
          success: true,
          message: data.message || `Broadcast delivered to ${targetCount} candidate(s) via ${channel}!`,
        });
      } else {
        setResult({
          success: false,
          message: data.error || "Failed to dispatch broadcast.",
        });
      }
    } catch (err: any) {
      setResult({
        success: false,
        message: err.message || "Network error while sending broadcast.",
      });
    } finally {
      setIsSending(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4">
      <Card className="w-full max-w-3xl border-border shadow-2xl animate-in zoom-in-95 max-h-[92vh] flex flex-col overflow-hidden bg-card">
        {/* Header */}
        <CardHeader className="bg-primary/5 border-b border-border p-5 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shadow-2xs">
                <Radio className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  Instant Mobile Broadcast Engine
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    WhatsApp & Telegram
                  </span>
                </CardTitle>
                <CardDescription className="text-xs text-muted-foreground mt-0.5">
                  Send immediate push alerts to {targetCount} student(s) regarding {companyName}.
                </CardDescription>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="h-8 w-8 p-0">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>

        {/* Content Body: Grid layout (Config left, Mobile preview right) */}
        <CardContent className="p-6 overflow-y-auto space-y-5 flex-1 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Column: Dispatch Controls */}
          <div className="space-y-4">
            {/* Channel Selector */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Broadcast Channel</Label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setChannel("BOTH")}
                  className={`p-2 rounded-xl text-xs font-semibold border transition-all text-center flex items-center justify-center gap-1.5 ${
                    channel === "BOTH"
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-muted text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" /> WhatsApp & Telegram
                </button>
                <button
                  type="button"
                  onClick={() => setChannel("WHATSAPP")}
                  className={`p-2 rounded-xl text-xs font-semibold border transition-all text-center flex items-center justify-center gap-1.5 ${
                    channel === "WHATSAPP"
                      ? "bg-primary text-primary-foreground border-primary shadow-xs"
                      : "bg-muted text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  <MessageSquare className="w-3.5 h-3.5" /> WhatsApp Direct
                </button>
                <button
                  type="button"
                  onClick={() => setChannel("TELEGRAM")}
                  className={`p-2 rounded-xl text-xs font-semibold border transition-all text-center flex items-center justify-center gap-1.5 ${
                    channel === "TELEGRAM"
                      ? "bg-sky-600 text-white border-sky-600 shadow-xs"
                      : "bg-muted text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  <Send className="w-3.5 h-3.5" /> Telegram Channel
                </button>
              </div>
            </div>

            {/* Notification Purpose / Type */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Notification Template</Label>
              <select
                value={broadcastType}
                onChange={(e) => setBroadcastType(e.target.value as any)}
                className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="DRIVE_POSTED">New Drive Announcement (Open for Applications)</option>
                <option value="ROUND_SHORTLIST">Round Shortlist & Interview Call</option>
                <option value="DEADLINE_REMINDER">Urgent Deadline Reminder</option>
                <option value="GENERAL_ANNOUNCEMENT">Custom Placement Announcement</option>
              </select>
            </div>

            {/* Target Details preview */}
            <div className="p-3 rounded-xl bg-muted/40 border border-border text-xs space-y-1.5">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Target Company:</span>
                <strong className="text-foreground">{companyName}</strong>
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Role Title:</span>
                <strong className="text-foreground">{roleTitle}</strong>
              </div>
              {broadcastType === "ROUND_SHORTLIST" && (
                <>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Round:</span>
                    <strong className="text-primary">{roundName}</strong>
                  </div>
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Venue:</span>
                    <span className="text-foreground">{venue}</span>
                  </div>
                </>
              )}
            </div>

            {/* Optional Custom Message Override */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Custom Message (Optional)</Label>
              <textarea
                value={customMsg}
                onChange={(e) => setCustomMsg(e.target.value)}
                placeholder="Leave blank to use the pre-formatted high-impact template above..."
                rows={3}
                className="w-full rounded-md border border-input bg-background p-2.5 text-xs font-mono shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              />
            </div>
          </div>

          {/* Right Column: Live Mobile Message Preview Mockup */}
          <div className="space-y-2 flex flex-col">
            <Label className="text-xs font-semibold flex items-center justify-between">
              <span>Live Phone Notification Mockup</span>
              <span className="text-[10px] text-primary font-bold uppercase">Ready to Dispatch</span>
            </Label>

            {/* Mobile Phone Mockup Card */}
            <div className="flex-1 rounded-2xl border-2 border-border/80 bg-slate-900 text-slate-100 p-4 shadow-xl flex flex-col justify-between relative overflow-hidden">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-[11px] text-slate-400">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full bg-primary animate-ping" />
                  <span className="font-semibold text-slate-200">
                    {channel === "TELEGRAM" ? "Telegram Bot" : "WhatsApp Business"}
                  </span>
                </div>
                <span>Just Now</span>
              </div>

              {/* Message Bubble */}
              <div className="my-3 p-3.5 rounded-xl bg-slate-800/90 border border-slate-700/60 text-xs font-mono whitespace-pre-wrap leading-relaxed text-slate-200 shadow-md">
                {previewText}
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
                <span>PlaceFlow Notification Engine</span>
                <span className="text-primary">✓✓ Delivered</span>
              </div>
            </div>
          </div>
        </CardContent>

        {/* Footer & Feedback Banner */}
        <div className="p-4 border-t border-border bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div>
            {result && (
              <span
                className={`text-xs font-semibold flex items-center gap-1.5 ${
                  result.success ? "text-primary" : "text-red-600"
                }`}
              >
                {result.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                {result.message}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={onClose} className="text-xs">
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSendBroadcast}
              disabled={isSending}
              className="text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-xs"
            >
              {isSending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Dispatching Alerts...
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" /> Dispatch to {targetCount} Student(s)
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
