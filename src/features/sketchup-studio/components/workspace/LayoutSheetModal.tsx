"use client";

import React, { useEffect, useState } from "react";
import { Download, Printer, RefreshCw, X } from "lucide-react";
import { useCadStore } from "../../store/useCadStore";
import type { ViewportApi } from "../../engine/CadViewport";

interface LayoutSheetModalProps {
  viewportApiRef: React.MutableRefObject<ViewportApi | null>;
}

export function LayoutSheetModal({ viewportApiRef }: LayoutSheetModalProps) {
  const show = useCadStore((s) => s.showLayoutModal);
  const setShow = useCadStore((s) => s.setShowLayoutModal);
  const projectName = useCadStore((s) => s.projectName);
  const entities = useCadStore((s) => s.entities);

  const [views, setViews] = useState<{ iso: string | null; top: string | null; front: string | null; right: string | null }>({
    iso: null,
    top: null,
    front: null,
    right: null,
  });

  function captureAllViews() {
    const api = viewportApiRef.current;
    if (!api) return;
    setViews({
      iso: api.renderPresetViewPng("iso"),
      top: api.renderPresetViewPng("top"),
      front: api.renderPresetViewPng("front"),
      right: api.renderPresetViewPng("right"),
    });
  }

  useEffect(() => {
    if (show) captureAllViews();
  }, [show]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/75 flex items-center justify-center p-4">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-2xl border border-slate-300 overflow-hidden text-slate-900 flex flex-col max-h-[92vh]">
        <div className="px-5 py-3 bg-[#0063A3] text-white flex items-center justify-between shrink-0">
          <div className="font-bold text-sm">DrawUp LayOut — 2D Architectural Multi-Viewport Construction Sheet</div>
          <div className="flex items-center gap-2">
            <button onClick={captureAllViews} className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-xs inline-flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh Viewports
            </button>
            <button onClick={() => window.print()} className="px-2.5 py-1 rounded bg-white text-[#0063A3] font-bold text-xs inline-flex items-center gap-1">
              <Printer className="w-3.5 h-3.5" /> Print / PDF
            </button>
            <button onClick={() => setShow(false)} className="p-1 rounded hover:bg-white/20">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-6 overflow-y-auto bg-slate-100">
          <div className="bg-white border-2 border-slate-800 p-5 shadow-md space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: "VIEW 01 — TOP FLOOR PLAN (ORTHO)", src: views.top },
                { label: "VIEW 02 — ISOMETRIC PERSPECTIVE 3D", src: views.iso },
                { label: "VIEW 03 — FRONT ELEVATION", src: views.front },
                { label: "VIEW 04 — RIGHT ELEVATION", src: views.right },
              ].map((v) => (
                <div key={v.label} className="border border-slate-300 rounded overflow-hidden bg-slate-50">
                  <div className="px-2.5 py-1 bg-slate-800 text-white text-[10px] font-bold tracking-wider">{v.label}</div>
                  <div className="aspect-[16/10] flex items-center justify-center bg-white">
                    {v.src ? <img src={v.src} alt={v.label} className="w-full h-full object-contain" /> : <span className="text-xs text-slate-400">Rendering viewport...</span>}
                  </div>
                </div>
              ))}
            </div>

            {/* Architectural Title Block */}
            <div className="border-t-2 border-slate-800 pt-3 grid grid-cols-4 gap-4 text-xs">
              <div>
                <div className="text-[10px] uppercase text-slate-400 font-bold">Project Title</div>
                <div className="font-extrabold text-slate-900">{projectName}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400 font-bold">Scale Bar &amp; Entities</div>
                <div className="font-semibold">1 : 100 • {entities.length} Model Entities</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-slate-400 font-bold">Studio System</div>
                <div className="font-semibold text-[#0063A3]">BuildGrid × DrawUp LayOut 2D</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-slate-400 font-bold">Sheet / Date</div>
                <div className="font-mono font-bold">A-101 • {new Date().toLocaleDateString()}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
