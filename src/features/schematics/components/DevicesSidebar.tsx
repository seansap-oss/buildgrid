"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Cpu, Plus, Search, SquareStack, StickyNote } from "lucide-react";
import { DEVICE_CATEGORIES, SIGNAL_TYPES } from "../catalog";
import { getAllAvailableTemplates, useSchematicStore } from "../store/useSchematicStore";
import type { DeviceTemplate } from "../types";

interface DevicesSidebarProps {
  open: boolean;
  onOpenCustomDeviceModal: () => void;
}

export function DevicesSidebar({ open, onOpenCustomDeviceModal }: DevicesSidebarProps) {
  const customDevices = useSchematicStore((s) => s.customDevices);
  const addDeviceFromTemplate = useSchematicStore((s) => s.addDeviceFromTemplate);
  const addNote = useSchematicStore((s) => s.addNote);
  const addRoom = useSchematicStore((s) => s.addRoom);
  const signalColors = useSchematicStore((s) => s.signalColors);

  const [search, setSearch] = useState("");
  const [groupBy, setGroupBy] = useState<"categories" | "brands" | "signals">("categories");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    AMPLIFIERS: true,
    SPEAKERS: true,
    "MIXING CONSOLES": true,
    "Audio & DSP": true,
  });

  const allTemplates = useMemo(() => getAllAvailableTemplates(customDevices), [customDevices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allTemplates;
    return allTemplates.filter(
      (d) =>
        d.brand.toLowerCase().includes(q) ||
        d.model.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.ports.some((p) => p.name.toLowerCase().includes(q) || p.signalId.toLowerCase().includes(q))
    );
  }, [allTemplates, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, DeviceTemplate[]>();
    if (groupBy === "categories") {
      DEVICE_CATEGORIES.forEach((c) => map.set(c, []));
      filtered.forEach((d) => {
        const list = map.get(d.category) || [];
        list.push(d);
        map.set(d.category, list);
      });
    } else if (groupBy === "brands") {
      filtered.forEach((d) => {
        const list = map.get(d.brand) || [];
        list.push(d);
        map.set(d.brand, list);
      });
    } else {
      SIGNAL_TYPES.forEach((s) => {
        const matches = filtered.filter((d) => d.ports.some((p) => p.signalId === s.id));
        if (matches.length > 0) map.set(s.label, matches);
      });
    }
    return Array.from(map.entries()).filter(([, items]) => items.length > 0);
  }, [filtered, groupBy]);

  if (!open) return null;

  return (
    <aside className="w-72 shrink-0 bg-slate-900/95 border-r border-slate-800 flex flex-col h-full select-none z-20">
      <div className="p-3 border-b border-slate-800 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-sky-300">Devices</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 font-bold border border-sky-500/30">
            {allTemplates.length} templates
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search devices..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700/90 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-sky-500"
          />
        </div>

        {/* Filter Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
          {(["categories", "brands", "signals"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setGroupBy(tab)}
              className={`py-1 rounded-md text-[10px] font-bold capitalize transition-colors ${
                groupBy === tab
                  ? "bg-sky-600 text-white shadow"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/70"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Stacked EasySchematic Note / Room / Create New Device buttons */}
        <div className="space-y-1.5">
          <button
            onClick={() => addNote()}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#272216] hover:bg-[#332c1b] border border-amber-600/60 text-xs font-semibold text-amber-300 flex items-center gap-2 text-left"
          >
            <StickyNote className="w-3.5 h-3.5 text-amber-400" /> Note
          </button>
          <button
            onClick={() => addRoom()}
            className="w-full px-2.5 py-1.5 rounded-lg bg-transparent hover:bg-slate-800 border border-dashed border-slate-500 text-xs font-semibold text-slate-200 flex items-center gap-2 text-left"
          >
            <SquareStack className="w-3.5 h-3.5 text-slate-300" /> Room
          </button>
          <button
            onClick={onOpenCustomDeviceModal}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#14233b] hover:bg-[#192c4a] border border-blue-500/70 text-xs font-bold text-blue-400 flex items-center gap-2 text-left"
          >
            <Plus className="w-3.5 h-3.5" /> Create New Device
          </button>
        </div>
      </div>

      {/* Category Accordions */}
      <div className="flex-1 overflow-y-auto easy-scrollbar p-2 space-y-1.5">
        {grouped.map(([groupName, items]) => {
          const isOpen = search.trim().length > 0 || Boolean(expanded[groupName]);
          return (
            <div key={groupName} className="rounded-xl border border-slate-800/90 bg-slate-950/60 overflow-hidden">
              <button
                onClick={() => setExpanded((prev) => ({ ...prev, [groupName]: !isOpen }))}
                className="w-full px-2.5 py-2 flex items-center justify-between text-left hover:bg-slate-800/60"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="text-[11px] font-bold text-slate-200 truncate">{groupName}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-slate-900">
                  {items.length}
                </span>
              </button>

              {isOpen && (
                <div className="p-1.5 pt-0 space-y-1">
                  {items.map((dev) => {
                    const sigLabels = Array.from(
                      new Set(dev.ports.map((p) => SIGNAL_TYPES.find((s) => s.id === p.signalId)?.label || p.signalId))
                    ).join(" / ");
                    const primarySig = dev.ports[0]?.signalId || "eth-1g";
                    const dotColor = signalColors[primarySig] || "#38bdf8";
                    return (
                      <div
                        key={dev.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("application/buildgrid-device", JSON.stringify(dev));
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onClick={() => addDeviceFromTemplate(dev)}
                        className="group p-2 rounded-lg bg-[#141923] hover:bg-slate-800 border border-slate-800 hover:border-sky-500/50 cursor-pointer transition-all"
                        title="Click or drag onto canvas"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: dotColor }} />
                            <span className="text-[11px] font-bold text-white truncate">{dev.model}</span>
                          </div>
                          <Plus className="w-3 h-3 text-sky-400 opacity-0 group-hover:opacity-100 shrink-0" />
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 pl-3.5">{dev.brand}</div>
                        <div className="text-[9px] text-slate-300/90 mt-0.5 pl-3.5 leading-snug">
                          {sigLabels}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
