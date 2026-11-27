"use client";

import React, { useState } from "react";
import { ArrowRightLeft, Cpu, Plus, Sparkles, X } from "lucide-react";
import type { NodePort } from "@/data/museumPilot";
import type {
  EasySchematicCategory,
  ExtendedDeviceTemplate,
  SchematicEdge,
  SchematicNode,
} from "../types";
import { EASY_CATEGORIES } from "../signalsAndLibrary";

interface CustomDeviceModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (template: ExtendedDeviceTemplate, placeOnCanvas: boolean, saveAsUserTemplate: boolean) => void;
}

const SIGNAL_COLOR: Record<NodePort["signal"], string> = {
  video: "#3b82f6",
  audio: "#10b981",
  dante: "#f97316",
  network: "#60a5fa",
  control: "#eab308",
  power: "#ef4444",
};

export function CustomDeviceBuilderModal({ open, onClose, onCreate }: CustomDeviceModalProps) {
  const [brand, setBrand] = useState("Custom");
  const [model, setModel] = useState("8x8 AV Matrix / DSP Router");
  const [category, setCategory] = useState<EasySchematicCategory>("PROCESSING");
  const [loc, setLoc] = useState("MAIN RACK");
  const [ru, setRu] = useState(2);
  const [depthMm, setDepthMm] = useState(280);
  const [watts, setWatts] = useState(45);
  const [costUsd, setCostUsd] = useState(1250);
  const [inCount, setInCount] = useState(4);
  const [inSig, setInSig] = useState<NodePort["signal"]>("video");
  const [outCount, setOutCount] = useState(4);
  const [outSig, setOutSig] = useState<NodePort["signal"]>("video");
  const [hasSlots, setHasSlots] = useState(true);
  const [saveTemplate, setSaveTemplate] = useState(true);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          const tid = `usr-${Date.now().toString(36)}`;
          const ports: NodePort[] = [];
          for (let i = 1; i <= inCount; i++) {
            ports.push({ id: `in-${i}`, name: `IN ${i}`, side: "left", signal: inSig, color: SIGNAL_COLOR[inSig] });
          }
          for (let i = 1; i <= outCount; i++) {
            ports.push({ id: `out-${i}`, name: `OUT ${i}`, side: "right", signal: outSig, color: SIGNAL_COLOR[outSig] });
          }
          const tmpl: ExtendedDeviceTemplate = {
            id: tid,
            brand: brand.trim() || "Custom",
            model: model.trim() || "Custom Device",
            category,
            locationTag: loc.trim() || "MAIN RACK",
            rackUnits: ru,
            depthMm,
            weightKg: 3.5,
            powerWatts: watts,
            signalSummary: [inSig.toUpperCase(), outSig.toUpperCase(), hasSlots ? "Expansion Slots" : "Fixed I/O"],
            color: "#161d29",
            borderColor: SIGNAL_COLOR[inSig],
            internalCostINR: costUsd * 75,
            clientPriceINR: costUsd * 84,
            unitCostUSD: costUsd,
            ports,
            hasExpansionSlots: hasSlots,
          };
          onCreate(tmpl, true, saveTemplate);
          onClose();
        }}
        className="w-full max-w-lg rounded-2xl bg-[#0d1322] border border-slate-700 p-5 space-y-3 text-xs text-slate-200 shadow-2xl"
      >
        <div className="flex items-center justify-between font-bold text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-blue-400" /> Guided Custom AV Device Builder
          </span>
          <button type="button" onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] text-slate-400">Brand</label>
            <input value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
          </div>
          <div className="col-span-2">
            <label className="text-[10px] text-slate-400">Model Name</label>
            <input value={model} onChange={(e) => setModel(e.target.value)} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] text-slate-400">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as EasySchematicCategory)} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700">
              {EASY_CATEGORIES.filter((c) => c !== "USER TEMPLATES").map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-400">Room / Location</label>
            <input value={loc} onChange={(e) => setLoc(e.target.value)} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400">Cost (USD)</label>
            <input type="number" value={costUsd} onChange={(e) => setCostUsd(Number(e.target.value))} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-[10px] text-slate-400">Rack Units (U)</label>
            <input type="number" min={0} max={24} value={ru} onChange={(e) => setRu(Number(e.target.value))} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400">Depth (mm)</label>
            <input type="number" value={depthMm} onChange={(e) => setDepthMm(Number(e.target.value))} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400">Power (Watts)</label>
            <input type="number" value={watts} onChange={(e) => setWatts(Number(e.target.value))} className="w-full mt-0.5 px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-2.5 rounded-lg bg-[#161e2e] border border-slate-800 space-y-1.5">
            <div className="font-bold text-emerald-400">Bulk Left Inputs</div>
            <input type="number" min={1} max={16} value={inCount} onChange={(e) => setInCount(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700" />
            <select value={inSig} onChange={(e) => setInSig(e.target.value as NodePort["signal"])} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700">
              <option value="video">Video (HDMI/SDI)</option>
              <option value="audio">Audio (Line/Mic)</option>
              <option value="dante">Dante / AES67</option>
              <option value="network">Network / PoE</option>
              <option value="control">Control (RS-232/IP)</option>
              <option value="power">Power AC</option>
            </select>
          </div>
          <div className="p-2.5 rounded-lg bg-[#161e2e] border border-slate-800 space-y-1.5">
            <div className="font-bold text-blue-400">Bulk Right Outputs</div>
            <input type="number" min={1} max={16} value={outCount} onChange={(e) => setOutCount(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700" />
            <select value={outSig} onChange={(e) => setOutSig(e.target.value as NodePort["signal"])} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700">
              <option value="video">Video (HDMI/SDI)</option>
              <option value="dante">Dante / AES67</option>
              <option value="audio">Audio (Line/Spk)</option>
              <option value="network">Network / SFP</option>
              <option value="control">Control</option>
              <option value="power">Power AC</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={hasSlots} onChange={(e) => setHasSlots(e.target.checked)} />
            <span>Enable Chassis Expansion / SFP Slots</span>
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={saveTemplate} onChange={(e) => setSaveTemplate(e.target.checked)} />
            <span>Save to User Templates</span>
          </label>
        </div>

        <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold">
          Add Device to Schematic
        </button>
      </form>
    </div>
  );
}

interface SwapDeviceModalProps {
  open: boolean;
  onClose: () => void;
  targetNode: SchematicNode | null;
  connectedEdges: SchematicEdge[];
  catalog: ExtendedDeviceTemplate[];
  onConfirmSwap: (newTemplate: ExtendedDeviceTemplate, portMapping: Record<string, string>) => void;
}

export function SwapDeviceModal({
  open,
  onClose,
  targetNode,
  connectedEdges,
  catalog,
  onConfirmSwap,
}: SwapDeviceModalProps) {
  const [selectedTmplId, setSelectedTmplId] = useState(catalog[0]?.id || "");
  const [mapping, setMapping] = useState<Record<string, string>>({});

  if (!open || !targetNode) return null;

  const replacement = catalog.find((c) => c.id === selectedTmplId) || catalog[0];
  const oldPorts = targetNode.ports || [];

  return (
    <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-[#0d1322] border border-slate-700 p-5 space-y-4 text-xs text-slate-200 shadow-2xl"
      >
        <div className="flex items-center justify-between font-bold text-sm">
          <span className="inline-flex items-center gap-2">
            <ArrowRightLeft className="w-4 h-4 text-blue-400" /> Swap Device &amp; Migrate Wired Ports
          </span>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>

        <div>
          <div className="text-[11px] text-slate-400 mb-1">Replacing: <strong className="text-white">{targetNode.label}</strong> ({connectedEdges.length} connected wire(s))</div>
          <select
            value={replacement.id}
            onChange={(e) => {
              setSelectedTmplId(e.target.value);
              setMapping({});
            }}
            className="w-full px-3 py-2 rounded-lg bg-[#161e2e] border border-slate-700 font-semibold"
          >
            {catalog.map((d) => (
              <option key={d.id} value={d.id}>{d.brand} {d.model} ({d.category})</option>
            ))}
          </select>
        </div>

        {oldPorts.length > 0 && (
          <div className="space-y-1.5 max-h-52 overflow-y-auto border border-slate-800 rounded-xl p-2.5 bg-[#111827]">
            <div className="text-[10px] font-bold uppercase text-slate-400">Map Old Ports → Replacement Ports</div>
            {oldPorts.map((op, idx) => {
              const autoMatch = replacement.ports.find((np) => np.signal === op.signal) || replacement.ports[idx % replacement.ports.length];
              const mappedId = mapping[op.id] || autoMatch?.id || "";
              return (
                <div key={op.id} className="flex items-center justify-between gap-2 py-1 border-b border-slate-800/60">
                  <span className="font-mono text-slate-300 truncate w-1/2">{op.name} ({op.signal})</span>
                  <span className="text-slate-500">→</span>
                  <select
                    value={mappedId}
                    onChange={(e) => setMapping((prev) => ({ ...prev, [op.id]: e.target.value }))}
                    className="w-1/2 px-2 py-1 rounded bg-[#161e2e] border border-slate-700"
                  >
                    {replacement.ports.map((np) => (
                      <option key={np.id} value={np.id}>{np.name} ({np.signal})</option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800">Cancel</button>
          <button
            onClick={() => {
              const finalMap: Record<string, string> = {};
              oldPorts.forEach((op, idx) => {
                const autoMatch = replacement.ports.find((np) => np.signal === op.signal) || replacement.ports[idx % Math.max(1, replacement.ports.length)];
                finalMap[op.id] = mapping[op.id] || autoMatch?.id || "";
              });
              onConfirmSwap(replacement, finalMap);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold"
          >
            Apply Swap &amp; Migrate Wires
          </button>
        </div>
      </div>
    </div>
  );
}

interface ExpansionSlotsModalProps {
  open: boolean;
  onClose: () => void;
  node: SchematicNode | null;
  onAddCardPorts: (cardName: string, extraPorts: NodePort[]) => void;
}

const EXPANSION_CARDS: { name: string; signal: NodePort["signal"]; side: "left" | "right"; count: number; color: string }[] = [
  { name: "Quad 12G-SDI Input Card", signal: "video", side: "left", count: 4, color: "#0284c7" },
  { name: "Quad HDMI 2.0 Output Card", signal: "video", side: "right", count: 4, color: "#3b82f6" },
  { name: "Dante 64x64 Expansion Card", signal: "dante", side: "right", count: 2, color: "#f97316" },
  { name: "10G SFP+ Fiber Transceiver Module", signal: "network", side: "right", count: 2, color: "#06b6d4" },
];

export function ExpansionSlotsModal({ open, onClose, node, onAddCardPorts }: ExpansionSlotsModalProps) {
  if (!open || !node) return null;

  return (
    <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#0d1322] border border-slate-700 p-5 space-y-3 text-xs text-slate-200 shadow-2xl"
      >
        <div className="flex items-center justify-between font-bold text-sm">
          <span className="inline-flex items-center gap-2"><Cpu className="w-4 h-4 text-cyan-400" /> Chassis Expansion &amp; SFP Cards</span>
          <button onClick={onClose}><X className="w-4 h-4" /></button>
        </div>
        <div className="text-slate-400">Target Chassis: <strong className="text-white">{node.label}</strong></div>
        <div className="space-y-2">
          {EXPANSION_CARDS.map((card) => (
            <button
              key={card.name}
              onClick={() => {
                const stamp = Date.now().toString(36);
                const extra: NodePort[] = Array.from({ length: card.count }).map((_, i) => ({
                  id: `${node.id}-slot-${stamp}-${i}`,
                  name: `${card.signal.toUpperCase()} SLOT ${i + 1}`,
                  side: card.side,
                  signal: card.signal,
                  color: card.color,
                }));
                onAddCardPorts(card.name, extra);
                onClose();
              }}
              className="w-full p-2.5 rounded-xl bg-[#161e2e] border border-slate-700 hover:border-blue-500 flex items-center justify-between text-left"
            >
              <div>
                <div className="font-bold text-white">{card.name}</div>
                <div className="text-[10px] text-slate-400">Adds {card.count}x {card.signal.toUpperCase()} ports on {card.side}</div>
              </div>
              <Plus className="w-4 h-4 text-blue-400" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
