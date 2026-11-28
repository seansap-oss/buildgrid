"use client";

import React, { useEffect, useState } from "react";
import { HelpCircle } from "lucide-react";
import { useCadStore, type CadTool, type UnitSystem } from "../../store/useCadStore";

const TOOL_TIPS: Record<CadTool, string> = {
  select: "Click to select entity. Double/Triple-click for connected volumes. Drag to window/crossing select.",
  eraser: "Click or drag over objects to delete. Hold Shift+Click to toggle edge visibility.",
  paint: "Pick a color or PBR material in the Materials inspector, then click any 3D volume to paint.",
  line: "Click endpoints to draw edges. Close a loop of 3+ edges to auto-create a Push/Pull Face. Arrows lock axes.",
  freehand: "Click and drag smoothly to sketch freehand reference paths.",
  rect: "Click first corner, move cursor (or type e.g. 4,3 + Enter in Measurements), click second corner.",
  "rotated-rect": "Click diagonal start and end points to place an angled planar footprint.",
  circle: "Click center point, drag radius (or type radius in Measurements + Enter).",
  polygon: "Click center point and drag radius to draw regular polygons.",
  arc: "Click start and end points to sweep a parabolic architectural arc.",
  pushpull: "Click and drag any object vertically (or type height like 3.2m + Enter) to extrude.",
  followme: "Click any object to sweep an architectural cornice trim perimeter around it.",
  offset: "Click an entity to generate an inset perimeter frame; enter exact inset in Measurements.",
  move: "Drag to translate entity. Hold Ctrl+Drag to duplicate, then type *4 or /4 in Measurements for arrays!",
  rotate: "Click & drag horizontally to rotate around the vertical Z axis, or type exact degrees.",
  scale: "Displays 27 green bounding grips; drag to scale or enter factor (e.g. 1.5) in Measurements.",
  tape: "Click two points to place dashed construction guidelines and inspect distances.",
  dimension: "Click two points to place an annotated 3D dimension callout.",
  protractor: "Click two points to inspect angular slope in degrees.",
  text3d: "Click any surface to place an extruded 3D text plaque.",
  orbit: "Left-drag (or Middle-mouse anytime) to orbit around the 3D scene.",
  pan: "Left-drag (or Right-mouse anytime) to pan parallel to the viewport.",
  zoom: "Left-drag vertically (or Scroll wheel anytime) to zoom camera.",
  walk: "First-person architectural walkthrough: WASD / Arrow keys to move, Middle-mouse to look.",
  section: "Horizontal Section Cut Plane: adjust cut height in Styles/Inspector.",
  wall: "Click start & end points to chain walls with 45°/90° snap (Esc to finish chain).",
  door: "Click directly on any wall to punch a real CSG opening and insert an architectural door.",
  window: "Click directly on any wall to punch a real CSG opening and insert a picture window.",
};

export function BottomStatusBar() {
  const store = useCadStore();
  const [vcbDraft, setVcbDraft] = useState(store.vcbValue);

  useEffect(() => {
    setVcbDraft(store.vcbValue);
  }, [store.vcbValue]);

  return (
    <footer className="h-8 bg-[#0f172a] border-t border-slate-800 px-3 flex items-center justify-between gap-3 text-[11px] text-slate-300 shrink-0 z-20">
      {/* Left: Instructor Tip + Active Inference Cue */}
      <div className="flex items-center gap-2 min-w-0 truncate">
        <HelpCircle className="w-3.5 h-3.5 text-sky-400 shrink-0" />
        <span className="truncate font-medium text-slate-200">
          {TOOL_TIPS[store.activeTool]}
        </span>
        <span className="hidden md:inline-block px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-sky-300 font-semibold truncate">
          {store.activeInferenceLabel}
        </span>
      </div>

      {/* Right: Unit Selector + Live VCB (Measurements Input Box) */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden lg:inline text-[10px] text-slate-400">{store.statusMessage}</span>

        <select
          value={store.units}
          onChange={(e) => store.setUnits(e.target.value as UnitSystem)}
          className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] font-semibold text-slate-200"
          title="Model Length Units"
        >
          <option value="m">Meters (m)</option>
          <option value="mm">Millimeters (mm)</option>
          <option value="cm">Centimeters (cm)</option>
          <option value="arch">Architectural (ft / in)</option>
        </select>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.applyVcbInput(vcbDraft);
          }}
          className="flex items-center gap-1"
        >
          <label className="text-[11px] font-bold text-slate-300">{store.vcbPrompt}:</label>
          <input
            value={vcbDraft}
            onChange={(e) => setVcbDraft(e.target.value)}
            placeholder="e.g. 4,3 or 3.2m or *4"
            className="w-36 px-2 py-0.5 rounded bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none font-mono text-[11px] text-emerald-300 placeholder:text-slate-500"
            title="Value Control Box — Type directly on keyboard or here and press Enter"
          />
        </form>
      </div>
    </footer>
  );
}
