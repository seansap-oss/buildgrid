"use client";

import React, { useState } from "react";
import { Cable, Plus, Printer, Trash2 } from "lucide-react";
import type { SchematicEdge, SchematicNode, VirtualPatchPanel } from "../types";

interface PatchBayViewProps {
  panels: VirtualPatchPanel[];
  onAddPanel: (panel: VirtualPatchPanel) => void;
  onUpdatePanel: (panel: VirtualPatchPanel) => void;
  edges: SchematicEdge[];
  nodes: SchematicNode[];
  onUpdateEdge: (edgeId: string, patch: Partial<SchematicEdge>) => void;
}

export function PatchBayView({
  panels,
  onAddPanel,
  onUpdatePanel,
  edges,
  nodes,
  onUpdateEdge,
}: PatchBayViewProps) {
  const [activePanelId, setActivePanelId] = useState(panels[0]?.id || "");
  const activePanel = panels.find((p) => p.id === activePanelId) || panels[0];
  const [selectedEdgeToPatch, setSelectedEdgeToPatch] = useState(edges[0]?.id || "");

  if (!activePanel) return null;

  function getEdgeAtPort(portIdx: number): SchematicEdge | undefined {
    return edges.find((e) =>
      e.patchHops?.some((h) => h.panelId === activePanel.id && h.portIndex === portIdx)
    );
  }

  function toggleJack(portIdx: number) {
    const existing = getEdgeAtPort(portIdx);
    if (existing) {
      onUpdateEdge(existing.id, {
        patchHops: (existing.patchHops || []).filter(
          (h) => !(h.panelId === activePanel.id && h.portIndex === portIdx)
        ),
      });
      return;
    }
    const target = edges.find((e) => e.id === selectedEdgeToPatch);
    if (!target) return;
    onUpdateEdge(target.id, {
      patchHops: [
        ...(target.patchHops || []),
        { panelId: activePanel.id, panelName: activePanel.name, portIndex: portIdx },
      ],
    });
  }

  return (
    <div className="flex-1 bg-[#0b101d] text-slate-200 p-5 overflow-y-auto text-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2 font-bold text-sm">
          <Cable className="w-4 h-4 text-blue-400" /> Virtual Patch Bay &amp; 100%-Scale Designation Strips
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const p: VirtualPatchPanel = {
                id: `pp-${Date.now().toString(36)}`,
                name: `PATCH BAY ${panels.length + 1}`,
                roomName: "MAIN AV RACK",
                portCount: 24,
              };
              onAddPanel(p);
              setActivePanelId(p.id);
            }}
            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add 24-Port Patch Panel
          </button>
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 font-semibold inline-flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" /> Print Designation Strip
          </button>
        </div>
      </div>

      {/* Panel Tabs & Active Cable Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {panels.map((p) => (
            <button
              key={p.id}
              onClick={() => setActivePanelId(p.id)}
              className={`px-3 py-1.5 rounded-lg border font-semibold ${
                p.id === activePanel.id ? "bg-blue-600 border-blue-500 text-white" : "bg-[#161e2e] border-slate-700 text-slate-300"
              }`}
            >
              {p.name} ({p.portCount}P)
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-400">Active Wire to Patch:</span>
          <select
            value={selectedEdgeToPatch}
            onChange={(e) => setSelectedEdgeToPatch(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-[#161e2e] border border-slate-700 text-slate-200 max-w-xs"
          >
            {edges.map((e, i) => (
              <option key={e.id} value={e.id}>
                {e.cableId || `CBL-${100 + i}`} — {e.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Physical Patch Panel Faceplate */}
      <div className="bg-[#161e2e] border-2 border-slate-600 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <input
            value={activePanel.name}
            onChange={(e) => onUpdatePanel({ ...activePanel, name: e.target.value })}
            className="px-2 py-1 rounded bg-slate-900 border border-slate-700 font-bold text-white"
          />
          <span className="text-[11px] text-slate-400">Click any jack below to Patch / Unpatch the selected schematic wire</span>
        </div>

        <div className="grid grid-cols-6 md:grid-cols-12 gap-2">
          {Array.from({ length: activePanel.portCount }).map((_, idx) => {
            const portNum = idx + 1;
            const patched = getEdgeAtPort(portNum);
            return (
              <button
                key={portNum}
                onClick={() => toggleJack(portNum)}
                className={`p-2 rounded-lg border text-center transition ${
                  patched
                    ? "bg-blue-600/25 border-blue-400 text-white"
                    : "bg-slate-900 border-slate-700 hover:border-slate-500 text-slate-400"
                }`}
              >
                <div className="text-[10px] font-mono font-bold">J{portNum}</div>
                <div
                  className="w-3 h-3 rounded-full mx-auto my-1 border border-white/20"
                  style={{ backgroundColor: patched ? patched.color : "#0f172a" }}
                />
                <div className="text-[9px] truncate font-semibold">
                  {patched ? patched.cableId || patched.label : "OPEN"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Printable 100%-Scale Designation Strip */}
      <div className="bg-white text-slate-900 rounded-xl border-2 border-slate-400 p-3">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-2">
          100%-Scale Designation Label Strip — {activePanel.name}
        </div>
        <div className="grid grid-cols-12 border border-slate-800">
          {Array.from({ length: activePanel.portCount }).map((_, idx) => {
            const portNum = idx + 1;
            const patched = getEdgeAtPort(portNum);
            const fromName = patched ? nodes.find((n) => n.id === patched.from)?.label?.split(" ")[0] : "";
            const toName = patched ? nodes.find((n) => n.id === patched.to)?.label?.split(" ")[0] : "";
            return (
              <div key={portNum} className="border-r border-b border-slate-400 p-1 text-center min-h-[38px]">
                <div className="text-[8px] font-bold text-slate-500">P{portNum}</div>
                <div className="text-[9px] font-mono font-bold truncate">{patched ? patched.cableId : "—"}</div>
                <div className="text-[7px] text-slate-600 truncate">{patched ? `${fromName}→${toName}` : ""}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
