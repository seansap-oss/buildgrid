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
      className={`min-w-[270px] rounded-xl border shadow-xl transition-shadow ${
        isDark
          ? "bg-slate-900/95 text-slate-100 border-slate-700/90"
          : "bg-white text-slate-900 border-slate-300"
      } ${selected ? "ring-2 ring-sky-400 shadow-sky-500/25" : ""}`}
      style={{ borderTopWidth: 3, borderTopColor: accent }}
    >
      {/* Header */}
      <div
        className={`px-3 py-2 border-b flex items-start justify-between gap-2 rounded-t-[10px] ${
          isDark ? "bg-slate-950/80 border-slate-800" : "bg-slate-100 border-slate-200"
        }`}
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
            {editing ? (
              <input
                autoFocus
                value={data.label}
                onChange={(e) => updateNodeData(id, { label: e.target.value })}
                onBlur={() => setEditing(false)}
                onKeyDown={(e) => e.key === "Enter" && setEditing(false)}
                className="w-full px-1.5 py-0.5 text-xs font-bold rounded bg-slate-800 text-white border border-sky-500 outline-none"
              />
            ) : (
              <span
                onDoubleClick={() => setEditing(true)}
                className="text-xs font-bold truncate cursor-text"
                title="Double-click to rename"
              >
                {data.label}
              </span>
            )}
          </div>
          <div className={`text-[10px] truncate mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            {data.brand} • {data.locationTag || "AV"}
            {data.ipAddress ? ` • ${data.ipAddress}` : ""}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {(data.rackUnits || 0) > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              {data.rackUnits}U
            </span>
          )}
          {viewOptions.showIoCounts && (
            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">
              {leftPorts.length}/{rightPorts.length}
            </span>
          )}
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
                        left: -7,
                        width: 11,
                        height: 11,
                        backgroundColor: lColor,
                        border: "2px solid #0b1120",
                      }}
                    />
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: lColor }} />
                    <span className="font-mono font-semibold truncate">{lp.name}</span>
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
                    <span className="font-mono font-semibold truncate text-right">{rp.name}</span>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: rColor }} />
                    <Handle
                      id={rp.id}
                      type="source"
                      position={Position.Right}
                      style={{
                        right: -7,
                        width: 11,
                        height: 11,
                        backgroundColor: rColor,
                        border: "2px solid #0b1120",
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
      className={`w-full h-full rounded-2xl border-2 border-dashed relative transition-colors ${
        darkCanvas ? "bg-slate-900/25" : "bg-sky-50/40"
      }`}
      style={{
        borderColor: selected ? "#38bdf8" : `${accent}66`,
      }}
    >
      <NodeResizer
        minWidth={260}
        minHeight={180}
        isVisible={selected}
        lineStyle={{ borderColor: "#38bdf8" }}
        handleStyle={{ backgroundColor: "#38bdf8", width: 8, height: 8 }}
      />
      <div
        className="inline-flex items-center gap-2 px-3 py-1 rounded-br-xl rounded-tl-xl text-xs font-extrabold tracking-wide uppercase"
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
