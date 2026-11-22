"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  Globe,
  Briefcase,
  CheckCircle2,
  Search,
  MessageSquare,
  Users,
  Send,
  Building2,
  Sparkles,
  School,
  ShieldCheck,
  Radio,
  Clock,
  ChevronRight,
  Hash,
  AlertCircle,
  HelpCircle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

interface NetworkJob {
  id: string;
  companyName: string;
  roleTitle: string;
  networkTier: "National Consortium" | "Partner Pool" | "Exclusive Campus";
  ctcLpa: number;
  stipend?: number;
  applyDeadline: string;
  eligibleBatches: number[];
  eligibleBranches: string[];
  enabledForCampus: boolean;
  description: string;
}

interface ChatMsg {
  id: string;
  senderId: string;
  senderName: string;
  senderEmail: string;
  senderRole: string;
  campusName: string;
  recipientId: string | null;
  channel: string;
  message: string;
  category: string;
  createdAt: string;
  isMe: boolean;
}

interface TpoDirectoryItem {
  id: string;
  name: string;
  email: string;
  campusName: string;
  subdomain: string;
  isCurrentUser: boolean;
}

const CHANNELS = [
  {
    id: "CONSORTIUM_LOUNGE",
    name: "Consortium Lounge",
    desc: "All-Campus Placement Officers general discussion & announcements",
    icon: Hash,
  },
  {
    id: "POOLED_DRIVES",
    name: "Pooled Recruitment Drives",
    desc: "Coordinating multi-college pooled hiring & student invitations",
    icon: Briefcase,
  },
  {
    id: "RECRUITER_INTEL",
    name: "Recruiter Intel & Verification",
    desc: "Company vetting, package verification, and hiring schedule intel",
    icon: ShieldCheck,
  },
];

const CATEGORIES = [
  { id: "GENERAL", label: "General Discussion" },
  { id: "POOLED_DRIVE", label: "Pooled Drive Invitation" },
  { id: "INTERVIEW_SLOTS", label: "Interview Slot Coordination" },
  { id: "COMPANY_INTEL", label: "Recruiter Intel & Vetting" },
  { id: "URGENT", label: "Urgent Campus Notice" },
];

export default function PartnerNetworkPage() {
  const { activeTenant, currentUser } = useAppState();

  const [activeTab, setActiveTab] = useState<"CHAT" | "JOBS">("CHAT");
  const [selectedChannel, setSelectedChannel] = useState("CONSORTIUM_LOUNGE");
  const [selectedPeer, setSelectedPeer] = useState<TpoDirectoryItem | null>(null);

  // Chat State
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [tpoDirectory, setTpoDirectory] = useState<TpoDirectoryItem[]>([]);
  const [currentCampus, setCurrentCampus] = useState("");
  const [inputText, setInputText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("GENERAL");
  const [isLoadingChat, setIsLoadingChat] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [peerSearchQuery, setPeerSearchQuery] = useState("");
  const chatScrollRef = useRef<HTMLDivElement>(null);

  // Jobs State
  const [jobs, setJobs] = useState<NetworkJob[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_partner_jobs");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });
  const [jobSearchQuery, setJobSearchQuery] = useState("");

  // Fetch chat messages
  const fetchChat = async (silent = false) => {
    if (!silent) setIsLoadingChat(true);
    try {
      const params = new URLSearchParams();
      if (selectedPeer) {
        params.append("peerId", selectedPeer.id);
      } else {
        params.append("channel", selectedChannel);
      }

      const res = await fetch(`/api/partner-network/chat?${params.toString()}`);
      const data = await res.json();
      if (data.success && data.data) {
        setMessages(data.data.messages || []);
        if (data.data.tpoDirectory) setTpoDirectory(data.data.tpoDirectory);
        if (data.data.currentCampus) setCurrentCampus(data.data.currentCampus);
      }
    } catch (err) {
      console.error("Failed to fetch partner chat:", err);
    } finally {
      if (!silent) setIsLoadingChat(false);
    }
  };

  useEffect(() => {
    fetchChat();
  }, [selectedChannel, selectedPeer]);

  // Polling every 4 seconds for real-time inter-campus chat
  useEffect(() => {
    const timer = setInterval(() => {
      fetchChat(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [selectedChannel, selectedPeer]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isSending) return;

    const text = inputText.trim();
    setIsSending(true);

    try {
      const res = await fetch("/api/partner-network/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          channel: selectedChannel,
          recipientId: selectedPeer ? selectedPeer.id : null,
          category: selectedCategory,
        }),
      });

      const data = await res.json();
      if (data.success && data.data) {
        setInputText("");
        setMessages((prev) => [...prev, data.data]);
        toast.success("Message posted to inter-campus network.");
      } else {
        toast.error(data.error || "Failed to post message.");
      }
    } catch (err: any) {
      toast.error(err.message || "Network error.");
    } finally {
      setIsSending(false);
    }
  };

  const toggleJobEnable = (id: string) => {
    setJobs((prev) => {
      const updated = prev.map((j) => (j.id === id ? { ...j, enabledForCampus: !j.enabledForCampus } : j));
      if (typeof window !== "undefined") {
        localStorage.setItem("placeflow_partner_jobs", JSON.stringify(updated));
      }
      return updated;
    });
  };

  const filteredJobs = jobs.filter(
    (j) =>
      j.companyName.toLowerCase().includes(jobSearchQuery.toLowerCase()) ||
      j.roleTitle.toLowerCase().includes(jobSearchQuery.toLowerCase())
  );

  const filteredPeers = tpoDirectory.filter(
    (p) =>
      !p.isCurrentUser &&
      (p.name.toLowerCase().includes(peerSearchQuery.toLowerCase()) ||
        p.campusName.toLowerCase().includes(peerSearchQuery.toLowerCase()) ||
        p.email.toLowerCase().includes(peerSearchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Breadcrumb & Page Header */}
      <div className="flex items-center justify-between border-b border-border/70 pb-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/admin/drives" className="hover:text-primary transition-colors flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5" /> Jobs
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">Consortium Partner Network</span>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground bg-muted/40 px-3 py-1 rounded-full border border-border/60">
          <School className="w-3.5 h-3.5 text-primary" />
          <span>Active Campus:</span>
          <strong className="text-foreground">{activeTenant.name}</strong>
        </div>
      </div>

      {/* Main Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Globe className="w-7 h-7 text-primary" /> Consortium Partner Network
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Real-time collaboration across campus placement officers, pooled recruitment drives, and recruiter intel.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border/80 self-start sm:self-auto">
          <button
            onClick={() => setActiveTab("CHAT")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "CHAT"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Inter-Campus TPO Chat
          </button>
          <button
            onClick={() => setActiveTab("JOBS")}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              activeTab === "JOBS"
                ? "bg-primary text-primary-foreground font-bold shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Briefcase className="w-4 h-4" /> Consortium Drives ({jobs.length})
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* TAB 1: INTER-CAMPUS TPO CHAT                              */}
      {/* ========================================================= */}
      {activeTab === "CHAT" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-[calc(100vh-280px)] min-h-[580px]">
          {/* Left Column: Channels & All-Campus TPO Directory */}
          <div className="lg:col-span-4 flex flex-col gap-4 bg-card rounded-2xl border border-border p-4 overflow-hidden">
            {/* Consortium Channels Section */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 px-1">
                <Radio className="w-3.5 h-3.5 text-primary animate-pulse" /> Consortium Channels
              </div>
              <div className="space-y-1">
                {CHANNELS.map((ch) => {
                  const Icon = ch.icon;
                  const isSelected = !selectedPeer && selectedChannel === ch.id;
                  return (
                    <button
                      key={ch.id}
                      onClick={() => {
                        setSelectedPeer(null);
                        setSelectedChannel(ch.id);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl transition-all flex items-start gap-2.5 ${
                        isSelected
                          ? "bg-primary/10 border border-primary/30 text-primary"
                          : "hover:bg-muted text-muted-foreground hover:text-foreground border border-transparent"
                      }`}
                    >
                      <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold truncate text-foreground">{ch.name}</div>
                        <div className="text-[10px] text-muted-foreground truncate">{ch.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Peer Campus Placement Officers Section */}
            <div className="flex-1 flex flex-col min-h-0 pt-3 border-t border-border">
              <div className="flex items-center justify-between pb-2 px-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-primary" /> Campus TPO Directory
                </div>
                <span className="text-[10px] bg-primary/10 text-primary font-mono font-bold px-2 py-0.5 rounded-full">
                  {filteredPeers.length} Peers
                </span>
              </div>

              {/* Peer Search Input */}
              <div className="relative mb-2">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Find campus placement officer..."
                  value={peerSearchQuery}
                  onChange={(e) => setPeerSearchQuery(e.target.value)}
                  className="w-full bg-muted/40 border border-border rounded-lg pl-8 pr-3 py-1.5 text-[11px] outline-hidden"
                />
              </div>

              {/* TPO List */}
              <div className="flex-1 overflow-y-auto space-y-1 pr-1">
                {filteredPeers.length === 0 ? (
                  <div className="p-4 text-center text-xs text-muted-foreground">
                    No matching placement officers found.
                  </div>
                ) : (
                  filteredPeers.map((peer) => {
                    const isSelected = selectedPeer?.id === peer.id;
                    return (
                      <button
                        key={peer.id}
                        onClick={() => setSelectedPeer(peer)}
                        className={`w-full text-left p-2 rounded-xl transition-all flex items-center gap-2.5 ${
                          isSelected
                            ? "bg-primary text-primary-foreground font-bold shadow-xs"
                            : "hover:bg-muted text-foreground border border-transparent"
                        }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            isSelected ? "bg-white text-primary" : "bg-primary/10 text-primary"
                          }`}
                        >
                          {peer.name.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold truncate">{peer.name}</div>
                          <div
                            className={`text-[10px] truncate ${
                              isSelected ? "text-primary-foreground/80" : "text-muted-foreground"
                            }`}
                          >
                            {peer.campusName}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Chat Feed & Composer */}
          <div className="lg:col-span-8 flex flex-col bg-card rounded-2xl border border-border overflow-hidden">
            {/* Chat Top Banner */}
            <div className="p-3.5 px-5 border-b border-border bg-muted/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                  {selectedPeer ? selectedPeer.name.charAt(0) : <Globe className="w-4 h-4" />}
                </div>
                <div>
                  <div className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    {selectedPeer ? (
                      <>
                        <span>{selectedPeer.name}</span>
                        <span className="text-[10px] font-normal px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                          {selectedPeer.campusName}
                        </span>
                      </>
                    ) : (
                      CHANNELS.find((c) => c.id === selectedChannel)?.name || "Consortium Channel"
                    )}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {selectedPeer
                      ? `Direct TPO Collaboration with ${selectedPeer.email}`
                      : CHANNELS.find((c) => c.id === selectedChannel)?.desc}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fetchChat()}
                  className="h-7 text-xs gap-1 text-muted-foreground hover:text-foreground"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingChat ? "animate-spin" : ""}`} /> Refresh
                </Button>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div ref={chatScrollRef} className="flex-1 p-5 overflow-y-auto space-y-4">
              {isLoadingChat && messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-xs text-muted-foreground gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <span>Loading consortium chat messages...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 text-muted-foreground">
                  <MessageSquare className="w-10 h-10 mb-2 opacity-30 text-primary" />
                  <div className="font-bold text-sm text-foreground">No Messages in this Channel Yet</div>
                  <p className="text-xs max-w-sm mt-1">
                    Start the conversation! Share pooled drive opportunities, coordinate interview slots, or ask verified questions to fellow campus placement officers.
                  </p>
                </div>
              ) : (
                messages.map((msg) => (
                  <div key={msg.id} className={`flex flex-col ${msg.isMe ? "items-end" : "items-start"}`}>
                    {/* Header info above bubble */}
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground mb-1 px-1">
                      <span className="font-bold text-foreground">{msg.senderName}</span>
                      <span className="px-1.5 py-0.2 rounded bg-primary/10 text-primary font-semibold text-[9px] border border-primary/20">
                        {msg.campusName}
                      </span>
                      <span>•</span>
                      <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      {msg.category !== "GENERAL" && (
                        <span className="px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-700 dark:text-amber-400 font-semibold text-[9px]">
                          {msg.category.replace("_", " ")}
                        </span>
                      )}
                    </div>

                    {/* Chat Bubble */}
                    <div
                      className={`max-w-[85%] sm:max-w-[70%] p-3.5 rounded-2xl text-xs leading-relaxed shadow-2xs whitespace-pre-wrap break-words ${
                        msg.isMe
                          ? "bg-primary text-primary-foreground font-medium rounded-tr-xs"
                          : "bg-muted/80 text-foreground border border-border rounded-tl-xs"
                      }`}
                    >
                      {msg.message}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Message Composer */}
            <form onSubmit={handleSendMessage} className="p-3.5 border-t border-border bg-card space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-muted-foreground">Topic Tag:</span>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="h-7 rounded-md border border-input bg-background px-2 text-[11px] text-foreground font-medium outline-hidden"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder={
                    selectedPeer
                      ? `Message ${selectedPeer.name} (${selectedPeer.campusName})...`
                      : `Post to ${CHANNELS.find((c) => c.id === selectedChannel)?.name || "channel"}...`
                  }
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  className="flex-1 bg-muted/40 border border-border rounded-xl px-4 py-2.5 text-xs text-foreground outline-hidden focus:border-primary"
                />
                <Button
                  type="submit"
                  disabled={!inputText.trim() || isSending}
                  className="h-10 px-4 rounded-xl gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-bold shrink-0"
                >
                  {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>Send</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* TAB 2: CONSORTIUM DRIVES                                  */}
      {/* ========================================================= */}
      {activeTab === "JOBS" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search consortium partner drives..."
                value={jobSearchQuery}
                onChange={(e) => setJobSearchQuery(e.target.value)}
                className="w-full bg-card border border-border rounded-xl pl-9 pr-4 py-2 text-xs outline-hidden"
              />
            </div>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="p-16 text-center text-muted-foreground text-xs border border-dashed border-border rounded-2xl bg-card">
              <Globe className="w-10 h-10 mx-auto mb-2 opacity-30 text-primary" />
              <h3 className="font-bold text-sm text-foreground">No Consortium Postings Active</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                Nationwide pooled recruitment opportunities enabled for your university will be listed here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredJobs.map((j) => (
                <div
                  key={j.id}
                  className={`p-5 rounded-2xl border transition-all space-y-3 bg-card ${
                    j.enabledForCampus ? "border-primary/50 shadow-sm" : "border-border/80 hover:border-border"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                        {j.networkTier}
                      </span>
                      <h3 className="font-extrabold text-base text-foreground mt-1.5">{j.companyName}</h3>
                      <p className="text-xs font-semibold text-muted-foreground">{j.roleTitle}</p>
                    </div>

                    <div className="text-right">
                      <span className="font-extrabold text-base text-foreground font-mono">{j.ctcLpa} LPA</span>
                      {j.stipend && (
                        <div className="text-[10px] text-primary font-bold font-mono">
                          ₹{j.stipend.toLocaleString()} / mo
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{j.description}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                    <span className="text-[11px] text-muted-foreground">
                      Apply Before: <strong className="text-foreground">{j.applyDeadline}</strong>
                    </span>

                    <Button
                      size="sm"
                      onClick={() => toggleJobEnable(j.id)}
                      className={`text-xs rounded-xl font-bold h-8 px-3.5 transition-all ${
                        j.enabledForCampus
                          ? "bg-primary hover:bg-primary/90 text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {j.enabledForCampus ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active for Campus
                        </>
                      ) : (
                        "Enable for Students"
                      )}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
