"use client";

import React, { useState } from "react";
import { AlertTriangle, Layers, Plus, Server, Trash2 } from "lucide-react";
import type { RackAccessory, RackUnitPreset, SchematicNode } from "../types";

interface RackBuilderViewProps {
  racks: RackUnitPreset[];
  activeRackId: string;
  onSelectRack: (id: string) => void;
  onAddRack: (rack: RackUnitPreset) => void;
  onUpdateRack: (rack: RackUnitPreset) => void;
  nodes: SchematicNode[];
  onAssignNodeToRack: (nodeId: string, rackId: string | undefined, startU?: number, rackSide?: "full" | "left" | "right") => void;
}

const PRESET_TEMPLATES: Record<RackUnitPreset["preset"], { label: string; uHeight: number; depthMm: number }> = {
  "4-post": { label: "Floor 4-Post Rack (42U)", uHeight: 42, depthMm: 800 },
  "2-post": { label: "2-Post Relay Rack (24U)", uHeight: 24, depthMm: 450 },
  "wall-mount": { label: "Wall-Mount Cabinet (12U)", uHeight: 12, depthMm: 500 },
  desktop: { label: "Desktop Turret Rack (6U)", uHeight: 6, depthMm: 380 },
  custom: { label: "Custom Rack", uHeight: 18, depthMm: 600 },
};

export function RackBuilderView({
  racks,
  activeRackId,
  onSelectRack,
  onAddRack,
  onUpdateRack,
  nodes,
  onAssignNodeToRack,
}: RackBuilderViewProps) {
  const [elevation, setElevation] = useState<"front" | "rear" | "side">("front");
  const [dragNodeId, setDragNodeId] = useState<string | null>(null);
  const [accKind, setAccKind] = useState<RackAccessory["kind"]>("shelf");
  const [accU, setAccU] = useState(1);

  const activeRack = racks.find((r) => r.id === activeRackId) || racks[0];
  const unrackedNodes = nodes.filter((n) => !n.rackId && !n.isInlineAdapter);
  const rackedNodes = nodes.filter((n) => n.rackId === activeRack.id);

  function getOccupiedInfo(u: number): {
    full?: SchematicNode;
    left?: SchematicNode;
    right?: SchematicNode;
    accessory?: RackAccessory;
  } {
    const out: ReturnType<typeof getOccupiedInfo> = {};
    for (const n of rackedNodes) {
      const start = n.rackU ?? 1;
      const span = Math.max(1, n.rackUnits || 1);
      if (u >= start && u < start + span) {
        if (n.rackSide === "left") out.left = n;
        else if (n.rackSide === "right") out.right = n;
        else out.full = n;
      }
    }
    for (const acc of activeRack.accessories) {
      if (u >= acc.startU && u < acc.startU + acc.uHeight) out.accessory = acc;
    }
    return out;
  }

  function handleDropAtU(targetU: number, side: "full" | "left" | "right" = "full") {
    if (!dragNodeId) return;
    const dev = nodes.find((n) => n.id === dragNodeId);
    if (!dev) return;
    const span = Math.max(1, dev.rackUnits || 1);
    if (targetU + span - 1 > activeRack.uHeight) return;

    const effectiveSide = dev.halfRack ? (side === "full" ? "left" : side) : "full";
    for (let u = targetU; u < targetU + span; u++) {
      const occ = getOccupiedInfo(u);
      if (occ.accessory || occ.full) return;
      if (effectiveSide === "full" && (occ.left || occ.right)) return;
      if (effectiveSide === "left" && occ.left) return;
      if (effectiveSide === "right" && occ.right) return;
    }
    onAssignNodeToRack(dev.id, activeRack.id, targetU, effectiveSide);
    setDragNodeId(null);
  }

  const totalRackWatts = rackedNodes.reduce((s, n) => s + (n.powerWatts || 0), 0);
  const totalRackWeight = rackedNodes.reduce((s, n) => s + (n.weightKg || 2.5), 0);

  return (
    <div className="flex-1 bg-[#0b101d] text-slate-200 flex overflow-hidden text-xs">
      {/* Left: Unracked Devices + Rack Selector + Accessories */}
      <aside className="w-72 bg-[#0d1322] border-r border-slate-800 p-3 flex flex-col gap-3 overflow-y-auto shrink-0">
        <div className="flex items-center justify-between">
          <span className="font-bold uppercase text-[11px] tracking-wider text-slate-300 flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-blue-400" /> Rack Presets
          </span>
          <select
            value=""
            onChange={(e) => {
              const p = e.target.value as RackUnitPreset["preset"];
              if (!p) return;
              const tmpl = PRESET_TEMPLATES[p];
              const newRack: RackUnitPreset = {
                id: `rack-${Date.now().toString(36)}`,
                name: `${tmpl.label.split(" (")[0]} #${racks.length + 1}`,
                preset: p,
                uHeight: tmpl.uHeight,
                depthMm: tmpl.depthMm,
                roomName: "MAIN AV RACK",
                accessories: [],
              };
              onAddRack(newRack);
              onSelectRack(newRack.id);
            }}
            className="px-2 py-1 rounded bg-blue-600 text-white text-[10px] font-bold"
          >
            <option value="">+ New Rack</option>
            {Object.entries(PRESET_TEMPLATES).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-1">
          {racks.map((r) => (
            <button
              key={r.id}
              onClick={() => onSelectRack(r.id)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${
                r.id === activeRack.id ? "bg-blue-600 border-blue-500 text-white" : "bg-[#161e2e] border-slate-700 text-slate-300"
              }`}
            >
              {r.name} ({r.uHeight}U)
            </button>
          ))}
        </div>

        <div className="p-2.5 rounded-xl bg-[#161e2e] border border-slate-800 space-y-1.5">
          <div className="flex justify-between">
            <span className="text-slate-400">Rack Load</span>
            <span className="font-mono font-bold text-amber-300">{totalRackWatts} W / {(totalRackWatts / 120).toFixed(1)} A</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Est. Weight / Depth</span>
            <span className="font-mono">{totalRackWeight.toFixed(1)} kg • {activeRack.depthMm}mm</span>
          </div>
        </div>

        {/* Rack Accessories Creator */}
        <div className="p-2.5 rounded-xl bg-[#161e2e] border border-slate-800 space-y-2">
          <div className="text-[10px] font-bold uppercase text-slate-400">Insert Rack Accessory</div>
          <div className="flex gap-1.5">
            <select
              value={accKind}
              onChange={(e) => setAccKind(e.target.value as RackAccessory["kind"])}
              className="flex-1 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px]"
            >
              <option value="shelf">1U Equipment Shelf</option>
              <option value="vent">1U Vented Panel</option>
              <option value="blank">1U Solid Blank</option>
              <option value="cable-mgr">1U Brush / Lacing Bar</option>
              <option value="drawer">3U Utility Drawer</option>
              <option value="fan">2U Exhaust Fan Panel</option>
            </select>
            <input
              type="number"
              min={1}
              max={activeRack.uHeight}
              value={accU}
              onChange={(e) => setAccU(Number(e.target.value))}
              className="w-12 px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-center font-mono"
              title="Start U Slot"
            />
          </div>
          <button
            onClick={() => {
              const uH = accKind === "drawer" ? 3 : accKind === "fan" ? 2 : 1;
              const nameMap: Record<RackAccessory["kind"], string> = {
                shelf: "1U Rack Shelf",
                vent: "1U Vented Panel",
                blank: "1U Blank Panel",
                "cable-mgr": "1U Brush Cable Manager",
                drawer: "3U Lockable Storage Drawer",
                fan: "2U Thermal Exhaust Fan",
              };
              onUpdateRack({
                ...activeRack,
                accessories: [
                  ...activeRack.accessories,
                  { id: `acc-${Date.now().toString(36)}`, name: nameMap[accKind], kind: accKind, startU: accU, uHeight: uH },
                ],
              });
            }}
            className="w-full py-1.5 rounded bg-slate-800 hover:bg-blue-600 text-white font-semibold inline-flex items-center justify-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add at U{accU}
          </button>
        </div>

        {/* Unracked Devices Pool */}
        <div className="space-y-1.5 flex-1">
          <div className="text-[10px] font-bold uppercase text-slate-400">
            Unracked Schematic Devices ({unrackedNodes.length})
          </div>
          {unrackedNodes.map((n) => (
            <div
              key={n.id}
              draggable
              onDragStart={() => setDragNodeId(n.id)}
              className="p-2 rounded-lg bg-[#161e2e] border border-slate-700 hover:border-blue-500 cursor-grab flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-semibold truncate text-slate-100">{n.label}</div>
                <div className="text-[10px] text-slate-400">
                  {n.rackUnits && n.rackUnits > 0 ? `${n.rackUnits}U${n.halfRack ? " Half-Rack" : ""}` : "Non-Rackmount (Needs Shelf)"}
                </div>
              </div>
              <button
                onClick={() => {
                  // Auto-find first open U slot
                  const span = Math.max(1, n.rackUnits || 1);
                  for (let u = 1; u <= activeRack.uHeight - span + 1; u++) {
                    const occ = getOccupiedInfo(u);
                    if (!occ.full && !occ.accessory && (!occ.left || (n.halfRack && !occ.right))) {
                      const side = n.halfRack && occ.left ? "right" : n.halfRack ? "left" : "full";
                      onAssignNodeToRack(n.id, activeRack.id, u, side);
                      return;
                    }
                  }
                }}
                className="px-2 py-1 rounded bg-blue-600/20 text-blue-300 border border-blue-500/40 text-[10px] font-bold shrink-0"
              >
                + Rack
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* Main Rack Elevation Canvas */}
      <div className="flex-1 flex flex-col overflow-hidden p-4 items-center overflow-y-auto">
        <div className="w-full max-w-2xl flex items-center justify-between mb-3">
          <div className="font-bold text-sm flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-400" />
            {activeRack.name} — {elevation.toUpperCase()} Elevation ({activeRack.uHeight}U • {activeRack.depthMm}mm Depth)
          </div>
          <div className="flex gap-1 bg-[#161e2e] p-1 rounded-lg border border-slate-700">
            {(["front", "rear", "side"] as const).map((ev) => (
              <button
                key={ev}
                onClick={() => setElevation(ev)}
                className={`px-3 py-1 rounded capitalize font-semibold text-[11px] ${
                  elevation === ev ? "bg-blue-600 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                {ev}
              </button>
            ))}
          </div>
        </div>

        {/* Rack Frame */}
        <div className="w-full max-w-xl bg-[#111827] border-4 border-slate-600 rounded-lg p-2 shadow-2xl">
          {elevation === "side" ? (
            <div className="space-y-1.5">
              {rackedNodes.map((n) => {
                const depth = n.depthMm || 280;
                const pct = Math.min(100, Math.round((depth / activeRack.depthMm) * 100));
                const conflict = depth > activeRack.depthMm;
                return (
                  <div key={n.id} className="p-2 rounded bg-[#161e2e] border border-slate-700">
                    <div className="flex justify-between text-[11px] font-semibold mb-1">
                      <span>U{n.rackU || 1} • {n.label}</span>
                      <span className={conflict ? "text-rose-400 font-bold flex items-center gap-1" : "text-emerald-400"}>
                        {conflict && <AlertTriangle className="w-3 h-3" />} {depth}mm / {activeRack.depthMm}mm
                      </span>
                    </div>
                    <div className="h-3 bg-slate-900 rounded overflow-hidden">
                      <div className={`h-full ${conflict ? "bg-rose-500" : "bg-blue-500"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
              {rackedNodes.length === 0 && (
                <div className="p-8 text-center text-slate-500">Drag schematic devices into the Front rack slots to inspect side depth clearance.</div>
              )}
            </div>
          ) : (
            <div className="space-y-0.5">
              {Array.from({ length: activeRack.uHeight }).map((_, idx) => {
                const u = activeRack.uHeight - idx; // Top-down rack U numbering
                const occ = getOccupiedInfo(u);
                const isRootFull = occ.full && (occ.full.rackU ?? 1) === u;
                const isRootLeft = occ.left && (occ.left.rackU ?? 1) === u;
                const isRootRight = occ.right && (occ.right.rackU ?? 1) === u;
                const isRootAcc = occ.accessory && occ.accessory.startU === u;

                return (
                  <div
                    key={u}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropAtU(u, "full")}
                    className="flex items-stretch min-h-[26px] border-b border-slate-800/70"
                  >
                    <div className="w-9 text-[10px] font-mono text-slate-500 flex items-center justify-center bg-slate-900/90 border-r border-slate-700 shrink-0">
                      U{u}
                    </div>
                    <div className="flex-1 flex gap-1 px-1 py-0.5">
                      {occ.accessory && (
                        <div className="flex-1 px-2 py-0.5 rounded bg-slate-800 border border-slate-600 text-[10px] flex items-center justify-between text-slate-300">
                          <span>{occ.accessory.name}</span>
                          {isRootAcc && (
                            <button
                              onClick={() =>
                                onUpdateRack({
                                  ...activeRack,
                                  accessories: activeRack.accessories.filter((a) => a.id !== occ.accessory!.id),
                                })
                              }
                              className="text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      )}

                      {occ.full && (
                        <div
                          className={`flex-1 px-2.5 py-0.5 rounded border flex items-center justify-between text-[11px] ${
                            elevation === "rear"
                              ? "bg-slate-900/70 border-dashed border-amber-500/60 text-amber-200"
                              : "bg-[#1a2233] border-blue-500/60 text-white"
                          }`}
                        >
                          <span className="font-semibold truncate">
                            {elevation === "rear" ? `[Rear I/O Ghost] ${occ.full.label}` : occ.full.label}
                            {(!occ.full.rackUnits || occ.full.rackUnits === 0) && (
                              <span className="ml-2 text-[9px] px-1 rounded bg-amber-500/20 text-amber-300">Auto-Shelf</span>
                            )}
                          </span>
                          {isRootFull && (
                            <button
                              onClick={() => onAssignNodeToRack(occ.full!.id, undefined)}
                              className="text-slate-400 hover:text-rose-400 ml-2"
                              title="Remove from Rack"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      )}

                      {!occ.full && !occ.accessory && (occ.left || occ.right) && (
                        <>
                          <div
                            onDrop={(e) => {
                              e.stopPropagation();
                              handleDropAtU(u, "left");
                            }}
                            className="flex-1 px-2 py-0.5 rounded border border-blue-500/50 bg-[#1a2233] flex items-center justify-between text-[10px]"
                          >
                            {occ.left ? (
                              <>
                                <span className="truncate font-semibold">{occ.left.label}</span>
                                {isRootLeft && (
                                  <button onClick={() => onAssignNodeToRack(occ.left!.id, undefined)} className="text-rose-400">✕</button>
                                )}
                              </>
                            ) : (
                              <span className="opacity-40">Half-Rack Left Open</span>
                            )}
                          </div>
                          <div
                            onDrop={(e) => {
                              e.stopPropagation();
                              handleDropAtU(u, "right");
                            }}
                            className="flex-1 px-2 py-0.5 rounded border border-blue-500/50 bg-[#1a2233] flex items-center justify-between text-[10px]"
                          >
                            {occ.right ? (
                              <>
                                <span className="truncate font-semibold">{occ.right.label}</span>
                                {isRootRight && (
                                  <button onClick={() => onAssignNodeToRack(occ.right!.id, undefined)} className="text-rose-400">✕</button>
                                )}
                              </>
                            ) : (
                              <span className="opacity-40">Half-Rack Right Open</span>
                            )}
                          </div>
                        </>
                      )}

                      {!occ.full && !occ.accessory && !occ.left && !occ.right && (
                        <div className="flex-1 border border-dashed border-slate-800 rounded hover:border-blue-500/50 flex items-center justify-center text-[9px] text-slate-600">
                          Drop Device ({elevation})
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
