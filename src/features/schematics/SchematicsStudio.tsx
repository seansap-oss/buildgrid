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
import { Trash2, Zap } from "lucide-react";
import type { CanvasEdge, CanvasNode } from "@/data/museumPilot";
import { SIGNAL_TYPES } from "./catalog";
import { DevicesSidebar } from "./components/DevicesSidebar";
import { CustomDeviceModal, InfoAndPrefsModal, ReportsModal } from "./components/Modals";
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
  const [reportKind, setReportKind] = useState<ReportKind | null>(null);
  const [infoModal, setInfoModal] = useState<"about" | "preferences" | "titleblock" | null>(null);

  const activePageId = useSchematicStore((s) => s.activePageId);
  const pages = useSchematicStore((s) => s.pages);
  const nodesByPage = useSchematicStore((s) => s.nodesByPage);
  const edgesByPage = useSchematicStore((s) => s.edgesByPage);
  const racks = useSchematicStore((s) => s.racks);
  const patchBays = useSchematicStore((s) => s.patchBays);
  const customDevices = useSchematicStore((s) => s.customDevices);
  const showInfo = useSchematicStore((s) => s.showInfo);
  const viewOptions = useSchematicStore((s) => s.viewOptions);
  const signalColors = useSchematicStore((s) => s.signalColors);
  const documentTitle = useSchematicStore((s) => s.documentTitle);
  const statusToast = useSchematicStore((s) => s.statusToast);

  const hydrateFromStorage = useSchematicStore((s) => s.hydrateFromStorage);
  const onNodesChange = useSchematicStore((s) => s.onNodesChange);
  const onEdgesChange = useSchematicStore((s) => s.onEdgesChange);
  const onConnect = useSchematicStore((s) => s.onConnect);
  const applyBatchRoutes = useSchematicStore((s) => s.applyBatchRoutes);
  const addDeviceFromTemplate = useSchematicStore((s) => s.addDeviceFromTemplate);
  const updateViewOptions = useSchematicStore((s) => s.updateViewOptions);
  const updateEdgeData = useSchematicStore((s) => s.updateEdgeData);
  const undo = useSchematicStore((s) => s.undo);
  const redo = useSchematicStore((s) => s.redo);
  const copySelected = useSchematicStore((s) => s.copySelected);
  const pasteClipboard = useSchematicStore((s) => s.pasteClipboard);
  const deleteSelected = useSchematicStore((s) => s.deleteSelected);
  const selectAll = useSchematicStore((s) => s.selectAll);
  const loadProjectJson = useSchematicStore((s) => s.loadProjectJson);
  const importDeviceArchive = useSchematicStore((s) => s.importDeviceArchive);
  const importCableScheduleCsv = useSchematicStore((s) => s.importCableScheduleCsv);
  const toBuildGridCanvasPayload = useSchematicStore((s) => s.toBuildGridCanvasPayload);
  const setToast = useSchematicStore((s) => s.setToast);

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  const activePage = pages.find((p) => p.id === activePageId) || pages[0];
  const nodes: Node<SchematicNodeData>[] = useMemo(
    () => nodesByPage[activePage.id] || [],
    [nodesByPage, activePage.id]
  );
  const edges: Edge<SchematicEdgeData>[] = useMemo(
    () => edgesByPage[activePage.id] || [],
    [edgesByPage, activePage.id]
  );

  // Initialize A* Web Worker
  useEffect(() => {
    try {
      const worker = new Worker("/workers/schematic-router.worker.js");
      worker.onmessage = (ev) => {
        const { routes, crossings } = ev.data;
        if (routes) {
          applyBatchRoutes(activePage.id, routes, crossings || {});
        }
      };
      workerRef.current = worker;
      return () => worker.terminate();
    } catch {
      return undefined;
    }
  }, [activePage.id, applyBatchRoutes]);

  // Recompute orthogonal A* routes when device positions or edges change
  const routingSignature = useMemo(() => {
    const nSig = nodes
      .filter((n) => n.data.kind !== "room")
      .map((n) => `${n.id}:${Math.round(n.position.x)},${Math.round(n.position.y)}`)
      .join("|");
    const eSig = edges.map((e) => `${e.id}:${e.source}.${e.sourceHandle}->${e.target}.${e.targetHandle}`).join("|");
    return `${activePage.id}::${viewOptions.autoRouteEdges}::${nSig}::${eSig}`;
  }, [activePage.id, edges, nodes, viewOptions.autoRouteEdges]);

  useEffect(() => {
    if (!viewOptions.autoRouteEdges || activePage.kind !== "schematic" || edges.length === 0 || !workerRef.current) {
      return;
    }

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

          const sx = sOnLeft ? src.position.x : src.position.x + sw;
          const sy = src.position.y + 62 + sIdx * 24;
          const tx = tOnLeft ? tgt.position.x : tgt.position.x + tw;
          const ty = tgt.position.y + 62 + tIdx * 24;

          return {
            id: e.id,
            sx,
            sy,
            tx,
            ty,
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
      workerRef.current?.postMessage({
        requestId: reqCounter.current,
        edges: edgeReqs,
        obstacles,
        bounds,
      });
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
      signalColors,
    });
    setToast("Saved schematic JSON");
  }, [activePageId, customDevices, documentTitle, edgesByPage, nodesByPage, pages, patchBays, racks, setToast, showInfo, signalColors]);

  // Keyboard shortcuts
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
  }, [copySelected, deleteSelected, handleSaveProject, pasteClipboard, redo, selectAll, undo, updateViewOptions, viewOptions.debugEdges, viewOptions.printView]);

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
        // ignore invalid drag payload
      }
    },
    [addDeviceFromTemplate, screenToFlowPosition]
  );

  const handleExportFormat = async (fmt: "png" | "svg" | "dxf" | "pdf" | "rack-pdf" | "print-pdf") => {
    const slug = documentTitle.replace(/[^a-z0-9-_]+/gi, "_") || "buildgrid-schematic";
    if (fmt === "svg") {
      exportSchematicSvgFile(`${slug}.svg`, nodes, edges, signalColors, showInfo, viewOptions.darkCanvas);
    } else if (fmt === "png") {
      await exportSchematicPngFile(`${slug}.png`, nodes, edges, signalColors, showInfo, viewOptions.darkCanvas);
    } else if (fmt === "dxf") {
      exportSchematicDxfFile(`${slug}.dxf`, nodes, edges);
    } else if (fmt === "rack-pdf") {
      exportRackPdfFile(`${slug}-racks.pdf`, racks, showInfo);
    } else {
      await exportSchematicPdfFile(`${slug}.pdf`, nodes, edges, signalColors, showInfo);
    }
    setToast(`Exported ${fmt.toUpperCase()}`);
  };

  const selectedEdge = edges.find((e) => e.selected);

  return (
    <div className="w-full h-full flex flex-col bg-[#0b1120] text-slate-100 overflow-hidden relative">
      {/* Hidden File Inputs */}
      <input
        ref={openProjectInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const text = await f.text();
          try {
            loadProjectJson(JSON.parse(text));
          } catch {
            setToast("Invalid schematic JSON file");
          }
          e.target.value = "";
        }}
      />
      <input
        ref={importDevicesInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            importDeviceArchive(JSON.parse(await f.text()));
          } catch {
            setToast("Invalid device archive JSON");
          }
          e.target.value = "";
        }}
      />
      <input
        ref={importCsvInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          importCableScheduleCsv(await f.text());
          e.target.value = "";
        }}
      />

      <TopMenuBar
        onOpenProjectFile={() => openProjectInputRef.current?.click()}
        onSaveProjectFile={handleSaveProject}
        onImportDeviceArchive={() => importDevicesInputRef.current?.click()}
        onExportDeviceArchive={() => {
          downloadJsonFile("buildgrid-device-archive.json", customDevices);
          setToast("Exported custom device archive");
        }}
        onImportCableCsv={() => importCsvInputRef.current?.click()}
        onExportFormat={handleExportFormat}
        onOpenReport={(k) => setReportKind(k)}
        onOpenTitleBlock={() => setInfoModal("titleblock")}
        onOpenAbout={() => setInfoModal("about")}
        onOpenPreferences={() => setInfoModal("preferences")}
        leftOpen={leftOpen}
        onToggleLeft={() => setLeftOpen((v) => !v)}
        rightOpen={rightOpen}
        onToggleRight={() => setRightOpen((v) => !v)}
        onResetLayout={() => {
          setLeftOpen(true);
          setRightOpen(true);
          updateViewOptions({ showMinimap: true });
          fitView({ duration: 250 });
          setToast("Layout reset (0 objects deleted)");
        }}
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

      {/* Toast */}
      {statusToast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-sky-600 text-white text-xs font-bold shadow-xl border border-sky-400/50">
          {statusToast}
        </div>
      )}

      {/* Main 3-Pane Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {activePage.kind === "schematic" && (
          <DevicesSidebar open={leftOpen} onOpenCustomDeviceModal={() => setCustomDeviceOpen(true)} />
        )}

        {activePage.kind === "schematic" ? (
          <div
            className={`flex-1 relative h-full ${viewOptions.darkCanvas ? "bg-[#323946]" : "bg-slate-100"}`}
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
          >
            {/* Floating Auto-Route Toggle */}
            <button
              onClick={() => updateViewOptions({ autoRouteEdges: !viewOptions.autoRouteEdges })}
              className={`absolute top-3 right-3 z-10 px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shadow-lg transition-colors ${
                viewOptions.autoRouteEdges
                  ? "bg-sky-600/25 border-sky-500/60 text-sky-300"
                  : "bg-slate-900/90 border-slate-700 text-slate-400"
              }`}
            >
              <Zap className="w-3.5 h-3.5" /> Auto-Route {viewOptions.autoRouteEdges ? "ON" : "OFF"}
            </button>

            {/* Selected Wire Quick-Inspector Pill */}
            {selectedEdge && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3 py-2 rounded-2xl bg-slate-900/95 border border-sky-500/50 shadow-2xl flex items-center gap-2 text-xs">
                <span className="font-bold text-sky-300">Wire:</span>
                <input
                  value={selectedEdge.data?.cableId || ""}
                  onChange={(e) => updateEdgeData(selectedEdge.id, { cableId: e.target.value })}
                  className="w-20 px-2 py-1 rounded bg-slate-950 border border-slate-700 font-mono text-white"
                  placeholder="ID"
                />
                <select
                  value={selectedEdge.data?.signalId || "eth-1g"}
                  onChange={(e) => updateEdgeData(selectedEdge.id, { signalId: e.target.value })}
                  className="px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                >
                  {SIGNAL_TYPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <input
                  value={selectedEdge.data?.label || ""}
                  onChange={(e) => updateEdgeData(selectedEdge.id, { label: e.target.value })}
                  className="w-32 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                  placeholder="Custom label"
                />
                <input
                  type="number"
                  value={selectedEdge.data?.lengthFt || 0}
                  onChange={(e) => updateEdgeData(selectedEdge.id, { lengthFt: Number(e.target.value) })}
                  className="w-16 px-2 py-1 rounded bg-slate-950 border border-slate-700 text-white"
                />
                <span className="text-slate-400">ft</span>
                <button
                  onClick={deleteSelected}
                  className="p-1.5 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/35"
                  title="Delete wire"
                >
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
              connectionMode={ConnectionMode.Loose}
              nodesDraggable
              nodesConnectable
              elementsSelectable
              snapToGrid
              snapGrid={[20, 20]}
              fitView
              className={viewOptions.darkCanvas ? "dark" : ""}
              defaultEdgeOptions={{ type: "routedWire" }}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={22}
                size={1.4}
                color={viewOptions.darkCanvas ? "#64748b" : "#cbd5e1"}
              />
              <Controls className="!bg-[#181f2c] !border-slate-600 !text-slate-200" />
              {viewOptions.showMinimap && (
                <MiniMap
                  className="!bg-[#94a3b8]/60 !border !border-slate-300/70 !rounded"
                  maskColor="rgba(24, 31, 44, 0.55)"
                  nodeColor={(n) => (n.data?.accentColor as string) || "#181f2c"}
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

        <RightInspectorSidebar open={rightOpen} onOpenTitleBlockModal={() => setInfoModal("titleblock")} />
      </div>

      {/* Modals */}
      <CustomDeviceModal open={customDeviceOpen} onClose={() => setCustomDeviceOpen(false)} />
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
