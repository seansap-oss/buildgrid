"use client";

import React, { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, GripVertical, Plus, Printer, RefreshCw, Server, Trash2 } from "lucide-react";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import { SIGNAL_MAP } from "../catalog";
import { buildSchematicSvgString, exportRackPdfFile, exportSchematicPdfFile } from "../exports";
import { useSchematicStore } from "../store/useSchematicStore";
import type { PatchJack, SchematicPage } from "../types";

export function RackElevationPageView({ page }: { page: SchematicPage }) {
  const [railView, setRailView] = useState<"front" | "rear">("front");
  const [dragInstanceId, setDragInstanceId] = useState<string | null>(null);

  const racks = useSchematicStore((s) => s.racks);
  const nodesByPage = useSchematicStore((s) => s.nodesByPage);
  const showInfo = useSchematicStore((s) => s.showInfo);
  const showRackFaceplates = useSchematicStore((s) => s.viewOptions.showRackFaceplates);
  const addRackUnitPlacement = useSchematicStore((s) => s.addRackUnitPlacement);
  const addRackAccessory = useSchematicStore((s) => s.addRackAccessory);
  const moveRackPlacement = useSchematicStore((s) => s.moveRackPlacement);
  const removeRackPlacement = useSchematicStore((s) => s.removeRackPlacement);
  const autoPopulateRack = useSchematicStore((s) => s.autoPopulateRack);

  const rack = racks.find((r) => r.pageId === page.id) || racks[0];
  const allDevices = useMemo(
    () =>
      Object.values(nodesByPage)
        .flat()
        .filter((n) => n.data.kind === "device" && (n.data.rackUnits || 0) > 0),
    [nodesByPage]
  );

  if (!rack) return null;

  const placedIds = new Set(rack.placements.map((p) => p.nodeId));
  const unplaced = allDevices.filter((d) => !placedIds.has(d.id));
  const totalWatts = rack.placements.reduce((s, p) => s + p.powerWatts, 0);
  const usedU = rack.placements.reduce((s, p) => s + p.uHeight, 0);

  return (
    <div className="flex-1 h-full overflow-y-auto easy-scrollbar bg-[#0b1120] p-6">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <Server className="w-4 h-4 text-indigo-400" />
                <span>{rack.name}</span>
              </div>
              <button
                onClick={() => exportRackPdfFile(`${rack.name}.pdf`, [rack], showInfo)}
                className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Download className="w-3 h-3" /> PDF
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Used</div>
                <div className="text-sm font-extrabold text-sky-400">{usedU}/{rack.totalU}U</div>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">Power</div>
                <div className="text-sm font-extrabold text-amber-400">{totalWatts}W</div>
              </div>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-2">
                <div className="text-[10px] text-slate-400">BTU/hr</div>
                <div className="text-sm font-extrabold text-rose-400">{Math.round(totalWatts * 3.412)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(["front", "rear"] as const).map((side) => (
                <button
                  key={side}
                  onClick={() => setRailView(side)}
                  className={`py-1.5 rounded-lg text-xs font-bold capitalize border ${
                    railView === side
                      ? "bg-indigo-600 text-white border-indigo-400"
                      : "bg-slate-950 text-slate-400 border-slate-800"
                  }`}
                >
                  {side} View
                </button>
              ))}
            </div>

            <button
              onClick={() => autoPopulateRack(rack.id)}
              className="w-full py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/35 border border-sky-500/40 text-sky-300 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Sync Rackable Devices
            </button>
          </div>

          {/* Rack Hardware Accessories */}
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-purple-300">
              Add Rack Hardware &amp; Panels
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button onClick={() => addRackAccessory(rack.id, "1U Blanking Panel", 1, "#64748b")} className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left font-semibold text-slate-200">+ 1U Blank</button>
              <button onClick={() => addRackAccessory(rack.id, "2U Vented Panel", 2, "#475569")} className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left font-semibold text-slate-200">+ 2U Vent</button>
              <button onClick={() => addRackAccessory(rack.id, "1U Brush Cable Manager", 1, "#38bdf8")} className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left font-semibold text-sky-300">+ 1U Brush</button>
              <button onClick={() => addRackAccessory(rack.id, "2U Cantilever Shelf", 2, "#a855f7")} className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left font-semibold text-purple-300">+ 2U Shelf</button>
              <button onClick={() => addRackAccessory(rack.id, "1U Quiet Fan Tray", 1, "#34d399")} className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left font-semibold text-emerald-300">+ 1U Fan</button>
              <button onClick={() => addRackAccessory(rack.id, "2U Locking Drawer", 2, "#f59e0b")} className="p-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left font-semibold text-amber-300">+ 2U Drawer</button>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-300">
              Unassigned Rack Gear ({unplaced.length})
            </div>
            {unplaced.length === 0 ? (
              <div className="text-xs text-slate-500 py-3 text-center">All rackable schematic devices are placed.</div>
            ) : (
              unplaced.map((d) => (
                <div key={d.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">{d.data.label}</div>
                    <div className="text-[10px] text-slate-400">{d.data.brand} • {d.data.rackUnits}U • {d.data.powerWatts}W</div>
                  </div>
                  <button
                    onClick={() => addRackUnitPlacement(rack.id, d.id)}
                    className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold inline-flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3 h-3" /> Mount
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-8 rounded-2xl bg-slate-900 border border-slate-800 p-5">
          <div className="text-[11px] font-bold text-slate-400 mb-2 flex items-center justify-between">
            <span>Drag any mounted unit onto an empty U slot to reposition ({railView.toUpperCase()} RAIL)</span>
            <span className="font-mono text-sky-400">{rack.totalU}U EIA-310</span>
          </div>
          <div className="border-4 border-slate-700 rounded-xl bg-slate-950 p-3">
            {Array.from({ length: rack.totalU }, (_, idx) => {
              const u = rack.totalU - idx;
              const startingHere = rack.placements.find((p) => p.uStart + p.uHeight - 1 === u);
              const coveredByAbove = rack.placements.find((p) => u >= p.uStart && u < p.uStart + p.uHeight - 1);

              if (coveredByAbove) return null;

              if (startingHere) {
                return (
                  <div
                    key={u}
                    draggable
                    onDragStart={() => setDragInstanceId(startingHere.instanceId)}
                    onDragEnd={() => setDragInstanceId(null)}
                    style={{ height: startingHere.uHeight * 30, borderLeftColor: startingHere.color }}
                    className="flex items-center justify-between px-3 my-0.5 rounded-lg bg-slate-900 border border-slate-700 border-l-4 shadow cursor-grab active:cursor-grabbing"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GripVertical className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="font-mono text-[10px] text-slate-400 w-10 shrink-0">
                        {u}U{startingHere.uHeight > 1 ? `-${startingHere.uStart}U` : ""}
                      </span>
                      {showRackFaceplates && (
                        <div className="hidden sm:flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full ${startingHere.isAccessory ? "bg-slate-600" : "bg-emerald-400"}`} />
                          <span className="w-6 h-2 rounded-sm bg-slate-800 border border-slate-700" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{startingHere.label}</div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {railView === "front" ? `${startingHere.brand} ${startingHere.model}` : "Rear I/O • Power + Signal"} • {startingHere.powerWatts}W
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => moveRackPlacement(rack.id, startingHere.instanceId, startingHere.uStart + 1)} className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300" title="Move Up 1U"><ArrowUp className="w-3 h-3" /></button>
                      <button onClick={() => moveRackPlacement(rack.id, startingHere.instanceId, startingHere.uStart - 1)} className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300" title="Move Down 1U"><ArrowDown className="w-3 h-3" /></button>
                      <button onClick={() => removeRackPlacement(rack.id, startingHere.instanceId)} className="p-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300" title="Unmount"><Trash2 className="w-3 h-3" /></button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={u}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!dragInstanceId) return;
                    const item = rack.placements.find((p) => p.instanceId === dragInstanceId);
                    if (item) moveRackPlacement(rack.id, dragInstanceId, u - item.uHeight + 1);
                    setDragInstanceId(null);
                  }}
                  className="h-[28px] flex items-center px-3 border-b border-slate-900 text-[10px] font-mono text-slate-600 hover:bg-sky-500/10 transition-colors"
                >
                  <span className="w-10">{u}U</span>
                  <span className="flex-1 border-b border-dashed border-slate-800/60" />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PatchBayPageView({ page }: { page: SchematicPage }) {
  const patchBays = useSchematicStore((s) => s.patchBays);
  const signalColors = useSchematicStore((s) => s.signalColors);
  const updatePatchJack = useSchematicStore((s) => s.updatePatchJack);

  const pb = patchBays.find((p) => p.pageId === page.id) || patchBays[0];
  if (!pb) return null;

  return (
    <div className="flex-1 h-full overflow-y-auto easy-scrollbar bg-[#0b1120] p-6">
      <div className="max-w-6xl mx-auto space-y-5">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold text-white">{pb.name}</h2>
            <p className="text-xs text-slate-400">Interactive {pb.bays}-point patch panel matrix — click jack labels or normaling modes to edit.</p>
          </div>
          <span className="px-2.5 py-1 rounded-lg text-xs font-bold border" style={{ borderColor: signalColors[pb.signalId] || "#38bdf8", color: signalColors[pb.signalId] || "#38bdf8" }}>
            {SIGNAL_MAP[pb.signalId]?.label || pb.signalId}
          </span>
        </div>

        <div className="rounded-2xl bg-slate-950 border-2 border-slate-700 p-4 grid grid-cols-6 sm:grid-cols-12 gap-2">
          {pb.jacks.map((j) => {
            const col = signalColors[j.signalId] || "#38bdf8";
            const active = Boolean(j.cableId);
            return (
              <div key={j.index} className="rounded-lg bg-slate-900 border border-slate-800 p-2 text-center flex flex-col items-center gap-1">
                <span className="text-[9px] font-mono text-slate-400">J{String(j.index).padStart(2, "0")}</span>
                <div className="w-5 h-5 rounded-full border-2 flex items-center justify-center" style={{ borderColor: active ? col : "#334155", backgroundColor: active ? `${col}22` : "#020617" }}>
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: active ? col : "#1e293b" }} />
                </div>
                <span className="text-[8.5px] font-mono text-slate-300 truncate w-full">{j.cableId || "SPARE"}</span>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase">
              <tr>
                <th className="p-3">Jack #</th>
                <th className="p-3">Designation Label</th>
                <th className="p-3">Connected Device</th>
                <th className="p-3">Port</th>
                <th className="p-3">Cable ID</th>
                <th className="p-3">Normaling</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {pb.jacks.map((j) => (
                <tr key={j.index} className="hover:bg-slate-800/40">
                  <td className="p-2.5 font-mono font-bold text-sky-400">J{String(j.index).padStart(2, "0")}</td>
                  <td className="p-2.5"><input value={j.label} onChange={(e) => updatePatchJack(pb.id, j.index, { label: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-white" /></td>
                  <td className="p-2.5"><input value={j.deviceLabel} onChange={(e) => updatePatchJack(pb.id, j.index, { deviceLabel: e.target.value })} className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200" /></td>
                  <td className="p-2.5 text-slate-400 font-mono">{j.portName}</td>
                  <td className="p-2.5"><input value={j.cableId} onChange={(e) => updatePatchJack(pb.id, j.index, { cableId: e.target.value })} className="w-24 bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs font-mono text-emerald-300" /></td>
                  <td className="p-2.5">
                    <select value={j.normalMode} onChange={(e) => updatePatchJack(pb.id, j.index, { normalMode: e.target.value as PatchJack["normalMode"] })} className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200">
                      <option value="Half-Normal">Half-Normal</option>
                      <option value="Full-Normal">Full-Normal</option>
                      <option value="Thru">Thru</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function PrintSheetPageView({ page }: { page: SchematicPage }) {
  const pages = useSchematicStore((s) => s.pages);
  const nodesByPage = useSchematicStore((s) => s.nodesByPage);
  const edgesByPage = useSchematicStore((s) => s.edgesByPage);
  const signalColors = useSchematicStore((s) => s.signalColors);
  const showInfo = useSchematicStore((s) => s.showInfo);
  const updatePagePaper = useSchematicStore((s) => s.updatePagePaper);

  const firstSchematic = pages.find((p) => p.kind === "schematic") || pages[0];
  const nodes = nodesByPage[firstSchematic.id] || [];
  const edges = edgesByPage[firstSchematic.id] || [];

  const svgMarkup = useMemo(() => buildSchematicSvgString(nodes, edges, signalColors, showInfo, false), [nodes, edges, signalColors, showInfo]);

  return (
    <div className="flex-1 h-full overflow-y-auto easy-scrollbar bg-[#0b1120] p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-extrabold text-amber-300 uppercase">Print Sheet Composer</span>
            <select value={page.paperSize || "A3"} onChange={(e) => updatePagePaper(page.id, e.target.value as SchematicPage["paperSize"], page.orientation || "landscape")} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white">
              <option value="A3">ISO A3</option>
              <option value="A4">ISO A4</option>
              <option value="ANSI-B">ANSI B (11×17)</option>
              <option value="ANSI-C">ANSI C (17×22)</option>
            </select>
            <select value={page.orientation || "landscape"} onChange={(e) => updatePagePaper(page.id, page.paperSize || "A3", e.target.value as SchematicPage["orientation"])} className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white">
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => exportSchematicPdfFile(`${showInfo.drawingTitle || "sheet"}.pdf`, nodes, edges, signalColors, showInfo)} className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold inline-flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export Print PDF
            </button>
            <button onClick={() => window.print()} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-bold inline-flex items-center gap-1.5">
              <Printer className="w-3.5 h-3.5" /> Browser Print
            </button>
          </div>
        </div>

        <div className="bg-white text-slate-900 rounded-xl shadow-2xl border-4 border-slate-300 p-4 space-y-3">
          <div className="w-full border border-slate-300 rounded overflow-hidden bg-slate-50" dangerouslySetInnerHTML={{ __html: svgMarkup }} />
          <div className="border-2 border-slate-800 rounded-lg p-3 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <BuildGridLogo size={28} />
              <div>
                <div className="font-extrabold text-slate-900">{showInfo.showProject}</div>
                <div className="text-[10px] text-slate-600">{showInfo.venueLocation}</div>
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-500">Drawing Title</div>
              <div className="font-bold">{showInfo.drawingTitle}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-500">Designer / Engineer</div>
              <div className="font-semibold">{showInfo.designer} • {showInfo.engineer}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase font-bold text-slate-500">Sheet / Rev / Date</div>
              <div className="font-mono font-bold">{page.paperSize || "A3"} • {showInfo.revision} • {showInfo.date}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
