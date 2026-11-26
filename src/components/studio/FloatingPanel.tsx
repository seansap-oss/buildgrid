"use client";

import React, { useEffect, useRef, useState } from "react";
import { Minus, Maximize2, X, GripHorizontal } from "lucide-react";

interface FloatingPanelProps {
  title: string;
  icon?: React.ReactNode;
  defaultX: number;
  defaultY: number;
  defaultW: number;
  defaultH?: number;
  minW?: number;
  minH?: number;
  resetSignal?: number;
  theme?: "dark" | "light" | "system";
  onClose?: () => void;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}

export function FloatingPanel({
  title,
  icon,
  defaultX,
  defaultY,
  defaultW,
  defaultH,
  minW = 44,
  minH = 90,
  resetSignal = 0,
  theme = "dark",
  onClose,
  headerExtra,
  children,
}: FloatingPanelProps) {
  const [pos, setPos] = useState({ x: defaultX, y: defaultY });
  const [size, setSize] = useState({ w: defaultW, h: defaultH || 0 });
  const [minimized, setMinimized] = useState(false);

  useEffect(() => {
    if (resetSignal > 0) {
      setPos({ x: defaultX, y: defaultY });
      setSize({ w: defaultW, h: defaultH || 0 });
      setMinimized(false);
    }
  }, [resetSignal, defaultX, defaultY, defaultW, defaultH]);

  const dragStart = useRef<{
    mode: "move" | "resize" | "resizeW" | "resizeH";
    mx: number;
    my: number;
    ox: number;
    oy: number;
    ow: number;
    oh: number;
  } | null>(null);

  function startDrag(mode: "move" | "resize" | "resizeW" | "resizeH", e: React.PointerEvent) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStart.current = {
      mode,
      mx: e.clientX,
      my: e.clientY,
      ox: pos.x,
      oy: pos.y,
      ow: size.w,
      oh: size.h || 320,
    };
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = dragStart.current;
    if (!d) return;
    const dx = e.clientX - d.mx;
    const dy = e.clientY - d.my;
    if (d.mode === "move") {
      setPos({
        x: Math.max(2, d.ox + dx),
        y: Math.max(2, d.oy + dy),
      });
    } else if (d.mode === "resize") {
      setSize({
        w: Math.max(minW, d.ow + dx),
        h: Math.max(minH, d.oh + dy),
      });
    } else if (d.mode === "resizeW") {
      setSize((s) => ({ ...s, w: Math.max(minW, d.ow + dx) }));
    } else if (d.mode === "resizeH") {
      setSize((s) => ({ ...s, h: Math.max(minH, d.oh + dy) }));
    }
  }

  function onPointerUp() {
    dragStart.current = null;
  }

  const surfaceClass =
    theme === "light"
      ? "bg-white/95 border-slate-300 text-slate-900"
      : theme === "system"
        ? "bg-[#2b2d30]/95 border-zinc-600 text-zinc-100"
        : "bg-slate-900/95 border-slate-700/90 text-slate-100";

  const headerClass =
    theme === "light"
      ? "bg-slate-100 border-slate-200 text-slate-800"
      : theme === "system"
        ? "bg-[#383a3e] border-zinc-600 text-zinc-100"
        : "bg-slate-950/80 border-slate-800 text-slate-200";

  return (
    <aside
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      style={{
        left: pos.x,
        top: pos.y,
        width: size.w,
        height: minimized ? "auto" : size.h ? size.h : undefined,
      }}
      className={`no-print absolute z-20 rounded-xl border shadow-2xl backdrop-blur flex flex-col overflow-hidden ${surfaceClass}`}
    >
      <div
        onPointerDown={(e) => startDrag("move", e)}
        className={`flex items-center justify-between gap-1.5 px-2 py-1.5 border-b cursor-grab active:cursor-grabbing text-[11px] font-bold ${headerClass}`}
      >
        <div className="flex items-center gap-1 truncate">
          <GripHorizontal className="w-3 h-3 opacity-50 shrink-0" />
          {icon}
          <span className="truncate">{title}</span>
        </div>
        <div className="flex items-center gap-0.5 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
          {headerExtra}
          <button
            onClick={() => setMinimized((v) => !v)}
            className="p-0.5 rounded hover:bg-slate-700/40"
            title={minimized ? "Expand" : "Minimize"}
          >
            {minimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
          </button>
          {onClose && (
            <button onClick={onClose} className="p-0.5 rounded hover:bg-rose-500/30" title="Hide Panel (Reopen in + Apps)">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {!minimized && <div className="flex-1 overflow-y-auto p-2.5 relative">{children}</div>}

      {/* Right Edge Resize (Horizontal) */}
      {!minimized && (
        <div
          onPointerDown={(e) => startDrag("resizeW", e)}
          title="Resize width"
          className="absolute right-0 top-6 bottom-3 w-1.5 cursor-ew-resize hover:bg-sky-400/50"
        />
      )}

      {/* Bottom Edge Resize (Vertical) */}
      {!minimized && (
        <div
          onPointerDown={(e) => startDrag("resizeH", e)}
          title="Resize height"
          className="absolute left-3 right-3 bottom-0 h-1.5 cursor-ns-resize hover:bg-sky-400/50"
        />
      )}

      {/* Bottom-Right Corner Resize (Both) */}
      {!minimized && (
        <div
          onPointerDown={(e) => startDrag("resize", e)}
          title="Resize width & height"
          className="absolute right-0 bottom-0 w-3.5 h-3.5 cursor-nwse-resize opacity-60 hover:opacity-100"
          style={{
            backgroundImage: "linear-gradient(135deg, transparent 50%, currentColor 50%)",
          }}
        />
      )}
    </aside>
  );
}
