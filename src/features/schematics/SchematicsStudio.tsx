"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Printer, Trash2, Zap } from "lucide-react";
import type { CanvasEdge, CanvasNode } from "@/data/museumPilot";
import { SIGNAL_TYPES } from "./catalog";
import { DevicesSidebar } from "./components/DevicesSidebar";
import {
  CustomDeviceModal,
  EditDevicePortsModal,
  InfoAndPrefsModal,
  ReportsModal,
  SwapDeviceModal,
  SystemTemplatesModal,
} from "./components/Modals";
import { PatchBayPageView, PrintSheetPageView, RackElevationPageView } from "./components/PageViews";
import { RightInspectorSidebar } from "./components/RightInspectorSidebar";
import { SCHEMATIC_EDGE_TYPES } from "./components/RoutedWireEdge";
import { SCHEMATIC_NODE_TYPES } from "./components/SchematicNodes";
import { TopMenuBar, type ReportKind } from "./components/TopMenuBar";
import {
  downloadJsonFile,
  exportRackPdfFile,
  exportSchematicDxfFile,
  exportSchematicPdfFile,
  exportSchematicPngFile,
  exportSchematicSvgFile,
} from "./exports";
import { useSchematicStore } from "./store/useSchematicStore";
import type { DeviceTemplate, SchematicEdgeData, SchematicNodeData } from "./types";

interface SchematicsStudioProps {
  onSendToMainCanvas?: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
  onClose?: () => void;
}

type ContextMenuState =
  | { kind: "node"; x: number; y: number; nodeId: string; isDevice: boolean }
  | { kind: "edge"; x: number; y: number; edgeId: string }
  | { kind: "pane"; x: number; y: number; flowX: number; flowY: number }
  | null;

function SchematicsCanvasInner({ onSendToMainCanvas, onClose }: SchematicsStudioProps) {
  const { screenToFlowPosition, fitView } = useReactFlow();
  const workerRef = useRef<Worker | null>(null);
  const reqCounter = useRef(0);

  const openProjectInputRef = useRef<HTMLInputElement | null>(null);
  const importDevicesInputRef = useRef<HTMLInputElement | null>(null);
  const importCsvInputRef = useRef<HTMLInputElement | null>(null);

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [customDeviceOpen, setCustomDeviceOpen] = useState(false);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [editPortsNodeId, setEditPortsNodeId] = useState<string | null>(null);
  const [swapNodeId, setSwapNodeId] = useState<string | null>(null);
  const [reportKind, setReportKind] = useState<ReportKind | null>(null);
  const [infoModal, setInfoModal] = useState<"about" | "preferences" | "titleblock" | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);

  const activePageId = useSchematicStore((s) => s.activePageId);
  const pages = useSchematicStore((s) => s.pages);
  const nodesByPage = useSchematicStore((s) => s.nodesByPage);
  const edgesByPage = useSchematicStore((s) => s.edgesByPage);
  const racks = useSchematicStore((s) => s.racks);
  const patchBays = useSchematicStore((s) => s.patchBays);
  const customDevices = useSchematicStore((s) => s.customDevices);
  const showInfo = useSchematicStore((s) => s.showInfo);
  const viewOptions = useSchematicStore((s) => s.viewOptions);
  const preferences = useSchematicStore((s) => s.preferences);
  const signalColors = useSchematicStore((s) => s.signalColors);
  const documentTitle = useSchematicStore((s) => s.documentTitle);
  const statusToast = useSchematicStore((s) => s.statusToast);

  const hydrateFromStorage = useSchematicStore((s) => s.hydrateFromStorage);
  const onNodesChange = useSchematicStore((s) => s.onNodesChange);
  const onEdgesChange = useSchematicStore((s) => s.onEdgesChange);
  const onConnect = useSchematicStore((s) => s.onConnect);
  const onReconnectEdge = useSchematicStore((s) => s.onReconnectEdge);
  const flipEdgeDirection = useSchematicStore((s) => s.flipEdgeDirection);
  const applyBatchRoutes = useSchematicStore((s) => s.applyBatchRoutes);
  const addDeviceFromTemplate = useSchematicStore((s) => s.addDeviceFromTemplate);
  const addRoom = useSchematicStore((s) => s.addRoom);
  const addNote = useSchematicStore((s) => s.addNote);
  const addRackUnitPlacement = useSchematicStore((s) => s.addRackUnitPlacement);
  const bringToFront = useSchematicStore((s) => s.bringToFront);
  const sendToBack = useSchematicStore((s) => s.sendToBack);
  const updateViewOptions = useSchematicStore((s) => s.updateViewOptions);
  const updateEdgeData = useSchematicStore((s) => s.updateEdgeData);
  const undo = useSchematicStore((s) => s.undo);
  const redo = useSchematicStore((s) => s.redo);
  const copySelected = useSchematicStore((s) => s.copySelected);
  const pasteClipboard = useSchematicStore((s) => s.pasteClipboard);
  const duplicateSelected = useSchematicStore((s) => s.duplicateSelected);
  const deleteSelected = useSchematicStore((s) => s.deleteSelected);
  const selectAll = useSchematicStore((s) => s.selectAll);
  const resetAllRoutes = useSchematicStore((s) => s.resetAllRoutes);
  const loadProjectJson = useSchematicStore((s) => s.loadProjectJson);
  const importDeviceArchive = useSchematicStore((s) => s.importDeviceArchive);
  const importCableScheduleCsv = useSchematicStore((s) => s.importCableScheduleCsv);
  const toBuildGridCanvasPayload = useSchematicStore((s) => s.toBuildGridCanvasPayload);
  const setToast = useSchematicStore((s) => s.setToast);

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  const activePage = pages.find((p) => p.id === activePageId) || pages[0];
  const nodes: Node<SchematicNodeData>[] = useMemo(() => nodesByPage[activePage.id] || [], [nodesByPage, activePage.id]);
  const edges: Edge<SchematicEdgeData>[] = useMemo(() => edgesByPage[activePage.id] || [], [edgesByPage, activePage.id]);

  useEffect(() => {
    try {
      const worker = new Worker("/workers/schematic-router.worker.js");
      worker.onmessage = (ev) => {
        const { routes, crossings } = ev.data;
        if (routes) applyBatchRoutes(activePage.id, routes, crossings || {});
      };
      workerRef.current = worker;
      return () => worker.terminate();
    } catch {
      return undefined;
    }
  }, [activePage.id, applyBatchRoutes]);

  const routingSignature = useMemo(() => {
    const nSig = nodes
      .filter((n) => n.data.kind !== "room")
      .map((n) => `${n.id}:${Math.round(n.position.x)},${Math.round(n.position.y)}`)
      .join("|");
    const eSig = edges.map((e) => `${e.id}:${e.source}.${e.sourceHandle}->${e.target}.${e.targetHandle}`).join("|");
    return `${activePage.id}::${viewOptions.autoRouteEdges}::${nSig}::${eSig}`;
  }, [activePage.id, edges, nodes, viewOptions.autoRouteEdges]);

  useEffect(() => {
    if (!viewOptions.autoRouteEdges || activePage.kind !== "schematic" || edges.length === 0 || !workerRef.current) return;

    const timer = setTimeout(() => {
      const obstacles = nodes
        .filter((n) => n.data.kind === "device" || n.data.kind === "note")
        .map((n) => ({
          id: n.id,
          x: n.position.x - 12,
          y: n.position.y - 12,
          w: (n.measured?.width || 270) + 24,
          h: (n.measured?.height || Math.max(110, (n.data.ports?.length || 2) * 24 + 62)) + 24,
        }));

      const edgeReqs = edges
        .map((e) => {
          const src = nodes.find((n) => n.id === e.source);
          const tgt = nodes.find((n) => n.id === e.target);
          if (!src || !tgt) return null;

          const sw = src.measured?.width || 270;
          const tw = tgt.measured?.width || 270;
          const sLeft = (src.data.ports || []).filter((p) => p.direction === "in");
          const sRight = (src.data.ports || []).filter((p) => p.direction !== "in");
          const tLeft = (tgt.data.ports || []).filter((p) => p.direction === "in");
          const tRight = (tgt.data.ports || []).filter((p) => p.direction !== "in");

          const sLeftIdx = sLeft.findIndex((p) => p.id === e.sourceHandle);
          const sRightIdx = sRight.findIndex((p) => p.id === e.sourceHandle);
          const tLeftIdx = tLeft.findIndex((p) => p.id === e.targetHandle);
          const tRightIdx = tRight.findIndex((p) => p.id === e.targetHandle);

          const sOnLeft = sLeftIdx >= 0;
          const tOnLeft = tLeftIdx >= 0 || tRightIdx < 0;
          const sIdx = sOnLeft ? sLeftIdx : Math.max(0, sRightIdx);
          const tIdx = tOnLeft ? Math.max(0, tLeftIdx) : tRightIdx;

          return {
            id: e.id,
            sx: sOnLeft ? src.position.x : src.position.x + sw,
            sy: src.position.y + 62 + sIdx * 24,
            tx: tOnLeft ? tgt.position.x : tgt.position.x + tw,
            ty: tgt.position.y + 62 + tIdx * 24,
            sSide: sOnLeft ? -1 : 1,
            tSide: tOnLeft ? -1 : 1,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);

      const allX = obstacles.flatMap((o) => [o.x, o.x + o.w]);
      const allY = obstacles.flatMap((o) => [o.y, o.y + o.h]);
      const bounds = {
        minX: (allX.length ? Math.min(...allX) : 0) - 200,
        maxX: (allX.length ? Math.max(...allX) : 1400) + 200,
        minY: (allY.length ? Math.min(...allY) : 0) - 200,
        maxY: (allY.length ? Math.max(...allY) : 900) + 200,
      };

      reqCounter.current++;
      workerRef.current?.postMessage({ requestId: reqCounter.current, edges: edgeReqs, obstacles, bounds });
    }, 90);

    return () => clearTimeout(timer);
  }, [routingSignature, activePage.kind, edges, nodes, viewOptions.autoRouteEdges]);

  const handleSaveProject = useCallback(() => {
    downloadJsonFile(`${documentTitle.replace(/[^a-z0-9-_]+/gi, "_") || "schematic"}.json`, {
      documentTitle,
      activePageId,
      pages,
      nodesByPage,
      edgesByPage,
      racks,
      patchBays,
      customDevices,
      showInfo,
      preferences,
      signalColors,
    });
    setToast("Saved schematic JSON");
  }, [activePageId, customDevices, documentTitle, edgesByPage, nodesByPage, pages, patchBays, preferences, racks, setToast, showInfo, signalColors]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        copySelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v") {
        pasteClipboard();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") {
        e.preventDefault();
        selectAll();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveProject();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        updateViewOptions({ debugEdges: !viewOptions.debugEdges });
      } else if (e.key === "F9") {
        e.preventDefault();
        updateViewOptions({ printView: !viewOptions.printView });
      } else if (e.key === "Delete" || e.key === "Backspace") {
        deleteSelected();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [copySelected, deleteSelected, duplicateSelected, handleSaveProject, pasteClipboard, redo, selectAll, undo, updateViewOptions, viewOptions.debugEdges, viewOptions.printView]);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData("application/buildgrid-device");
      if (!raw) return;
      try {
        const tmpl = JSON.parse(raw) as DeviceTemplate;
        const pos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        addDeviceFromTemplate(tmpl, pos);
      } catch {
        // ignore
      }
    },
    [addDeviceFromTemplate, screenToFlowPosition]
  );

  const handleExportFormat = async (fmt: "png" | "svg" | "dxf" | "pdf" | "rack-pdf" | "print-pdf") => {
    const slug = documentTitle.replace(/[^a-z0-9-_]+/gi, "_") || "buildgrid-schematic";
    if (fmt === "svg") exportSchematicSvgFile(`${slug}.svg`, nodes, edges, signalColors, showInfo, viewOptions.darkCanvas);
    else if (fmt === "png") await exportSchematicPngFile(`${slug}.png`, nodes, edges, signalColors, showInfo, viewOptions.darkCanvas);
    else if (fmt === "dxf") exportSchematicDxfFile(`${slug}.dxf`, nodes, edges);
    else if (fmt === "rack-pdf") exportRackPdfFile(`${slug}-racks.pdf`, racks, showInfo);
    else await exportSchematicPdfFile(`${slug}.pdf`, nodes, edges, signalColors, showInfo);
    setToast(`Exported ${fmt.toUpperCase()}`);
  };

  const selectedEdge = edges.find((e) => e.selected);
  const isLightCanvas = viewOptions.printView || !viewOptions.darkCanvas;

  return (
    <div className="w-full h-full flex flex-col bg-[#0b1120] text-slate-100 overflow-hidden relative" onClick={() => setContextMenu(null)}>
      <input ref={openProjectInputRef} type="file" accept=".json" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try { loadProjectJson(JSON.parse(await f.text())); } catch { setToast("Invalid schematic JSON file"); }
        e.target.value = "";
      }} />
      <input ref={importDevicesInputRef} type="file" accept=".json" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try { importDeviceArchive(JSON.parse(await f.text())); } catch { setToast("Invalid device archive JSON"); }
        e.target.value = "";
      }} />
      <input ref={importCsvInputRef} type="file" accept=".csv" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        importCableScheduleCsv(await f.text());
        e.target.value = "";
      }} />

      {!viewOptions.printView && (
        <TopMenuBar
          onOpenProjectFile={() => openProjectInputRef.current?.click()}
          onSaveProjectFile={handleSaveProject}
          onImportDeviceArchive={() => importDevicesInputRef.current?.click()}
          onExportDeviceArchive={() => {
            downloadJsonFile("buildgrid-device-archive.json", customDevices);
            setToast("Exported custom device archive");
          }}
          onImportCableCsv={() => importCsvInputRef.current?.click()}
          onOpenSystemTemplates={() => setTemplatesModalOpen(true)}
          onExportFormat={handleExportFormat}
          onOpenReport={(k) => setReportKind(k)}
          onOpenTitleBlock={() => setInfoModal("titleblock")}
          onOpenAbout={() => setInfoModal("about")}
          onOpenPreferences={() => setInfoModal("preferences")}
          onFitView={() => fitView({ duration: 250 })}
          leftOpen={leftOpen}
          onToggleLeft={() => setLeftOpen((v) => !v)}
          rightOpen={rightOpen}
          onToggleRight={() => setRightOpen((v) => !v)}
          onSendToBuildGrid={
            onSendToMainCanvas
              ? () => {
                  const payload = toBuildGridCanvasPayload();
                  onSendToMainCanvas(payload.nodes, payload.edges);
                  onClose?.();
                }
              : undefined
          }
          onClose={onClose}
        />
      )}

      {viewOptions.printView && (
        <div className="px-4 py-2 bg-slate-900 border-b border-slate-700 flex items-center justify-between text-xs z-30">
          <div className="flex items-center gap-2 font-bold text-amber-300">
            <Printer className="w-4 h-4" /> Inline Print View (F9) — {showInfo.drawingTitle}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => handleExportFormat("pdf")} className="px-3 py-1 rounded-lg bg-sky-600 text-white font-bold">Export PDF</button>
            <button onClick={() => window.print()} className="px-3 py-1 rounded-lg bg-slate-800 text-white font-semibold">Print</button>
            <button onClick={() => updateViewOptions({ printView: false })} className="px-3 py-1 rounded-lg bg-rose-600/30 text-rose-200 font-bold">Exit Print View (F9)</button>
          </div>
        </div>
      )}

      {statusToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-sky-600 text-white text-xs font-bold shadow-xl border border-sky-400/50">
          {statusToast}
        </div>
      )}

      <div className="flex-1 flex min-h-0 overflow-hidden">
        {activePage.kind === "schematic" && !viewOptions.printView && (
          <DevicesSidebar open={leftOpen} onOpenCustomDeviceModal={() => setCustomDeviceOpen(true)} />
        )}

        {activePage.kind === "schematic" ? (
          <div
            className={`flex-1 relative h-full ${isLightCanvas ? "bg-white" : "bg-[#0b1120]"}`}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
          >
            {!viewOptions.printView && (
              <button
                onClick={() => updateViewOptions({ autoRouteEdges: !viewOptions.autoRouteEdges })}
                className={`absolute top-3 right-3 z-10 px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shadow-lg transition-colors ${
                  viewOptions.autoRouteEdges ? "bg-sky-600/25 border-sky-500/60 text-sky-300" : "bg-slate-900/90 border-slate-700 text-slate-400"
                }`}
              >
                <Zap className="w-3.5 h-3.5" /> Auto-Route {viewOptions.autoRouteEdges ? "ON" : "OFF"}
              </button>
            )}

            {selectedEdge && !viewOptions.printView && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3 py-2 rounded-2xl bg-slate-900/95 border border-sky-500/50 shadow-2xl flex items-center gap-2 text-xs flex-wrap max-w-[92%]">
                <span className="font-bold text-sky-300">Wire:</span>
                <input value={selectedEdge.data?.cableId || ""} onChange={(e) => updateEdgeData(selectedEdge.id, { cableId: e.target.value })} className="w-20 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white" />
                <select value={selectedEdge.data?.signalId || "eth-1g"} onChange={(e) => updateEdgeData(selectedEdge.id, { signalId: e.target.value })} className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white">
                  {SIGNAL_TYPES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <input value={selectedEdge.data?.label || ""} onChange={(e) => updateEdgeData(selectedEdge.id, { label: e.target.value })} className="w-28 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white" placeholder="Label" />
                <input value={selectedEdge.data?.adapterNote || ""} onChange={(e) => updateEdgeData(selectedEdge.id, { adapterNote: e.target.value || undefined })} className="w-28 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-amber-300" placeholder="Adapter..." />
                <input type="number" value={selectedEdge.data?.lengthFt || 0} onChange={(e) => updateEdgeData(selectedEdge.id, { lengthFt: Number(e.target.value) })} className="w-14 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white" />
                <span className="text-slate-400">{preferences.lengthUnit}</span>
                <button onClick={deleteSelected} className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/35" title="Delete wire">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={SCHEMATIC_NODE_TYPES}
              edgeTypes={SCHEMATIC_EDGE_TYPES}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onReconnect={onReconnectEdge}
              connectionMode={ConnectionMode.Loose}
              snapToGrid={preferences.snapToGrid}
              snapGrid={[preferences.gridSize, preferences.gridSize]}
              fitView
              onNodeContextMenu={(e, node) => {
                e.preventDefault();
                setContextMenu({ kind: "node", x: e.clientX, y: e.clientY, nodeId: node.id, isDevice: node.data.kind === "device" });
              }}
              onEdgeContextMenu={(e, edge) => {
                e.preventDefault();
                setContextMenu({ kind: "edge", x: e.clientX, y: e.clientY, edgeId: edge.id });
              }}
              onPaneContextMenu={(e) => {
                e.preventDefault();
                const fp = screenToFlowPosition({ x: e.clientX, y: e.clientY });
                setContextMenu({ kind: "pane", x: e.clientX, y: e.clientY, flowX: fp.x, flowY: fp.y });
              }}
              className={isLightCanvas ? "" : "dark"}
              defaultEdgeOptions={{ type: "routedWire" }}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Lines}
                gap={preferences.gridSize}
                size={1}
                color={isLightCanvas ? "#e2e8f0" : "#1e293b"}
              />
              {!viewOptions.printView && <Controls className="!bg-slate-900 !border-slate-700 !text-slate-200" />}
              {viewOptions.showMinimap && !viewOptions.printView && (
                <MiniMap
                  className="!bg-slate-900 !border !border-slate-700 !rounded-xl"
                  maskColor="rgba(11, 17, 32, 0.72)"
                  nodeColor={(n) => (n.data?.accentColor as string) || "#38bdf8"}
                />
              )}
            </ReactFlow>
          </div>
        ) : activePage.kind === "rack" ? (
          <RackElevationPageView page={activePage} />
        ) : activePage.kind === "patchbay" ? (
          <PatchBayPageView page={activePage} />
        ) : (
          <PrintSheetPageView page={activePage} />
        )}

        {!viewOptions.printView && (
          <RightInspectorSidebar
            open={rightOpen}
            onOpenTitleBlockModal={() => setInfoModal("titleblock")}
            onEditPortsNode={(nid) => setEditPortsNodeId(nid)}
            onSwapNode={(nid) => setSwapNodeId(nid)}
          />
        )}
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          className="fixed z-50 w-52 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-1.5 text-xs text-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.kind === "node" && (
            <>
              {contextMenu.isDevice && (
                <>
                  <button onClick={() => { setEditPortsNodeId(contextMenu.nodeId); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-600/25 text-left font-semibold text-sky-300">Edit Device Ports...</button>
                  <button onClick={() => { setSwapNodeId(contextMenu.nodeId); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-purple-600/25 text-left font-semibold text-purple-300">Swap Device Model...</button>
                  {racks[0] && (
                    <button onClick={() => { addRackUnitPlacement(racks[0].id, contextMenu.nodeId); setToast(`Added to ${racks[0].name}`); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Mount in {racks[0].name}</button>
                  )}
                  <div className="my-1 border-t border-slate-800" />
                </>
              )}
              <button onClick={() => { duplicateSelected(); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Duplicate (Ctrl+D)</button>
              <button onClick={() => { bringToFront(contextMenu.nodeId); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Bring to Front</button>
              <button onClick={() => { sendToBack(contextMenu.nodeId); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Send to Back</button>
              <div className="my-1 border-t border-slate-800" />
              <button onClick={() => { deleteSelected(); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-600/25 text-rose-300 text-left font-semibold">Delete Selected</button>
            </>
          )}
          {contextMenu.kind === "edge" && (
            <>
              <button onClick={() => { flipEdgeDirection(contextMenu.edgeId); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-600/25 text-left font-semibold text-sky-300">Flip Wire Direction</button>
              <button onClick={() => { resetAllRoutes(); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Reroute Wires</button>
              <div className="my-1 border-t border-slate-800" />
              <button onClick={() => { deleteSelected(); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-600/25 text-rose-300 text-left font-semibold">Delete Wire</button>
            </>
          )}
          {contextMenu.kind === "pane" && (
            <>
              <button onClick={() => { addRoom({ x: contextMenu.flowX, y: contextMenu.flowY }); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Add Room Here</button>
              <button onClick={() => { addNote({ x: contextMenu.flowX, y: contextMenu.flowY }); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Add Note Here</button>
              <button onClick={() => { setCustomDeviceOpen(true); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-600/25 text-sky-300 text-left font-semibold">Create New Device...</button>
              <div className="my-1 border-t border-slate-800" />
              <button onClick={() => { pasteClipboard(); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Paste (Ctrl+V)</button>
              <button onClick={() => { selectAll(); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Select All (Ctrl+A)</button>
              <button onClick={() => { fitView({ duration: 250 }); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left">Fit View</button>
            </>
          )}
        </div>
      )}

      <CustomDeviceModal open={customDeviceOpen} onClose={() => setCustomDeviceOpen(false)} />
      <EditDevicePortsModal nodeId={editPortsNodeId} onClose={() => setEditPortsNodeId(null)} />
      <SwapDeviceModal nodeId={swapNodeId} onClose={() => setSwapNodeId(null)} />
      <SystemTemplatesModal open={templatesModalOpen} onClose={() => setTemplatesModalOpen(false)} />
      <ReportsModal report={reportKind} onClose={() => setReportKind(null)} />
      <InfoAndPrefsModal mode={infoModal} onClose={() => setInfoModal(null)} />
    </div>
  );
}

export function SchematicsStudio(props: SchematicsStudioProps) {
  return (
    <ReactFlowProvider>
      <SchematicsCanvasInner {...props} />
    </ReactFlowProvider>
  );
}
