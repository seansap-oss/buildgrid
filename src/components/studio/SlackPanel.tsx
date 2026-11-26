"use client";

import React, { useState } from "react";
import { Hash, MessageSquare, Headphones, Send, Link2, SmilePlus } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import type { CanvasNode, CrewMember } from "@/data/museumPilot";

interface SlackMessage {
  id: string;
  channel: string;
  author: string;
  color: string;
  text: string;
  time: string;
  linkedNodeId?: string;
  reactions: Record<string, number>;
  replies: Array<{ id: string; author: string; text: string; time: string }>;
}

interface SlackPanelProps {
  open: boolean;
  onClose: () => void;
  theme: "dark" | "light" | "system";
  activeCrew: CrewMember;
  nodes: CanvasNode[];
  onFocusNode: (nodeId: string) => void;
}

const CHANNELS = ["general", "av-design", "site-install", "procurement"];

const INITIAL_MESSAGES: SlackMessage[] = [
  {
    id: "sm-1",
    channel: "av-design",
    author: "Alex",
    color: "#3b82f6",
    text: "Updated the Dante Stagebox routing for Room 06. Check the DSP Mixer block!",
    time: "10:15 AM",
    linkedNodeId: "n-dsp",
    reactions: { "👍": 2, "🔥": 1 },
    replies: [{ id: "r1", author: "Priya", text: "Looks clean, PoE+ VLAN 30 is ready.", time: "10:18 AM" }],
  },
  {
    id: "sm-2",
    channel: "general",
    author: "Priya",
    color: "#10b981",
    text: "Team huddle in 10 mins to review Ground Floor furniture & AV rack placement.",
    time: "11:00 AM",
    reactions: { "✅": 3 },
    replies: [],
  },
];

export function SlackPanel({ open, onClose, theme, activeCrew, nodes, onFocusNode }: SlackPanelProps) {
  const [activeChannel, setActiveChannel] = useState("av-design");
  const [messages, setMessages] = useState<SlackMessage[]>(INITIAL_MESSAGES);
  const [draft, setDraft] = useState("");
  const [linkNodeId, setLinkNodeId] = useState("");
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [huddleActive, setHuddleActive] = useState(false);

  if (!open) return null;

  const channelMsgs = messages.filter((m) => m.channel === activeChannel);

  function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setMessages((prev) => [
      ...prev,
      {
        id: "sm-" + Date.now().toString(36),
        channel: activeChannel,
        author: activeCrew.name,
        color: activeCrew.color,
        text: draft.trim(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        linkedNodeId: linkNodeId || undefined,
        reactions: {},
        replies: [],
      },
    ]);
    setDraft("");
    setLinkNodeId("");
  }

  function addReaction(msgId: string, emoji: string) {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? { ...m, reactions: { ...m.reactions, [emoji]: (m.reactions[emoji] || 0) + 1 } }
          : m
      )
    );
  }

  function sendReply(msgId: string) {
    if (!replyDraft.trim()) return;
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId
          ? {
              ...m,
              replies: [
                ...m.replies,
                {
                  id: "rep-" + Date.now().toString(36),
                  author: activeCrew.name,
                  text: replyDraft.trim(),
                  time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                },
              ],
            }
          : m
      )
    );
    setReplyDraft("");
    setReplyingTo(null);
  }

  return (
    <FloatingPanel
      title="CrewPulse (Slack Hub)"
      icon={<MessageSquare className="w-3.5 h-3.5 text-purple-400" />}
      defaultX={260}
      defaultY={70}
      defaultW={460}
      defaultH={360}
      minW={300}
      minH={220}
      theme={theme}
      onClose={onClose}
      headerExtra={
        <button
          onClick={() => setHuddleActive((v) => !v)}
          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold inline-flex items-center gap-1 ${
            huddleActive ? "bg-emerald-600 text-white animate-pulse" : "bg-slate-700/60 text-slate-300"
          }`}
          title="Toggle Live Team Huddle"
        >
          <Headphones className="w-3 h-3" /> {huddleActive ? "Huddle ON" : "Huddle"}
        </button>
      }
    >
      <div className="flex h-full gap-2 text-xs">
        {/* Left Sidebar: Channels & DMs */}
        <div className="w-32 shrink-0 border-r border-slate-700/50 pr-2 space-y-2">
          <div className="text-[10px] font-bold uppercase opacity-60">Channels</div>
          <div className="space-y-0.5">
            {CHANNELS.map((ch) => (
              <button
                key={ch}
                onClick={() => setActiveChannel(ch)}
                className={`w-full text-left px-2 py-1 rounded flex items-center gap-1 truncate ${
                  activeChannel === ch ? "bg-purple-600 text-white font-semibold" : "hover:bg-slate-700/30 opacity-80"
                }`}
              >
                <Hash className="w-3 h-3 shrink-0" />
                <span className="truncate">{ch}</span>
              </button>
            ))}
          </div>
          <div className="text-[10px] font-bold uppercase opacity-60 pt-1">Direct Messages</div>
          <div className="space-y-0.5">
            {["dm-alex", "dm-priya"].map((dm) => (
              <button
                key={dm}
                onClick={() => setActiveChannel(dm)}
                className={`w-full text-left px-2 py-1 rounded flex items-center gap-1.5 truncate ${
                  activeChannel === dm ? "bg-purple-600 text-white font-semibold" : "hover:bg-slate-700/30 opacity-80"
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span className="truncate">{dm.replace("dm-", "@")}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right Feed */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {channelMsgs.length === 0 && (
              <div className="opacity-50 text-[11px] py-4 text-center">No messages in #{activeChannel} yet.</div>
            )}
            {channelMsgs.map((msg) => {
              const linked = nodes.find((n) => n.id === msg.linkedNodeId);
              return (
                <div key={msg.id} className="p-2 rounded-lg bg-slate-950/50 border border-slate-800/70 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold" style={{ color: msg.color }}>{msg.author}</span>
                    <span className="text-[10px] opacity-50">{msg.time}</span>
                  </div>
                  <div className="leading-snug">{msg.text}</div>
                  {linked && (
                    <button
                      onClick={() => onFocusNode(linked.id)}
                      className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/40 text-sky-300 text-[10px] inline-flex items-center gap-1 hover:bg-sky-500/25"
                    >
                      <Link2 className="w-2.5 h-2.5" /> Jump to {linked.label}
                    </button>
                  )}

                  {/* Reactions + Reply */}
                  <div className="flex items-center gap-1.5 pt-1 flex-wrap">
                    {Object.entries(msg.reactions).map(([em, count]) => (
                      <button
                        key={em}
                        onClick={() => addReaction(msg.id, em)}
                        className="px-1.5 py-0.5 rounded-full bg-slate-800 text-[10px] hover:bg-slate-700"
                      >
                        {em} {count}
                      </button>
                    ))}
                    <button onClick={() => addReaction(msg.id, "👍")} className="opacity-60 hover:opacity-100 p-0.5" title="React 👍">
                      <SmilePlus className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => setReplyingTo(replyingTo === msg.id ? null : msg.id)}
                      className="text-[10px] text-sky-400 hover:underline ml-auto"
                    >
                      {msg.replies.length > 0 ? `${msg.replies.length} replies` : "Reply"}
                    </button>
                  </div>

                  {msg.replies.length > 0 && (
                    <div className="pl-2.5 border-l-2 border-purple-500/40 space-y-1 mt-1">
                      {msg.replies.map((r) => (
                        <div key={r.id} className="text-[11px]">
                          <span className="font-semibold text-purple-300">{r.author}: </span>
                          <span>{r.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {replyingTo === msg.id && (
                    <div className="flex gap-1 pt-1">
                      <input
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Reply in thread..."
                        className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px]"
                      />
                      <button onClick={() => sendReply(msg.id)} className="px-2 py-1 rounded bg-purple-600 text-white text-[10px] font-semibold">
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Composer */}
          <form onSubmit={sendMessage} className="pt-2 border-t border-slate-700/50 space-y-1">
            <div className="flex gap-1">
              <select
                value={linkNodeId}
                onChange={(e) => setLinkNodeId(e.target.value)}
                className="w-28 px-1.5 py-1 rounded bg-slate-950/60 border border-slate-700 text-[10px]"
                title="Link a canvas block"
              >
                <option value="">Link block...</option>
                {nodes.map((n) => (
                  <option key={n.id} value={n.id}>{n.label}</option>
                ))}
              </select>
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={`Message #${activeChannel}...`}
                className="flex-1 px-2 py-1 rounded bg-slate-950/60 border border-slate-700 text-xs"
              />
              <button type="submit" className="px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white">
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </FloatingPanel>
  );
}
