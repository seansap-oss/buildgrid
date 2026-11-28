"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Box,
  BrickWall,
  DoorOpen,
  Download,
  Eraser,
  FolderOpen,
  Hand,
  Home,
  LayoutGrid,
  MousePointer2,
  PanelTop,
  Redo2,
  RotateCw,
  Ruler,
  Search,
  Square,
  Trash2,
  Undo2,
  Upload,
} from "lucide-react";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import { FLOOR_MATERIALS, FLOW_CATALOG } from "../data/flowCatalog";
import { dist2D, formatPlanArea, formatPlanLength } from "../engine/planGraph";
import { useFlowStore } from "../store/useFlowStore";
import type { FloorMaterialId, FlowTool } from "../types";
import { Dollhouse3DView } from "./Dollhouse3DView";
import { PlanCanvas2D } from "./PlanCanvas2D";

const TOOLS: { id: FlowTool; label: string; icon: React.ReactNode; group: string }[] = [
  { id: "select", label: "Select & Drag", icon: <MousePointer2 className="w-4 h-4" />, group: "Edit" },
  { id: "pan", label: "Pan Canvas", icon: <Hand className="w-4 h-4" />, group: "Edit" },
  { id: "eraser", label: "Erase", icon: <Eraser className="w-4 h-4" />, group: "Edit" },
  { id: "wall", label: "Draw Wall", icon: <BrickWall className="w-4 h-4" />, group: "Structure" },
  { id: "room-rect", label: "Draw Rect Room", icon: <Square className="w-4 h-4" />, group: "Structure" },
  { id: "room-l", label: "Drop L-Room", icon: <LayoutGrid className="w-4 h-4" />, group: "Structure" },
  { id: "door-single", label: "Single Door", icon: <DoorOpen className="w-4 h-4" />, group: "Openings" },
  { id: "door-double", label: "Double Door", icon: <DoorOpen className="w-4 h-4" />, group: "Openings" },
  { id: "door-sliding", label: "Sliding Door", icon: <DoorOpen className="w-4 h-4" />, group: "Openings" },
  { id: "window", label: "Window", icon: <PanelTop className="w-4 h-4" />, group: "Openings" },
];

export function FlowEditorStudio() {
  const store = useFlowStore();
  const [rightTab, setRightTab] = useState<"furnish" | "props">("furnish");
  const [catFilter, setCatFilter] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [wallLenDraft, setWallLenDraft] = useState("");
  const bpInputRef = useRef<HTMLInputElement | null>(null);
  const jsonInputRef = useRef<HTMLInputElement | null>(null);

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FLOW_CATALOG.filter((c) => {
      if (catFilter !== "All" && c.category !== catFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catFilter, search]);

  const selectedWall =
    store.selectedKind === "wall" ? store.walls.find((w) => w.id === store.selectedId) || null : null;
  const selectedRoom =
    store.selectedKind === "room" ? store.rooms.find((r) => r.id === store.selectedId) || null : null;
  const selectedOpening =
    store.selectedKind === "opening" ? store.openings.find((o) => o.id === store.selectedId) || null : null;
  const selectedItem =
    store.selectedKind === "item" ? store.items.find((i) => i.id === store.selectedId) || null : null;

  const selectedWallLength = useMemo(() => {
    if (!selectedWall) return 0;
    const a = store.nodes.find((n) => n.id === selectedWall.startNodeId);
    const b = store.nodes.find((n) => n.id === selectedWall.endNodeId);
    if (!a || !b) return 0;
    return dist2D(a.x, a.y, b.x, b.y);
  }, [selectedWall, store.nodes]);

  function handleExportJson() {
    const data = {
      projectName: store.projectName,
      nodes: store.nodes,
      walls: store.walls,
      openings: store.openings,
      rooms: store.rooms,
      items: store.items,
      dimensions: store.dimensions,
      labels: store.labels,
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${store.projectName}.flowplan.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="w-screen h-screen flex flex-col overflow-hidden bg-[#0b1120] text-slate-100">
      {/* Top Bar */}
      <header className="h-12 bg-[#0f172a] border-b border-slate-800 px-3 flex items-center justify-between gap-2 text-xs shrink-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link href="/" className="flex items-center gap-2 hover:opacity-90 shrink-0">
            <BuildGridLogo size={24} />
            <span className="font-extrabold text-sm bg-gradient-to-r from-emerald-400 to-sky-400 bg-clip-text text-transparent">
              Flow Editor
            </span>
          </Link>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-semibold">
            2D / 3D Plans
          </span>

          <div className="flex items-center border-l border-slate-700 pl-2 gap-1">
            <button
              onClick={() => store.undo()}
              disabled={store.undoStack.length === 0}
              className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => store.redo()}
              disabled={store.redoStack.length === 0}
              className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30"
              title="Redo (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <input
            value={store.projectName}
            onChange={(e) => store.setProjectName(e.target.value)}
            className="w-32 xl:w-44 min-w-0 px-2 py-1 rounded bg-transparent border border-transparent hover:border-slate-700 focus:border-sky-500 focus:outline-none font-semibold truncate"
          />

          {/* 2D Editor <-> 3D Dollhouse Switch */}
          <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[11px] font-bold">
            <button
              onClick={() => store.setViewMode("2d")}
              className={`px-2.5 py-1 rounded transition ${
                store.viewMode === "2d" ? "bg-emerald-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              2D Plan
            </button>
            <button
              onClick={() => store.setViewMode("3d")}
              className={`px-2.5 py-1 rounded transition ${
                store.viewMode === "3d" ? "bg-sky-500 text-white" : "text-slate-300 hover:text-white"
              }`}
            >
              3D Dollhouse
            </button>
          </div>

          {/* Floor Switch */}
          <div className="hidden lg:flex items-center rounded-lg border border-slate-700 bg-slate-900 p-0.5 text-[10px] font-semibold">
            {store.floors.map((fl) => (
              <button
                key={fl.id}
                onClick={() => store.setActiveFloorId(fl.id)}
                className={`px-2 py-0.5 rounded transition ${
                  store.activeFloorId === fl.id ? "bg-purple-500 text-white" : "text-slate-400 hover:text-white"
                }`}
              >
                {fl.name}
              </button>
            ))}
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => store.loadApartmentTemplate()}
            className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-emerald-300 font-semibold inline-flex items-center gap-1"
          >
            <Home className="w-3.5 h-3.5" /> Sample Apartment
          </button>

          <button
            onClick={() => store.clearAll()}
            className="px-2.5 py-1 rounded-md border border-slate-700 hover:bg-slate-800 text-slate-300 font-semibold"
          >
            New Blank
          </button>

          <button
            onClick={() => {
              if (store.blueprintUnderlay) store.setBlueprintUnderlay(null);
              else bpInputRef.current?.click();
            }}
            className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-semibold ${
              store.blueprintUnderlay
                ? "border-amber-500/50 bg-amber-500/20 text-amber-300"
                : "border-slate-700 hover:bg-slate-800 text-slate-300"
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> {store.blueprintUnderlay ? "Clear Plan" : "Trace Plan"}
          </button>

          <button
            onClick={() => jsonInputRef.current?.click()}
            className="hidden xl:inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-700 hover:bg-slate-800 text-slate-300 font-semibold"
          >
            <FolderOpen className="w-3.5 h-3.5" /> Open
          </button>

          <button
            onClick={handleExportJson}
            className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-semibold inline-flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>

          <Link
            href="/drawup"
            className="px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 hover:border-sky-500 text-sky-300 font-semibold inline-flex items-center gap-1"
            title="Switch to DrawUp 3D SketchUp-Style CAD"
          >
            <Box className="w-3.5 h-3.5" /> DrawUp 3D
          </Link>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Left Tool Palette */}
        <aside className="w-14 bg-[#0f172a] border-r border-slate-800 flex flex-col items-center py-2.5 gap-1.5 shrink-0 z-20">
          {TOOLS.map((t) => {
            const active = store.activeTool === t.id && !store.pendingCatalogId;
            return (
              <button
                key={t.id}
                onClick={() => store.setTool(t.id)}
                title={`${t.label} (${t.group})`}
                className={`w-10 h-10 rounded-xl flex flex-col items-center justify-center gap-0.5 transition ${
                  active
                    ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 font-bold"
                    : "text-slate-300 hover:bg-slate-800 hover:text-sky-300"
                }`}
              >
                {t.icon}
                <span className="text-[8px] leading-none truncate max-w-[36px]">{t.label.split(" ")[0]}</span>
              </button>
            );
          })}
        </aside>

        {/* Center Canvas (2D Plan or 3D Dollhouse) */}
        <main className="flex-1 min-w-0 min-h-0 relative">
          {store.viewMode === "2d" ? <PlanCanvas2D /> : <Dollhouse3DView />}

          {/* Blank Canvas Helper Banner */}
          {store.walls.length === 0 && store.items.length === 0 && store.viewMode === "2d" && (
            <div className="pointer-events-auto absolute top-8 left-1/2 -translate-x-1/2 z-20 bg-[#0f172a]/95 border border-slate-700 rounded-2xl shadow-2xl p-4 w-[420px] max-w-[90%] text-center space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                Flow Editor • Blank Floor Plan
              </div>
              <p className="text-xs text-slate-300">
                Click anywhere to start drawing connected walls, draw a Rectangle Room, or load a Sample Apartment to customize.
              </p>
              <div className="flex flex-wrap justify-center gap-2 text-xs">
                <button
                  onClick={() => store.setTool("wall")}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                >
                  Draw Walls
                </button>
                <button
                  onClick={() => store.setTool("room-rect")}
                  className="px-3 py-1.5 rounded-lg bg-sky-500 text-white font-bold"
                >
                  Draw Rect Room
                </button>
                <button
                  onClick={() => store.loadApartmentTemplate()}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 font-semibold"
                >
                  Load Apartment
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Right Sidebar: Furnish Catalog & Properties */}
        <aside className="w-76 w-80 bg-[#0f172a] border-l border-slate-800 flex flex-col shrink-0 z-20 text-xs">
          <div className="flex border-b border-slate-800 p-1.5 gap-1 bg-slate-900/60">
            <button
              onClick={() => setRightTab("furnish")}
              className={`flex-1 py-1.5 rounded-lg font-bold transition ${
                rightTab === "furnish" ? "bg-emerald-500 text-slate-950" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Furnish &amp; AV ({FLOW_CATALOG.length})
            </button>
            <button
              onClick={() => setRightTab("props")}
              className={`flex-1 py-1.5 rounded-lg font-bold transition ${
                rightTab === "props" ? "bg-sky-500 text-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Properties &amp; Rooms
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {rightTab === "furnish" && (
              <>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search sofa, bed, table, TV, bath..."
                    className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                  />
                </div>
                <select
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-semibold"
                >
                  <option value="All">All Categories</option>
                  {[
                    "Living & Seating",
                    "Bedroom",
                    "Dining & Kitchen",
                    "Bathroom",
                    "Office & AV",
                    "Stairs & Decor",
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <div className="space-y-1.5">
                  {filteredCatalog.map((item) => {
                    const activePlace = store.pendingCatalogId === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                          activePlace
                            ? "border-emerald-500 bg-emerald-500/15"
                            : "border-slate-800 bg-slate-900/70 hover:border-slate-600"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-slate-100 truncate">{item.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {item.width}m × {item.depth}m • {item.category}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            if (store.viewMode !== "2d") store.setViewMode("2d");
                            store.setPendingCatalogId(activePlace ? null : item.id);
                          }}
                          className={`px-2.5 py-1 rounded-lg font-bold shrink-0 ${
                            activePlace
                              ? "bg-emerald-500 text-slate-950"
                              : "bg-sky-600 hover:bg-sky-500 text-white"
                          }`}
                        >
                          {activePlace ? "Click Plan" : "Place"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {rightTab === "props" && (
              <div className="space-y-4">
                {selectedWall && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2.5">
                    <div className="font-bold text-sky-400">Selected Wall</div>
                    <div className="text-[11px] text-slate-300">
                      Current Length: <strong>{formatPlanLength(selectedWallLength, store.units)}</strong>
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const v = parseFloat(wallLenDraft);
                        if (Number.isFinite(v)) store.setWallExactLength(selectedWall.id, v);
                      }}
                      className="flex gap-1.5"
                    >
                      <input
                        value={wallLenDraft}
                        onChange={(e) => setWallLenDraft(e.target.value)}
                        placeholder={selectedWallLength.toFixed(2)}
                        className="flex-1 px-2 py-1 rounded bg-slate-800 border border-slate-700 font-mono text-white"
                      />
                      <button type="submit" className="px-2.5 py-1 rounded bg-sky-500 text-white font-bold">
                        Set (m)
                      </button>
                    </form>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-slate-400">Thickness (m)</label>
                        <input
                          type="number"
                          step={0.02}
                          value={selectedWall.thickness}
                          onChange={(e) =>
                            store.updateWallProps(selectedWall.id, { thickness: Math.max(0.08, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-700 font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">Height (m)</label>
                        <input
                          type="number"
                          step={0.1}
                          value={selectedWall.height}
                          onChange={(e) =>
                            store.updateWallProps(selectedWall.id, { height: Math.max(0.5, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-700 font-mono"
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => store.deleteSelected()}
                      className="w-full py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold inline-flex items-center justify-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete Wall
                    </button>
                  </div>
                )}

                {selectedRoom && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-400">Selected Room</span>
                      <span className="font-mono text-slate-300">{formatPlanArea(selectedRoom.areaM2, store.units)}</span>
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Room Name</label>
                      <input
                        value={selectedRoom.name}
                        onChange={(e) => store.updateRoomProps(selectedRoom.id, { name: e.target.value })}
                        className="w-full mt-1 px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">Floor Finish</label>
                      <select
                        value={selectedRoom.floorMaterial}
                        onChange={(e) =>
                          store.updateRoomProps(selectedRoom.id, { floorMaterial: e.target.value as FloorMaterialId })
                        }
                        className="w-full mt-1 px-2 py-1.5 rounded bg-slate-800 border border-slate-700 text-white"
                      >
                        {FLOOR_MATERIALS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                        Divide Room Into Equal Bays
                      </div>
                      <div className="grid grid-cols-4 gap-1.5">
                        {[2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            onClick={() => store.divideRoom(selectedRoom.id, n, "x")}
                            className="py-1 rounded bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 font-bold border border-slate-700"
                          >
                            ÷ {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {selectedOpening && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2.5">
                    <div className="font-bold text-amber-400 capitalize">{selectedOpening.kind.replace("-", " ")}</div>
                    <button
                      onClick={() => store.flipOpeningSwing(selectedOpening.id)}
                      className="w-full py-1.5 rounded-lg bg-sky-500/20 border border-sky-500/40 text-sky-300 font-bold"
                    >
                      Flip Door Swing Direction
                    </button>
                    <button
                      onClick={() => store.deleteSelected()}
                      className="w-full py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold"
                    >
                      Remove Opening
                    </button>
                  </div>
                )}

                {selectedItem && (
                  <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 space-y-2.5">
                    <div className="font-bold text-sky-400">{selectedItem.name}</div>
                    <button
                      onClick={() =>
                        store.updateItemProps(selectedItem.id, { rotationDeg: (selectedItem.rotationDeg + 45) % 360 })
                      }
                      className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <RotateCw className="w-3.5 h-3.5" /> Rotate +45° ({selectedItem.rotationDeg}°)
                    </button>
                    <button
                      onClick={() => store.deleteSelected()}
                      className="w-full py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold"
                    >
                      Delete Item
                    </button>
                  </div>
                )}

                {/* Detected Rooms Summary */}
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Detected Rooms ({store.rooms.filter((r) => r.floorId === store.activeFloorId).length})
                  </div>
                  {store.rooms
                    .filter((r) => r.floorId === store.activeFloorId)
                    .map((r) => (
                      <button
                        key={r.id}
                        onClick={() => store.setSelection("room", r.id)}
                        className={`w-full p-2 rounded-lg border text-left flex items-center justify-between ${
                          store.selectedId === r.id
                            ? "border-emerald-500 bg-emerald-500/15"
                            : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                        }`}
                      >
                        <span className="font-semibold text-slate-200 truncate">{r.name}</span>
                        <span className="font-mono text-emerald-400">{formatPlanArea(r.areaM2, store.units)}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Bottom Status Bar */}
      <footer className="h-8 bg-[#0f172a] border-t border-slate-800 px-3 flex items-center justify-between text-[11px] text-slate-300 shrink-0">
        <div className="flex items-center gap-2 truncate">
          <Ruler className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="truncate">{store.statusMessage}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={store.showDimensions}
              onChange={(e) => store.setShowDimensions(e.target.checked)}
            />
            Dimensions
          </label>
          <select
            value={store.units}
            onChange={(e) => store.setUnits(e.target.value as "m" | "ft")}
            className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-semibold"
          >
            <option value="m">Meters (m / m²)</option>
            <option value="ft">Feet (ft / ft²)</option>
          </select>
        </div>
      </footer>

      {/* Hidden inputs */}
      <input
        ref={bpInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            if (typeof r.result === "string") {
              store.setBlueprintUnderlay({ url: r.result, width: 16, depth: 12, opacity: 0.55, visible: true });
            }
          };
          r.readAsDataURL(f);
          e.target.value = "";
        }}
      />
      <input
        ref={jsonInputRef}
        type="file"
        accept=".json,.flowplan.json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const parsed = JSON.parse(await f.text());
            store.loadProjectJson(parsed);
          } catch {
            store.setStatusMessage("Invalid .flowplan.json file");
          }
          e.target.value = "";
        }}
      />
    </div>
  );
}
