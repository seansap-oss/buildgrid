"use client";

import React, { useState } from "react";
import { X, HelpCircle, Hand, Copy, StickyNote, Compass, Film } from "lucide-react";

interface HelpLessonsModalProps {
  open: boolean;
  onClose: () => void;
}

const LESSONS = [
  {
    id: "pan",
    title: "1. Photoshop-Style Spacebar Pan & Zoom",
    icon: Hand,
    shortcut: "Hold Space + Drag",
    description:
      "Hold the Spacebar anywhere on the canvas to grab and pan smoothly just like Photoshop. Use the Zoom tool or +/- buttons to inspect dense wiring.",
    demoLabel: "SPACE + DRAG",
  },
  {
    id: "transform",
    title: "2. Free Transform, Rotate & Duplicate (Ctrl+D)",
    icon: Copy,
    shortcut: "Ctrl + D / Corner Handles",
    description:
      "Select any block, shape, or photo to resize from the corner handle, rotate in degrees from the Inspector, or press Ctrl+D (or Duplicate Layer) to clone instantly.",
    demoLabel: "CTRL + D CLONE",
  },
  {
    id: "sticky",
    title: "3. Per-Box Blinking Corner Sticky Notes",
    icon: StickyNote,
    shortcut: "Click Corner Dot",
    description:
      "Blinking Red = Urgent task not yet opened by the next engineer. Solid Red = Opened, tasks still pending. Green = All checklist items crossed off!",
    demoLabel: "BLINK → OPEN → DONE",
  },
  {
    id: "golden",
    title: "4. SketchUp Rulers & Golden Ratio (φ = 1.618)",
    icon: Compass,
    shortcut: "View → Golden Ratio / Rulers",
    description:
      "Toggle top & left architectural rulers and the Golden Ratio (1.618) overlay to proportion rooms, walls, and equipment racks cleanly while keeping Free Transform unrestricted.",
    demoLabel: "φ = 1.618 GRID",
  },
  {
    id: "media",
    title: "5. Video PIP, Voice Notes (STT) & AV1 Export",
    icon: Film,
    shortcut: "Inspector → Media / File → Export Video",
    description:
      "Embed playable MP4 videos or expandable PDFs inside any box, record voice explanations with live English Speech-to-Text, and export compact AV1 walkthrough videos.",
    demoLabel: "PIP + AV1 EXPORT",
  },
];

export function HelpLessonsModal({ open, onClose }: HelpLessonsModalProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  if (!open) return null;

  const lesson = LESSONS[activeIdx];
  const Icon = lesson.icon;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold">BuildGrid Studio — Interactive Animated Lessons</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3">
          <div className="border-r border-slate-800 p-3 space-y-1 bg-slate-950/50">
            {LESSONS.map((l, idx) => (
              <button
                key={l.id}
                onClick={() => setActiveIdx(idx)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold transition ${
                  idx === activeIdx ? "bg-sky-600 text-white" : "text-slate-300 hover:bg-slate-800"
                }`}
              >
                {l.title}
              </button>
            ))}
          </div>

          <div className="md:col-span-2 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sky-300 font-bold text-sm">
                <Icon className="w-4 h-4" />
                {lesson.title}
              </div>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-amber-300">
                {lesson.shortcut}
              </span>
            </div>

            {/* Animated Interactive Visual Stage */}
            <div className="h-36 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center relative overflow-hidden">
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage: "radial-gradient(circle at 1px 1px, #38bdf8 1px, transparent 0)",
                  backgroundSize: "18px 18px",
                }}
              />
              {lesson.id === "sticky" ? (
                <div className="flex items-center gap-6">
                  <div className="relative px-4 py-3 rounded-lg bg-slate-800 border border-slate-600 text-xs font-bold">
                    DSP Box
                    <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500 animate-ping" />
                    <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500" />
                  </div>
                  <span className="text-slate-500">→</span>
                  <div className="relative px-4 py-3 rounded-lg bg-slate-800 border border-emerald-500/60 text-xs font-bold">
                    Fixed!
                    <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full bg-emerald-400" />
                  </div>
                </div>
              ) : (
                <div className="px-5 py-3 rounded-xl bg-sky-600/20 border border-sky-400/60 text-sky-200 font-mono text-xs font-bold animate-pulse">
                  {lesson.demoLabel}
                </div>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{lesson.description}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
