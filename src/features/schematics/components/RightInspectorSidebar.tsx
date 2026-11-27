"use client";

import React, { useState } from "react";
import { Eye, EyeOff, Pin, Plus, RotateCcw, Trash2 } from "lucide-react";
import { SIGNAL_TYPES } from "../catalog";
import { useSchematicStore } from "../store/useSchematicStore";
import type { LineStyle, SignalCategory } from "../types";

const CATEGORIES: SignalCategory[] = [
  "Video",
  "Audio",
  "Network",
  "Control/Data",
  "Sync/Clock",
  "Power",
];

interface RightInspectorSidebarProps {
  open: boolean;
  onOpenTitleBlockModal: () => void;
}

export function RightInspectorSidebar({ open, onOpenTitleBlockModal }: RightInspectorSidebarProps) {
  const [tab, setTab] = useState<"view" | "show" | "colors">("view");
  const [activeCat, setActiveCat] = useState<SignalCategory | "All">("All");

  const viewOptions = useSchematicStore((s) => s.viewOptions);
  const updateViewOptions = useSchematicStore((s) => s.updateViewOptions);
  const toggleSignalHidden = useSchematicStore((s) => s.toggleSignalHidden);
  const toggleSignalPinned = useSchematicStore((s) => s.toggleSignalPinned);
  const setSignalLineStyle = useSchematicStore((s) => s.setSignalLineStyle);

  const showInfo = useSchematicStore((s) => s.showInfo);
  const updateShowInfo = useSchematicStore((s) => s.updateShowInfo);
  const addCustomShowField = useSchematicStore((s) => s.addCustomShowField);
  const updateCustomShowField = useSchematicStore((s) => s.updateCustomShowField);
  const removeCustomShowField = useSchematicStore((s) => s.removeCustomShowField);

  const signalColors = useSchematicStore((s) => s.signalColors);
  const setSignalColor = useSchematicStore((s) => s.setSignalColor);
  const resetSignalColors = useSchematicStore((s) => s.resetSignalColors);

  if (!open) return null;

  const visibleSignals =
    activeCat === "All" ? SIGNAL_TYPES : SIGNAL_TYPES.filter((s) => s.category === activeCat);

  const ToggleRow = ({
    label,
    checked,
    onChange,
  }: {
    label: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }) => (
    <label className="flex items-center justify-between py-1 text-[11px] text-slate-200 cursor-pointer">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="accent-sky-500 w-3.5 h-3.5 rounded"
      />
    </label>
  );

  return (
    <aside className="w-80 shrink-0 bg-slate-900/95 border-l border-slate-800 flex flex-col h-full select-none z-20">
      {/* Tabs */}
      <div className="p-2 border-b border-slate-800 grid grid-cols-3 gap-1 bg-slate-950/70">
        {(
          [
            ["view", "View Options"],
            ["show", "Show Info"],
            ["colors", "Signal Colors"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`py-1.5 px-2 rounded-lg text-[10.5px] font-bold transition-colors ${
              tab === id
                ? "bg-sky-600 text-white shadow"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto easy-scrollbar p-3 space-y-4">
        {tab === "view" && (
          <>
            {/* Port & Device Options */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 space-y-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300 mb-1">
                Ports &amp; Devices
              </div>
              <ToggleRow
                label="Hide unconnected ports"
                checked={viewOptions.hideUnconnectedPorts}
                onChange={(v) => updateViewOptions({ hideUnconnectedPorts: v })}
              />
              <ToggleRow
                label="Show IO counts"
                checked={viewOptions.showIoCounts}
                onChange={(v) => updateViewOptions({ showIoCounts: v })}
              />
              <ToggleRow
                label="Show owned gear only"
                checked={viewOptions.showOwnedOnly}
                onChange={(v) => updateViewOptions({ showOwnedOnly: v })}
              />
              <ToggleRow
                label="Rack faceplate detail"
                checked={viewOptions.showRackFaceplates}
                onChange={(v) => updateViewOptions({ showRackFaceplates: v })}
              />
            </div>

            {/* Connection Display Options */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 space-y-1">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300 mb-1">
                Connection Display
              </div>
              <ToggleRow
                label="Auto-route edges (A*)"
                checked={viewOptions.autoRouteEdges}
                onChange={(v) => updateViewOptions({ autoRouteEdges: v })}
              />
              <ToggleRow
                label="Line jumps at crossings"
                checked={viewOptions.showLineJumps}
                onChange={(v) => updateViewOptions({ showLineJumps: v })}
              />
              <ToggleRow
                label="Show cable IDs"
                checked={viewOptions.showCableIds}
                onChange={(v) => updateViewOptions({ showCableIds: v })}
              />
              <ToggleRow
                label="Show custom labels"
                checked={viewOptions.showCustomLabels}
                onChange={(v) => updateViewOptions({ showCustomLabels: v })}
              />
              <ToggleRow
                label="Show cable lengths"
                checked={viewOptions.showCableLengths}
                onChange={(v) => updateViewOptions({ showCableLengths: v })}
              />
              <ToggleRow
                label="Show adapters"
                checked={viewOptions.showAdapters}
                onChange={(v) => updateViewOptions({ showAdapters: v })}
              />
              <ToggleRow
                label="Show minimap"
                checked={viewOptions.showMinimap}
                onChange={(v) => updateViewOptions({ showMinimap: v })}
              />
              <ToggleRow
                label="Debug edge waypoints"
                checked={viewOptions.debugEdges}
                onChange={(v) => updateViewOptions({ debugEdges: v })}
              />
            </div>

            {/* Signal Filters (75 Standards) */}
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                  Signals ({SIGNAL_TYPES.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {(["All", ...CATEGORIES] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setActiveCat(c)}
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-bold ${
                      activeCat === c
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-900 text-slate-400 hover:text-white"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>

              <div className="space-y-1 max-h-64 overflow-y-auto easy-scrollbar pr-1">
                {visibleSignals.map((sig) => {
                  const hidden = Boolean(viewOptions.hiddenSignals[sig.id]);
                  const pinned = Boolean(viewOptions.pinnedSignals[sig.id]);
                  const style = viewOptions.signalLineStyles[sig.id] || sig.lineStyle;
                  const col = signalColors[sig.id] || sig.defaultColor;

                  return (
                    <div
                      key={sig.id}
                      className="flex items-center justify-between gap-1.5 px-1.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800/80 text-[10px]"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: col }} />
                        <span className={`truncate font-medium ${hidden ? "line-through text-slate-500" : "text-slate-200"}`}>
                          {sig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <select
                          value={style}
                          onChange={(e) => setSignalLineStyle(sig.id, e.target.value as LineStyle)}
                          className="bg-slate-950 border border-slate-700 rounded px-1 py-0.5 text-[9px] text-slate-300 outline-none"
                        >
                          <option value="solid">Solid</option>
                          <option value="dashed">Dash</option>
                          <option value="dotted">Dot</option>
                        </select>
                        <button
                          onClick={() => toggleSignalPinned(sig.id)}
                          className={`p-1 rounded ${pinned ? "text-amber-400 bg-amber-500/15" : "text-slate-500 hover:text-slate-300"}`}
                          title="Pin signal"
                        >
                          <Pin className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => toggleSignalHidden(sig.id)}
                          className={`p-1 rounded ${hidden ? "text-rose-400 bg-rose-500/15" : "text-sky-400 hover:bg-slate-800"}`}
                          title={hidden ? "Show signal" : "Hide signal"}
                        >
                          {hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {tab === "show" && (
          <div className="space-y-3">
            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-2.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                Project &amp; Title Block Metadata
              </div>
              {(
                [
                  ["showProject", "Show / Project"],
                  ["venueLocation", "Venue / Location"],
                  ["designer", "Designer"],
                  ["engineer", "Engineer"],
                  ["date", "Date"],
                  ["drawingTitle", "Drawing Title"],
                  ["revision", "Revision"],
                  ["scale", "Scale"],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-400 block">{label}</label>
                  <input
                    value={showInfo[key]}
                    onChange={(e) => updateShowInfo({ [key]: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100 outline-none focus:border-sky-500"
                  />
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-300">
                  Custom Fields
                </span>
                <button
                  onClick={addCustomShowField}
                  className="px-2 py-0.5 rounded bg-sky-600/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" /> Add Field
                </button>
              </div>
              {showInfo.customFields.map((cf) => (
                <div key={cf.id} className="flex items-center gap-1.5">
                  <input
                    value={cf.label}
                    onChange={(e) => updateCustomShowField(cf.id, "label", e.target.value)}
                    className="w-24 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10.5px] text-slate-200"
                  />
                  <input
                    value={cf.value}
                    onChange={(e) => updateCustomShowField(cf.id, "value", e.target.value)}
                    className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10.5px] text-slate-200"
                  />
                  <button
                    onClick={() => removeCustomShowField(cf.id)}
                    className="p-1 text-rose-400 hover:bg-rose-500/15 rounded"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={onOpenTitleBlockModal}
              className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow"
            >
              Customize Title Block...
            </button>
          </div>
        )}

        {tab === "colors" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                Signal Palette ({SIGNAL_TYPES.length})
              </span>
              <button
                onClick={resetSignalColors}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-amber-300 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" /> Reset all
              </button>
            </div>
            <div className="space-y-1.5">
              {SIGNAL_TYPES.map((sig) => {
                const col = signalColors[sig.id] || sig.defaultColor;
                return (
                  <div
                    key={sig.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-950/70 border border-slate-800 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 truncate">{sig.label}</div>
                      <div className="text-[9px] text-slate-500">{sig.category}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[10px] text-slate-400">{col}</span>
                      <input
                        type="color"
                        value={col}
                        onChange={(e) => setSignalColor(sig.id, e.target.value)}
                        className="w-6 h-6 rounded border border-slate-700 bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
