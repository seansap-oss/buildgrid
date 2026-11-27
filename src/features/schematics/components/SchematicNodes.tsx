"use client";

import React, { useState } from "react";
import { Handle, NodeResizer, Position, type NodeProps, type Node } from "@xyflow/react";
import { Cpu, Lock, StickyNote, Trash2 } from "lucide-react";
import { SIGNAL_MAP } from "../catalog";
import { useSchematicStore } from "../store/useSchematicStore";
import type { SchematicNodeData } from "../types";

export function DeviceNode({ id, data, selected }: NodeProps<Node<SchematicNodeData>>) {
  const viewOptions = useSchematicStore((s) => s.viewOptions);
  const signalColors = useSchematicStore((s) => s.signalColors);
  const activePageId = useSchematicStore((s) => s.activePageId);
  const edges = useSchematicStore((s) => s.edgesByPage[activePageId] || []);
  const updateNodeData = useSchematicStore((s) => s.updateNodeData);
  const [editing, setEditing] = useState(false);

  if (viewOptions.showOwnedOnly && !data.owned) {
    return (
      <div className="px-3 py-1.5 rounded-lg border border-dashed border-slate-700 bg-slate-900/40 text-[10px] text-slate-500">
        {data.label} (Unowned hidden)
      </div>
    );
  }

  const connectedHandles = new Set<string>();
  edges.forEach((e) => {
    if (e.source === id && e.sourceHandle) connectedHandles.add(e.sourceHandle);
    if (e.target === id && e.targetHandle) connectedHandles.add(e.targetHandle);
  });

  const allPorts = data.ports || [];
  const visiblePorts = allPorts.filter((p) => {
    if (viewOptions.hiddenSignals[p.signalId]) return false;
    if (viewOptions.hideUnconnectedPorts && !connectedHandles.has(p.id)) return false;
    return true;
  });

  const leftPorts = visiblePorts.filter((p) => p.direction === "in");
  const rightPorts = visiblePorts.filter((p) => p.direction !== "in");
  const rowCount = Math.max(leftPorts.length, rightPorts.length, 1);

  const isDark = viewOptions.darkCanvas;
  const accent = data.accentColor || "#38bdf8";

  return (
    <div
      className={`min-w-[265px] rounded-lg border shadow-xl cursor-grab active:cursor-grabbing transition-shadow ${
        isDark
          ? "bg-[#181f2c] text-slate-100 border-slate-500/80"
          : "bg-white text-slate-900 border-slate-300"
      } ${selected ? "ring-2 ring-sky-400 border-sky-400 shadow-sky-500/25" : ""}`}
    >
      {/* Centered Header matching EasySchematic Reference */}
      <div
        className={`px-3 py-2 border-b text-center rounded-t-[7px] ${
          isDark ? "bg-[#141a24] border-slate-600/60" : "bg-slate-100 border-slate-200"
        }`}
      >
        <div className="flex items-center justify-center gap-1.5">
          {editing ? (
            <input
              autoFocus
              value={data.label}
              onChange={(e) => updateNodeData(id, { label: e.target.value })}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => e.key === "Enter" && setEditing(false)}
              className="w-full px-1.5 py-0.5 text-xs font-bold rounded bg-slate-800 text-white border border-sky-500 outline-none text-center"
            />
          ) : (
            <span
              onDoubleClick={() => setEditing(true)}
              className="text-xs font-extrabold tracking-tight truncate cursor-text"
              title="Double-click to rename • Drag anywhere on card to move"
            >
              {data.label}
            </span>
          )}
        </div>
        <div className={`text-[10px] truncate mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          {data.locationTag || data.brand || "AV Device"}
        </div>
      </div>

      {/* Ports Grid */}
      <div className="py-1.5 divide-y divide-slate-800/40">
        {Array.from({ length: rowCount }).map((_, idx) => {
          const lp = leftPorts[idx];
          const rp = rightPorts[idx];
          const lColor = lp ? signalColors[lp.signalId] || SIGNAL_MAP[lp.signalId]?.defaultColor || "#38bdf8" : undefined;
          const rColor = rp ? signalColors[rp.signalId] || SIGNAL_MAP[rp.signalId]?.defaultColor || "#38bdf8" : undefined;

          return (
            <div key={idx} className="relative flex items-center justify-between px-3 py-1 text-[10px] min-h-[24px]">
              {/* Left Input Port */}
              <div className="flex items-center gap-1.5 min-w-0 pr-2 relative">
                {lp && (
                  <>
                    <Handle
                      id={lp.id}
                      type="target"
                      position={Position.Left}
                      style={{
                        left: -17,
                        width: 11,
                        height: 11,
                        backgroundColor: lColor,
                        border: "2px solid #0f172a",
                      }}
                    />
                    <span className="font-mono font-semibold truncate" style={{ color: lColor }}>{lp.name}</span>
                    <span className={`text-[9px] shrink-0 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                      {lp.connector}
                    </span>
                  </>
                )}
              </div>

              {/* Right Output / Bi Port */}
              <div className="flex items-center gap-1.5 min-w-0 pl-2 justify-end relative">
                {rp && (
                  <>
                    <span className={`text-[9px] shrink-0 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                      {rp.connector}
                    </span>
                    <span className="font-mono font-semibold truncate text-right" style={{ color: rColor }}>{rp.name}</span>
                    <Handle
                      id={rp.id}
                      type="source"
                      position={Position.Right}
                      style={{
                        right: -17,
                        width: 11,
                        height: 11,
                        backgroundColor: rColor,
                        border: "2px solid #0f172a",
                      }}
                    />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer status */}
      <div
        className={`px-3 py-1 rounded-b-[10px] border-t flex items-center justify-between text-[9px] ${
          isDark ? "bg-slate-950/50 border-slate-800/80 text-slate-400" : "bg-slate-50 border-slate-200 text-slate-500"
        }`}
      >
        <span>{data.category || "AV Device"}</span>
        <div className="flex items-center gap-2">
          <span>{data.powerWatts || 0}W</span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              updateNodeData(id, { owned: !data.owned });
            }}
            className={`px-1.5 py-0.2 rounded font-semibold ${
              data.owned
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                : "bg-slate-800 text-slate-400 border border-slate-700"
            }`}
            title="Toggle Owned Gear status"
          >
            {data.owned ? "Owned" : "Spec"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function RoomNode({ id, data, selected }: NodeProps<Node<SchematicNodeData>>) {
  const updateNodeData = useSchematicStore((s) => s.updateNodeData);
  const darkCanvas = useSchematicStore((s) => s.viewOptions.darkCanvas);
  const [editing, setEditing] = useState(false);
  const accent = data.accentColor || "#38bdf8";

  return (
    <div
      className={`w-full h-full rounded-xl border relative transition-colors pointer-events-none ${
        darkCanvas ? "bg-[#4b5362]/45" : "bg-sky-50/40"
      }`}
      style={{
        borderColor: selected ? "#38bdf8" : "#64748b",
      }}
    >
      <NodeResizer
        minWidth={260}
        minHeight={180}
        isVisible={selected}
        lineStyle={{ borderColor: "#38bdf8" }}
        handleStyle={{ backgroundColor: "#38bdf8", width: 8, height: 8, pointerEvents: "auto" }}
      />
      <div
        className="pointer-events-auto cursor-grab active:cursor-grabbing inline-flex items-center gap-2 px-3 py-1 rounded-br-xl rounded-tl-xl text-xs font-extrabold tracking-wide uppercase"
        style={{ backgroundColor: `${accent}26`, color: accent, borderBottom: `1px solid ${accent}44`, borderRight: `1px solid ${accent}44` }}
      >
        {editing ? (
          <input
            autoFocus
            value={data.label}
            onChange={(e) => updateNodeData(id, { label: e.target.value })}
            onBlur={() => setEditing(false)}
            onKeyDown={(e) => e.key === "Enter" && setEditing(false)}
            className="bg-slate-950 text-white px-1.5 py-0.5 rounded border border-sky-400 outline-none text-xs"
          />
        ) : (
          <span onDoubleClick={() => setEditing(true)} className="cursor-text">
            {data.label}
          </span>
        )}
      </div>
    </div>
  );
}

export function NoteNode({ id, data, selected }: NodeProps<Node<SchematicNodeData>>) {
  const updateNodeData = useSchematicStore((s) => s.updateNodeData);
  const accent = data.noteColor || "#0ea5e9";

  return (
    <div
      className={`w-64 rounded-xl border shadow-lg p-3 bg-slate-900/95 text-slate-100 ${
        selected ? "ring-2 ring-sky-400" : "border-slate-700"
      }`}
      style={{ borderLeftWidth: 4, borderLeftColor: accent }}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
          <StickyNote className="w-3.5 h-3.5" />
          <input
            value={data.label}
            onChange={(e) => updateNodeData(id, { label: e.target.value })}
            className="bg-transparent outline-none font-bold w-40 text-xs"
          />
        </div>
      </div>
      <textarea
        value={data.noteText || ""}
        onChange={(e) => updateNodeData(id, { noteText: e.target.value })}
        rows={3}
        className="w-full bg-slate-950/70 border border-slate-800 rounded-lg p-2 text-[11px] text-slate-200 outline-none resize-none focus:border-sky-500"
      />
    </div>
  );
}

export function ShapeNode({ id, data, selected }: NodeProps<Node<SchematicNodeData>>) {
  const updateNodeData = useSchematicStore((s) => s.updateNodeData);
  const kind = data.shapeKind || "rectangle";
  const accent = data.accentColor || "#38bdf8";

  return (
    <div className="w-full h-full min-w-[120px] min-h-[80px] relative flex items-center justify-center">
      <NodeResizer
        minWidth={80}
        minHeight={60}
        isVisible={selected}
        lineStyle={{ borderColor: "#38bdf8" }}
        handleStyle={{ backgroundColor: "#38bdf8", width: 8, height: 8 }}
      />
      <svg className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
        {kind === "rectangle" && (
          <rect x="2" y="2" width="96" height="96" rx="8" fill={`${accent}18`} stroke={accent} strokeWidth="2.5" />
        )}
        {(kind === "ellipse" || kind === "circle") && (
          <ellipse cx="50" cy="50" rx="47" ry="47" fill={`${accent}18`} stroke={accent} strokeWidth="2.5" />
        )}
        {kind === "diamond" && (
          <polygon points="50,3 97,50 50,97 3,50" fill={`${accent}18`} stroke={accent} strokeWidth="2.5" />
        )}
        {kind === "triangle" && (
          <polygon points="50,4 96,96 4,96" fill={`${accent}18`} stroke={accent} strokeWidth="2.5" />
        )}
      </svg>
      <input
        value={data.label}
        onChange={(e) => updateNodeData(id, { label: e.target.value })}
        className="relative z-10 bg-transparent text-center text-xs font-bold text-slate-100 outline-none w-4/5"
      />
    </div>
  );
}

export const SCHEMATIC_NODE_TYPES = {
  deviceNode: DeviceNode,
  roomNode: RoomNode,
  noteNode: NoteNode,
  shapeNode: ShapeNode,
};
