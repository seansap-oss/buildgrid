"use client";

import React, { useState } from "react";
import { X, Cpu, Sparkles, CheckSquare, Square, Upload, AlertTriangle, FileCode2 } from "lucide-react";
import { DEFAULT_NODE_PORTS, type CanvasEdge, type CanvasNode, type FloorPlanState } from "@/data/museumPilot";

interface ParsedPreview {
  nodes: Array<CanvasNode & { approved: boolean }>;
  edges: Array<CanvasEdge & { approved: boolean }>;
}

interface AiDspImporterModalProps {
  open: boolean;
  onClose: () => void;
  onImportApproved: (nodes: CanvasNode[], edges: CanvasEdge[], underlay?: FloorPlanState) => void;
}

const SAMPLE_DSP_MAP = `DSP Mixer XR18 -> Dante Stagebox [Dante]
DSP Mixer XR18 -> Ceiling Amp Zone A [Audio]
AV-over-IP Matrix -> Gallery 01 Projector [Video]
AV-over-IP Matrix -> Gallery 02 LED Wall [Video]
PoE+ Core Switch -> AV-over-IP Matrix [IT]`;

export function AiDspImporterModal({ open, onClose, onImportApproved }: AiDspImporterModalProps) {
  const [rawInput, setRawInput] = useState(SAMPLE_DSP_MAP);
  const [sourceFormat, setSourceFormat] = useState<"dsp" | "ai" | "cad">("ai");
  const [preview, setPreview] = useState<ParsedPreview | null>(null);
  const [pendingUnderlay, setPendingUnderlay] = useState<FloorPlanState | undefined>(undefined);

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
    if (s.includes("dali") || s.includes("dmx") || s.includes("light") || s.includes("ctrl")) {
      return { layerId: "layer-lighting", color: "#facc15", signalType: "control" };
    }
    if (s.includes("it") || s.includes("vlan") || s.includes("poe") || s.includes("net")) {
      return { layerId: "layer-it", color: "#818cf8", signalType: "network" };
    }
    return { layerId: "layer-av-video", color: "#22d3ee", signalType: "video" };
  }

  function parseDxfText(dxf: string): string[] {
    const lines = dxf.split(/\r?\n/);
    const labels: string[] = [];
    for (let i = 0; i < lines.length - 1; i++) {
      const code = lines[i].trim();
      const val = lines[i + 1].trim();
      // Extract TEXT/MTEXT value (group code 1) or BLOCK INSERT name (group code 2)
      if ((code === "1" || code === "2") && val.length > 1 && val.length < 48 && !val.startsWith("*")) {
        if (!labels.includes(val)) labels.push(val);
      }
    }
    return labels.slice(0, 30);
  }

  function parseInput(overrideText?: string) {
    const text = (overrideText ?? rawInput).trim();
    if (!text) return;

    // 1. Try BuildGrid / ChatGPT JSON schematic format
    if (text.startsWith("{")) {
      try {
        const json = JSON.parse(text) as { nodes?: Partial<CanvasNode>[]; edges?: Partial<CanvasEdge>[] };
        if (Array.isArray(json.nodes)) {
          const base = Date.now().toString(36);
          const parsedNodes = json.nodes.map((n, idx) => ({
            id: n.id || `imp-j-${base}-${idx}`,
            label: n.label || `Block ${idx + 1}`,
            subtitle: n.subtitle || "AI JSON Import",
            type: n.type || "equipment",
            shape: n.shape || "rect",
            layerId: n.layerId || "layer-av-video",
            x: typeof n.x === "number" ? n.x : 140 + (idx % 3) * 260,
            y: typeof n.y === "number" ? n.y : 120 + Math.floor(idx / 3) * 140,
            width: n.width || 200,
            height: n.height || 100,
            color: n.color || "#1e293b",
            borderColor: n.borderColor || "#38bdf8",
            visibleToClient: true,
            procurementStatus: n.procurementStatus || "Ordered",
            internalCostINR: n.internalCostINR || 0,
            clientPriceINR: n.clientPriceINR || 0,
            ports: DEFAULT_NODE_PORTS,
            approved: true,
          }));
          const parsedEdges = (json.edges || []).map((e, idx) => ({
            id: e.id || `imp-je-${base}-${idx}`,
            from: e.from || parsedNodes[0]?.id || "",
            to: e.to || parsedNodes[1]?.id || "",
            layerId: e.layerId || "layer-av-video",
            label: e.label || "Signal",
            color: e.color || "#22d3ee",
            approved: true,
          }));
          setPreview({ nodes: parsedNodes, edges: parsedEdges });
          return;
        }
      } catch {
        // Fallback to line-by-line parser
      }
    }

    const lines = text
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
        subtitle: sourceFormat === "dsp" ? "DSP I/O Import" : sourceFormat === "cad" ? "CAD / Visio Block" : "AI Draft",
        type: isDsp ? "dsp" : "equipment",
        shape: "rect",
        layerId,
        x: 130 + col * 270,
        y: 110 + row * 150,
        width: 205,
        height: 100,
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

    setPreview({ nodes: Array.from(nodeMap.values()), edges });
  }

  function processFile(file: File) {
    const lower = file.name.toLowerCase();
    const isImage = file.type.startsWith("image/");
    const isPdf = file.type === "application/pdf" || lower.endsWith(".pdf");
    const isDxf = lower.endsWith(".dxf");

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      if (isImage || isPdf) {
        setSourceFormat("cad");
        setPendingUnderlay({
          name: file.name,
          dataUrl: reader.result,
          fileType: isPdf ? "pdf" : "image",
          visible: true,
          opacity: 0.45,
          width: 960,
          height: 620,
          pxPerMeter: null,
          unit: "m",
        });
        const starter = `Source / Input -> Main Switcher / DSP [Video]\nMain Switcher / DSP -> Output Display / Zone [Audio]`;
        setRawInput(starter);
        parseInput(starter);
      } else if (isDxf) {
        setSourceFormat("cad");
        const extracted = parseDxfText(reader.result);
        const text = extracted.length ? extracted.join("\n") : "CAD Block 1\nCAD Block 2";
        setRawInput(text);
        parseInput(text);
      } else {
        setRawInput(reader.result);
        parseInput(reader.result);
      }
    };

    if (isImage || isPdf) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  }

  function handleCommit() {
    if (!preview) return;
    const approvedNodes = preview.nodes.filter((n) => n.approved).map(({ approved: _a, ...n }) => n);
    const approvedIds = new Set(approvedNodes.map((n) => n.id));
    const approvedEdges = preview.edges
      .filter((e) => e.approved && approvedIds.has(e.from) && approvedIds.has(e.to))
      .map(({ approved: _a, ...e }) => e);

    onImportApproved(approvedNodes, approvedEdges, pendingUnderlay);
    setPreview(null);
    setPendingUnderlay(undefined);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const f = e.dataTransfer.files?.[0];
          if (f) processFile(f);
        }}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            {sourceFormat === "dsp" ? (
              <Cpu className="w-4 h-4 text-cyan-400" />
            ) : sourceFormat === "cad" ? (
              <FileCode2 className="w-4 h-4 text-amber-400" />
            ) : (
              <Sparkles className="w-4 h-4 text-violet-400" />
            )}
            <h2 className="text-sm font-bold">AI, DSP, AutoCAD (.DXF), Visio Photo &amp; PDF Importer</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-1.5 flex-wrap">
              <button
                onClick={() => setSourceFormat("ai")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  sourceFormat === "ai" ? "bg-violet-600/20 border-violet-500 text-violet-300" : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                ChatGPT / Gemini
              </button>
              <button
                onClick={() => setSourceFormat("dsp")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  sourceFormat === "dsp" ? "bg-cyan-600/20 border-cyan-500 text-cyan-300" : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                DSP I/O Map
              </button>
              <button
                onClick={() => setSourceFormat("cad")}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  sourceFormat === "cad" ? "bg-amber-600/20 border-amber-500 text-amber-300" : "bg-slate-800 border-slate-700 text-slate-400"
                }`}
              >
                AutoCAD DXF / Visio / PDF
              </button>
            </div>
            <label className="cursor-pointer px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Drop or Browse File
              <input
                type="file"
                accept=".csv,.txt,.json,.dxf,.pdf,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) processFile(f);
                }}
              />
            </label>
          </div>

          <textarea
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            rows={5}
            placeholder="Paste ChatGPT/Gemini AV plan, JSON, DSP CSV, or drop a .DXF / Visio PNG / PDF file anywhere here..."
            className="w-full rounded-xl bg-slate-950 border border-slate-700 p-3 text-xs font-mono text-slate-200 focus:outline-none focus:border-sky-500"
          />

          {pendingUnderlay && (
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/40 text-xs text-amber-300">
              Loaded <strong>{pendingUnderlay.name}</strong> as a traceable schematic underlay + editable blocks.
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <div className="text-[11px] text-amber-300/90 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>All imported blocks are resizable, movable, deletable, and manually verified.</span>
            </div>
            <button onClick={() => parseInput()} className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-semibold text-white shrink-0">
              Scan &amp; Preview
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
                      n.approved ? "bg-slate-900 border-emerald-500/40 text-slate-100" : "bg-slate-900/40 border-slate-800 text-slate-500"
                    }`}
                  >
                    {n.approved ? <CheckSquare className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <Square className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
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
