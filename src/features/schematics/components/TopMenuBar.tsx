"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalDistributeCenter,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalDistributeCenter,
  ArrowLeft,
  FilePlus2,
  Moon,
  PanelLeft,
  PanelRight,
  PlugZap,
  Plus,
  Printer,
  Redo2,
  Send,
  Server,
  Sun,
  Undo2,
  X,
} from "lucide-react";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import { useSchematicStore } from "../store/useSchematicStore";
import type { ShapeKind } from "../types";

export type ReportKind =
  | "device-list"
  | "cable-schedule"
  | "patch-panels"
  | "pack-list"
  | "network"
  | "power"
  | "room-distances";

interface TopMenuBarProps {
  onOpenProjectFile: () => void;
  onSaveProjectFile: () => void;
  onImportDeviceArchive: () => void;
  onExportDeviceArchive: () => void;
  onImportCableCsv: () => void;
  onExportFormat: (fmt: "png" | "svg" | "dxf" | "pdf" | "rack-pdf" | "print-pdf") => void;
  onOpenReport: (kind: ReportKind) => void;
  onOpenTitleBlock: () => void;
  onOpenAbout: () => void;
  onOpenPreferences: () => void;
  leftOpen: boolean;
  onToggleLeft: () => void;
  rightOpen: boolean;
  onToggleRight: () => void;
  onResetLayout?: () => void;
  onSendToBuildGrid?: () => void;
  onClose?: () => void;
}

export function TopMenuBar({
  onOpenProjectFile,
  onSaveProjectFile,
  onImportDeviceArchive,
  onExportDeviceArchive,
  onImportCableCsv,
  onExportFormat,
  onOpenReport,
  onOpenTitleBlock,
  onOpenAbout,
  onOpenPreferences,
  leftOpen,
  onToggleLeft,
  rightOpen,
  onToggleRight,
  onResetLayout,
  onSendToBuildGrid,
  onClose,
}: TopMenuBarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [editingTabId, setEditingTabId] = useState<string | null>(null);

  const documentTitle = useSchematicStore((s) => s.documentTitle);
  const setDocumentTitle = useSchematicStore((s) => s.setDocumentTitle);
  const pages = useSchematicStore((s) => s.pages);
  const activePageId = useSchematicStore((s) => s.activePageId);
  const setActivePage = useSchematicStore((s) => s.setActivePage);
  const addPage = useSchematicStore((s) => s.addPage);
  const renamePage = useSchematicStore((s) => s.renamePage);
  const deletePage = useSchematicStore((s) => s.deletePage);

  const undo = useSchematicStore((s) => s.undo);
  const redo = useSchematicStore((s) => s.redo);
  const undoStack = useSchematicStore((s) => s.undoStack);
  const redoStack = useSchematicStore((s) => s.redoStack);

  const copySelected = useSchematicStore((s) => s.copySelected);
  const pasteClipboard = useSchematicStore((s) => s.pasteClipboard);
  const deleteSelected = useSchematicStore((s) => s.deleteSelected);
  const selectAll = useSchematicStore((s) => s.selectAll);
  const resetAllRoutes = useSchematicStore((s) => s.resetAllRoutes);
  const alignSelected = useSchematicStore((s) => s.alignSelected);

  const addShape = useSchematicStore((s) => s.addShape);
  const addRoom = useSchematicStore((s) => s.addRoom);
  const addNote = useSchematicStore((s) => s.addNote);
  const newBlankProject = useSchematicStore((s) => s.newBlankProject);
  const resetToDemo = useSchematicStore((s) => s.resetToDemo);

  const viewOptions = useSchematicStore((s) => s.viewOptions);
  const updateViewOptions = useSchematicStore((s) => s.updateViewOptions);

  const closeMenu = () => setOpenMenu(null);

  const menuBtn = (id: string, label: string, items: Array<{ label: string; shortcut?: string; action: () => void; divider?: boolean }>) => (
    <div key={id} className="relative">
      <button
        onClick={() => setOpenMenu(openMenu === id ? null : id)}
        className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors ${
          openMenu === id ? "bg-sky-600 text-white" : "text-slate-300 hover:bg-slate-800 hover:text-white"
        }`}
      >
        {label}
      </button>
      {openMenu === id && (
        <>
          <div className="fixed inset-0 z-40" onClick={closeMenu} />
          <div className="absolute left-0 top-full mt-1 w-60 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 z-50 text-xs text-slate-200">
            {items.map((item, idx) => (
              <React.Fragment key={idx}>
                {item.divider && <div className="my-1 border-t border-slate-800" />}
                <button
                  onClick={() => {
                    closeMenu();
                    item.action();
                  }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-600/25 hover:text-sky-200 flex items-center justify-between text-left"
                >
                  <span>{item.label}</span>
                  {item.shortcut && <span className="text-[10px] text-slate-400 font-mono">{item.shortcut}</span>}
                </button>
              </React.Fragment>
            ))}
          </div>
        </>
      )}
    </div>
  );

  return (
    <header className="bg-slate-950/95 border-b border-slate-800 select-none z-30">
      {/* Row 1: Brand, Menus, Title, Quick Actions */}
      <div className="px-3 py-1.5 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          {!onClose && (
            <Link
              href="/studio/av-test-mwza1eih"
              className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-sky-400" /> Studio
            </Link>
          )}
          <div className="flex items-center gap-2">
            <BuildGridLogo size={24} />
            <div className="leading-tight">
              <div className="text-xs font-extrabold tracking-tight text-white flex items-center gap-1.5">
                BuildGrid <span className="text-sky-400">Schematics</span>
              </div>
            </div>
          </div>

          <div className="h-4 w-px bg-slate-800 mx-0.5" />

          {/* Dropdown Menus */}
          <div className="flex items-center gap-0.5">
            {menuBtn("file", "File", [
              { label: "New Blank Schematic", action: newBlankProject },
              { label: "Load Production Demo", action: resetToDemo },
              { label: "Open Schematic (.json)...", shortcut: "Ctrl+O", action: onOpenProjectFile, divider: true },
              { label: "Save Schematic (.json)", shortcut: "Ctrl+S", action: onSaveProjectFile },
              { label: "Save Device Archive...", action: onExportDeviceArchive, divider: true },
              { label: "Import Device Archive...", action: onImportDeviceArchive },
              { label: "Import Cable Schedule (.csv)...", action: onImportCableCsv },
              { label: "Preferences...", action: onOpenPreferences, divider: true },
            ])}
            {menuBtn("edit", "Edit", [
              { label: "Undo", shortcut: "Ctrl+Z", action: undo },
              { label: "Redo", shortcut: "Ctrl+Shift+Z", action: redo },
              { label: "Copy Selected", shortcut: "Ctrl+C", action: copySelected, divider: true },
              { label: "Paste", shortcut: "Ctrl+V", action: pasteClipboard },
              { label: "Delete Selected", shortcut: "Del", action: deleteSelected },
              { label: "Select All", shortcut: "Ctrl+A", action: selectAll, divider: true },
              { label: "Reset All Routes", action: resetAllRoutes },
            ])}
            {menuBtn("insert", "Insert", [
              { label: "Add Room / Zone", action: () => addRoom() },
              { label: "Add Engineering Note", action: () => addNote() },
              ...(["rectangle", "ellipse", "circle", "diamond", "triangle"] as ShapeKind[]).map((s, i) => ({
                label: `Add ${s.charAt(0).toUpperCase() + s.slice(1)}`,
                action: () => addShape(s),
                divider: i === 0,
              })),
            ])}
            {menuBtn("view", "View", [
              { label: `${viewOptions.printView ? "✓ " : ""}Print View`, shortcut: "F9", action: () => updateViewOptions({ printView: !viewOptions.printView }) },
              { label: `${viewOptions.showOwnedOnly ? "✓ " : ""}Show Owned Gear Only`, action: () => updateViewOptions({ showOwnedOnly: !viewOptions.showOwnedOnly }) },
              { label: `${viewOptions.hideUnconnectedPorts ? "✓ " : ""}Hide Unconnected Ports`, action: () => updateViewOptions({ hideUnconnectedPorts: !viewOptions.hideUnconnectedPorts }) },
              { label: `${viewOptions.showMinimap ? "✓ " : ""}Minimap`, action: () => updateViewOptions({ showMinimap: !viewOptions.showMinimap }) },
              { label: `${viewOptions.autoRouteEdges ? "✓ " : ""}Auto-Route Edges (A*)`, action: () => updateViewOptions({ autoRouteEdges: !viewOptions.autoRouteEdges }) },
              { label: `${viewOptions.debugEdges ? "✓ " : ""}Debug Edges`, shortcut: "Ctrl+B", action: () => updateViewOptions({ debugEdges: !viewOptions.debugEdges }) },
              ...(onResetLayout ? [{ label: "Reset Layout (Non-Destructive)", divider: true, action: onResetLayout }] : []),
            ])}
            {menuBtn("export", "Export", [
              { label: "Export PNG Image", action: () => onExportFormat("png") },
              { label: "Export Vector SVG", action: () => onExportFormat("svg") },
              { label: "Export AutoCAD DXF", action: () => onExportFormat("dxf") },
              { label: "Export Schematic PDF", action: () => onExportFormat("pdf") },
              { label: "Export Rack Elevation PDF", action: () => onExportFormat("rack-pdf"), divider: true },
              { label: "Export Print Sheets PDF", action: () => onExportFormat("print-pdf") },
              { label: "Customize Title Block...", action: onOpenTitleBlock, divider: true },
            ])}
            {menuBtn("reports", "Reports", [
              { label: "Device List...", action: () => onOpenReport("device-list") },
              { label: "Cable Schedule...", action: () => onOpenReport("cable-schedule") },
              { label: "Patch Panels...", action: () => onOpenReport("patch-panels") },
              { label: "Pack List...", action: () => onOpenReport("pack-list") },
              { label: "Network / IP Report...", action: () => onOpenReport("network") },
              { label: "Power Budget Report...", action: () => onOpenReport("power") },
              { label: "Room Distances...", action: () => onOpenReport("room-distances") },
            ])}
            {menuBtn("help", "Help", [
              { label: "About BuildGrid Schematics", action: onOpenAbout },
            ])}
          </div>
        </div>

        {/* Center Editable Title */}
        <input
          value={documentTitle}
          onChange={(e) => setDocumentTitle(e.target.value)}
          className="px-2.5 py-1 rounded-lg bg-slate-900/90 border border-slate-800 hover:border-slate-700 focus:border-sky-500 text-xs font-bold text-slate-100 text-center w-56 outline-none"
        />

        {/* Right Quick Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={undo}
            disabled={undoStack.length === 0}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-35"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={redo}
            disabled={redoStack.length === 0}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-35"
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          {/* Align & Distribute */}
          <div className="hidden xl:flex items-center gap-0.5 bg-slate-900 border border-slate-800 rounded-lg px-1 py-0.5">
            <button onClick={() => alignSelected("left")} className="p-1 text-slate-400 hover:text-sky-300" title="Align Left"><AlignStartVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected("center")} className="p-1 text-slate-400 hover:text-sky-300" title="Align Center X"><AlignCenterVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected("right")} className="p-1 text-slate-400 hover:text-sky-300" title="Align Right"><AlignEndVertical className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected("top")} className="p-1 text-slate-400 hover:text-sky-300" title="Align Top"><AlignStartHorizontal className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected("middle")} className="p-1 text-slate-400 hover:text-sky-300" title="Align Middle Y"><AlignCenterHorizontal className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected("bottom")} className="p-1 text-slate-400 hover:text-sky-300" title="Align Bottom"><AlignEndHorizontal className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected("distributeH")} className="p-1 text-slate-400 hover:text-purple-300" title="Distribute Horizontally"><AlignHorizontalDistributeCenter className="w-3.5 h-3.5" /></button>
            <button onClick={() => alignSelected("distributeV")} className="p-1 text-slate-400 hover:text-purple-300" title="Distribute Vertically"><AlignVerticalDistributeCenter className="w-3.5 h-3.5" /></button>
          </div>

          <button
            onClick={() => updateViewOptions({ darkCanvas: !viewOptions.darkCanvas })}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-amber-300 hover:bg-slate-800"
            title="Toggle Dark / Light Schematic Canvas"
          >
            {viewOptions.darkCanvas ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={onToggleLeft}
            className={`p-1.5 rounded-lg border text-xs ${leftOpen ? "bg-sky-600/20 border-sky-500/40 text-sky-300" : "bg-slate-900 border-slate-800 text-slate-400"}`}
            title="Toggle Devices Sidebar"
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={onToggleRight}
            className={`p-1.5 rounded-lg border text-xs ${rightOpen ? "bg-purple-600/20 border-purple-500/40 text-purple-300" : "bg-slate-900 border-slate-800 text-slate-400"}`}
            title="Toggle Inspector Panels"
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>

          {onResetLayout && (
            <button
              onClick={onResetLayout}
              className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10.5px] font-semibold text-slate-200"
              title="Reset panel layout & fit view without deleting any devices or cables"
            >
              Reset Layout
            </button>
          )}

          {onSendToBuildGrid && (
            <button
              onClick={onSendToBuildGrid}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold inline-flex items-center gap-1 shadow"
              title="Import active schematic blocks and wires onto the main BuildGrid Studio canvas"
            >
              <Send className="w-3 h-3" /> Send to Canvas
            </button>
          )}

          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/40 border border-rose-500/40 text-rose-300"
              title="Close Schematics Studio"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Multi-Page Tab Bar */}
      <div className="px-3 py-1 bg-slate-900/90 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto">
        {pages.map((p) => {
          const active = p.id === activePageId;
          const badgeColor =
            p.kind === "rack"
              ? "text-indigo-300"
              : p.kind === "patchbay"
                ? "text-emerald-300"
                : p.kind === "print"
                  ? "text-amber-300"
                  : "text-sky-300";

          return (
            <div
              key={p.id}
              onClick={() => setActivePage(p.id)}
              onDoubleClick={() => setEditingTabId(p.id)}
              className={`group px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer border transition-colors shrink-0 ${
                active
                  ? "bg-slate-950 border-sky-500/70 text-white shadow"
                  : "bg-slate-950/40 border-slate-800 text-slate-400 hover:text-slate-200"
              }`}
            >
              <span className={`text-[9px] uppercase font-extrabold ${badgeColor}`}>
                {p.kind === "schematic" ? "SCH" : p.kind === "rack" ? "RACK" : p.kind === "patchbay" ? "PATCH" : "PRINT"}
              </span>
              {editingTabId === p.id ? (
                <input
                  autoFocus
                  defaultValue={p.title}
                  onBlur={(e) => {
                    renamePage(p.id, e.target.value);
                    setEditingTabId(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      renamePage(p.id, (e.target as HTMLInputElement).value);
                      setEditingTabId(null);
                    }
                  }}
                  className="bg-slate-800 text-white px-1 rounded outline-none w-24 text-[11px]"
                />
              ) : (
                <span>{p.title}</span>
              )}
              {pages.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deletePage(p.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400"
                  title="Delete page"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        <div className="h-4 w-px bg-slate-800 mx-1" />

        <button
          onClick={() => addPage("schematic")}
          className="px-2 py-1 rounded-lg bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-[10.5px] font-semibold text-sky-300 inline-flex items-center gap-1 shrink-0"
          title="Add Schematic Page"
        >
          <Plus className="w-3 h-3" /> Schematic
        </button>
        <button
          onClick={() => addPage("rack")}
          className="px-2 py-1 rounded-lg bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-[10.5px] font-semibold text-indigo-300 inline-flex items-center gap-1 shrink-0"
          title="Add Rack Elevation Page"
        >
          <Server className="w-3 h-3" /> + Rack
        </button>
        <button
          onClick={() => addPage("print")}
          className="px-2 py-1 rounded-lg bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-[10.5px] font-semibold text-amber-300 inline-flex items-center gap-1 shrink-0"
          title="Add Print Sheet Page"
        >
          <FilePlus2 className="w-3 h-3" /> + Print Sheet
        </button>
        <button
          onClick={() => addPage("patchbay")}
          className="px-2 py-1 rounded-lg bg-slate-950/60 hover:bg-slate-800 border border-slate-800 text-[10.5px] font-semibold text-emerald-300 inline-flex items-center gap-1 shrink-0"
          title="Add Patch Bay Page"
        >
          <PlugZap className="w-3 h-3" /> + Patch Bay
        </button>
      </div>
    </header>
  );
}
