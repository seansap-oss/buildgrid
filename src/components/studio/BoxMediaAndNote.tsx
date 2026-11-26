"use client";

import React, { useRef, useState } from "react";
import {
  CheckSquare,
  Square,
  Plus,
  Mic,
  MicOff,
  FileText,
  X,
  StickyNote,
  Volume2,
  Film,
  Image as ImageIcon,
  Cable,
} from "lucide-react";
import type { AudioNoteItem, BoxStickyNote, CanvasNode, MediaAttachment } from "@/data/museumPilot";

interface BoxMediaAndNoteProps {
  node: CanvasNode;
  activeAuthor: string;
  hideInternalNotes: boolean;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
  onQuickConnectClick?: (e: React.MouseEvent) => void;
}

export function BoxMediaAndNote({
  node,
  activeAuthor,
  hideInternalNotes,
  onUpdateNode,
  onQuickConnectClick,
}: BoxMediaAndNoteProps) {
  const [noteOpen, setNoteOpen] = useState(false);
  const [railHovered, setRailHovered] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const [openedMedia, setOpenedMedia] = useState<MediaAttachment | null>(null);
  const [newTaskText, setNewTaskText] = useState("");
  const [recording, setRecording] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const speechRef = useRef<{ stop: () => void } | null>(null);

  const note: BoxStickyNote = node.boxNote || {
    status: "done",
    author: activeAuthor,
    updatedAt: "Now",
    items: [],
  };

  // Combine legacy single media fields + mediaItems array
  const allMedia: MediaAttachment[] = [
    ...(node.mediaItems || []),
    ...(node.videoUrl ? [{ id: "legacy-vid", kind: "video" as const, name: "Attached Video", url: node.videoUrl }] : []),
    ...(node.pdfUrl ? [{ id: "legacy-pdf", kind: "pdf" as const, name: node.pdfName || "Attached PDF", url: node.pdfUrl }] : []),
    ...(node.imageUrl ? [{ id: "legacy-img", kind: "image" as const, name: "Attached Image", url: node.imageUrl }] : []),
  ];

  function openCornerNote(e: React.MouseEvent) {
    e.stopPropagation();
    const nextOpen = !noteOpen;
    setNoteOpen(nextOpen);
    if (nextOpen && node.boxNote?.status === "unread") {
      onUpdateNode({
        boxNote: {
          ...note,
          status: "opened",
          updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      });
    }
  }

  function toggleTaskItem(itemId: string) {
    const nextItems = note.items.map((it) => (it.id === itemId ? { ...it, done: !it.done } : it));
    const allDone = nextItems.length > 0 && nextItems.every((it) => it.done);
    onUpdateNode({
      boxNote: {
        ...note,
        items: nextItems,
        status: allDone ? "done" : "opened",
        updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    });
  }

  function addTaskItem(e: React.FormEvent) {
    e.preventDefault();
    if (!newTaskText.trim()) return;
    const nextItems = [
      ...note.items,
      { id: "bi-" + Date.now().toString(36), text: newTaskText.trim(), done: false },
    ];
    onUpdateNode({
      boxNote: {
        status: "unread",
        author: activeAuthor,
        updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        items: nextItems,
      },
    });
    setNewTaskText("");
  }

  async function toggleAudioRecording(e: React.MouseEvent) {
    e.stopPropagation();
    if (recording) {
      mediaRecorderRef.current?.stop();
      speechRef.current?.stop();
      setRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        const entry: AudioNoteItem = {
          id: "aud-" + Date.now().toString(36),
          url,
          transcript: liveTranscript.trim() || "Voice note recorded",
          createdAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          author: activeAuthor,
        };
        onUpdateNode({ audioNotes: [...(node.audioNotes || []), entry] });
        setLiveTranscript("");
        stream.getTracks().forEach((t) => t.stop());
      };

      const SpeechCtor =
        (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

      if (SpeechCtor) {
        const recognition = new SpeechCtor() as {
          lang: string;
          continuous: boolean;
          interimResults: boolean;
          onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
          start: () => void;
          stop: () => void;
        };
        recognition.lang = "en-US";
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.onresult = (ev) => {
          let txt = "";
          for (let i = 0; i < ev.results.length; i++) {
            txt += ev.results[i][0].transcript + " ";
          }
          setLiveTranscript(txt);
        };
        recognition.start();
        speechRef.current = recognition;
      }

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
    } catch {
      setRecording(false);
    }
  }

  function handleRailWheel(e: React.WheelEvent) {
    if (allMedia.length <= 1) return;
    e.stopPropagation();
    setHighlightedIdx((idx) => {
      const next = e.deltaY > 0 ? idx + 1 : idx - 1;
      return Math.max(0, Math.min(allMedia.length - 1, next));
    });
  }

  const badgeStatus = node.boxNote?.status;

  return (
    <>
      {/* Top-Right Corner Blinking Sticky Note Indicator */}
      {!hideInternalNotes && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={openCornerNote}
          title={
            badgeStatus === "unread"
              ? "Unread task — click to open"
              : badgeStatus === "opened"
                ? "Opened — tasks pending"
                : badgeStatus === "done"
                  ? "All box tasks done"
                  : "Add box sticky checklist"
          }
          className="no-print absolute -top-2 -right-2 z-20 w-5 h-5 rounded-full flex items-center justify-center bg-slate-900 border border-slate-700 shadow-md hover:scale-110 transition"
        >
          {badgeStatus === "unread" && (
            <span className="absolute inset-0 rounded-full bg-rose-500 animate-ping opacity-75" />
          )}
          {badgeStatus ? (
            <span
              className={`w-2.5 h-2.5 rounded-full relative ${
                badgeStatus === "unread" || badgeStatus === "opened" ? "bg-rose-500" : "bg-emerald-400"
              }`}
            />
          ) : (
            <StickyNote className="w-2.5 h-2.5 text-amber-300" />
          )}
        </button>
      )}

      {/* Bottom-Left Corner Quick Wire Connection Icon */}
      {onQuickConnectClick && (
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onQuickConnectClick}
          title="Quick-connect a wire (Video, Audio, Network, Speaker...)"
          className="no-print absolute -bottom-2 -left-2 z-20 w-5 h-5 rounded-full flex items-center justify-center bg-sky-600 hover:bg-sky-500 text-white border border-slate-950 shadow-md hover:scale-110 transition"
        >
          <Cable className="w-2.5 h-2.5" />
        </button>
      )}

      {/* Side Media Rail (Audio / Video / PDF / Image) with Hover Expand & Wheel Scroll */}
      {allMedia.length > 0 && (
        <div
          onMouseEnter={() => setRailHovered(true)}
          onMouseLeave={() => setRailHovered(false)}
          onWheel={handleRailWheel}
          onPointerDown={(e) => e.stopPropagation()}
          className="no-print absolute -right-7 top-3 z-20 flex flex-col gap-1"
        >
          {allMedia.map((m, idx) => (
            <button
              key={m.id}
              onClick={(e) => {
                e.stopPropagation();
                setOpenedMedia(m);
              }}
              className={`w-6 h-6 rounded-md border flex items-center justify-center shadow transition ${
                railHovered && highlightedIdx === idx
                  ? "bg-sky-600 border-white text-white scale-110"
                  : "bg-slate-900/95 border-slate-600 text-slate-200 hover:border-sky-400"
              }`}
              title={`${m.kind.toUpperCase()}: ${m.name}`}
            >
              {m.kind === "video" && <Film className="w-3 h-3 text-purple-300" />}
              {m.kind === "audio" && <Volume2 className="w-3 h-3 text-emerald-300" />}
              {m.kind === "pdf" && <FileText className="w-3 h-3 text-sky-300" />}
              {m.kind === "image" && <ImageIcon className="w-3 h-3 text-amber-300" />}
            </button>
          ))}

          {/* Hover Preview Popover (Single File = Instant Preview; Multi-File = Scrollable Selector) */}
          {railHovered && (
            <div className="absolute left-7 top-0 w-60 rounded-xl bg-slate-900/95 border border-slate-600 shadow-2xl p-2.5 z-40 space-y-2 backdrop-blur">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {allMedia.length === 1 ? "Attached Media Preview" : `Files (${allMedia.length}) • Scroll Wheel`}
              </div>

              {allMedia.length > 1 && (
                <div className="space-y-1 max-h-28 overflow-y-auto">
                  {allMedia.map((m, idx) => (
                    <button
                      key={m.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenedMedia(m);
                      }}
                      className={`w-full text-left px-2 py-1 rounded text-[11px] truncate flex items-center gap-1.5 ${
                        highlightedIdx === idx ? "bg-sky-600 text-white font-semibold" : "text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      <span className="uppercase text-[9px] opacity-75">{m.kind}</span>
                      <span className="truncate">{m.name}</span>
                    </button>
                  ))}
                </div>
              )}

              {allMedia[highlightedIdx] && (
                <div className="rounded-lg overflow-hidden border border-slate-700 bg-black/60">
                  {allMedia[highlightedIdx].kind === "image" && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={allMedia[highlightedIdx].url} alt={allMedia[highlightedIdx].name} className="w-full max-h-32 object-cover" />
                  )}
                  {allMedia[highlightedIdx].kind === "video" && (
                    <video src={allMedia[highlightedIdx].url} controls muted playsInline className="w-full max-h-32 object-cover" />
                  )}
                  {allMedia[highlightedIdx].kind === "audio" && (
                    <audio src={allMedia[highlightedIdx].url} controls className="w-full h-8" />
                  )}
                  {allMedia[highlightedIdx].kind === "pdf" && (
                    <div className="p-2 text-[11px] text-sky-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4" /> Click to expand {allMedia[highlightedIdx].name}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Expanded Media Modal / Drawer when clicked */}
      {openedMedia && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="no-print absolute left-full top-0 ml-8 z-50 w-80 rounded-xl bg-slate-900 border border-slate-600 shadow-2xl overflow-hidden flex flex-col"
        >
          <div className="flex items-center justify-between px-3 py-2 bg-slate-950 border-b border-slate-800 text-xs font-bold">
            <span className="truncate">{openedMedia.name}</span>
            <button onClick={() => setOpenedMedia(null)}>
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="p-2 bg-black/70">
            {openedMedia.kind === "video" && (
              <video src={openedMedia.url} controls autoPlay playsInline className="w-full max-h-60 rounded" />
            )}
            {openedMedia.kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={openedMedia.url} alt={openedMedia.name} className="w-full max-h-60 object-contain rounded" />
            )}
            {openedMedia.kind === "audio" && <audio src={openedMedia.url} controls className="w-full" />}
            {openedMedia.kind === "pdf" && (
              <object data={openedMedia.url} type="application/pdf" className="w-full h-64">
                <div className="p-3 text-xs text-slate-400">PDF Preview</div>
              </object>
            )}
          </div>
        </div>
      )}

      {/* Expanded Per-Box Sticky Note Card */}
      {noteOpen && !hideInternalNotes && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="no-print absolute left-full top-0 ml-8 z-40 w-64 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-3 text-xs space-y-2.5"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <div className="flex items-center gap-1.5">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  note.status === "done" ? "bg-emerald-400" : "bg-rose-500"
                }`}
              />
              <span className="font-bold text-slate-100">Box Notes • {note.author}</span>
            </div>
            <button onClick={() => setNoteOpen(false)} className="text-slate-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1 max-h-32 overflow-y-auto">
            {note.items.length === 0 && (
              <div className="text-[11px] text-slate-400">No tasks yet. Add a checklist item below.</div>
            )}
            {note.items.map((item) => (
              <button
                key={item.id}
                onClick={() => toggleTaskItem(item.id)}
                className="w-full flex items-start gap-1.5 text-left p-1 rounded hover:bg-slate-800/80"
              >
                {item.done ? (
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <span className={item.done ? "line-through text-slate-500" : "text-slate-200"}>
                  {item.text}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={addTaskItem} className="flex gap-1">
            <input
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="Add task (blinks red)..."
              className="flex-1 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-[11px]"
            />
            <button type="submit" className="p-1 rounded bg-rose-600 hover:bg-rose-500 text-white" title="Add & Flag">
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Voice Recording + Speech-to-Text */}
          <div className="border-t border-slate-800 pt-2 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase text-slate-400">Voice Explanation</span>
              <button
                onClick={toggleAudioRecording}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold inline-flex items-center gap-1 ${
                  recording ? "bg-rose-600 text-white animate-pulse" : "bg-slate-800 hover:bg-slate-700 text-sky-300"
                }`}
              >
                {recording ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                {recording ? "Stop" : "Record"}
              </button>
            </div>
            {liveTranscript && <div className="text-[10px] text-amber-300 italic">{liveTranscript}</div>}
            {node.audioNotes?.map((aud) => (
              <div key={aud.id} className="p-1.5 rounded bg-slate-950 border border-slate-800 space-y-1">
                <audio src={aud.url} controls className="w-full h-7" />
                <div className="text-[10px] text-slate-400">{aud.transcript}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
