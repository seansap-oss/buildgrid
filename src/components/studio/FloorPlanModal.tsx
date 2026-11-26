"use client";

import React from "react";
import { X, Upload, Ruler, Eye, EyeOff, Trash2 } from "lucide-react";
import type { FloorPlanState } from "@/data/museumPilot";

interface FloorPlanModalProps {
  open: boolean;
  floorPlan: FloorPlanState | null;
  onClose: () => void;
  onSetFloorPlan: (fp: FloorPlanState | null) => void;
  onStartCalibration: () => void;
}

export function FloorPlanModal({
  open,
  floorPlan,
  onClose,
  onSetFloorPlan,
  onStartCalibration,
}: FloorPlanModalProps) {
  if (!open) return null;

  function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      onSetFloorPlan({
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
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800">
          <h2 className="text-sm font-bold">Floor Plan Underlay &amp; Scale Calibration</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-xl border-2 border-dashed border-slate-700 hover:border-sky-500 bg-slate-950/60 cursor-pointer transition">
            <Upload className="w-6 h-6 text-sky-400" />
            <div className="font-semibold text-slate-200">Upload Architectural Floor Plan (PDF, PNG, JPG, SVG)</div>
            <div className="text-[11px] text-slate-400">Renders behind your schematic grid with scale calibration</div>
            <input
              type="file"
              accept="image/*,.pdf,application/pdf"
              className="hidden"
              onChange={handleUpload}
            />
          </label>

          {floorPlan && (
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-100 truncate max-w-[220px]">{floorPlan.name}</div>
                  <div className="text-[11px] text-slate-400 uppercase">{floorPlan.fileType} Underlay</div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => onSetFloorPlan({ ...floorPlan, visible: !floorPlan.visible })}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700"
                    title="Toggle visibility"
                  >
                    {floorPlan.visible ? (
                      <Eye className="w-3.5 h-3.5 text-sky-400" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </button>
                  <button
                    onClick={() => onSetFloorPlan(null)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/50 text-rose-400"
                    title="Remove floor plan"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>Opacity</span>
                  <span>{Math.round(floorPlan.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={floorPlan.opacity}
                  onChange={(e) => onSetFloorPlan({ ...floorPlan, opacity: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-800">
                <div className="text-[11px]">
                  <span className="text-slate-400">Scale:</span>{" "}
                  <span className="font-semibold text-emerald-400">
                    {floorPlan.pxPerMeter
                      ? `${floorPlan.pxPerMeter.toFixed(1)} px / ${floorPlan.unit}`
                      : "Not calibrated"}
                  </span>
                </div>
                <button
                  onClick={() => {
                    onStartCalibration();
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <Ruler className="w-3.5 h-3.5" /> Calibrate 2-Point Scale
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
