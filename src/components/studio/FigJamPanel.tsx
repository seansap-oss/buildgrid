"use client";

import React, { useState } from "react";
import { GitFork, Sparkles, MessageCircle, Smile, Square, Diamond, Database, CircleDot } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import { DEFAULT_NODE_PORTS, type CanvasEdge, type CanvasNode } from "@/data/museumPilot";

interface FigJamPanelProps {
  open: boolean;
  onClose: () => void;
  resetSignal: number;
  theme: "dark" | "light" | "system";
  activeStampEmoji: string | null;
  onSelectStamp: (emoji: string | null) => void;
  onTriggerCursorChat: () => void;
  onAddFigJamShape: (shape: "rect" | "diamond" | "cylinder" | "pill", label: string) => void;
  onImportMermaid: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
}

const SAMPLE_MERMAID = `A([Start Intake]) --> B{PoE Budget OK?}
B -->|Yes| C[(AV-over-IP Matrix)]
B -->|No| D[Add PoE+ Switch]
C --> E[4K Gallery Display]`;

const STAMP_EMOTES = ["👍", "❤️", "🔥", "✅", "⭐", "❓", "🚀", "👏"];

export function FigJamPanel({
  open,
  onClose,
  resetSignal,
  theme,
  activeStampEmoji,
  onSelectStamp,
  onTriggerCursorChat,
  onAddFigJamShape,
  onImportMermaid,
}: FigJamPanelProps) {
  const [mermaidText, setMermaidText] = useState(SAMPLE_MERMAID);

  if (!open) return null;

  function parseMermaid() {
    const lines = mermaidText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("graph") && !l.startsWith("flowchart"));

    const nodeMap = new Map<string, CanvasNode>();
    const edges: CanvasEdge[] = [];
    const base = Date.now().toString(36);

    const parseToken = (raw: string): { key: string; label: string; shape: CanvasNode["shape"] } => {
      const mPill = raw.match(/^([A-Za-z0-9_-]+)\(\[(.+?)\]\)$/);
      if (mPill) return { key: mPill[1], label: mPill[2], shape: "pill" };
      const mCyl = raw.match(/^([A-Za-z0-9_-]+)\[\((.+?)\)\]$/);
      if (mCyl) return { key: mCyl[1], label: mCyl[2], shape: "cylinder" };
      const mDia = raw.match(/^([A-Za-z0-9_-]+)\{(.+?)\}$/);
      if (mDia) return { key: mDia[1], label: mDia[2], shape: "diamond" };
      const mRect = raw.match(/^([A-Za-z0-9_-]+)\[(.+?)\]$/);
      if (mRect) return { key: mRect[1], label: mRect[2], shape: "rect" };
      return { key: raw, label: raw, shape: "rect" };
    };

    const ensureNode = (raw: string): CanvasNode => {
      const { key, label, shape } = parseToken(raw.trim());
      const existing = nodeMap.get(key);
      if (existing) return existing;
      const idx = nodeMap.size;
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const colorMap: Record<string, { bg: string; border: string }> = {
        pill: { bg: "#064e3b", border: "#10b981" },
        diamond: { bg: "#422006", border: "#f59e0b" },
        cylinder: { bg: "#3b0764", border: "#c084fc" },
        rect: { bg: "#172554", border: "#38bdf8" },
      };
      const palette = colorMap[shape || "rect"] || colorMap.rect;
      const id = `fj-${base}-${idx}`;
      const created: CanvasNode = {
        id,
        label,
        subtitle: shape === "diamond" ? "Decision" : shape === "cylinder" ? "Database / Rack" : "FigJam Flow",
        type: "zone",
        shape,
        layerId: "layer-av",
        x: 150 + col * 270,
        y: 120 + row * 155,
        width: shape === "diamond" ? 170 : 195,
        height: shape === "diamond" ? 115 : 92,
        color: palette.bg,
        borderColor: palette.border,
        visibleToClient: true,
        procurementStatus: "Ordered",
        internalCostINR: 0,
        clientPriceINR: 0,
        ports: DEFAULT_NODE_PORTS.map((p) => ({ ...p, id: `${id}-${p.id}` })),
      };
      nodeMap.set(key, created);
      return created;
    };

    lines.forEach((line, idx) => {
      const m = line.match(/^(.+?)\s*-->(?:\|(.+?)\|)?\s*(.+)$/);
      if (m) {
        const from = ensureNode(m[1]);
        const to = ensureNode(m[3]);
        edges.push({
          id: `fj-e-${base}-${idx}`,
          from: from.id,
          to: to.id,
          layerId: "layer-av",
          label: (m[2] || "Next").trim(),
          color: "#a78bfa",
          wireStyle: "curve",
          endCap: "arrow",
          strokeWidth: 2.5,
        });
      }
    });

    if (nodeMap.size > 0) {
      onImportMermaid(Array.from(nodeMap.values()), edges);
    }
  }

  return (
    <FloatingPanel
      title="FigJam Diagramming Studio"
      icon={<GitFork className="w-3.5 h-3.5 text-violet-400" />}
      defaultX={260}
      defaultY={90}
      defaultW={335}
      defaultH={430}
      minW={230}
      minH={220}
      resetSignal={resetSignal}
      theme={theme}
      onClose={onClose}
    >
      <div className="space-y-3 text-xs">
        {/* FigJam Flowchart Shapes */}
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase opacity-70">Flowchart Shapes</div>
          <div className="grid grid-cols-2 gap-1.5">
            <button onClick={() => onAddFigJamShape("rect", "Process Step")} className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-violet-400 flex items-center gap-1.5">
              <Square className="w-3.5 h-3.5 text-sky-400" /> Process Box
            </button>
            <button onClick={() => onAddFigJamShape("diamond", "Decision?")} className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-violet-400 flex items-center gap-1.5">
              <Diamond className="w-3.5 h-3.5 text-amber-400" /> Decision Diamond
            </button>
            <button onClick={() => onAddFigJamShape("cylinder", "Database / Server")} className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-violet-400 flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-purple-400" /> Database
            </button>
            <button onClick={() => onAddFigJamShape("pill", "Start / End")} className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-violet-400 flex items-center gap-1.5">
              <CircleDot className="w-3.5 h-3.5 text-emerald-400" /> Start / End Pill
            </button>
          </div>
        </div>

        {/* Mermaid.js Auto-Diagrammer */}
        <div className="space-y-1.5 border-t border-slate-700/50 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase opacity-70 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-violet-400" /> Mermaid.js Flow Generator
            </span>
          </div>
          <textarea
            value={mermaidText}
            onChange={(e) => setMermaidText(e.target.value)}
            rows={4}
            className="w-full rounded-lg bg-slate-950/70 border border-slate-700 p-2 font-mono text-[10px] text-slate-200 focus:outline-none focus:border-violet-400"
          />
          <button onClick={parseMermaid} className="w-full py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold">
            Generate Diagram on Canvas
          </button>
        </div>

        {/* FigJam Stamp Wheel & Cursor Chat */}
        <div className="space-y-2 border-t border-slate-700/50 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase opacity-70 inline-flex items-center gap-1">
              <Smile className="w-3 h-3 text-amber-400" /> Stamp Wheel (Click Canvas)
            </span>
            {activeStampEmoji && (
              <button onClick={() => onSelectStamp(null)} className="text-[10px] text-rose-400 hover:underline">
                Clear Stamp
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1">
            {STAMP_EMOTES.map((em) => (
              <button
                key={em}
                onClick={() => onSelectStamp(activeStampEmoji === em ? null : em)}
                className={`px-2 py-1 rounded-lg border text-sm transition ${
                  activeStampEmoji === em ? "bg-violet-600 border-white scale-110" : "bg-slate-950/60 border-slate-700 hover:border-violet-400"
                }`}
              >
                {em}
              </button>
            ))}
          </div>

          <button
            onClick={onTriggerCursorChat}
            className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-sky-300 font-semibold inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Cursor Chat (Press &quot;/&quot; Key)
          </button>
        </div>
      </div>
    </FloatingPanel>
  );
}
