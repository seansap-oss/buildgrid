"use client";

import React, { useRef, useState } from "react";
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
  minW = 190,
  minH = 120,
  theme = "dark",
  onClose,
  headerExtra,
  children,
}: FloatingPanelProps) {
  const [pos, setPos] = useState({ x: defaultX, y: defaultY });
  const [size, setSize] = useState({ w: defaultW, h: defaultH || 0 });
  const [minimized, setMinimized] = useState(false);

  const dragStart = useRef<{
    mode: "move" | "resize";
    mx: number;
    my: number;
    ox: number;
    oy: number;
    ow: number;
    oh: number;
  } | null>(null);

  function onPointerDownHeader(e: React.PointerEvent) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStart.current = {
      mode: "move",
      mx: e.clientX,
      my: e.clientY,
      ox: pos.x,
      oy: pos.y,
      ow: size.w,
      oh: size.h,
    };
  }

  function onPointerDownResize(e: React.PointerEvent) {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragStart.current = {
      mode: "resize",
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
        x: Math.max(4, d.ox + dx),
        y: Math.max(4, d.oy + dy),
      });
    } else {
      setSize({
        w: Math.max(minW, d.ow + dx),
        h: Math.max(minH, d.oh + dy),
      });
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
        onPointerDown={onPointerDownHeader}
        className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border-b cursor-grab active:cursor-grabbing text-[11px] font-bold ${headerClass}`}
      >
        <div className="flex items-center gap-1.5 truncate">
          <GripHorizontal className="w-3 h-3 opacity-50 shrink-0" />
          {icon}
          <span className="truncate">{title}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0" onPointerDown={(e) => e.stopPropagation()}>
          {headerExtra}
          <button
            onClick={() => setMinimized((v) => !v)}
            className="p-0.5 rounded hover:bg-slate-700/40"
            title={minimized ? "Expand" : "Minimize"}
          >
            {minimized ? <Maximize2 className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
          </button>
          {onClose && (
            <button onClick={onClose} className="p-0.5 rounded hover:bg-rose-500/30" title="Hide Panel">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {!minimized && <div className="flex-1 overflow-y-auto p-2.5 relative">{children}</div>}

      {!minimized && (
        <div
          onPointerDown={onPointerDownResize}
          title="Resize panel"
          className="absolute right-0 bottom-0 w-3 h-3 cursor-nwse-resize opacity-50 hover:opacity-100"
          style={{
            backgroundImage: "linear-gradient(135deg, transparent 50%, currentColor 50%)",
          }}
        />
      )}
    </aside>
  );
}
