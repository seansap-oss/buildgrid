"use client";

import React from "react";
import { LayoutDashboard, Frame, GitBranch, StickyNote, Play, ThumbsUp, Columns3 } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import type { CanvasFrame, CanvasNode } from "@/data/museumPilot";

interface MiroPanelProps {
  open: boolean;
  onClose: () => void;
  resetSignal: number;
  theme: "dark" | "light" | "system";
  frames: CanvasFrame[];
  nodes: CanvasNode[];
  onAddFrame: () => void;
  onAddMindMapBranch: () => void;
  onAddKanbanBoard: () => void;
  onAddStickyCluster: () => void;
  onStartPresentation: () => void;
  onFocusNode: (id: string) => void;
}

export function MiroPanel({
  open,
  onClose,
  resetSignal,
  theme,
  frames,
  nodes,
  onAddFrame,
  onAddMindMapBranch,
  onAddKanbanBoard,
  onAddStickyCluster,
  onStartPresentation,
  onFocusNode,
}: MiroPanelProps) {
  if (!open) return null;

  const topVoted = [...nodes].sort((a, b) => (b.votes || 0) - (a.votes || 0)).slice(0, 4);

  return (
    <FloatingPanel
      title="Miro Collaboration Board"
      icon={<LayoutDashboard className="w-3.5 h-3.5 text-yellow-400" />}
      defaultX={180}
      defaultY={110}
      defaultW={320}
      defaultH={390}
      minW={220}
      minH={200}
      resetSignal={resetSignal}
      theme={theme}
      onClose={onClose}
    >
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-1.5">
          <button onClick={onAddFrame} className="p-2 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-yellow-400 text-left space-y-0.5">
            <Frame className="w-3.5 h-3.5 text-indigo-400" />
            <div className="font-bold">Add Slide Frame</div>
            <div className="text-[10px] opacity-65">Organize sections</div>
          </button>
          <button onClick={onAddMindMapBranch} className="p-2 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-yellow-400 text-left space-y-0.5">
            <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
            <div className="font-bold">Mind Map Branch</div>
            <div className="text-[10px] opacity-65">Or press Tab</div>
          </button>
          <button onClick={onAddKanbanBoard} className="p-2 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-yellow-400 text-left space-y-0.5">
            <Columns3 className="w-3.5 h-3.5 text-sky-400" />
            <div className="font-bold">Kanban Sprint</div>
            <div className="text-[10px] opacity-65">Todo / Doing / Done</div>
          </button>
          <button onClick={onAddStickyCluster} className="p-2 rounded-lg bg-slate-950/60 border border-slate-700/70 hover:border-yellow-400 text-left space-y-0.5">
            <StickyNote className="w-3.5 h-3.5 text-amber-400" />
            <div className="font-bold">Sticky Pack (3x)</div>
            <div className="text-[10px] opacity-65">Brainstorm cluster</div>
          </button>
        </div>

        <button
          onClick={onStartPresentation}
          className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Play className="w-3.5 h-3.5" /> Present {frames.length} Frame(s)
        </button>

        {/* Voting Leaderboard */}
        <div className="space-y-1.5 border-t border-slate-700/50 pt-2">
          <div className="text-[10px] font-bold uppercase opacity-70 inline-flex items-center gap-1">
            <ThumbsUp className="w-3 h-3 text-amber-400" /> Top Voted Cards
          </div>
          {topVoted.map((n) => (
            <button
              key={n.id}
              onClick={() => onFocusNode(n.id)}
              className="w-full flex items-center justify-between px-2 py-1 rounded bg-slate-950/50 border border-slate-800 hover:border-sky-500/50"
            >
              <span className="truncate">{n.label}</span>
              <span className="text-amber-300 font-bold shrink-0">👍 {n.votes || 0}</span>
            </button>
          ))}
        </div>
      </div>
    </FloatingPanel>
  );
}
