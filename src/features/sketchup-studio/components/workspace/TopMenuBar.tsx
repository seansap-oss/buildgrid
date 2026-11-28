"use client";

import React, { useRef, useState } from "react";
import {
  Box,
  ChevronDown,
  Combine,
  Download,
  FilePlus2,
  FolderOpen,
  Grid,
  HelpCircle,
  Layers,
  Maximize2,
  MinusSquare,
  Redo2,
  Save,
  Scissors,
  Send,
  Sparkles,
  Undo2,
  Upload,
  X,
} from "lucide-react";
import { useCadStore, type ViewportTheme } from "../../store/useCadStore";
import { STARTER_TEMPLATES } from "../../data/starterTemplates";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import { performCsgOperation } from "../../engine/GeometryBuilder";
import type { ViewportApi } from "../../engine/CadViewport";
import {
  exportDataUrlToPNG,
  exportProjectJson,
  exportSceneToGLTF,
  exportSceneToOBJ,
  exportSceneToSTL,
  listSavedProjects,
  loadProjectFromBrowser,
  saveProjectToBrowser,
  type DrawUpProjectFile,
} from "../../engine/FileIO";

interface TopMenuBarProps {
  viewportApiRef: React.MutableRefObject<ViewportApi | null>;
  onSendToBuildGrid?: (snapshotPng: string | null, summary: { projectName: string; objectCount: number }) => void;
  onCloseEmbed?: () => void;
}

export function TopMenuBar({ viewportApiRef, onSendToBuildGrid, onCloseEmbed }: TopMenuBarProps) {
  const store = useCadStore();
  const [openMenu, setOpenMenu] = useState<"file" | "views" | "solid" | "saved" | "templates" | null>(null);
  const [savedList, setSavedList] = useState<{ projectName: string; savedAt: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const blueprintInputRef = useRef<HTMLInputElement | null>(null);

  async function handleOpenSavedList() {
    const list = await listSavedProjects();
    setSavedList(list);
    setOpenMenu("saved");
  }

  async function handleSaveLocal() {
    await saveProjectToBrowser({
      projectName: store.projectName,
      units: store.units,
      entities: store.entities,
      tags: store.tags,
      scenes: store.scenes,
    });
    store.setStatusMessage(`Saved "${store.projectName}" to Browser IndexedDB + localStorage`);
    setOpenMenu(null);
  }

  function handleSolidBoolean(op: "union" | "subtract") {
    if (store.selectedIds.length < 2) {
      store.setStatusMessage("Select 2 overlapping solids (Shift+Click) to run Solid Tools Boolean");
      return;
    }
    const a = store.entities.find((e) => e.id === store.selectedIds[0]);
    const b = store.entities.find((e) => e.id === store.selectedIds[1]);
    if (!a || !b) return;
    const res = performCsgOperation(a, b, op, store.materials);
    if (!res) {
      store.setStatusMessage("CSG Boolean requires 2 intersecting solid meshes");
      return;
    }
    store.pushUndo();
    const removeIds = new Set([a.id, b.id]);
    const remaining = store.entities.filter((e) => !removeIds.has(e.id));
    useCadStore.setState({
      entities: [...remaining, res],
      selectedIds: [res.id],
      statusMessage: `CSG ${op === "union" ? "Union" : "Subtract"} completed cleanly`,
    });
    setOpenMenu(null);
  }

  return (
    <header className="h-11 bg-[#0f172a] border-b border-slate-800 px-2.5 flex items-center justify-between gap-2 text-xs text-slate-100 shrink-0 z-30">
      {/* Left Brand + Menus */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={() => store.setMode("portal")}
          className="flex items-center gap-2 px-1.5 py-1 rounded-md hover:bg-slate-800 font-extrabold text-white shrink-0"
          title="DrawUp Product Portal & Overview"
        >
          <BuildGridLogo size={24} />
          <span className="tracking-tight text-sm bg-gradient-to-r from-sky-400 to-cyan-300 bg-clip-text text-transparent">
            DrawUp 3D
          </span>
          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/30 text-sky-300">
            CAD
          </span>
        </button>

        {/* File Dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === "file" ? null : "file")}
            className="px-2 py-1 rounded hover:bg-slate-800 font-medium inline-flex items-center gap-1 text-slate-200"
          >
            File <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === "file" && (
            <div className="absolute left-0 top-full mt-1 w-60 bg-[#0f172a] border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 text-xs text-slate-100">
              <button
                onClick={() => { store.resetNewProject(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2"
              >
                <FilePlus2 className="w-3.5 h-3.5 text-[#0063A3]" /> New Model
              </button>
              <button
                onClick={handleSaveLocal}
                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2"
              >
                <Save className="w-3.5 h-3.5 text-emerald-600" /> Save to Browser (.skp-json)
              </button>
              <button
                onClick={handleOpenSavedList}
                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-600" /> Open Saved Browser Model...
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full px-3 py-1.5 text-left hover:bg-slate-50 flex items-center gap-2"
              >
                <Upload className="w-3.5 h-3.5 text-slate-600" /> Import .skp-json File...
              </button>

              <div className="my-1 border-t border-slate-100" />
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">3D CAD &amp; Render Exports</div>

              <button
                onClick={() => {
                  const grp = viewportApiRef.current?.getExportGroup();
                  if (grp) exportSceneToSTL(grp, store.projectName);
                  store.setStatusMessage(`Exported ${store.projectName}.stl`);
                  setOpenMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5 text-[#0063A3]" /> Export 3D Print (.STL)
              </button>
              <button
                onClick={() => {
                  const grp = viewportApiRef.current?.getExportGroup();
                  if (grp) exportSceneToOBJ(grp, store.projectName);
                  store.setStatusMessage(`Exported ${store.projectName}.obj`);
                  setOpenMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5 text-[#0063A3]" /> Export Mesh (.OBJ)
              </button>
              <button
                onClick={async () => {
                  const grp = viewportApiRef.current?.getExportGroup();
                  if (grp) await exportSceneToGLTF(grp, store.projectName);
                  store.setStatusMessage(`Exported ${store.projectName}.gltf`);
                  setOpenMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5 text-[#0063A3]" /> Export Web 3D (.GLTF)
              </button>
              <button
                onClick={() => {
                  exportProjectJson({
                    projectName: store.projectName,
                    units: store.units,
                    entities: store.entities,
                    tags: store.tags,
                    scenes: store.scenes,
                  });
                  setOpenMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5 text-slate-600" /> Download Project (.skp-json)
              </button>
              <button
                onClick={() => {
                  const png = viewportApiRef.current?.captureScreenshot();
                  if (png) exportDataUrlToPNG(png, `${store.projectName}.png`);
                  setOpenMenu(null);
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" /> Export 2D Snapshot (.PNG)
              </button>
              <button
                onClick={() => { store.setShowLayoutModal(true); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 font-semibold text-[#0063A3] flex items-center gap-2"
              >
                <Grid className="w-3.5 h-3.5" /> Generate 2D LayOut Sheet...
              </button>
            </div>
          )}

          {openMenu === "saved" && (
            <div className="absolute left-0 top-full mt-1 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-50 text-xs space-y-1">
              <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100 font-bold text-slate-700">
                <span>Saved Browser Models</span>
                <button onClick={() => setOpenMenu(null)} className="text-slate-400 hover:text-slate-700"><X className="w-3.5 h-3.5" /></button>
              </div>
              {savedList.length === 0 ? (
                <div className="p-3 text-slate-400 text-center">No saved models yet. Click Save first.</div>
              ) : (
                savedList.map((item) => (
                  <button
                    key={item.projectName}
                    onClick={async () => {
                      const doc = await loadProjectFromBrowser(item.projectName);
                      if (doc) store.loadProjectData(doc);
                      setOpenMenu(null);
                    }}
                    className="w-full px-2.5 py-1.5 rounded hover:bg-sky-50 text-left flex items-center justify-between"
                  >
                    <span className="font-semibold truncate">{item.projectName}</span>
                    <span className="text-[10px] text-slate-400">{new Date(item.savedAt).toLocaleDateString()}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Camera / Standard Views Dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === "views" ? null : "views")}
            className="px-2 py-1 rounded hover:bg-slate-100 font-medium inline-flex items-center gap-1"
          >
            Views <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === "views" && (
            <div className="absolute left-0 top-full mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 text-xs">
              {(["iso", "top", "front", "right", "back", "left"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => { store.triggerStandardView(v); setOpenMenu(null); }}
                  className="w-full px-3 py-1.5 text-left hover:bg-sky-50 capitalize"
                >
                  {v === "iso" ? "Isometric 3D" : `${v} Elevation`}
                </button>
              ))}
              <div className="my-1 border-t border-slate-100" />
              <button
                onClick={() => { store.setParallelProjection(!store.parallelProjection); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center justify-between"
              >
                <span>Parallel Projection</span>
                <span className="font-bold text-[#0063A3]">{store.parallelProjection ? "ON" : "OFF"}</span>
              </button>
              <button
                onClick={() => { store.toggleGrid(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center justify-between"
              >
                <span>Drafting Grid</span>
                <span className="font-bold text-[#0063A3]">{store.showGrid ? "ON" : "OFF"}</span>
              </button>
              <button
                onClick={() => { store.toggleScaleFigure(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center justify-between"
              >
                <span>Architect Scale Figure</span>
                <span className="font-bold text-[#0063A3]">{store.showScaleFigure ? "ON" : "OFF"}</span>
              </button>
              <button
                onClick={() => { store.toggleSectionPlane(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center justify-between"
              >
                <span>Section Cut Plane</span>
                <span className="font-bold text-[#0063A3]">{store.showSectionPlane ? "ON" : "OFF"}</span>
              </button>
            </div>
          )}
        </div>

        {/* Solid Tools / Group Dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === "solid" ? null : "solid")}
            className="px-2 py-1 rounded hover:bg-slate-100 font-medium inline-flex items-center gap-1"
          >
            Solid Tools <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === "solid" && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 text-xs">
              <button
                onClick={() => handleSolidBoolean("union")}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Combine className="w-3.5 h-3.5 text-[#0063A3]" /> CSG Solid Union (2 selected)
              </button>
              <button
                onClick={() => handleSolidBoolean("subtract")}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <MinusSquare className="w-3.5 h-3.5 text-rose-600" /> CSG Solid Subtract (A − B)
              </button>
              <div className="my-1 border-t border-slate-100" />
              <button
                onClick={() => { store.makeGroup(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Layers className="w-3.5 h-3.5 text-amber-600" /> Make Group
              </button>
              <button
                onClick={() => { store.makeComponent(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Box className="w-3.5 h-3.5 text-purple-600" /> Make Component (Linked)
              </button>
              <button
                onClick={() => { store.explodeSelection(); setOpenMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50 flex items-center gap-2"
              >
                <Scissors className="w-3.5 h-3.5 text-slate-600" /> Explode Selection
              </button>
            </div>
          )}
        </div>

        {/* Templates Dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === "templates" ? null : "templates")}
            className="px-2 py-1 rounded hover:bg-slate-800 font-medium inline-flex items-center gap-1 text-emerald-300"
          >
            Templates <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === "templates" && (
            <div className="absolute left-0 top-full mt-1 w-64 bg-[#0f172a] border border-slate-700 rounded-xl shadow-2xl py-1.5 z-50 text-xs text-slate-100">
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">Starter 3D Templates</div>
              {STARTER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  onClick={() => {
                    store.loadStarterTemplate(tpl.id);
                    setOpenMenu(null);
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-slate-800 flex items-start gap-2"
                >
                  <span className="w-2 h-2 rounded-full mt-1 shrink-0" style={{ backgroundColor: tpl.accent }} />
                  <span className="min-w-0">
                    <span className="block font-semibold text-slate-100">{tpl.name}</span>
                    <span className="block text-[10px] text-slate-400">{tpl.subtitle}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Undo / Redo */}
        <div className="flex items-center border-l border-slate-700 pl-2 gap-1">
          <button
            onClick={() => store.undo()}
            disabled={store.undoStack.length === 0}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => store.redo()}
            disabled={store.redoStack.length === 0}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => store.triggerZoomExtents()}
            title="Zoom Extents (Shift+Z)"
            className="p-1.5 rounded hover:bg-slate-800"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Project Name Input */}
        <input
          value={store.projectName}
          onChange={(e) => store.setProjectName(e.target.value)}
          className="ml-1 px-2 py-1 rounded border border-transparent hover:border-slate-700 focus:border-sky-500 focus:outline-none font-semibold text-slate-100 w-24 xl:w-40 min-w-0 bg-transparent truncate"
          title="Rename DrawUp Project"
        />
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* 2D Floor Plan <-> 3D Model Toggle (Floorplanner / Planner 5D style) */}
        <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900/90 p-0.5 text-[10px] font-bold">
          <button
            onClick={() => store.setViewMode("2d")}
            className={`px-2 py-0.5 rounded transition ${
              store.viewMode === "2d" ? "bg-emerald-500 text-slate-950" : "text-slate-300 hover:text-white"
            }`}
            title="Switch to 2D Floor Plan Mode with Auto-Dimensions & Room Areas"
          >
            2D Plan
          </button>
          <button
            onClick={() => store.setViewMode("3d")}
            className={`px-2 py-0.5 rounded transition ${
              store.viewMode === "3d" ? "bg-sky-500 text-white" : "text-slate-300 hover:text-white"
            }`}
            title="Switch to 3D Modeling Mode"
          >
            3D Model
          </button>
        </div>

        {/* Multi-Floor Level Switcher */}
        <div className="hidden lg:flex items-center rounded-lg border border-slate-700 bg-slate-900/70 p-0.5 text-[10px] font-semibold">
          {[
            { id: 0, label: "L1" },
            { id: 1, label: "L2" },
            { id: 2, label: "Roof" },
          ].map((lvl) => (
            <button
              key={lvl.id}
              onClick={() => store.setActiveFloor(lvl.id)}
              className={`px-2 py-0.5 rounded transition ${
                store.activeFloor === lvl.id ? "bg-purple-500 text-white" : "text-slate-400 hover:text-white"
              }`}
              title={`Draw on ${lvl.label} (${lvl.id * 3}m elevation)`}
            >
              {lvl.label}
            </button>
          ))}
        </div>

        {/* Trace Blueprint Underlay */}
        <button
          onClick={() => {
            if (store.blueprintUnderlay) {
              store.setBlueprintUnderlay(null);
            } else {
              blueprintInputRef.current?.click();
            }
          }}
          className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold ${
            store.blueprintUnderlay
              ? "border-amber-500/60 bg-amber-500/20 text-amber-300"
              : "border-slate-700 hover:bg-slate-800 text-slate-300"
          }`}
          title={store.blueprintUnderlay ? "Clear Blueprint Underlay" : "Upload PNG/JPG Floor Plan to Trace"}
        >
          <Upload className="w-3 h-3" /> {store.blueprintUnderlay ? "Clear Plan" : "Trace Plan"}
        </button>

        {/* Viewport Theme Switcher */}
        <div className="hidden xl:flex items-center rounded-lg border border-slate-700 bg-slate-900/70 p-0.5 text-[10px] font-semibold">
          {(["sky", "blueprint", "studio"] as ViewportTheme[]).map((vt) => (
            <button
              key={vt}
              onClick={() => store.setViewportTheme(vt)}
              className={`px-2 py-0.5 rounded capitalize transition ${
                store.viewportTheme === vt ? "bg-sky-500 text-white" : "text-slate-400 hover:text-white"
              }`}
              title={`Switch 3D Viewport Theme to ${vt}`}
            >
              {vt}
            </button>
          ))}
        </div>

        <a
          href="/flow-editor"
          className="px-2.5 py-1 rounded-md border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 font-semibold text-emerald-300 inline-flex items-center gap-1"
          title="Switch to Flow Editor (2D/3D Floorplanner)"
        >
          Flow Editor
        </a>

        <button
          onClick={() => store.setShowHelpModal(true)}
          className="px-2.5 py-1 rounded-md border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 font-semibold text-sky-300 inline-flex items-center gap-1"
          title="Open Step-by-Step House & Floor Plan Guide"
        >
          <HelpCircle className="w-3.5 h-3.5 text-sky-400" /> Help &amp; Guide
        </button>

        <button
          onClick={() => {
            store.requestScreenshot();
            store.setShowAiModal(true);
          }}
          className="px-2.5 py-1 rounded-md bg-gradient-to-r from-sky-500 to-purple-600 text-white font-semibold hover:opacity-95 inline-flex items-center gap-1 shadow-sm"
        >
          <Sparkles className="w-3.5 h-3.5" /> DrawUp AI
        </button>

        <button
          onClick={handleSaveLocal}
          className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-semibold inline-flex items-center gap-1"
        >
          <Save className="w-3.5 h-3.5" /> Save
        </button>

        {onSendToBuildGrid && (
          <button
            onClick={() => {
              const png = viewportApiRef.current?.captureScreenshot() || null;
              onSendToBuildGrid(png, {
                projectName: store.projectName,
                objectCount: store.entities.length,
              });
            }}
            className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold inline-flex items-center gap-1"
            title="Send 3D View Snapshot to Main BuildGrid Studio Canvas"
          >
            <Send className="w-3.5 h-3.5" /> Send to Studio
          </button>
        )}

        {onCloseEmbed && (
          <button
            onClick={onCloseEmbed}
            className="p-1.5 rounded-md border border-slate-200 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200"
            title="Close DrawUp back to BuildGrid Studio"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Hidden Blueprint Image Underlay importer */}
      <input
        ref={blueprintInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              store.setBlueprintUnderlay({
                url: reader.result,
                width: 16,
                depth: 12,
                opacity: 0.65,
                visible: true,
              });
              store.setViewMode("2d");
              store.setStatusMessage(`Loaded blueprint underlay "${file.name}" — Use Wall (W) to trace`);
            }
          };
          reader.readAsDataURL(file);
          e.target.value = "";
        }}
      />

      {/* Hidden JSON importer */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.skp-json"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const text = await file.text();
            const parsed = JSON.parse(text) as DrawUpProjectFile;
            if (Array.isArray(parsed.entities)) {
              store.loadProjectData(parsed);
            }
          } catch {
            store.setStatusMessage("Invalid .skp-json file");
          }
          e.target.value = "";
        }}
      />
    </header>
  );
}
