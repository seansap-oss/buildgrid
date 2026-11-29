"use client";

import React, { useState } from "react";
import {
  Bookmark,
  Check,
  Download,
  Edit3,
  FileText,
  Link2,
  MessageSquare,
  Pin,
  SmilePlus,
  Trash2,
} from "lucide-react";
import type { SlackMessage } from "../types";

const QUICK_EMOJIS = ["👍", "✅", "🔥", "👀", "🎉", "❤️"];

interface MessageRendererProps {
  msg: SlackMessage;
  currentUserId: string;
  onReact: (msgId: string, emoji: string) => void;
  onOpenThread: (msgId: string) => void;
  onTogglePin: (msgId: string) => void;
  onToggleBookmark: (msgId: string) => void;
  onEdit: (msgId: string, text: string) => void;
  onDelete: (msgId: string) => void;
  onVotePoll: (msgId: string, optionId: string) => void;
  onFocusNode?: (nodeId: string) => void;
}

function formatRichText(text: string): React.ReactNode[] {
  // Split by code, bold, italic, and @mentions cleanly without dangerouslySetInnerHTML
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|@[a-zA-Z0-9_-]+)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code key={i} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono text-[11px]">
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      return (
        <strong key={i} className="font-bold text-white">
          {tok.slice(2, -2)}
        </strong>
      );
    }
    if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
      return (
        <em key={i} className="italic text-slate-200">
          {tok.slice(1, -1)}
        </em>
      );
    }
    if (tok.startsWith("@") && tok.length > 1) {
      return (
        <span key={i} className="px-1 py-0.5 rounded bg-sky-500/20 text-sky-300 font-semibold">
          {tok}
        </span>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export function MessageRenderer({
  msg,
  currentUserId,
  onReact,
  onOpenThread,
  onTogglePin,
  onToggleBookmark,
  onEdit,
  onDelete,
  onVotePoll,
  onFocusNode,
}: MessageRendererProps) {
  const [editing, setEditing] = useState(false);
  const [editDraft, setEditDraft] = useState(msg.text);
  const [showEmojiMenu, setShowEmojiMenu] = useState(false);

  const initials = msg.authorName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const totalPollVotes = msg.poll
    ? msg.poll.options.reduce((acc, o) => acc + o.voterIds.length, 0)
    : 0;

  return (
    <div
      className={`group relative px-4 py-2 hover:bg-slate-800/40 transition rounded-lg ${
        msg.pinned ? "bg-amber-500/5 border-l-2 border-amber-400" : ""
      }`}
    >
      {/* Hover Action Toolbar */}
      <div className="hidden group-hover:flex items-center gap-0.5 absolute right-3 -top-3 bg-[#1e293b] border border-slate-700 rounded-lg p-0.5 shadow-xl z-20">
        {QUICK_EMOJIS.slice(0, 3).map((em) => (
          <button
            key={em}
            onClick={() => onReact(msg.id, em)}
            className="px-1.5 py-1 rounded hover:bg-slate-700 text-xs"
            title={`React ${em}`}
          >
            {em}
          </button>
        ))}
        <button
          onClick={() => setShowEmojiMenu((v) => !v)}
          className="p-1.5 rounded hover:bg-slate-700 text-slate-300"
          title="More Reactions"
        >
          <SmilePlus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onOpenThread(msg.id)}
          className="p-1.5 rounded hover:bg-slate-700 text-slate-300"
          title="Reply in Thread"
        >
          <MessageSquare className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onToggleBookmark(msg.id)}
          className={`p-1.5 rounded hover:bg-slate-700 ${msg.bookmarked ? "text-amber-400" : "text-slate-300"}`}
          title="Save for Later"
        >
          <Bookmark className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => onTogglePin(msg.id)}
          className={`p-1.5 rounded hover:bg-slate-700 ${msg.pinned ? "text-amber-400" : "text-slate-300"}`}
          title={msg.pinned ? "Unpin" : "Pin to Channel"}
        >
          <Pin className="w-3.5 h-3.5" />
        </button>
        {msg.authorId === currentUserId && (
          <>
            <button
              onClick={() => {
                setEditDraft(msg.text);
                setEditing(true);
              }}
              className="p-1.5 rounded hover:bg-slate-700 text-slate-300"
              title="Edit Message"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(msg.id)}
              className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400"
              title="Delete Message"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </>
        )}
      </div>

      {showEmojiMenu && (
        <div className="absolute right-3 top-6 z-30 bg-[#0f172a] border border-slate-700 rounded-xl p-1.5 shadow-2xl flex gap-1">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              onClick={() => {
                onReact(msg.id, em);
                setShowEmojiMenu(false);
              }}
              className="p-1.5 rounded-lg hover:bg-slate-800 text-sm"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center font-extrabold text-xs text-slate-950 shrink-0 mt-0.5 shadow"
          style={{ backgroundColor: msg.authorColor }}
        >
          {initials}
        </div>

        <div className="flex-1 min-w-0 space-y-1">
          {/* Author + Time */}
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="font-bold text-[13px] text-white">{msg.authorName}</span>
            <span className="text-[10px] text-slate-400">{msg.timeLabel}</span>
            {msg.edited && <span className="text-[10px] text-slate-500">(edited)</span>}
            {msg.pinned && (
              <span className="text-[10px] text-amber-400 font-semibold inline-flex items-center gap-0.5">
                <Pin className="w-2.5 h-2.5" /> Pinned
              </span>
            )}
            {msg.bookmarked && (
              <span className="text-[10px] text-sky-400 font-semibold inline-flex items-center gap-0.5">
                <Bookmark className="w-2.5 h-2.5" /> Saved
              </span>
            )}
          </div>

          {/* Body or Inline Edit */}
          {editing ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (editDraft.trim()) onEdit(msg.id, editDraft.trim());
                setEditing(false);
              }}
              className="space-y-1.5"
            >
              <input
                autoFocus
                value={editDraft}
                onChange={(e) => setEditDraft(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-sky-500 text-xs text-white focus:outline-none"
              />
              <div className="flex gap-1.5 text-[11px]">
                <button type="submit" className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold">
                  Save Changes
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-2.5 py-1 rounded bg-slate-800 text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            msg.text && (
              <div className="text-[13px] text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                {formatRichText(msg.text)}
              </div>
            )
          )}

          {/* Studio Node Link */}
          {msg.linkedNodeId && (
            <button
              onClick={() => onFocusNode?.(msg.linkedNodeId!)}
              className="mt-1 px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/40 text-sky-300 text-[11px] font-semibold inline-flex items-center gap-1.5 hover:bg-sky-500/25"
            >
              <Link2 className="w-3 h-3" /> Jump to Studio Block: {msg.linkedNodeLabel || msg.linkedNodeId}
            </button>
          )}

          {/* Attachments */}
          {msg.attachments && msg.attachments.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {msg.attachments.map((att) =>
                att.type.startsWith("image/") ? (
                  <div key={att.id} className="rounded-xl overflow-hidden border border-slate-700 bg-slate-900 max-w-xs">
                    <img src={att.dataUrl} alt={att.name} className="max-h-48 object-contain" />
                    <div className="px-2.5 py-1 text-[10px] text-slate-400 flex items-center justify-between gap-2">
                      <span className="truncate">{att.name}</span>
                      <a href={att.dataUrl} download={att.name} className="text-sky-400 hover:underline">
                        Download
                      </a>
                    </div>
                  </div>
                ) : (
                  <a
                    key={att.id}
                    href={att.dataUrl}
                    download={att.name}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-sky-500 flex items-center gap-2 text-xs text-slate-200"
                  >
                    <FileText className="w-4 h-4 text-sky-400" />
                    <div>
                      <div className="font-semibold">{att.name}</div>
                      <div className="text-[10px] text-slate-400">{Math.max(1, Math.round(att.size / 1024))} KB</div>
                    </div>
                    <Download className="w-3.5 h-3.5 text-slate-400 ml-2" />
                  </a>
                )
              )}
            </div>
          )}

          {/* Interactive Poll */}
          {msg.poll && (
            <div className="mt-1.5 p-3 rounded-xl bg-slate-900/90 border border-slate-700 max-w-md space-y-2">
              <div className="text-xs font-bold text-white">{msg.poll.question}</div>
              <div className="space-y-1.5">
                {msg.poll.options.map((opt) => {
                  const pct = totalPollVotes > 0 ? Math.round((opt.voterIds.length / totalPollVotes) * 100) : 0;
                  const voted = opt.voterIds.includes(currentUserId);
                  return (
                    <button
                      key={opt.id}
                      onClick={() => onVotePoll(msg.id, opt.id)}
                      className={`w-full relative overflow-hidden rounded-lg border p-2 text-left text-xs transition ${
                        voted ? "border-sky-500 bg-sky-500/10" : "border-slate-700 bg-slate-950/60 hover:border-slate-500"
                      }`}
                    >
                      <div
                        className="absolute inset-y-0 left-0 bg-sky-500/20 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-100 inline-flex items-center gap-1.5">
                          {voted && <Check className="w-3.5 h-3.5 text-sky-400" />}
                          {opt.label}
                        </span>
                        <span className="font-mono text-[11px] text-slate-300">
                          {opt.voterIds.length} ({pct}%)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reactions Bar */}
          {Object.keys(msg.reactions).length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {Object.entries(msg.reactions).map(([em, users]) => {
                const mine = users.includes(currentUserId);
                return (
                  <button
                    key={em}
                    onClick={() => onReact(msg.id, em)}
                    className={`px-2 py-0.5 rounded-full text-[11px] border inline-flex items-center gap-1 transition ${
                      mine
                        ? "bg-sky-500/20 border-sky-500/50 text-sky-200"
                        : "bg-slate-800/80 border-slate-700 text-slate-300 hover:border-slate-500"
                    }`}
                  >
                    <span>{em}</span>
                    <span className="font-mono text-[10px]">{users.length}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Thread Replies Pill */}
          {msg.replies.length > 0 && (
            <button
              onClick={() => onOpenThread(msg.id)}
              className="mt-1 px-2.5 py-1 rounded-lg hover:bg-slate-800 border border-transparent hover:border-slate-700 inline-flex items-center gap-2 text-[11px] text-sky-400 font-semibold"
            >
              <MessageSquare className="w-3 h-3" />
              <span>
                {msg.replies.length} {msg.replies.length === 1 ? "reply" : "replies"}
              </span>
              <span className="text-slate-400 font-normal">
                Last reply {msg.replies[msg.replies.length - 1].timeLabel}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
