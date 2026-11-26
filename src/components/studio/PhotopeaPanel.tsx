"use client";

import React from "react";
import { Wand2, FlipHorizontal, FlipVertical, RotateCcw, Sparkles } from "lucide-react";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import type { CanvasNode } from "@/data/museumPilot";

interface PhotopeaPanelProps {
  open: boolean;
  onClose: () => void;
  resetSignal: number;
  theme: "dark" | "light" | "system";
  selectedNode: CanvasNode | null;
  onUpdateNode: (patch: Partial<CanvasNode>) => void;
  onUploadPhoto: () => void;
}

export function PhotopeaPanel({
  open,
  onClose,
  resetSignal,
  theme,
  selectedNode,
  onUpdateNode,
  onUploadPhoto,
}: PhotopeaPanelProps) {
  if (!open) return null;

  return (
    <FloatingPanel
      title="Photopea Image & FX Studio"
      icon={<Wand2 className="w-3.5 h-3.5 text-pink-400" />}
      defaultX={520}
      defaultY={90}
      defaultW={300}
      defaultH={410}
      minW={220}
      minH={220}
      resetSignal={resetSignal}
      theme={theme}
      onClose={onClose}
    >
      <div className="space-y-3 text-xs">
        <button
          onClick={onUploadPhoto}
          className="w-full py-1.5 rounded-lg bg-pink-600 hover:bg-pink-500 text-white font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" /> Open / Place Photo Layer
        </button>

        {!selectedNode ? (
          <div className="p-3 rounded-lg bg-slate-950/50 border border-slate-800 opacity-70 text-center">
            Select any image, shape, or block on the canvas to apply Photopea Adjustments, Blend Modes &amp; Filters.
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="font-bold text-pink-300 truncate">Target: {selectedNode.label}</div>

            {/* Blend Mode & Opacity */}
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-0.5">
                <span className="text-[10px] opacity-70">Blend Mode</span>
                <select
                  value={selectedNode.blendMode || "normal"}
                  onChange={(e) => onUpdateNode({ blendMode: e.target.value as CanvasNode["blendMode"] })}
                  className="w-full px-2 py-1 rounded bg-slate-950/60 border border-slate-700"
                >
                  <option value="normal">Normal</option>
                  <option value="multiply">Multiply</option>
                  <option value="screen">Screen</option>
                  <option value="overlay">Overlay</option>
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-[10px] opacity-70">Opacity ({Math.round((selectedNode.opacity ?? 1) * 100)}%)</span>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedNode.opacity ?? 1}
                  onChange={(e) => onUpdateNode({ opacity: Number(e.target.value) })}
                  className="w-full accent-pink-500"
                />
              </label>
            </div>

            {/* Photopea Adjustments & Filters */}
            <div className="space-y-1.5 p-2 rounded-xl bg-slate-950/50 border border-slate-800">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase opacity-70">
                <span>Adjustments &amp; Filters</span>
                <button
                  onClick={() =>
                    onUpdateNode({
                      filterBrightness: 100,
                      filterContrast: 100,
                      filterSaturation: 100,
                      filterBlur: 0,
                      filterHue: 0,
                      flipH: false,
                      flipV: false,
                      dropShadow: false,
                    })
                  }
                  className="inline-flex items-center gap-0.5 text-sky-400 hover:underline"
                >
                  <RotateCcw className="w-2.5 h-2.5" /> Reset
                </button>
              </div>

              <label className="block text-[10px]">
                Brightness ({selectedNode.filterBrightness ?? 100}%)
                <input
                  type="range"
                  min={40}
                  max={180}
                  value={selectedNode.filterBrightness ?? 100}
                  onChange={(e) => onUpdateNode({ filterBrightness: Number(e.target.value) })}
                  className="w-full accent-pink-500"
                />
              </label>
              <label className="block text-[10px]">
                Contrast ({selectedNode.filterContrast ?? 100}%)
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={selectedNode.filterContrast ?? 100}
                  onChange={(e) => onUpdateNode({ filterContrast: Number(e.target.value) })}
                  className="w-full accent-pink-500"
                />
              </label>
              <label className="block text-[10px]">
                Saturation ({selectedNode.filterSaturation ?? 100}%)
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={selectedNode.filterSaturation ?? 100}
                  onChange={(e) => onUpdateNode({ filterSaturation: Number(e.target.value) })}
                  className="w-full accent-pink-500"
                />
              </label>
              <label className="block text-[10px]">
                Hue Rotate ({selectedNode.filterHue ?? 0}°)
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={selectedNode.filterHue ?? 0}
                  onChange={(e) => onUpdateNode({ filterHue: Number(e.target.value) })}
                  className="w-full accent-pink-500"
                />
              </label>
              <label className="block text-[10px]">
                Gaussian Blur ({selectedNode.filterBlur ?? 0}px)
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={0.5}
                  value={selectedNode.filterBlur ?? 0}
                  onChange={(e) => onUpdateNode({ filterBlur: Number(e.target.value) })}
                  className="w-full accent-pink-500"
                />
              </label>
            </div>

            {/* Transform Flip & Layer Style Drop Shadow */}
            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <button
                onClick={() => onUpdateNode({ flipH: !selectedNode.flipH })}
                className={`py-1.5 rounded border inline-flex items-center justify-center gap-1 ${
                  selectedNode.flipH ? "bg-pink-600 text-white border-pink-500" : "bg-slate-900 border-slate-700"
                }`}
              >
                <FlipHorizontal className="w-3 h-3" /> Flip H
              </button>
              <button
                onClick={() => onUpdateNode({ flipV: !selectedNode.flipV })}
                className={`py-1.5 rounded border inline-flex items-center justify-center gap-1 ${
                  selectedNode.flipV ? "bg-pink-600 text-white border-pink-500" : "bg-slate-900 border-slate-700"
                }`}
              >
                <FlipVertical className="w-3 h-3" /> Flip V
              </button>
              <button
                onClick={() => onUpdateNode({ dropShadow: !selectedNode.dropShadow })}
                className={`py-1.5 rounded border font-semibold ${
                  selectedNode.dropShadow ? "bg-pink-600 text-white border-pink-500" : "bg-slate-900 border-slate-700"
                }`}
              >
                Shadow FX
              </button>
            </div>
          </div>
        )}
      </div>
    </FloatingPanel>
  );
}
