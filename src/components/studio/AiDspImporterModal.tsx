"use client";

import React, { useState } from "react";
import { X, Cpu, Sparkles, CheckSquare, Square, Upload, AlertTriangle } from "lucide-react";
import { DEFAULT_NODE_PORTS, type CanvasEdge, type CanvasNode } from "@/data/museumPilot";

interface ParsedPreview {
  nodes: Array<CanvasNode & { approved: boolean }>;
  edges: Array<CanvasEdge & { approved: boolean }>;
}

interface AiDspImporterModalProps {
  open: boolean;
  onClose: () => void;
  onImportApproved: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
}

const SAMPLE_DSP_MAP = `DSP Mixer XR18 -> Dante Stagebox [Dante]
DSP Mixer XR18 -> Ceiling Amp Zone A [Audio]
AV-over-IP Matrix -> Gallery 01 Projector [Video]
AV-over-IP Matrix -> Gallery 02 LED Wall [Video]
PoE+ Core Switch -> AV-over-IP Matrix [IT]`;

export function AiDspImporterModal({ open, onClose, onImportApproved }: AiDspImporterModalProps) {
  const [rawInput, setRawInput] = useState(SAMPLE_DSP_MAP);
  const [sourceFormat, setSourceFormat] = useState<"dsp" | "ai">("dsp");
  const [preview, setPreview] = useState<ParsedPreview | null>(null);

  if (!open) return null;

  function inferLayerAndColor(signalRaw: string): {
    layerId: string;
    color: string;
    signalType: CanvasEdge["signalType"];
  } {
    const s = signalRaw.toLowerCase();
    if (s.includes("dante") || s.includes("aes67")) {
      return { layerId: "layer-av-dante", color: "#fb923c", signalType: "dante" };
    }
    if (s.includes("audio") || s.includes("xlr") || s.includes("amp") || s.includes("mic")) {
      return { layerId: "layer-av-audio", color: "#34d399", signalType: "audio" };
    }
    if (s.includes("video") || s.includes("hdmi") || s.includes("sdi") || s.includes("ndi")) {
      return { layerId: "layer-av-video", color: "#22d3ee", signalType: "video" };
    }
    if (s.includes("dali") || s.includes("dmx") || s.includes("light")) {
      return { layerId: "layer-lighting", color: "#facc15", signalType: "control" };
    }
    if (s.includes("it") || s.includes("vlan") || s.includes("poe") || s.includes("net")) {
      return { layerId: "layer-it", color: "#818cf8", signalType: "network" };
    }
    return { layerId: "layer-av-video", color: "#22d3ee", signalType: "video" };
  }

  function parseInput() {
    const lines = rawInput
      .split(/\r?\n/)
      .map((l) => l.trim().replace(/^[-*•\d.)]+\s*/, ""))
      .filter(Boolean);

    const nodeMap = new Map<string, CanvasNode & { approved: boolean }>();
    const edges: Array<CanvasEdge & { approved: boolean }> = [];
    const baseTime = Date.now().toString(36);

    const ensureNode = (name: string, idxHint: number, layerId: string): CanvasNode & { approved: boolean } => {
      const key = name.toLowerCase();
      const existing = nodeMap.get(key);
      if (existing) return existing;

      const isDsp = /dsp|q-sys|biamp|xr18|mixer|matrix/i.test(name);
      const col = idxHint % 3;
      const row = Math.floor(idxHint / 3);
      const created: CanvasNode & { approved: boolean } = {
        id: `imp-n-${baseTime}-${nodeMap.size}`,
        label: name,
        subtitle: sourceFormat === "dsp" ? "DSP I/O Import • Verify" : "AI Draft • Verify",
        type: isDsp ? "dsp" : "equipment",
        layerId,
        x: 120 + col * 270,
        y: 110 + row * 150,
        width: 205,
        height: 98,
        color: isDsp ? "#172554" : "#1e293b",
        borderColor: isDsp ? "#3b82f6" : "#64748b",
        visibleToClient: true,
        procurementStatus: "Ordered",
        internalCostINR: 0,
        clientPriceINR: 0,
        ports: DEFAULT_NODE_PORTS,
        approved: true,
      };
      nodeMap.set(key, created);
      return created;
    };

    lines.forEach((line, idx) => {
      // Match "Source -> Target [Signal]" or "Source, Target, Signal"
      const arrowMatch = line.match(/^(.+?)\s*(?:->|=>|→|,)\s*(.+?)(?:\s*\[([^\]]+)\])?$/);
      if (arrowMatch) {
        const fromName = arrowMatch[1].trim();
        const toName = arrowMatch[2].trim();
        const sigLabel = (arrowMatch[3] || "Signal").trim();
        const { layerId, color, signalType } = inferLayerAndColor(sigLabel + " " + toName);

        const fromNode = ensureNode(fromName, nodeMap.size, layerId);
        const toNode = ensureNode(toName, nodeMap.size, layerId);

        edges.push({
          id: `imp-e-${baseTime}-${idx}`,
          from: fromNode.id,
          to: toNode.id,
          layerId,
          label: sigLabel,
          color,
          signalType,
          approved: true,
        });
      } else {
        const { layerId } = inferLayerAndColor(line);
        ensureNode(line, nodeMap.size, layerId);
      }
    });

    setPreview({
      nodes: Array.from(nodeMap.values()),
      edges,
    });
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawInput(reader.result);
      }
    };
    reader.readAsText(file);
  }

  function handleCommit() {
    if (!preview) return;
    const approvedNodes = preview.nodes.filter((n) => n.approved).map(({ approved: _a, ...n }) => n);
    const approvedIds = new Set(approvedNodes.map((n) => n.id));
    const approvedEdges = preview.edges
      .filter((e) => e.approved && approvedIds.has(e.from) && approvedIds.has(e.to))
      .map(({ approved: _a, ...e }) => e);

    onImportApproved(approvedNodes, approvedEdges);
    setPreview(null);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            {sourceFormat === "dsp" ? (
              <Cpu className="w-4 h-4 text-cyan-400" />
            ) : (
              <Sparkles className="w-4 h-4 text-violet-400" />
            )}
            <h2 className="text-sm font-bold">Interactive DSP &amp; AI Schematic Importer</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <button
                onClick={() => setSourceFormat("dsp")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  sourceFormat === "dsp"
                    ? "bg-cyan-600/20 border-cyan-500 text-cyan-300"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                DSP I/O Map (Q-SYS / Biamp / XR18)
              </button>
              <button
                onClick={() => setSourceFormat("ai")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  sourceFormat === "ai"
                    ? "bg-violet-600/20 border-violet-500 text-violet-300"
                    : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                AI Schematic / Checklist
              </button>
            </div>
            <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Load CSV / TXT
              <input type="file" accept=".csv,.txt,.json" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>

          <textarea
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={6}
            placeholder="Paste DSP routing lines (e.g. DSP Mixer -> Stagebox [Dante]) or AI checklist..."
            className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
          />

          <div className="flex items-center justify-between gap-3">
            <div className="text-[11px] text-amber-300/90 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>Manual technical verification required before adding blocks to the live schematic.</span>
            </div>
            <button
              onClick={parseInput}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white shrink-0"
            >
              Parse Preview
            </button>
          </div>

          {preview && (
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Verify Blocks ({preview.nodes.filter((n) => n.approved).length}/{preview.nodes.length}) &amp; Wires (
                {preview.edges.filter((e) => e.approved).length}/{preview.edges.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto">
                {preview.nodes.map((n) => (
                  <button
                    key={n.id}
                    onClick={() =>
                      setPreview((prev) =>
                        prev
                          ? {
                              ...prev,
                              nodes: prev.nodes.map((x) => (x.id === n.id ? { ...x, approved: !x.approved } : x)),
                            }
                          : null
                      )
                    }
                    className={`flex items-center gap-2 p-2 rounded-lg border text-left text-xs ${
                      n.approved
                        ? "bg-slate-900 border-emerald-500/40 text-slate-100"
                        : "bg-slate-900/40 border-slate-800 text-slate-500"
                    }`}
                  >
                    {n.approved ? (
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    )}
                    <div className="truncate">
                      <div className="font-semibold truncate">{n.label}</div>
                      <div className="text-[10px] text-slate-400">{n.layerId}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-800 flex justify-end gap-2 bg-slate-900/80">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold">
            Cancel
          </button>
          <button
            disabled={!preview || preview.nodes.every((n) => !n.approved)}
            onClick={handleCommit}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-semibold text-white"
          >
            Approve &amp; Add to Canvas
          </button>
        </div>
      </div>
    </div>
  );
}
