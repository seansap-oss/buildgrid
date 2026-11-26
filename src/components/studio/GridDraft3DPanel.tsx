"use client";

import React from "react";
import { Box, Plus, Layers3 } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import type { CanvasNode } from "@/data/museumPilot";

interface GridDraft3DPanelProps {
  open: boolean;
  onClose: () => void;
  theme: "dark" | "light" | "system";
  levels: string[];
  activeLevel: string;
  extrudedView: boolean;
  onSelectLevel: (level: string) => void;
  onAddLevel: () => void;
  onToggleExtrudedView: () => void;
  onAddItem: (preset: {
    label: string;
    subtitle: string;
    width: number;
    height: number;
    color: string;
    borderColor: string;
    shape: CanvasNode["shape"];
    extrudeHeight: number;
  }) => void;
}

const ARCH_AND_FURNITURE_PRESETS = [
  { label: "Structural Wall", subtitle: "230mm Brick / Drywall", width: 260, height: 26, color: "#334155", borderColor: "#94a3b8", shape: "wall" as const, extrudeHeight: 24 },
  { label: "Door Swing (900mm)", subtitle: "Entry / Room Door", width: 84, height: 48, color: "#451a03", borderColor: "#d97706", shape: "rect" as const, extrudeHeight: 16 },
  { label: "Window Glazing", subtitle: "Acoustic Glass", width: 140, height: 24, color: "#082f49", borderColor: "#38bdf8", shape: "wall" as const, extrudeHeight: 14 },
  { label: "Conference Table", subtitle: "10-Seater • AV Floorbox", width: 220, height: 100, color: "#422006", borderColor: "#ca8a04", shape: "rect" as const, extrudeHeight: 12 },
  { label: "Office Desk + Chair", subtitle: "Workstation", width: 140, height: 76, color: "#1e293b", borderColor: "#64748b", shape: "rect" as const, extrudeHeight: 10 },
  { label: "Sofa / Lounge", subtitle: "3-Seater", width: 170, height: 72, color: "#312e81", borderColor: "#818cf8", shape: "rect" as const, extrudeHeight: 10 },
  { label: "42U AV Equipment Rack", subtitle: "600x800mm • MDF", width: 110, height: 110, color: "#0f172a", borderColor: "#22d3ee", shape: "rect" as const, extrudeHeight: 28 },
  { label: "Podium / Stage", subtitle: "Event Zone", width: 240, height: 120, color: "#3b0764", borderColor: "#c084fc", shape: "rect" as const, extrudeHeight: 14 },
  { label: "Projection Screen / LED", subtitle: "16:9 Display Wall", width: 210, height: 26, color: "#020617", borderColor: "#22d3ee", shape: "wall" as const, extrudeHeight: 22 },
];

export function GridDraft3DPanel({
  open,
  onClose,
  theme,
  levels,
  activeLevel,
  extrudedView,
  onSelectLevel,
  onAddLevel,
  onToggleExtrudedView,
  onAddItem,
}: GridDraft3DPanelProps) {
  if (!open) return null;

  return (
    <FloatingPanel
      title="GridDraft 3D (Floor Plan & Furniture)"
      icon={<Box className="w-3.5 h-3.5 text-amber-400" />}
      defaultX={200}
      defaultY={360}
      defaultW={320}
      defaultH={340}
      minW={240}
      minH={220}
      theme={theme}
      onClose={onClose}
    >
      <div className="space-y-3 text-xs">
        {/* Building Levels Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase opacity-70 inline-flex items-center gap-1">
              <Layers3 className="w-3 h-3 text-amber-400" /> Building Levels
            </span>
            <button onClick={onAddLevel} className="px-2 py-0.5 rounded bg-amber-600/20 text-amber-300 border border-amber-500/40 text-[10px] font-semibold inline-flex items-center gap-1">
              <Plus className="w-2.5 h-2.5" /> Add Level
            </button>
          </div>
          <div className="flex flex-wrap gap-1">
            {levels.map((lvl) => (
              <button
                key={lvl}
                onClick={() => onSelectLevel(lvl)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold border ${
                  activeLevel === lvl
                    ? "bg-amber-600 text-white border-amber-500"
                    : "bg-slate-950/50 border-slate-700/60 opacity-75 hover:opacity-100"
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        {/* 2D Plan vs 2.5D Extruded Push/Pull Toggle */}
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/50 border border-slate-800">
          <div>
            <div className="font-bold">2.5D Extrusion (Push/Pull)</div>
            <div className="text-[10px] opacity-65">Visualize wall &amp; furniture depth</div>
          </div>
          <button
            onClick={onToggleExtrudedView}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
              extrudedView ? "bg-sky-600 text-white" : "bg-slate-800 text-slate-300"
            }`}
          >
            {extrudedView ? "2.5D ON" : "2D Plan"}
          </button>
        </div>

        {/* Architecture & Furniture Library */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-bold uppercase opacity-70">Architecture &amp; Furniture (Click to Drop)</div>
          <div className="grid grid-cols-1 gap-1.5">
            {ARCH_AND_FURNITURE_PRESETS.map((item) => (
              <button
                key={item.label}
                onClick={() => onAddItem(item)}
                className="flex items-center justify-between p-2 rounded-lg bg-slate-950/50 border border-slate-800 hover:border-amber-500/60 text-left transition"
              >
                <div>
                  <div className="font-semibold">{item.label}</div>
                  <div className="text-[10px] opacity-65">{item.subtitle}</div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-amber-300">+ Drop</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </FloatingPanel>
  );
}
