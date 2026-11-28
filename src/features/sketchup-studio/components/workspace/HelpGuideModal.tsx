"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  BrickWall,
  CheckCircle2,
  DoorOpen,
  Grid2x2,
  HelpCircle,
  Move,
  PaintBucket,
  Sofa,
  X,
} from "lucide-react";
import { useCadStore } from "../../store/useCadStore";

interface GuideStep {
  num: number;
  title: string;
  summary: string;
  details: string[];
  actionLabel: string;
  onAction: () => void;
  icon: React.ReactNode;
}

export function HelpGuideModal() {
  const showHelpModal = useCadStore((s) => s.showHelpModal);
  const setShowHelpModal = useCadStore((s) => s.setShowHelpModal);
  const [activeStep, setActiveStep] = useState(0);

  if (!showHelpModal) return null;

  const st = useCadStore.getState();

  const steps: GuideStep[] = [
    {
      num: 1,
      title: "Draw Your Outer House / Room Walls",
      summary: "Start in 2D Plan mode and sketch walls with automatic 45°/90° snapping and live ruler lengths.",
      details: [
        "Click '2D Plan' in the top bar (or use the button below).",
        "Select the Smart Wall tool (W) on the left toolbar.",
        "Click start point, move your mouse (the ruler shows exact length), click corners to chain walls. Press Esc to finish.",
        "Tip: You can also draw a Rectangle (R) for a floor slab and click Offset (F) to generate 4 hollow walls around it!",
      ],
      actionLabel: "Switch to 2D Plan + Wall Tool (W)",
      onAction: () => {
        st.setViewMode("2d");
        st.setTool("wall");
        setShowHelpModal(false);
      },
      icon: <BrickWall className="w-4 h-4 text-sky-400" />,
    },
    {
      num: 2,
      title: "Divide a Room by 2, 3, 4, or 5",
      summary: "Split any room or floor slab into equal rooms/bays in one click, or draw partition walls across.",
      details: [
        "Select any floor slab or room (Space), or Right-Click it on the canvas.",
        "Choose 'Divide into 2, 3, 4, or 5 Rooms' in the right-click menu or Properties panel.",
        "Or draw an interior Wall (W) across any room, or draw a Line (L) across a slab to split it into two push-pullable halves.",
      ],
      actionLabel: "Select Tool (Space) to Right-Click & Divide",
      onAction: () => {
        st.setTool("select");
        setShowHelpModal(false);
      },
      icon: <Grid2x2 className="w-4 h-4 text-emerald-400" />,
    },
    {
      num: 3,
      title: "Drag Walls & Resize With Live Rulers",
      summary: "Click any wall and drag it to resize a room — the live ruler updates distances automatically.",
      details: [
        "Select the Move tool (M) — or Right-Click → Move — and drag any wall.",
        "Hold Arrow keys (Right = Red X, Left = Green Y, Up = Blue Z) to lock movement to a single axis.",
        "Type an exact distance on your keyboard (e.g. 1.5) and press Enter anytime.",
      ],
      actionLabel: "Activate Move Tool (M)",
      onAction: () => {
        st.setTool("move");
        setShowHelpModal(false);
      },
      icon: <Move className="w-4 h-4 text-amber-400" />,
    },
    {
      num: 4,
      title: "Punch Doors & Windows Into Walls",
      summary: "Click directly on any wall to cut a real opening and insert a framed Door or Picture Window.",
      details: [
        "Open the Wall flyout on the left toolbar and pick Door or Window.",
        "Click directly on any wall face — DrawUp automatically cuts the opening through the wall!",
        "Or in 3D, draw a Rectangle (R) on a wall face and Push/Pull (P) it inward to cut a custom opening.",
      ],
      actionLabel: "Activate Door Tool (Auto-Cutout)",
      onAction: () => {
        st.setViewMode("3d");
        st.setTool("door");
        setShowHelpModal(false);
      },
      icon: <DoorOpen className="w-4 h-4 text-purple-400" />,
    },
    {
      num: 5,
      title: "Place Sofa, Bed, Table, Chairs & Wall Art",
      summary: "Browse the Catalog on the right panel to drop furniture, wall hangings, kitchen/bath, and AV gear.",
      details: [
        "Use the Catalog tab on the right panel — filter by Furniture, Kitchen & Bath, or AV & Technology.",
        "Click any item (Dining Table + 4 Chairs, Queen Bed, Sofa, Wall Hanging Art, 65\" TV) then click your floor/room to place it!",
        "Use Paint Bucket (B) + Materials tab to color walls, wood floors, concrete, or glass.",
      ],
      actionLabel: "Switch to 3D + Paint Tool (B)",
      onAction: () => {
        st.setViewMode("3d");
        st.setTool("paint");
        setShowHelpModal(false);
      },
      icon: <Sofa className="w-4 h-4 text-cyan-400" />,
    },
  ];

  const cur = steps[activeStep];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl rounded-2xl bg-[#0f172a] border border-slate-700 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-400 flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-white">DrawUp Interactive House &amp; Floor Plan Guide</h2>
              <p className="text-[11px] text-slate-400">
                Step-by-step instructions + SketchUp shortcuts so you can draw rooms, divide spaces, and furnish in minutes
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowHelpModal(false)}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="grid md:grid-cols-12 min-h-[360px]">
          {/* Left Step List */}
          <div className="md:col-span-5 border-r border-slate-800 p-3 space-y-1.5 bg-slate-900/40">
            {steps.map((s, idx) => (
              <button
                key={s.num}
                onClick={() => setActiveStep(idx)}
                className={`w-full text-left p-2.5 rounded-xl border transition flex items-start gap-2.5 ${
                  activeStep === idx
                    ? "bg-sky-500/15 border-sky-500/50 text-white"
                    : "border-transparent hover:bg-slate-800/70 text-slate-300"
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  {s.num}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold">{s.title}</span>
                  <span className="block text-[10px] text-slate-400 line-clamp-2 mt-0.5">{s.summary}</span>
                </span>
              </button>
            ))}
          </div>

          {/* Right Step Detail */}
          <div className="md:col-span-7 p-5 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-400 uppercase tracking-wider">
                {cur.icon} Step {cur.num} of {steps.length}
              </div>
              <h3 className="text-lg font-extrabold text-white">{cur.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{cur.summary}</p>
              <ul className="space-y-2 pt-1">
                {cur.details.map((line, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2">
                <button
                  onClick={cur.onAction}
                  className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-lg shadow-sky-500/20"
                >
                  {cur.actionLabel} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Shortcut Strip */}
            <div className="mt-6 pt-3 border-t border-slate-800">
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-2 flex items-center gap-1">
                <HelpCircle className="w-3 h-3" /> Quick Keyboard Shortcuts (SketchUp Compatible)
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[10px] text-slate-300">
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">W</kbd> Wall</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">R</kbd> Rectangle</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">P</kbd> Push/Pull</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">L</kbd> Line / Split</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">F</kbd> Hollow Offset</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">M</kbd> Move / Drag</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">Q</kbd> Rotate</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">S</kbd> Scale</div>
                <div><kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300">B</kbd> Paint</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-900/70 flex items-center justify-between text-xs">
          <button
            onClick={() => {
              st.loadStarterTemplate("residence");
              setShowHelpModal(false);
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-emerald-300 font-semibold"
          >
            Load Sample 2-Story House to Practice
          </button>
          <div className="flex items-center gap-2">
            <button
              disabled={activeStep === 0}
              onClick={() => setActiveStep((p) => Math.max(0, p - 1))}
              className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 disabled:opacity-40"
            >
              Previous
            </button>
            {activeStep < steps.length - 1 ? (
              <button
                onClick={() => setActiveStep((p) => Math.min(steps.length - 1, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold"
              >
                Next Step
              </button>
            ) : (
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold"
              >
                Start Drawing
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
