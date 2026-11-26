"use client";

import React, { useState } from "react";
import { BarChart3, CheckCircle2, AlertCircle, Download } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import type { ActivityLogItem, CanvasEdge, CanvasNode, Checkpoint } from "@/data/museumPilot";

interface DashboardPanelProps {
  open: boolean;
  onClose: () => void;
  resetSignal: number;
  theme: "dark" | "light" | "system";
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  checkpoints: Checkpoint[];
  activityLog: ActivityLogItem[];
}

const DISCIPLINE_FILTERS = ["All", "Audio", "Video", "Dante", "IT", "Lighting", "Floor Plan", "Miro", "Photopea"] as const;

export function DashboardPanel({
  open,
  onClose,
  resetSignal,
  theme,
  nodes,
  edges,
  checkpoints,
  activityLog,
}: DashboardPanelProps) {
  const [filter, setFilter] = useState<string>("All");

  if (!open) return null;

  const filteredLogs =
    filter === "All" ? activityLog : activityLog.filter((item) => item.discipline === filter);

  const audioWires = edges.filter((e) => e.signalType === "audio" || e.layerId.includes("audio")).length;
  const videoWires = edges.filter((e) => e.signalType === "video" || e.layerId.includes("video")).length;
  const danteWires = edges.filter((e) => e.signalType === "dante" || e.layerId.includes("dante")).length;

  const unreadBoxes = nodes.filter((n) => n.boxNote?.status === "unread").length;
  const openedBoxes = nodes.filter((n) => n.boxNote?.status === "opened").length;
  const doneBoxes = nodes.filter((n) => n.boxNote?.status === "done").length;

  function downloadDailyReport() {
    const lines = [
      `BuildGrid Studio — Daily Step-by-Step Report (${new Date().toLocaleString()})`,
      `Blocks: ${nodes.length} | Wires: ${edges.length} (Audio: ${audioWires}, Video: ${videoWires}, Dante: ${danteWires})`,
      `Box Tasks: Unread (Blinking Red): ${unreadBoxes} | Opened (Solid Red): ${openedBoxes} | Done (Green): ${doneBoxes}`,
      `Checkpoints Saved: ${checkpoints.length} (Latest: ${checkpoints[0]?.version || "v1.0"})`,
      "",
      "--- Step-by-Step Work Log ---",
      ...activityLog.map((l) => `[${l.time}] [${l.discipline}] ${l.author}: ${l.action} — ${l.details}`),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `buildgrid-daily-report.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <FloatingPanel
      title="Activity Dashboard & Daily Report"
      icon={<BarChart3 className="w-3.5 h-3.5 text-emerald-400" />}
      defaultX={220}
      defaultY={65}
      defaultW={480}
      defaultH={410}
      minW={260}
      minH={220}
      resetSignal={resetSignal}
      theme={theme}
      onClose={onClose}
      headerExtra={
        <button
          onClick={downloadDailyReport}
          className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-semibold inline-flex items-center gap-1"
          title="Download Daily Report (.txt)"
        >
          <Download className="w-2.5 h-2.5" /> Report
        </button>
      }
    >
      <div className="space-y-3 text-xs">
        {/* Top Summary Cards */}
        <div className="grid grid-cols-4 gap-2">
          <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-[10px] opacity-65">Audio / Dante</div>
            <div className="text-sm font-bold text-emerald-400">{audioWires + danteWires} lines</div>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-[10px] opacity-65">Video Lines</div>
            <div className="text-sm font-bold text-cyan-400">{videoWires} lines</div>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-[10px] opacity-65">Checkpoints</div>
            <div className="text-sm font-bold text-sky-400">{checkpoints.length} saved</div>
          </div>
          <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-[10px] opacity-65">Box Tasks</div>
            <div className="text-[11px] font-bold flex items-center gap-1.5 mt-0.5">
              <span className="text-rose-400 inline-flex items-center gap-0.5"><AlertCircle className="w-3 h-3" />{unreadBoxes + openedBoxes}</span>
              <span className="text-emerald-400 inline-flex items-center gap-0.5"><CheckCircle2 className="w-3 h-3" />{doneBoxes}</span>
            </div>
          </div>
        </div>

        {/* Discipline Filter Strip */}
        <div className="flex flex-wrap gap-1">
          {DISCIPLINE_FILTERS.map((d) => (
            <button
              key={d}
              onClick={() => setFilter(d)}
              className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                filter === d ? "bg-emerald-600 text-white border-emerald-500" : "bg-slate-950/50 border-slate-700/60 opacity-75"
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {/* Step-by-Step Activity Timeline */}
        <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
          {filteredLogs.length === 0 && (
            <div className="p-4 text-center opacity-60">No actions logged under {filter} yet.</div>
          )}
          {filteredLogs.map((item) => (
            <div key={item.id} className="p-2 rounded-lg bg-slate-950/50 border border-slate-800/80 flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 text-[9px] font-bold uppercase">
                    {item.discipline}
                  </span>
                  <span className="font-bold">{item.author}</span>
                  <span className="opacity-75">• {item.action}</span>
                </div>
                <div className="text-[11px] opacity-70 mt-0.5">{item.details}</div>
              </div>
              <span className="text-[10px] opacity-50 shrink-0">{item.time}</span>
            </div>
          ))}
        </div>
      </div>
    </FloatingPanel>
  );
}
