"use client";

import React, { useState } from "react";
import { Sliders, Plus, Download, Server, Cable, Cpu, LayoutTemplate, Sparkles } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import {
  AV_DEVICE_LIBRARY,
  AV_SIGNAL_COLORS,
  createSmallMeetingRoomTemplate,
  type AvDeviceTemplate,
} from "@/data/avDeviceLibrary";
import type { CanvasEdge, CanvasNode, NodePort } from "@/data/museumPilot";

interface SchematicsEditorPanelProps {
  open: boolean;
  onClose: () => void;
  resetSignal: number;
  theme: "dark" | "light" | "system";
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  cleanCardTheme: boolean;
  onToggleCleanCardTheme: () => void;
  onDropDevice: (device: AvDeviceTemplate) => void;
  onDropCustomNode: (node: CanvasNode) => void;
  onLoadTemplate: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
  onFocusNode: (nodeId: string) => void;
}

export function SchematicsEditorPanel({
  open,
  onClose,
  resetSignal,
  theme,
  nodes,
  edges,
  cleanCardTheme,
  onToggleCleanCardTheme,
  onDropDevice,
  onDropCustomNode,
  onLoadTemplate,
  onFocusNode,
}: SchematicsEditorPanelProps) {
  const [tab, setTab] = useState<"devices" | "builder" | "cables" | "rack">("devices");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");

  // Custom Device / Matrix / Mixer Builder state
  const [customName, setCustomName] = useState("Custom 8x8 AV Matrix");
  const [customLoc, setCustomLoc] = useState("IN RACK");
  const [customRu, setCustomRu] = useState(2);
  const [inCount, setInCount] = useState(4);
  const [inSignal, setInSignal] = useState<NodePort["signal"]>("video");
  const [outCount, setOutCount] = useState(4);
  const [outSignal, setOutSignal] = useState<NodePort["signal"]>("video");

  if (!open) return null;

  const filteredDevices = AV_DEVICE_LIBRARY.filter((d) => {
    const matchCat = category === "All" || d.category === category;
    const matchQ =
      !search.trim() ||
      `${d.brand} ${d.model} ${d.locationTag}`.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchQ;
  });

  const rackDevices = nodes.filter(
    (n) => (n.rackUnits && n.rackUnits > 0) || n.locationTag?.includes("RACK") || n.subtitle?.includes("IN RACK")
  );
  const totalRU = rackDevices.reduce((sum, d) => sum + (d.rackUnits || 1), 0);

  function buildCustomDevice(e: React.FormEvent) {
    e.preventDefault();
    const id = "dev-cust-" + Date.now().toString(36);
    const ports: NodePort[] = [];
    for (let i = 1; i <= Math.min(8, inCount); i++) {
      ports.push({
        id: `${id}-in-${i}`,
        name: `IN ${i}`,
        side: "left",
        signal: inSignal,
        color: AV_SIGNAL_COLORS[inSignal],
      });
    }
    for (let i = 1; i <= Math.min(8, outCount); i++) {
      ports.push({
        id: `${id}-out-${i}`,
        name: `OUT ${i}`,
        side: "right",
        signal: outSignal,
        color: AV_SIGNAL_COLORS[outSignal],
      });
    }
    onDropCustomNode({
      id,
      label: customName.trim() || "Custom Matrix",
      subtitle: `${customLoc} • ${inCount}x${outCount} Builder`,
      locationTag: customLoc,
      rackUnits: customRu,
      type: "dsp",
      shape: "rect",
      layerId: "layer-av",
      x: 220,
      y: 160,
      width: 220,
      height: Math.max(105, Math.max(inCount, outCount) * 24 + 40),
      color: "#172554",
      borderColor: AV_SIGNAL_COLORS[outSignal],
      visibleToClient: true,
      procurementStatus: "Ordered",
      internalCostINR: 0,
      clientPriceINR: 0,
      ports,
    });
  }

  function exportCableCsv() {
    const rows = [
      ["Cable ID", "Signal", "From Device", "To Device", "Bundle / Snake", "Resolution / Style"],
      ...edges.map((e, idx) => {
        const from = nodes.find((n) => n.id === e.from)?.label || e.from;
        const to = nodes.find((n) => n.id === e.to)?.label || e.to;
        return [
          e.cableId || `CBL-${100 + idx}`,
          e.label,
          from,
          to,
          e.bundleId || "-",
          e.resolution || e.wireStyle || "orthogonal",
        ];
      }),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "buildgrid-cable-schedule.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <FloatingPanel
      title="Schematics Editor (EasySchematic + X-DRAW)"
      icon={<Sliders className="w-3.5 h-3.5 text-cyan-400" />}
      defaultX={160}
      defaultY={60}
      defaultW={450}
      defaultH={460}
      minW={260}
      minH={240}
      resetSignal={resetSignal}
      theme={theme}
      onClose={onClose}
      headerExtra={
        <button
          onClick={onToggleCleanCardTheme}
          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
            cleanCardTheme ? "bg-sky-600 text-white" : "bg-slate-700/60 text-slate-300"
          }`}
          title="Toggle Clean Technical Print Card Theme (like X-DRAW / EasySchematic)"
        >
          {cleanCardTheme ? "Clean Print ON" : "Clean Cards"}
        </button>
      }
    >
      <div className="space-y-3 text-xs">
        {/* Top Sub-Tabs */}
        <div className="grid grid-cols-4 border-b border-slate-700/60 text-[11px] font-semibold">
          <button onClick={() => setTab("devices")} className={`py-1.5 border-b-2 ${tab === "devices" ? "border-cyan-400 text-cyan-400" : "border-transparent opacity-60"}`}>
            Devices
          </button>
          <button onClick={() => setTab("builder")} className={`py-1.5 border-b-2 ${tab === "builder" ? "border-cyan-400 text-cyan-400" : "border-transparent opacity-60"}`}>
            Builder
          </button>
          <button onClick={() => setTab("cables")} className={`py-1.5 border-b-2 ${tab === "cables" ? "border-cyan-400 text-cyan-400" : "border-transparent opacity-60"}`}>
            Cables ({edges.length})
          </button>
          <button onClick={() => setTab("rack")} className={`py-1.5 border-b-2 ${tab === "rack" ? "border-cyan-400 text-cyan-400" : "border-transparent opacity-60"}`}>
            Rack ({totalRU}U)
          </button>
        </div>

        {/* TAB 1: AV Device & Mixing Library + Room Templates */}
        {tab === "devices" && (
          <div className="space-y-2.5">
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  const tmpl = createSmallMeetingRoomTemplate();
                  onLoadTemplate(tmpl.nodes, tmpl.edges);
                }}
                className="flex-1 py-1.5 px-2 rounded-lg bg-sky-600/20 border border-sky-500/50 text-sky-300 font-semibold inline-flex items-center justify-center gap-1 hover:bg-sky-600/30"
              >
                <LayoutTemplate className="w-3.5 h-3.5" /> Load Small Meeting Room (Crestron/Cisco/Biamp)
              </button>
            </div>

            <div className="flex gap-1.5">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search mixers, DSP, matrix, mics..."
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-700 text-xs"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-2 py-1.5 rounded-lg bg-slate-950/60 border border-slate-700 text-[11px]"
              >
                <option value="All">All</option>
                <option value="Mixing & DSP">Mixing &amp; DSP</option>
                <option value="Video & Broadcast">Video &amp; Broadcast</option>
                <option value="Microphones & Speakers">Mics &amp; Speakers</option>
                <option value="Control & Network">Control &amp; IT</option>
              </select>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {filteredDevices.map((dev) => (
                <div
                  key={dev.id}
                  className="p-2 rounded-xl bg-slate-950/50 border border-slate-800 flex items-center justify-between gap-2 hover:border-cyan-500/50"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-cyan-400">
                      {dev.locationTag} {dev.rackUnits > 0 ? `• ${dev.rackUnits}U` : ""}
                    </div>
                    <div className="font-bold truncate">
                      {dev.brand} {dev.model}
                    </div>
                    <div className="text-[10px] opacity-65">
                      {dev.ports.length} ports ({dev.ports.map((p) => p.signal).join(", ")})
                    </div>
                  </div>
                  <button
                    onClick={() => onDropDevice(dev)}
                    className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-semibold shrink-0 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Place
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: EasySchematic Custom Matrix / Mixer / Patchbay Builder */}
        {tab === "builder" && (
          <form onSubmit={buildCustomDevice} className="space-y-2.5">
            <div className="text-[11px] opacity-75 inline-flex items-center gap-1">
              <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Build any custom Mixer, Matrix Router, or Patchbay:
            </div>
            <input
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Device Name (e.g. 16x16 Audio Matrix)"
              className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/60 border border-slate-700 font-semibold"
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] opacity-70">Location Tag</span>
                <input value={customLoc} onChange={(e) => setCustomLoc(e.target.value)} className="w-full px-2 py-1 rounded bg-slate-950/60 border border-slate-700" />
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] opacity-70">Rack Units (RU)</span>
                <input type="number" min={0} max={12} value={customRu} onChange={(e) => setCustomRu(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-slate-950/60 border border-slate-700" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded-lg bg-slate-950/50 border border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase text-emerald-400">Inputs (Left)</div>
                <input type="number" min={1} max={8} value={inCount} onChange={(e) => setInCount(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700" />
                <select value={inSignal} onChange={(e) => setInSignal(e.target.value as NodePort["signal"])} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700">
                  <option value="audio">Audio / XLR</option>
                  <option value="dante">Dante / AES67</option>
                  <option value="video">Video / HDMI / SDI</option>
                  <option value="network">Network / CAT6</option>
                  <option value="control">Control</option>
                </select>
              </div>
              <div className="p-2 rounded-lg bg-slate-950/50 border border-slate-800 space-y-1">
                <div className="text-[10px] font-bold uppercase text-cyan-400">Outputs (Right)</div>
                <input type="number" min={1} max={8} value={outCount} onChange={(e) => setOutCount(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700" />
                <select value={outSignal} onChange={(e) => setOutSignal(e.target.value as NodePort["signal"])} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700">
                  <option value="video">Video / HDMI / SDI</option>
                  <option value="audio">Audio / XLR</option>
                  <option value="dante">Dante / AES67</option>
                  <option value="network">Network / CAT6</option>
                  <option value="control">Control</option>
                </select>
              </div>
            </div>
            <button type="submit" className="w-full py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold inline-flex items-center justify-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Create &amp; Place Custom Hardware
            </button>
          </form>
        )}

        {/* TAB 3: Auto-Generated Cable Schedule + CSV Export */}
        {tab === "cables" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold opacity-75 inline-flex items-center gap-1">
                <Cable className="w-3.5 h-3.5 text-cyan-400" /> Live Auto Cable Schedule
              </span>
              <button onClick={exportCableCsv} className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold inline-flex items-center gap-1">
                <Download className="w-3 h-3" /> Export CSV
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
              {edges.map((e, idx) => {
                const from = nodes.find((n) => n.id === e.from)?.label || e.from;
                const to = nodes.find((n) => n.id === e.to)?.label || e.to;
                return (
                  <div key={e.id} className="p-2 rounded-lg bg-slate-950/50 border border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                    <div className="min-w-0">
                      <div className="font-bold flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: e.color }} />
                        <span>{e.cableId || `CBL-${100 + idx}`}</span>
                        <span className="text-sky-300">• {e.label}</span>
                      </div>
                      <div className="opacity-70 truncate">
                        {from} → {to}
                      </div>
                    </div>
                    {e.bundleId && (
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[9px] text-amber-300 shrink-0">{e.bundleId}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: Auto 19-Inch Rack Elevation View */}
        {tab === "rack" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold opacity-75 inline-flex items-center gap-1">
                <Server className="w-3.5 h-3.5 text-amber-400" /> 19&quot; Equipment Rack ({totalRU}U / 24U)
              </span>
            </div>
            <div className="rounded-xl border-4 border-slate-700 bg-slate-950 p-2 space-y-1 max-h-64 overflow-y-auto">
              {rackDevices.length === 0 ? (
                <div className="p-4 text-center opacity-60">No &quot;IN RACK&quot; devices yet. Place a switch, DSP, or CP4 from Devices!</div>
              ) : (
                rackDevices.map((d, i) => (
                  <button
                    key={d.id}
                    onClick={() => onFocusNode(d.id)}
                    style={{ borderLeftColor: d.borderColor || "#38bdf8", height: Math.max(30, (d.rackUnits || 1) * 22) }}
                    className="w-full rounded bg-slate-900 border border-slate-700 border-l-4 px-2.5 flex items-center justify-between text-left hover:bg-slate-800"
                  >
                    <span className="font-bold truncate">{d.label}</span>
                    <span className="text-[10px] font-mono text-amber-300 shrink-0">
                      U{i + 1} ({d.rackUnits || 1}U)
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </FloatingPanel>
  );
}
