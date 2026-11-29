"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AtSign,
  BarChart3,
  Bell,
  Bold,
  Bookmark,
  Code,
  ExternalLink,
  FileText,
  FolderOpen,
  Hash,
  Headphones,
  Home,
  Italic,
  Link2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  Paperclip,
  PhoneOff,
  Pin,
  Plus,
  Search,
  Send,
  Star,
  Users,
  X,
} from "lucide-react";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import type { CanvasNode } from "@/data/museumPilot";
import { useSlackStore } from "../store/useSlackStore";
import type { SlackAttachment, SlackPresence } from "../types";
import { MessageRenderer } from "./MessageRenderer";

interface SlackWorkspaceProps {
  compact?: boolean;
  nodes?: CanvasNode[];
  onFocusNode?: (nodeId: string) => void;
}

export function SlackWorkspace({ compact = false, nodes = [], onFocusNode }: SlackWorkspaceProps) {
  const store = useSlackStore();
  const [draft, setDraft] = useState("");
  const [threadDraft, setThreadDraft] = useState("");
  const [alsoBroadcast, setAlsoBroadcast] = useState(false);
  const [pendingAttachments, setPendingAttachments] = useState<SlackAttachment[]>([]);
  const [linkNodeId, setLinkNodeId] = useState("");
  const [showCreateChannel, setShowCreateChannel] = useState(false);
  const [newChName, setNewChName] = useState("");
  const [newChKind, setNewChKind] = useState<"public" | "private">("public");
  const [newChTopic, setNewChTopic] = useState("");
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusEmojiDraft, setStatusEmojiDraft] = useState("🚀");
  const [statusTextDraft, setStatusTextDraft] = useState("");
  const [showPollModal, setShowPollModal] = useState(false);
  const [pollQ, setPollQ] = useState("");
  const [pollOpts, setPollOpts] = useState("Option A, Option B, Option C");
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const feedEndRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    store.hydrate();
  }, [store]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [store.activeChannelId, store.messages.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const currentUser = useMemo(
    () => store.users.find((u) => u.id === store.currentUserId) || store.users[0],
    [store.users, store.currentUserId]
  );

  const activeChannel = useMemo(
    () => store.channels.find((c) => c.id === store.activeChannelId) || store.channels[0],
    [store.channels, store.activeChannelId]
  );

  const channelMessages = useMemo(() => {
    if (store.navSection === "later") return store.messages.filter((m) => m.bookmarked);
    if (store.navSection === "activity") {
      return store.messages.filter(
        (m) =>
          m.text.toLowerCase().includes("@you") ||
          m.replies.length > 0 ||
          Object.keys(m.reactions).length > 0
      );
    }
    return store.messages.filter((m) => m.channelId === activeChannel?.id);
  }, [store.messages, store.navSection, activeChannel?.id]);

  const pinnedMessages = useMemo(
    () => store.messages.filter((m) => m.channelId === activeChannel?.id && m.pinned),
    [store.messages, activeChannel?.id]
  );

  const allFiles = useMemo(
    () =>
      store.messages.flatMap((m) =>
        (m.attachments || []).map((att) => ({ ...att, author: m.authorName, time: m.timeLabel }))
      ),
    [store.messages]
  );

  const searchResults = useMemo(() => {
    const q = store.searchQuery.trim().toLowerCase();
    if (!q) return [];
    return store.messages.filter(
      (m) => m.text.toLowerCase().includes(q) || m.authorName.toLowerCase().includes(q)
    );
  }, [store.messages, store.searchQuery]);

  const activeThreadMsg = useMemo(
    () => store.messages.find((m) => m.id === store.activeThreadMsgId) || null,
    [store.messages, store.activeThreadMsgId]
  );

  const mentionMatches = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    return store.users.filter((u) => u.handle.includes(q) || u.name.toLowerCase().includes(q));
  }, [mentionQuery, store.users]);

  function handleDraftChange(val: string) {
    setDraft(val);
    const match = val.match(/@([a-zA-Z0-9_-]*)$/);
    setMentionQuery(match ? match[1] : null);
  }

  function insertFormatting(prefix: string, suffix: string) {
    setDraft((prev) => `${prev}${prefix}text${suffix}`);
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed && pendingAttachments.length === 0) return;

    // Slash commands!
    if (trimmed === "/shrug") {
      store.sendMessage({ channelId: activeChannel.id, text: "¯\\_(ツ)_/¯" });
      setDraft("");
      return;
    }
    if (trimmed === "/huddle") {
      store.toggleHuddle(activeChannel.id);
      setDraft("");
      return;
    }
    if (trimmed.startsWith("/poll ")) {
      const parts = trimmed.slice(6).split("|").map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        store.sendMessage({
          channelId: activeChannel.id,
          text: "",
          poll: {
            question: parts[0],
            options: parts.slice(1).map((lbl, idx) => ({ id: `opt-${idx}`, label: lbl, voterIds: [] })),
          },
        });
        setDraft("");
        return;
      }
    }

    const linkedNode = nodes.find((n) => n.id === linkNodeId);
    store.sendMessage({
      channelId: activeChannel.id,
      text: trimmed,
      linkedNodeId: linkedNode?.id,
      linkedNodeLabel: linkedNode?.label,
      attachments: pendingAttachments.length > 0 ? pendingAttachments : undefined,
    });
    setDraft("");
    setPendingAttachments([]);
    setLinkNodeId("");
    setMentionQuery(null);
  }

  const publicChannels = store.channels.filter((c) => c.kind !== "dm");
  const dmChannels = store.channels.filter((c) => c.kind === "dm");
  const starredChannels = store.channels.filter((c) => c.starred);

  return (
    <div className="w-full h-full flex flex-col bg-[#0b1120] text-slate-100 overflow-hidden select-text">
      {/* Top Slack Search & Workspace Bar */}
      <header className="h-11 bg-[#1e1028] border-b border-purple-900/50 px-3 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          {!compact && (
            <Link href="/" className="flex items-center gap-2 hover:opacity-90">
              <BuildGridLogo size={22} />
              <span className="font-extrabold text-sm text-white tracking-tight">BuildGrid Slack</span>
            </Link>
          )}
          {compact && <span className="font-bold text-xs text-purple-200">{store.workspaceName}</span>}
        </div>

        {/* Ctrl+K Search Bar */}
        <div className="flex-1 max-w-xl relative">
          <Search className="w-3.5 h-3.5 text-purple-300/70 absolute left-3 top-2" />
          <input
            ref={searchInputRef}
            value={store.searchQuery}
            onChange={(e) => {
              store.setSearchQuery(e.target.value);
              if (e.target.value.trim()) store.setRightPane("search");
              else if (store.rightPane === "search") store.setRightPane("none");
            }}
            placeholder={`Search ${store.workspaceName} (Ctrl+K)...`}
            className="w-full pl-8 pr-3 py-1 rounded-lg bg-purple-950/60 border border-purple-700/40 focus:border-sky-400 focus:outline-none text-xs text-white placeholder:text-purple-300/60"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {compact && (
            <Link
              href="/slack"
              className="px-2 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
              title="Open Full-Screen Slack Workspace"
            >
              Full App <ExternalLink className="w-3 h-3" />
            </Link>
          )}
          {!compact && (
            <Link
              href="/flow-editor"
              className="px-2.5 py-1 rounded-md border border-slate-700 hover:bg-slate-800 text-emerald-300 text-xs font-semibold"
            >
              Flow Editor
            </Link>
          )}
          <button
            onClick={() => {
              setStatusEmojiDraft(currentUser.statusEmoji || "🚀");
              setStatusTextDraft(currentUser.statusText || "");
              setShowStatusModal(true);
            }}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-purple-900/40 text-xs"
            title="Update Presence & Status"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                currentUser.presence === "active"
                  ? "bg-emerald-400"
                  : currentUser.presence === "away"
                    ? "bg-amber-400"
                    : "bg-rose-400"
              }`}
            />
            <span className="hidden sm:inline font-semibold text-white">{currentUser.statusEmoji} {currentUser.name}</span>
          </button>
        </div>
      </header>

      {/* Main 4-Column Slack Body */}
      <div className="flex-1 flex min-h-0">
        {/* 1. Far-Left Workspace Rail */}
        {!compact && (
          <nav className="w-16 bg-[#190d22] border-r border-purple-900/40 flex flex-col items-center py-3 gap-3 shrink-0">
            {[
              { id: "home" as const, icon: <Home className="w-4 h-4" />, label: "Home" },
              { id: "dms" as const, icon: <MessageSquare className="w-4 h-4" />, label: "DMs" },
              { id: "activity" as const, icon: <Bell className="w-4 h-4" />, label: "Activity" },
              { id: "later" as const, icon: <Bookmark className="w-4 h-4" />, label: "Later" },
              { id: "files" as const, icon: <FolderOpen className="w-4 h-4" />, label: "Files" },
            ].map((nav) => (
              <button
                key={nav.id}
                onClick={() => store.setNavSection(nav.id)}
                className="flex flex-col items-center gap-0.5 group"
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${
                    store.navSection === nav.id
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-600/30"
                      : "text-purple-200/70 hover:bg-purple-900/40 hover:text-white"
                  }`}
                >
                  {nav.icon}
                </span>
                <span className="text-[10px] text-purple-200/80">{nav.label}</span>
              </button>
            ))}
          </nav>
        )}

        {/* 2. Channels & DMs Sidebar */}
        <aside className={`${compact ? "w-44" : "w-60"} bg-[#1f122b] border-r border-purple-900/40 flex flex-col shrink-0 text-xs`}>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-4">
            {/* Starred */}
            {starredChannels.length > 0 && (
              <div className="space-y-0.5">
                <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-purple-300/60">Starred</div>
                {starredChannels.map((ch) => (
                  <button
                    key={`star-${ch.id}`}
                    onClick={() => store.setActiveChannel(ch.id)}
                    className={`w-full px-2 py-1 rounded-lg flex items-center gap-1.5 text-left transition ${
                      store.activeChannelId === ch.id && store.navSection === "home"
                        ? "bg-sky-600 text-white font-semibold"
                        : "text-purple-100/85 hover:bg-purple-900/40"
                    }`}
                  >
                    {ch.kind === "private" ? <Lock className="w-3 h-3 shrink-0" /> : <Hash className="w-3 h-3 shrink-0" />}
                    <span className="truncate">{ch.name}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Channels */}
            <div className="space-y-0.5">
              <div className="px-2 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-purple-300/60">
                <span>Channels</span>
                <button
                  onClick={() => setShowCreateChannel(true)}
                  className="p-0.5 rounded hover:bg-purple-800 text-purple-200"
                  title="Create Channel"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
              {publicChannels.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => store.setActiveChannel(ch.id)}
                  className={`w-full px-2 py-1 rounded-lg flex items-center justify-between gap-1.5 text-left transition ${
                    store.activeChannelId === ch.id && store.navSection === "home"
                      ? "bg-sky-600 text-white font-semibold"
                      : "text-purple-100/85 hover:bg-purple-900/40"
                  }`}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {ch.kind === "private" ? <Lock className="w-3 h-3 shrink-0" /> : <Hash className="w-3 h-3 shrink-0" />}
                    <span className={`truncate ${ch.unreadCount > 0 ? "font-bold text-white" : ""}`}>{ch.name}</span>
                  </span>
                  {ch.unreadCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                      {ch.unreadCount}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Direct Messages */}
            <div className="space-y-0.5">
              <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-purple-300/60">Direct Messages</div>
              {dmChannels.map((dm) => (
                <button
                  key={dm.id}
                  onClick={() => store.setActiveChannel(dm.id)}
                  className={`w-full px-2 py-1 rounded-lg flex items-center justify-between gap-1.5 text-left transition ${
                    store.activeChannelId === dm.id && store.navSection === "home"
                      ? "bg-sky-600 text-white font-semibold"
                      : "text-purple-100/85 hover:bg-purple-900/40"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                    <span className="truncate">{dm.name}</span>
                  </span>
                  {dm.unreadCount > 0 && (
                    <span className="px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">{dm.unreadCount}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Live Huddle Card */}
          {store.huddleActive && (
            <div className="m-2 p-2.5 rounded-xl bg-emerald-950/90 border border-emerald-500/40 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  Huddle Live
                </span>
                <span className="text-[10px] text-emerald-200/80">
                  #{store.channels.find((c) => c.id === store.huddleChannelId)?.name}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => store.toggleHuddleMute()}
                  className={`flex-1 py-1 rounded-lg flex items-center justify-center gap-1 text-[10px] font-semibold ${
                    store.huddleMuted ? "bg-rose-500/30 text-rose-200" : "bg-emerald-800/70 text-white"
                  }`}
                >
                  {store.huddleMuted ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                  {store.huddleMuted ? "Muted" : "Mic"}
                </button>
                <button
                  onClick={() => store.toggleHuddleScreenShare()}
                  className={`p-1.5 rounded-lg ${
                    store.huddleScreenShare ? "bg-sky-500 text-white" : "bg-emerald-800/70 text-emerald-100"
                  }`}
                  title="Share Screen"
                >
                  <MonitorUp className="w-3 h-3" />
                </button>
                <button
                  onClick={() => store.toggleHuddle()}
                  className="p-1.5 rounded-lg bg-rose-600 text-white"
                  title="Leave Huddle"
                >
                  <PhoneOff className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </aside>

        {/* 3. Main Channel Feed + Composer */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#0f172a]">
          {/* Channel Header */}
          <div className="h-12 px-4 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-[#0f172a]">
            <div className="flex items-center gap-2 min-w-0">
              {store.navSection === "later" ? (
                <span className="font-extrabold text-sm text-white flex items-center gap-1.5">
                  <Bookmark className="w-4 h-4 text-amber-400" /> Saved for Later
                </span>
              ) : store.navSection === "activity" ? (
                <span className="font-extrabold text-sm text-white flex items-center gap-1.5">
                  <Bell className="w-4 h-4 text-sky-400" /> Workspace Activity
                </span>
              ) : store.navSection === "files" ? (
                <span className="font-extrabold text-sm text-white flex items-center gap-1.5">
                  <FolderOpen className="w-4 h-4 text-emerald-400" /> Shared Files ({allFiles.length})
                </span>
              ) : (
                <>
                  <span className="font-extrabold text-sm text-white flex items-center gap-1 truncate">
                    {activeChannel?.kind === "private" ? (
                      <Lock className="w-3.5 h-3.5 text-amber-400" />
                    ) : activeChannel?.kind === "dm" ? (
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                    ) : (
                      <Hash className="w-4 h-4 text-slate-400" />
                    )}
                    {activeChannel?.name}
                  </span>
                  <button
                    onClick={() => store.toggleStarChannel(activeChannel.id)}
                    className={`p-1 rounded hover:bg-slate-800 ${activeChannel?.starred ? "text-amber-400" : "text-slate-500"}`}
                    title="Star Channel"
                  >
                    <Star className="w-3.5 h-3.5" />
                  </button>
                  <span className="hidden md:inline text-xs text-slate-400 truncate border-l border-slate-800 pl-2">
                    {activeChannel?.topic}
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-xs shrink-0">
              {pinnedMessages.length > 0 && (
                <button
                  onClick={() => store.setRightPane(store.rightPane === "details" ? "none" : "details")}
                  className="px-2 py-1 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Pin className="w-3 h-3" /> {pinnedMessages.length}
                </button>
              )}
              <button
                onClick={() => store.setRightPane(store.rightPane === "canvas" ? "none" : "canvas")}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                  store.rightPane === "canvas"
                    ? "bg-sky-500/20 border-sky-500 text-sky-300"
                    : "border-slate-700 hover:bg-slate-800 text-slate-300"
                }`}
              >
                <FileText className="w-3 h-3" /> Canvas
              </button>
              <button
                onClick={() => store.toggleHuddle(activeChannel.id)}
                className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 ${
                  store.huddleActive && store.huddleChannelId === activeChannel.id
                    ? "bg-emerald-500 text-slate-950 border-emerald-400"
                    : "border-slate-700 hover:bg-slate-800 text-slate-300"
                }`}
              >
                <Headphones className="w-3 h-3" /> Huddle
              </button>
              <button
                onClick={() => store.setRightPane(store.rightPane === "details" ? "none" : "details")}
                className="p-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300"
                title="Members & Pinned"
              >
                <Users className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Messages Feed OR Files View */}
          {store.navSection === "files" ? (
            <div className="flex-1 overflow-y-auto p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3 content-start">
              {allFiles.length === 0 ? (
                <div className="col-span-full text-center text-xs text-slate-400 py-12">
                  No files shared yet. Attach an image or PDF in any channel!
                </div>
              ) : (
                allFiles.map((f) => (
                  <a
                    key={f.id}
                    href={f.dataUrl}
                    download={f.name}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-sky-500 space-y-1.5"
                  >
                    <div className="font-bold text-xs text-white truncate">{f.name}</div>
                    <div className="text-[10px] text-slate-400">
                      Shared by {f.author} • {f.time}
                    </div>
                  </a>
                ))
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto py-3 space-y-1">
              {channelMessages.length === 0 && (
                <div className="px-6 py-12 text-center text-xs text-slate-400">
                  This is the very beginning of <strong className="text-white">#{activeChannel?.name}</strong>. Say hello!
                </div>
              )}
              {channelMessages.map((msg) => (
                <MessageRenderer
                  key={msg.id}
                  msg={msg}
                  currentUserId={store.currentUserId}
                  onReact={(id, em) => store.toggleReaction(id, em)}
                  onOpenThread={(id) => store.setRightPane("thread", id)}
                  onTogglePin={(id) => store.togglePinMessage(id)}
                  onToggleBookmark={(id) => store.toggleBookmarkMessage(id)}
                  onEdit={(id, txt) => store.editMessage(id, txt)}
                  onDelete={(id) => store.deleteMessage(id)}
                  onVotePoll={(id, optId) => store.votePoll(id, optId)}
                  onFocusNode={onFocusNode}
                />
              ))}
              <div ref={feedEndRef} />
            </div>
          )}

          {/* Rich Slack Composer */}
          {store.navSection !== "files" && (
            <form onSubmit={handleSend} className="p-3 pt-1 shrink-0 relative">
              {/* @mention autocomplete popup */}
              {mentionQuery !== null && mentionMatches.length > 0 && (
                <div className="absolute left-4 bottom-full mb-1 w-60 rounded-xl bg-[#0b1120] border border-slate-700 shadow-2xl p-1 z-30">
                  {mentionMatches.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => prev.replace(/@[a-zA-Z0-9_-]*$/, `@${u.handle} `));
                        setMentionQuery(null);
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-500/20 text-left text-xs flex items-center justify-between"
                    >
                      <span className="font-semibold text-white">{u.name}</span>
                      <span className="text-[10px] text-slate-400">@{u.handle}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="rounded-xl bg-slate-900 border border-slate-700 focus-within:border-sky-500 overflow-hidden">
                {/* Formatting Toolbar */}
                <div className="px-2.5 py-1.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-950/50">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => insertFormatting("**", "**")}
                      className="p-1 rounded hover:bg-slate-800 text-slate-300"
                      title="Bold"
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting("*", "*")}
                      className="p-1 rounded hover:bg-slate-800 text-slate-300"
                      title="Italic"
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertFormatting("`", "`")}
                      className="p-1 rounded hover:bg-slate-800 text-slate-300"
                      title="Inline Code"
                    >
                      <Code className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDraftChange(`${draft}@`)}
                      className="p-1 rounded hover:bg-slate-800 text-slate-300"
                      title="Mention Teammate (@)"
                    >
                      <AtSign className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPollModal(true)}
                      className="p-1 rounded hover:bg-slate-800 text-sky-400"
                      title="Create Poll (/poll)"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {nodes.length > 0 && (
                    <div className="flex items-center gap-1 text-[10px]">
                      <Link2 className="w-3 h-3 text-sky-400" />
                      <select
                        value={linkNodeId}
                        onChange={(e) => setLinkNodeId(e.target.value)}
                        className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-slate-200 max-w-[130px]"
                      >
                        <option value="">Link Studio Block...</option>
                        {nodes.map((n) => (
                          <option key={n.id} value={n.id}>
                            {n.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                {/* Pending Attachments */}
                {pendingAttachments.length > 0 && (
                  <div className="px-3 pt-2 flex flex-wrap gap-1.5">
                    {pendingAttachments.map((att) => (
                      <span
                        key={att.id}
                        className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-[11px] inline-flex items-center gap-1"
                      >
                        {att.name}
                        <button
                          type="button"
                          onClick={() => setPendingAttachments((p) => p.filter((x) => x.id !== att.id))}
                          className="text-rose-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <textarea
                  rows={2}
                  value={draft}
                  onChange={(e) => handleDraftChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  placeholder={`Message #${activeChannel?.name}  (try @alex, **bold**, /poll Q | A | B, /shrug)`}
                  className="w-full px-3 py-2 bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none resize-none"
                />

                <div className="px-2.5 py-1.5 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300"
                    title="Attach Image or Document"
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Send
                  </button>
                </div>
              </div>
            </form>
          )}
        </main>

        {/* 4. Right Split Drawer (Thread / Canvas / Details / Search) */}
        {store.rightPane !== "none" && (
          <aside className={`${compact ? "w-64" : "w-80"} bg-[#0b1120] border-l border-slate-800 flex flex-col shrink-0 text-xs`}>
            <div className="h-12 px-3 border-b border-slate-800 flex items-center justify-between">
              <span className="font-bold text-white capitalize">
                {store.rightPane === "thread"
                  ? "Thread"
                  : store.rightPane === "canvas"
                    ? `#${activeChannel?.name} Canvas`
                    : store.rightPane === "search"
                      ? `Search Results (${searchResults.length})`
                      : `About #${activeChannel?.name}`}
              </span>
              <button
                onClick={() => store.setRightPane("none")}
                className="p-1 rounded hover:bg-slate-800 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {store.rightPane === "thread" && activeThreadMsg && (
                <>
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <div className="font-bold" style={{ color: activeThreadMsg.authorColor }}>
                      {activeThreadMsg.authorName}
                    </div>
                    <div className="text-slate-200">{activeThreadMsg.text}</div>
                  </div>
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    {activeThreadMsg.replies.length} Replies
                  </div>
                  <div className="space-y-2">
                    {activeThreadMsg.replies.map((r) => (
                      <div key={r.id} className="p-2 rounded-lg bg-slate-900/70 border border-slate-800/80 space-y-0.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold" style={{ color: r.authorColor }}>
                            {r.authorName}
                          </span>
                          <span className="text-[10px] text-slate-500">{r.timeLabel}</span>
                        </div>
                        <div className="text-slate-200">{r.text}</div>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      store.sendThreadReply(activeThreadMsg.id, threadDraft, alsoBroadcast);
                      setThreadDraft("");
                    }}
                    className="space-y-2 pt-2 border-t border-slate-800"
                  >
                    <input
                      value={threadDraft}
                      onChange={(e) => setThreadDraft(e.target.value)}
                      placeholder="Reply in thread..."
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <input
                        type="checkbox"
                        checked={alsoBroadcast}
                        onChange={(e) => setAlsoBroadcast(e.target.checked)}
                      />
                      Also send to #{activeChannel?.name}
                    </label>
                    <button type="submit" className="w-full py-1.5 rounded-lg bg-purple-600 text-white font-bold">
                      Send Reply
                    </button>
                  </form>
                </>
              )}

              {store.rightPane === "canvas" && activeChannel && (
                <div className="space-y-2 h-full flex flex-col">
                  <p className="text-[11px] text-slate-400">
                    Shared persistent notes &amp; checklists for #{activeChannel.name}:
                  </p>
                  <textarea
                    value={activeChannel.canvasText}
                    onChange={(e) => store.updateChannelCanvas(activeChannel.id, e.target.value)}
                    className="flex-1 min-h-[280px] w-full p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 font-mono leading-relaxed focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}

              {store.rightPane === "details" && activeChannel && (
                <div className="space-y-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1">Topic</div>
                    <input
                      value={activeChannel.topic}
                      onChange={(e) => store.updateChannelTopic(activeChannel.id, e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200"
                    />
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                      Members ({activeChannel.memberIds.length})
                    </div>
                    <div className="space-y-1.5">
                      {store.users
                        .filter((u) => activeChannel.memberIds.includes(u.id))
                        .map((u) => (
                          <div key={u.id} className="flex items-center justify-between p-1.5 rounded-lg bg-slate-900/60">
                            <div>
                              <div className="font-semibold text-white">{u.name}</div>
                              <div className="text-[10px] text-slate-400">{u.role}</div>
                            </div>
                            <span className="text-[10px] text-slate-300">{u.statusEmoji}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                      Pinned Messages ({pinnedMessages.length})
                    </div>
                    {pinnedMessages.map((pm) => (
                      <div key={pm.id} className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 mb-1.5">
                        <div className="font-bold text-amber-300">{pm.authorName}</div>
                        <div className="text-slate-200 line-clamp-3">{pm.text}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {store.rightPane === "search" && (
                <div className="space-y-2">
                  {searchResults.length === 0 ? (
                    <div className="text-slate-400 text-center py-6">No matching messages found.</div>
                  ) : (
                    searchResults.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => store.setActiveChannel(m.channelId)}
                        className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-sky-500 text-left space-y-1"
                      >
                        <div className="flex items-center justify-between text-[10px] text-sky-400">
                          <span>#{store.channels.find((c) => c.id === m.channelId)?.name}</span>
                          <span>{m.timeLabel}</span>
                        </div>
                        <div className="font-bold text-white">{m.authorName}</div>
                        <div className="text-slate-300 line-clamp-2">{m.text}</div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Create Channel Modal */}
      {showCreateChannel && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              store.createChannel(newChName, newChKind, newChTopic);
              setNewChName("");
              setNewChTopic("");
              setShowCreateChannel(false);
            }}
            className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-slate-700 p-5 space-y-4 shadow-2xl"
          >
            <div className="font-bold text-base text-white">Create a Channel</div>
            <div>
              <label className="text-xs text-slate-400">Channel Name</label>
              <input
                autoFocus
                value={newChName}
                onChange={(e) => setNewChName(e.target.value)}
                placeholder="e.g. client-approvals"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400">Visibility</label>
              <div className="grid grid-cols-2 gap-2 mt-1 text-xs">
                <button
                  type="button"
                  onClick={() => setNewChKind("public")}
                  className={`py-2 rounded-lg border font-semibold ${
                    newChKind === "public" ? "border-sky-500 bg-sky-500/20 text-white" : "border-slate-700 text-slate-400"
                  }`}
                >
                  # Public Channel
                </button>
                <button
                  type="button"
                  onClick={() => setNewChKind("private")}
                  className={`py-2 rounded-lg border font-semibold ${
                    newChKind === "private" ? "border-amber-500 bg-amber-500/20 text-white" : "border-slate-700 text-slate-400"
                  }`}
                >
                  🔒 Private Channel
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400">Topic (Optional)</label>
              <input
                value={newChTopic}
                onChange={(e) => setNewChTopic(e.target.value)}
                placeholder="What is this channel about?"
                className="w-full mt-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateChannel(false)}
                className="px-4 py-1.5 rounded-lg border border-slate-700 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">
                Create Channel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* User Status & Presence Modal */}
      {showStatusModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              store.setUserPresence(currentUser.presence, statusEmojiDraft, statusTextDraft);
              setShowStatusModal(false);
            }}
            className="w-full max-w-sm rounded-2xl bg-[#0f172a] border border-slate-700 p-5 space-y-4 shadow-2xl text-xs"
          >
            <div className="font-bold text-sm text-white">Set Your Status &amp; Presence</div>
            <div className="grid grid-cols-3 gap-2">
              {(["active", "away", "dnd"] as SlackPresence[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => store.setUserPresence(p)}
                  className={`py-1.5 rounded-lg border capitalize font-semibold ${
                    currentUser.presence === p ? "border-emerald-500 bg-emerald-500/20 text-white" : "border-slate-700 text-slate-400"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={statusEmojiDraft}
                onChange={(e) => setStatusEmojiDraft(e.target.value)}
                className="w-12 text-center px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700"
              />
              <input
                value={statusTextDraft}
                onChange={(e) => setStatusTextDraft(e.target.value)}
                placeholder="What's your status?"
                className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowStatusModal(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-700"
              >
                Close
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-sky-500 text-white font-bold">
                Save Status
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Poll Creator Modal */}
      {showPollModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const opts = pollOpts.split(",").map((s) => s.trim()).filter(Boolean);
              if (pollQ.trim() && opts.length >= 2) {
                store.sendMessage({
                  channelId: activeChannel.id,
                  text: "",
                  poll: {
                    question: pollQ.trim(),
                    options: opts.map((lbl, i) => ({ id: `opt-${i}`, label: lbl, voterIds: [] })),
                  },
                });
                setPollQ("");
                setShowPollModal(false);
              }
            }}
            className="w-full max-w-md rounded-2xl bg-[#0f172a] border border-slate-700 p-5 space-y-3 shadow-2xl text-xs"
          >
            <div className="font-bold text-sm text-white">Create Channel Poll</div>
            <input
              autoFocus
              value={pollQ}
              onChange={(e) => setPollQ(e.target.value)}
              placeholder="Ask a question..."
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
            />
            <input
              value={pollOpts}
              onChange={(e) => setPollOpts(e.target.value)}
              placeholder="Comma-separated options (e.g. Yes, No, Maybe)"
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowPollModal(false)} className="px-3 py-1.5 rounded-lg border border-slate-700">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold">
                Post Poll
              </button>
            </div>
          </form>
        </div>
      )}

      {/* File attachment input */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              setPendingAttachments((prev) => [
                ...prev,
                {
                  id: `att-${Date.now().toString(36)}`,
                  name: f.name,
                  type: f.type || "application/octet-stream",
                  size: f.size,
                  dataUrl: reader.result as string,
                },
              ]);
            }
          };
          reader.readAsDataURL(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
