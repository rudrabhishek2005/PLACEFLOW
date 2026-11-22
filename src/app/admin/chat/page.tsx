"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useAppState } from "@/lib/store-context";
import {
  MessageSquare,
  Search,
  Edit,
  Settings,
  Send,
  Paperclip,
  Check,
  CheckCheck,
  User,
  Building2,
  GraduationCap,
  Sparkles,
  Phone,
  Mail,
  MoreVertical,
  Star,
  Clock,
  Briefcase,
  AlertCircle,
  Plus,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: string;
  isMe: boolean;
  attachmentName?: string;
}

interface ChatConversation {
  id: string;
  name: string;
  initials: string;
  avatarColor: string;
  role: "STUDENT" | "RECRUITER" | "COORDINATOR" | "GROUP";
  subtext: string;
  unreadCount: number;
  isFavorite: boolean;
  lastMessageTime: string;
  messages: ChatMessage[];
}

const INITIAL_CONVERSATIONS: ChatConversation[] = [];

export default function AdminChatPage() {
  const [conversations, setConversations] = useState<ChatConversation[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem("placeflow_chat_conversations");
        if (cached) return JSON.parse(cached);
      } catch {}
    }
    return [];
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("placeflow_chat_conversations", JSON.stringify(conversations));
    }
  }, [conversations]);

  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [filterTab, setFilterTab] = useState<"ALL" | "UNREAD" | "FAVORITES" | "GROUPS" | "RECRUITERS">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [inputText, setInputText] = useState("");

  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.id === activeChatId) || null;
  }, [conversations, activeChatId]);

  // Filtered conversations
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      if (filterTab === "UNREAD" && c.unreadCount === 0) return false;
      if (filterTab === "FAVORITES" && !c.isFavorite) return false;
      if (filterTab === "GROUPS" && c.role !== "GROUP") return false;
      if (filterTab === "RECRUITERS" && c.role !== "RECRUITER") return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return c.name.toLowerCase().includes(q) || c.subtext.toLowerCase().includes(q);
    });
  }, [conversations, filterTab, searchQuery]);

  // Send message
  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || !activeChatId) return;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderId: "tpo",
      senderName: "TPO Officer",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isMe: true,
    };

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === activeChatId) {
          return {
            ...c,
            lastMessageTime: "Just now",
            unreadCount: 0,
            messages: [...c.messages, newMsg],
          };
        }
        return c;
      })
    );

    setInputText("");
  };

  // Toggle favorite
  const handleToggleFavorite = (chatId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, isFavorite: !c.isFavorite } : c))
    );
  };

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col rounded-2xl border border-border/80 bg-card overflow-hidden shadow-sm animate-in fade-in duration-300">
      {/* Top Breadcrumb */}
      <div className="h-12 border-b border-border/70 px-4 flex items-center justify-between bg-muted/20 shrink-0">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Link href="/admin" className="hover:text-primary transition-colors">
            Overview
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <MessageSquare className="w-3.5 h-3.5 text-primary" /> Messages & Chat
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <Link
            href="/admin/partner-network"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20 font-semibold transition-colors"
          >
            <Globe className="w-3.5 h-3.5" /> Inter-Campus TPO Chat
          </Link>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse ml-1" />
          <span>Active</span>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        {/* ========================================================= */}
        {/* LEFT PANE: CONVERSATION DIRECTORY & FILTERS (PlaceFlow layout) */}
        {/* ========================================================= */}
        <div className="w-full sm:w-80 md:w-96 border-r border-border/80 flex flex-col shrink-0 bg-background/50">
          {/* Header & Quick Action icons matching PlaceFlow */}
          <div className="p-3.5 border-b border-border/70 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold tracking-tight text-foreground">Messages</h2>
              <div className="flex items-center gap-1">
                <button
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="Search messages"
                >
                  <Search className="w-4 h-4" />
                </button>
                <button
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="New broadcast"
                  onClick={() =>
                    handleSendMessage(
                      "📢 Attention Students: New placement drive registrations close tonight at 11:59 PM."
                    )
                  }
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  title="Settings"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Filter Pills matching PlaceFlow Screenshot */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs scrollbar-none">
              <button
                onClick={() => setFilterTab("ALL")}
                className={`px-3 py-1 rounded-full font-semibold transition-all shrink-0 ${
                  filterTab === "ALL"
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setFilterTab("UNREAD")}
                className={`px-3 py-1 rounded-full font-semibold transition-all shrink-0 ${
                  filterTab === "UNREAD"
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                Unread
              </button>
              <button
                onClick={() => setFilterTab("FAVORITES")}
                className={`px-3 py-1 rounded-full font-semibold transition-all shrink-0 ${
                  filterTab === "FAVORITES"
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                Favorites
              </button>
              <button
                onClick={() => setFilterTab("GROUPS")}
                className={`px-3 py-1 rounded-full font-semibold transition-all shrink-0 ${
                  filterTab === "GROUPS"
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                Groups
              </button>
              <button
                onClick={() => setFilterTab("RECRUITERS")}
                className={`px-3 py-1 rounded-full font-semibold transition-all shrink-0 ${
                  filterTab === "RECRUITERS"
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                Recruiters
              </button>
            </div>
          </div>

          {/* Conversations Scroll List */}
          <div className="flex-1 overflow-y-auto divide-y divide-border/40">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-xs">
                <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
                No conversations in this filter.
              </div>
            ) : (
              filteredConversations.map((c) => {
                const isActive = c.id === activeChatId;
                const lastMsg = c.messages[c.messages.length - 1];

                return (
                  <div
                    key={c.id}
                    onClick={() => {
                      setActiveChatId(c.id);
                      // mark read
                      setConversations((prev) =>
                        prev.map((item) => (item.id === c.id ? { ...item, unreadCount: 0 } : item))
                      );
                    }}
                    className={`p-3.5 flex items-start gap-3 cursor-pointer transition-colors relative ${
                      isActive ? "bg-muted/80" : "hover:bg-muted/40"
                    }`}
                  >
                    {/* User Avatar with Initials matching PlaceFlow */}
                    <div
                      className={`w-11 h-11 rounded-full ${c.avatarColor} text-white font-bold flex items-center justify-center shrink-0 text-sm shadow-xs`}
                    >
                      {c.initials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="font-bold text-xs sm:text-sm text-foreground truncate">
                          {c.name}
                        </span>
                        <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                          {c.lastMessageTime}
                        </span>
                      </div>

                      <div className="text-[11px] text-muted-foreground truncate font-medium">
                        {c.subtext}
                      </div>

                      <div className="text-xs text-muted-foreground truncate mt-1">
                        {lastMsg ? lastMsg.text : "No messages yet"}
                      </div>
                    </div>

                    {c.unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground font-bold text-[10px] flex items-center justify-center shrink-0 self-center font-mono">
                        {c.unreadCount}
                      </span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ========================================================= */}
        {/* RIGHT PANE: ACTIVE CHAT CONVERSATION OR EMPTY STATE      */}
        {/* ========================================================= */}
        <div className="flex-1 flex flex-col min-w-0 bg-card">
          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="h-16 border-b border-border/70 px-4 flex items-center justify-between bg-card/90 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-full ${activeConversation.avatarColor} text-white font-bold flex items-center justify-center shrink-0 text-xs`}
                  >
                    {activeConversation.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-sm text-foreground truncate">
                        {activeConversation.name}
                      </h3>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-muted border border-border text-muted-foreground">
                        {activeConversation.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{activeConversation.subtext}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleToggleFavorite(activeConversation.id)}
                    className={`p-2 rounded-xl border border-border transition-colors ${
                      activeConversation.isFavorite
                        ? "text-amber-500 bg-amber-500/10 border-amber-500/30"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                    title="Star conversation"
                  >
                    <Star className="w-4 h-4 fill-current" />
                  </button>
                </div>
              </div>

              {/* Message Stream */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-muted/10">
                {activeConversation.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.isMe ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-md p-3.5 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                        m.isMe
                          ? "bg-primary text-primary-foreground rounded-br-xs font-medium"
                          : "bg-card border border-border/80 text-foreground rounded-bl-xs"
                      }`}
                    >
                      {!m.isMe && (
                        <div className="text-[10px] font-bold text-primary mb-1">{m.senderName}</div>
                      )}
                      <div>{m.text}</div>
                    </div>
                    <span className="text-[9px] text-muted-foreground mt-1 px-1 font-mono">
                      {m.timestamp}
                    </span>
                  </div>
                ))}
              </div>

              {/* Fast Action Snippets Bar */}
              <div className="px-4 py-2 border-t border-border/60 bg-muted/20 flex items-center gap-2 overflow-x-auto text-[11px]">
                <span className="text-muted-foreground font-semibold shrink-0">Quick response:</span>
                <button
                  onClick={() => handleSendMessage("Confirmed, your schedule has been finalized.")}
                  className="px-2.5 py-1 rounded-lg bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 transition-colors"
                >
                  Schedule Confirmed
                </button>
                <button
                  onClick={() => handleSendMessage("Please upload your signed offer acceptance letter.")}
                  className="px-2.5 py-1 rounded-lg bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 transition-colors"
                >
                  Request Offer Letter
                </button>
                <button
                  onClick={() => handleSendMessage("Your CGPA change request has been verified by the department.")}
                  className="px-2.5 py-1 rounded-lg bg-card border border-border hover:bg-muted text-muted-foreground hover:text-foreground shrink-0 transition-colors"
                >
                  CGPA Verified
                </button>
              </div>

              {/* Message Composer */}
              <div className="p-3 border-t border-border/80 bg-card flex items-center gap-2 shrink-0">
                <button
                  className="p-2 rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  title="Attach Document or Guidelines"
                >
                  <Paperclip className="w-4 h-4" />
                </button>

                <input
                  type="text"
                  placeholder="Type a message to candidate or recruiter..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSendMessage();
                  }}
                  className="flex-1 bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-xs outline-hidden focus:ring-1 focus:ring-primary"
                />

                <Button
                  onClick={() => handleSendMessage()}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold rounded-xl h-9 px-4 text-xs shadow-xs"
                >
                  <Send className="w-3.5 h-3.5 mr-1" /> Send
                </Button>
              </div>
            </>
          ) : (
            /* Empty State matching PlaceFlow Screenshot */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-card">
              <div className="w-16 h-16 rounded-full bg-muted/60 flex items-center justify-center mb-4 text-muted-foreground">
                <MessageSquare className="w-8 h-8 opacity-40" />
              </div>
              <h3 className="text-base font-bold text-foreground">Select a conversation</h3>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">
                Choose a chat from the list to start messaging with students, recruiters, or placement coordinators.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
