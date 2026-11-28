"use client";

import React, { useState } from "react";
import {
  ArrowUpFromLine,
  BrickWall,
  Circle,
  Compass,
  DoorOpen,
  Eraser,
  Footprints,
  Hand,
  Hexagon,
  Maximize,
  MousePointer2,
  Move,
  PaintBucket,
  PanelTop,
  Pencil,
  RotateCw,
  Ruler,
  Scissors,
  Spline,
  Square,
  Type,
  Waves,
  ZoomIn,
} from "lucide-react";
import { useCadStore, type CadTool } from "../../store/useCadStore";

interface ToolDef {
  id: CadTool;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
  subTools?: { id: CadTool; label: string; shortcut?: string; icon: React.ReactNode }[];
}

const TOOL_GROUPS: ToolDef[] = [
  { id: "select", label: "Select", shortcut: "Space", icon: <MousePointer2 className="w-4 h-4" /> },
  { id: "eraser", label: "Eraser", shortcut: "E", icon: <Eraser className="w-4 h-4" /> },
  { id: "paint", label: "Paint Bucket", shortcut: "B", icon: <PaintBucket className="w-4 h-4" /> },
  {
    id: "line",
    label: "Line",
    shortcut: "L",
    icon: <Pencil className="w-4 h-4" />,
    subTools: [
      { id: "line", label: "Line / Pencil", shortcut: "L", icon: <Pencil className="w-3.5 h-3.5" /> },
      { id: "freehand", label: "Freehand Sketch", icon: <Waves className="w-3.5 h-3.5" /> },
      { id: "arc", label: "2-Point Arc", icon: <Spline className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: "rect",
    label: "Shapes",
    shortcut: "R / C",
    icon: <Square className="w-4 h-4" />,
    subTools: [
      { id: "rect", label: "Rectangle", shortcut: "R", icon: <Square className="w-3.5 h-3.5" /> },
      { id: "rotated-rect", label: "Rotated Rectangle", icon: <Square className="w-3.5 h-3.5 rotate-12" /> },
      { id: "circle", label: "Circle", shortcut: "C", icon: <Circle className="w-3.5 h-3.5" /> },
      { id: "polygon", label: "Polygon (Sides)", icon: <Hexagon className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: "wall",
    label: "Floor Plan (Wall / Door / Window)",
    shortcut: "W",
    icon: <BrickWall className="w-4 h-4" />,
    subTools: [
      { id: "wall", label: "Smart Wall (45°/90° Snap)", shortcut: "W", icon: <BrickWall className="w-3.5 h-3.5" /> },
      { id: "door", label: "Door (Auto-Cutout)", icon: <DoorOpen className="w-3.5 h-3.5" /> },
      { id: "window", label: "Window (Auto-Cutout)", icon: <PanelTop className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: "pushpull",
    label: "Push / Pull",
    shortcut: "P",
    icon: <ArrowUpFromLine className="w-4 h-4" />,
    subTools: [
      { id: "pushpull", label: "Push / Pull Extrude", shortcut: "P", icon: <ArrowUpFromLine className="w-3.5 h-3.5" /> },
      { id: "followme", label: "Follow Me Sweep", icon: <Spline className="w-3.5 h-3.5" /> },
      { id: "offset", label: "Offset Perimeter", shortcut: "F", icon: <Maximize className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: "move",
    label: "Transform",
    shortcut: "M / Q / S",
    icon: <Move className="w-4 h-4" />,
    subTools: [
      { id: "move", label: "Move / Copy", shortcut: "M", icon: <Move className="w-3.5 h-3.5" /> },
      { id: "rotate", label: "Rotate", shortcut: "Q", icon: <RotateCw className="w-3.5 h-3.5" /> },
      { id: "scale", label: "Scale (27 Grips)", shortcut: "S", icon: <Maximize className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: "tape",
    label: "Measure & 3D Text",
    shortcut: "T",
    icon: <Ruler className="w-4 h-4" />,
    subTools: [
      { id: "tape", label: "Tape Measure", shortcut: "T", icon: <Ruler className="w-3.5 h-3.5" /> },
      { id: "dimension", label: "Dimensions", icon: <Ruler className="w-3.5 h-3.5" /> },
      { id: "protractor", label: "Protractor Angle", icon: <Compass className="w-3.5 h-3.5" /> },
      { id: "text3d", label: "3D Text Plaque", icon: <Type className="w-3.5 h-3.5" /> },
    ],
  },
  {
    id: "orbit",
    label: "Camera & Walk",
    shortcut: "O / H / Z",
    icon: <RotateCw className="w-4 h-4" />,
    subTools: [
      { id: "orbit", label: "Orbit", shortcut: "O", icon: <RotateCw className="w-3.5 h-3.5" /> },
      { id: "pan", label: "Pan", shortcut: "H", icon: <Hand className="w-3.5 h-3.5" /> },
      { id: "zoom", label: "Zoom", shortcut: "Z", icon: <ZoomIn className="w-3.5 h-3.5" /> },
      { id: "walk", label: "First-Person Walk", icon: <Footprints className="w-3.5 h-3.5" /> },
    ],
  },
  { id: "section", label: "Section Plane", shortcut: "", icon: <Scissors className="w-4 h-4" /> },
];

export function LeftToolPalette() {
  const activeTool = useCadStore((s) => s.activeTool);
  const setTool = useCadStore((s) => s.setTool);
  const toggleSectionPlane = useCadStore((s) => s.toggleSectionPlane);
  const showSectionPlane = useCadStore((s) => s.showSectionPlane);
  const [flyoutId, setFlyoutId] = useState<string | null>(null);

  return (
    <aside className="w-12 bg-[#0f172a] border-r border-slate-800 flex flex-col items-center py-2 gap-1 shrink-0 z-20 select-none">
      {TOOL_GROUPS.map((grp) => {
        const isGroupActive =
          activeTool === grp.id || (grp.subTools?.some((sub) => sub.id === activeTool) ?? false);
        const isSectionActive = grp.id === "section" && showSectionPlane;

        return (
          <div key={grp.id} className="relative">
            <button
              onClick={() => {
                if (grp.id === "section") {
                  toggleSectionPlane();
                  return;
                }
                if (grp.subTools && grp.subTools.length > 0) {
                  setTool(grp.subTools[0].id);
                  setFlyoutId(flyoutId === grp.id ? null : grp.id);
                } else {
                  setTool(grp.id);
                  setFlyoutId(null);
                }
              }}
              title={`${grp.label}${grp.shortcut ? ` (${grp.shortcut})` : ""}`}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition relative ${
                isGroupActive || isSectionActive
                  ? "bg-sky-500 text-white shadow-md shadow-sky-500/25"
                  : "text-slate-300 hover:bg-slate-800 hover:text-sky-300"
              }`}
            >
              {grp.icon}
              {grp.subTools && (
                <span className="absolute right-0.5 bottom-0.5 w-0 h-0 border-l-[5px] border-l-transparent border-b-[5px] border-b-current opacity-60" />
              )}
            </button>

            {grp.subTools && flyoutId === grp.id && (
              <div className="absolute left-full top-0 ml-1.5 bg-[#0f172a] border border-slate-700 rounded-xl shadow-2xl p-1.5 w-48 z-50 space-y-0.5">
                {grp.subTools.map((sub) => (
                  <button
                    key={sub.id}
                    onClick={() => {
                      setTool(sub.id);
                      setFlyoutId(null);
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between ${
                      activeTool === sub.id
                        ? "bg-sky-500 text-white font-semibold"
                        : "text-slate-200 hover:bg-slate-800"
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      {sub.icon}
                      {sub.label}
                    </span>
                    {sub.shortcut && <span className="text-[10px] opacity-70">{sub.shortcut}</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </aside>
  );
}
