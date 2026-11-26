"use client";

import React from "react";
import { X, Copy, GitCompare, Check } from "lucide-react";
import type { CanvasEdge, CanvasNode, Checkpoint, StickyNote } from "@/data/museumPilot";

interface CheckpointDiffModalProps {
  checkpoint: Checkpoint | null;
  currentNodes: CanvasNode[];
  currentEdges: CanvasEdge[];
  currentNotes: StickyNote[];
  onClose: () => void;
  onStealNode: (node: CanvasNode) => void;
  onStealEdge: (edge: CanvasEdge) => void;
  onStealNote: (note: StickyNote) => void;
}

export function CheckpointDiffModal({
  checkpoint,
  currentNodes,
  currentEdges,
  currentNotes,
  onClose,
  onStealNode,
  onStealEdge,
  onStealNote,
}: CheckpointDiffModalProps) {
  if (!checkpoint) return null;

  const currentNodeIds = new Set(currentNodes.map((n) => n.id));
  const currentEdgeIds = new Set(currentEdges.map((e) => e.id));
  const currentNoteIds = new Set(currentNotes.map((n) => n.id));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-sky-400" />
            <div>
              <h2 className="text-sm font-bold">
                Steal Element (Cherry-Pick) from {checkpoint.version}
              </h2>
              <div className="text-[11px] text-slate-400">
                {checkpoint.author} • {checkpoint.section} ({checkpoint.timestamp})
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto text-xs">
          <div className="space-y-2">
            <div className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">
              Equipment &amp; DSP Blocks ({checkpoint.nodes.length})
            </div>
            {checkpoint.nodes.map((node) => {
              const exists = currentNodeIds.has(node.id);
              return (
                <div
                  key={node.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                >
                  <div>
                    <div className="font-semibold text-slate-100">{node.label}</div>
                    <div className="text-[11px] text-slate-400">{node.subtitle}</div>
                  </div>
                  <button
                    onClick={() => onStealNode(node)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                      exists
                        ? "bg-slate-800 hover:bg-slate-700 text-slate-300"
                        : "bg-sky-600 hover:bg-sky-500 text-white"
                    }`}
                  >
                    {exists ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {exists ? "Clone Copy" : "Steal Block"}
                  </button>
                </div>
              );
            })}
          </div>

          {checkpoint.edges.length > 0 && (
            <div className="space-y-2">
              <div className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">
                Signal Wires ({checkpoint.edges.length})
              </div>
              {checkpoint.edges.map((edge) => {
                const exists = currentEdgeIds.has(edge.id);
                return (
                  <div
                    key={edge.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: edge.color }} />
                      <span className="font-semibold">{edge.label}</span>
                    </div>
                    <button
                      disabled={exists}
                      onClick={() => onStealEdge(edge)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <Copy className="w-3 h-3" /> {exists ? "Present" : "Steal Wire"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {checkpoint.notes.length > 0 && (
            <div className="space-y-2">
              <div className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">
                Sticky Notes ({checkpoint.notes.length})
              </div>
              {checkpoint.notes.map((note) => {
                const exists = currentNoteIds.has(note.id);
                return (
                  <div
                    key={note.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800"
                  >
                    <div className="truncate pr-3">
                      <span className="font-semibold text-slate-200">{note.author}:</span>{" "}
                      <span className="text-slate-400">{note.text}</span>
                    </div>
                    <button
                      disabled={exists}
                      onClick={() => onStealNote(note)}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[11px] font-semibold shrink-0"
                    >
                      {exists ? "Present" : "Steal Note"}
                    </button>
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
