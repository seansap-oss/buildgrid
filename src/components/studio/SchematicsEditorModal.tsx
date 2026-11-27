"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlignHorizontalJustifyCenter,
  ArrowRightLeft,
  Box,
  Cable,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardPaste,
  Combine,
  Copy,
  Cpu,
  Download,
  Eye,
  EyeOff,
  FileText,
  Grid,
  HelpCircle,
  Lock,
  Maximize2,
  Minimize2,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  RotateCw,
  Scissors,
  Search,
  Server,
  Sliders,
  Sparkles,
  StickyNote,
  Sun,
  Moon,
  Trash2,
  Undo2,
  Unlock,
  Upload,
  Waypoints,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  createSmallMeetingRoomTemplate,
  readSchematicClipboard,
  saveToSchematicClipboard,
} from "@/data/avDeviceLibrary";
import type { CanvasEdge, CanvasNode, NodePort } from "@/data/museumPilot";
import type {
  ExtendedDeviceTemplate,
  RackUnitPreset,
  SchematicEdge,
  SchematicNode,
  SchematicRoom,
  SchematicSheet,
  VirtualPatchPanel,
} from "@/features/schematics/types";
import {
  checkPortCompat,
  EASY_CATEGORIES,
  EXTENDED_DEVICE_LIBRARY,
  INLINE_ADAPTER_PRESETS,
  SIGNAL_STANDARDS,
} from "@/features/schematics/signalsAndLibrary";
import {
  buildRoundedSvgPathWithJumps,
  computeOrthogonalRoute,
  extractSegments,
  type OrthSegment,
  type Point2D,
} from "@/features/schematics/autoRouter";
import { RackBuilderView } from "@/features/schematics/components/RackBuilderView";
import { PatchBayView } from "@/features/schematics/components/PatchBayView";
import {
  exportBomCsv,
  exportDetailedCableCsv,
  exportSchematicDxf,
  exportSchematicSvg,
  PrintSheetComposer,
  ReportsModal,
} from "@/features/schematics/components/ReportsAndPrintModal";
import {
  CustomDeviceBuilderModal,
  ExpansionSlotsModal,
  SwapDeviceModal,
} from "@/features/schematics/components/DeviceModals";

interface SchematicsEditorModalProps {
  open: boolean;
  onClose: () => void;
  onSendToMainCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
}

type ContextMenuState =
  | { kind: "wire"; x: number; y: number; edgeId: string; canvasPt: Point2D }
  | { kind: "node"; x: number; y: number; nodeId: string }
  | { kind: "room"; x: number; y: number; roomId: string }
  | null;

export function SchematicsEditorModal({
  open,
  onClose,
  onSendToMainCanvas,
}: SchematicsEditorModalProps) {
  const initialTemplate = useMemo(() => createSmallMeetingRoomTemplate(), []);

  // Build richer initial rooms + nodes with full metadata matching EasySchematic look
  const initialNodes: SchematicNode[] = useMemo(
    () =>
      initialTemplate.nodes.map((n, idx) => ({
        ...n,
        color: "#141a24",
        borderColor: n.borderColor || "#334155",
        powerWatts: idx % 2 === 0 ? 45 : 22,
        depthMm: 220,
        weightKg: 3.1,
        unitCostUSD: Math.max(250, Math.round((n.clientPriceINR || 45000) / 84)),
        hostname: `av-dev-${idx + 1}`,
        ipAddress: `10.20.10.${15 + idx}`,
        vlan: "VLAN 10 (AV)",
        rackId: n.locationTag?.includes("RACK") ? "rack-main" : undefined,
        rackU: n.locationTag?.includes("RACK") ? (idx % 6) * 2 + 2 : undefined,
        rackSide: "full",
      })),
    [initialTemplate.nodes]
  );

  const [sheets, setSheets] = useState<SchematicSheet[]>([
    {
      id: "sheet-1",
      name: "Schematic 1 (Small Meeting Room)",
      sheetKind: "schematic",
      nodes: initialNodes,
      edges: initialTemplate.edges.map((e, i) => ({
        ...e,
        cableId: e.cableId || `CBL-${100 + i}`,
        cableModel: "Belden 1855A / Cat6A Shielded",
      })),
      rooms: initialTemplate.rooms,
      notes: [
        {
          id: "sn-welcome",
          text: "Welcome to Schematics Editor!\n• Click any port pin to wire (Green = Match, Yellow = Adapter, Red = Hazard)\n• Click any wire to add Waypoint Handles, Insert Inline Adapters, Stub, or Route via Patch Bay\n• Select any Device, Room, Note, Inline Adapter, Handle, or Wire and press Delete/Backspace.",
          x: 85,
          y: 205,
          width: 210,
        },
      ],
    },
    {
      id: "sheet-rack",
      name: "Rack Builder",
      sheetKind: "rack",
      nodes: [],
      edges: [],
      rooms: [],
      notes: [],
      rackViewPresetId: "rack-main",
    },
    {
      id: "sheet-patch",
      name: "Patch Bay",
      sheetKind: "patchbay",
      nodes: [],
      edges: [],
      rooms: [],
      notes: [],
    },
    {
      id: "sheet-print",
      name: "Print Sheets (A3)",
      sheetKind: "print",
      nodes: [],
      edges: [],
      rooms: [],
      notes: [],
    },
  ]);

  const [activeSheetId, setActiveSheetId] = useState("sheet-1");
  const [userTemplates, setUserTemplates] = useState<ExtendedDeviceTemplate[]>([]);

  // Shared Racks & Virtual Patch Panels (Single source of truth)
  const [racks, setRacks] = useState<RackUnitPreset[]>([
    {
      id: "rack-main",
      name: "MAIN AV RACK",
      preset: "4-post",
      uHeight: 24,
      depthMm: 800,
      roomName: "MAIN AV RACK (19\")",
      accessories: [
        { id: "acc-1", name: "1U Brush Cable Manager", kind: "cable-mgr", startU: 1, uHeight: 1 },
      ],
    },
  ]);
  const [activeRackId, setActiveRackId] = useState("rack-main");

  const [patchPanels, setPatchPanels] = useState<VirtualPatchPanel[]>([
    { id: "pp-1", name: "PATCH PANEL A (RACK 1)", roomName: "MAIN AV RACK", portCount: 24 },
  ]);

  // Modular Dock / Photoshop-Style Panel Visibility
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightDrawer, setRightDrawer] = useState<"inspector" | "cables" | "rack" | "patch" | "bom" | null>(null);
  const [showMinimap, setShowMinimap] = useState(true);
  const [lightCanvas, setLightCanvas] = useState(false);

  // Left Devices Sidebar
  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<"categories" | "brands" | "signals">("categories");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    DISPLAY: true,
    PROCESSING: false,
    SOURCES: false,
  });

  // Canvas & Auto-Route Controls
  const [zoom, setZoom] = useState(0.9);
  const [pan, setPan] = useState({ x: 32, y: 18 });
  const [gridSnap, setGridSnap] = useState(true);
  const [autoRoute, setAutoRoute] = useState(true);
  const [hideMinorAdapters, setHideMinorAdapters] = useState(false);

  // Universal Selection States
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([]);
  const [selectedEdgeIds, setSelectedEdgeIds] = useState<string[]>([]);
  const [selectedWaypoint, setSelectedWaypoint] = useState<{ edgeId: string; index: number } | null>(null);

  // Wiring & Magnetic Inference State
  const [pendingPort, setPendingPort] = useState<{
    nodeId: string;
    port: NodePort;
    x: number;
    y: number;
    side: "left" | "right";
  } | null>(null);
  const [hoveredPin, setHoveredPin] = useState<{
    nodeId: string;
    port: NodePort;
    x: number;
    y: number;
    compat: { level: "ok" | "adapter" | "error"; note: string };
  } | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [marqueeBox, setMarqueeBox] = useState<{ left: number; top: number; width: number; height: number } | null>(null);

  // Menus & Modals (Single Active Context Menu Rule!)
  const [topMenu, setTopMenu] = useState<"file" | "edit" | "insert" | "view" | "window" | "export" | "reports" | "help" | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState>(null);
  const [showInlineSubmenu, setShowInlineSubmenu] = useState(false);
  const [inlineSearch, setInlineSearch] = useState("");
  const [showPatchSubmenu, setShowPatchSubmenu] = useState(false);
  const [showBuilderModal, setShowBuilderModal] = useState(false);
  const [showReportsModal, setShowReportsModal] = useState(false);
  const [swapTargetNodeId, setSwapTargetNodeId] = useState<string | null>(null);
  const [slotsTargetNodeId, setSlotsTargetNodeId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Undo / Redo Stack
  const [undoStack, setUndoStack] = useState<SchematicSheet[][]>([]);
  const [redoStack, setRedoStack] = useState<SchematicSheet[][]>([]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);

  const dragRef = useRef<{
    kind: "nodes" | "room" | "note" | "pan" | "waypoint" | "marquee" | "room-resize";
    id?: string;
    edgeId?: string;
    wpIndex?: number;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
    nodeOrigins?: Map<string, Point2D>;
    noteOrigins?: Map<string, Point2D>;
    edgeWaypointOrigins?: Map<string, Point2D[]>;
    origRoomW?: number;
    origRoomH?: number;
    moved?: boolean;
    preDragSnapshot?: SchematicSheet[];
  } | null>(null);

  // Active schematic data source (single source of truth for Rack/Patch/Reports)
  const schematicSheets = useMemo(() => sheets.filter((s) => s.sheetKind === "schematic"), [sheets]);
  const primarySchematic = schematicSheets[0] || sheets[0];
  const activeSheet = sheets.find((s) => s.id === activeSheetId) || sheets[0];
  const isCanvasSheet = activeSheet.sheetKind === "schematic";

  const fullCatalog = useMemo(() => [...EXTENDED_DEVICE_LIBRARY, ...userTemplates], [userTemplates]);

  const allProjectNodes = useMemo(() => schematicSheets.flatMap((s) => s.nodes), [schematicSheets]);
  const allProjectEdges = useMemo(() => schematicSheets.flatMap((s) => s.edges), [schematicSheets]);
  const allProjectRooms = useMemo(() => schematicSheets.flatMap((s) => s.rooms), [schematicSheets]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }, []);

  const pushUndoSnapshot = useCallback(
    (snapshotToPush?: SchematicSheet[]) => {
      const snap = snapshotToPush || JSON.parse(JSON.stringify(sheets));
      setUndoStack((prev) => [...prev.slice(-29), snap]);
      setRedoStack([]);
    },
    [sheets]
  );

  const updateActiveSheet = useCallback(
    (updater: (s: SchematicSheet) => SchematicSheet, pushUndo = false) => {
      if (pushUndo) {
        pushUndoSnapshot();
      }
      setSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? updater(s) : s)));
    },
    [activeSheet.id, pushUndoSnapshot]
  );

  const updateEdgeAcrossProject = useCallback((edgeId: string, patch: Partial<SchematicEdge>) => {
    setSheets((prev) =>
      prev.map((sh) => ({
        ...sh,
        edges: sh.edges.map((e) => (e.id === edgeId ? { ...e, ...patch } : e)),
      }))
    );
  }, []);

  const assignNodeToRack = useCallback(
    (nodeId: string, rackId: string | undefined, startU?: number, rackSide: "full" | "left" | "right" = "full") => {
      pushUndoSnapshot();
      setSheets((prev) =>
        prev.map((sh) => ({
          ...sh,
          nodes: sh.nodes.map((n) => (n.id === nodeId ? { ...n, rackId, rackU: startU, rackSide } : n)),
        }))
      );
      notify(rackId ? `Assigned device to Rack U${startU}` : "Removed device from Rack");
    },
    [pushUndoSnapshot, notify]
  );

  const handleUndo = useCallback(() => {
    if (!undoStack.length) return;
    const prevAll = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(sheets))]);
    setUndoStack((u) => u.slice(0, -1));
    setSheets(prevAll);
    setContextMenu(null);
    notify("Undo complete");
  }, [undoStack, sheets, notify]);

  const handleRedo = useCallback(() => {
    if (!redoStack.length) return;
    const nextAll = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, JSON.parse(JSON.stringify(sheets))]);
    setRedoStack((r) => r.slice(0, -1));
    setSheets(nextAll);
    setContextMenu(null);
    notify("Redo complete");
  }, [redoStack, sheets, notify]);

  const deleteAllSelected = useCallback(() => {
    if (selectedWaypoint) {
      updateActiveSheet(
        (s) => ({
          ...s,
          edges: s.edges.map((e) =>
            e.id === selectedWaypoint.edgeId
              ? { ...e, waypoints: (e.waypoints || []).filter((_, i) => i !== selectedWaypoint.index) }
              : e
          ),
        }),
        true
      );
      setSelectedWaypoint(null);
      notify("Deleted routing waypoint handle");
      return;
    }

    const totalSel =
      selectedNodeIds.length + selectedRoomIds.length + selectedNoteIds.length + selectedEdgeIds.length;
    if (totalSel === 0) return;

    const lockedCount =
      activeSheet.nodes.filter((n) => selectedNodeIds.includes(n.id) && n.locked).length +
      activeSheet.rooms.filter((r) => selectedRoomIds.includes(r.id) && r.locked).length +
      activeSheet.notes.filter((nt) => selectedNoteIds.includes(nt.id) && nt.locked).length;

    const delNodes = new Set(
      activeSheet.nodes.filter((n) => selectedNodeIds.includes(n.id) && !n.locked).map((n) => n.id)
    );
    const delRooms = new Set(
      activeSheet.rooms.filter((r) => selectedRoomIds.includes(r.id) && !r.locked).map((r) => r.id)
    );
    const delNotes = new Set(
      activeSheet.notes.filter((nt) => selectedNoteIds.includes(nt.id) && !nt.locked).map((nt) => nt.id)
    );
    const delEdges = new Set(selectedEdgeIds);

    if (delNodes.size + delRooms.size + delNotes.size + delEdges.size === 0 && lockedCount > 0) {
      notify("Selection is Locked — unlock items first before deleting");
      return;
    }

    updateActiveSheet(
      (s) => ({
        ...s,
        nodes: s.nodes.filter((n) => !delNodes.has(n.id)),
        rooms: s.rooms.filter((r) => !delRooms.has(r.id)),
        notes: s.notes.filter((nt) => !delNotes.has(nt.id)),
        edges: s.edges.filter((e) => !delEdges.has(e.id) && !delNodes.has(e.from) && !delNodes.has(e.to)),
      }),
      true
    );

    setSelectedNodeIds([]);
    setSelectedRoomIds([]);
    setSelectedNoteIds([]);
    setSelectedEdgeIds([]);
    setContextMenu(null);
    notify(lockedCount > 0 ? `Deleted unlocked items (${lockedCount} locked kept)` : "Deleted selection");
  }, [
    selectedWaypoint,
    selectedNodeIds,
    selectedRoomIds,
    selectedNoteIds,
    selectedEdgeIds,
    activeSheet,
    updateActiveSheet,
    notify,
  ]);

  // Unified Global Keyboard Handler (Delete / Backspace + Undo/Redo + Escape)
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }

      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && k === "z") {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (k === "y" || (e.shiftKey && k === "z"))) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === "Escape") {
        setContextMenu(null);
        setShowInlineSubmenu(false);
        setShowPatchSubmenu(false);
        setPendingPort(null);
        setTopMenu(null);
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteAllSelected();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, handleUndo, handleRedo, deleteAllSelected]);

  if (!open) return null;

  // Helpers
  function resetLayoutNonDestructive() {
    // Strictly UI panels + viewport reset — zero data touched!
    setLeftOpen(true);
    setRightDrawer(null);
    setShowMinimap(true);
    setZoom(0.9);
    setPan({ x: 32, y: 18 });
    setContextMenu(null);
    setTopMenu(null);
    notify("Workspace layout reset to default (0 objects removed)");
  }

  function getPinCoords(node: SchematicNode, port: NodePort): { x: number; y: number; side: "left" | "right" } {
    const ports = node.ports || [];
    const leftPorts = ports.filter((p) => p.side === "left" || p.side === "top");
    const rightPorts = ports.filter((p) => p.side === "right" || p.side === "bottom");
    const isLeft = port.side === "left" || port.side === "top";
    const list = isLeft ? leftPorts : rightPorts;
    const idx = Math.max(0, list.findIndex((p) => p.id === port.id));
    const y = node.y + 34 + idx * 17;
    const x = isLeft ? node.x : node.x + node.width;
    return { x, y, side: isLeft ? "left" : "right" };
  }

  function dropTemplateDevice(dev: ExtendedDeviceTemplate) {
    const id = `sc-n-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 4)}`;
    const leftCount = dev.ports.filter((p) => p.side === "left" || p.side === "top").length;
    const rightCount = dev.ports.filter((p) => p.side === "right" || p.side === "bottom").length;
    const rows = Math.max(1, leftCount, rightCount);
    const height = Math.max(70, 38 + rows * 17);

    const newNode: SchematicNode = {
      id,
      label: `${dev.brand} ${dev.model}`,
      manufacturer: dev.brand,
      modelName: dev.model,
      subtitle: `${dev.locationTag} • ${dev.category}`,
      locationTag: dev.locationTag,
      rackUnits: dev.rackUnits,
      halfRack: dev.halfRack,
      depthMm: dev.depthMm,
      weightKg: dev.weightKg,
      powerWatts: dev.powerWatts,
      poeWatts: dev.poeWatts,
      unitCostUSD: dev.unitCostUSD,
      signalSummary: dev.signalSummary,
      isInlineAdapter: dev.isInline,
      type: dev.category === "PROCESSING" || dev.category === "AUDIO" ? "dsp" : "equipment",
      shape: "rect",
      layerId: "layer-av",
      x: 180 + (activeSheet.nodes.length % 5) * 44,
      y: 120 + (activeSheet.nodes.length % 4) * 42,
      width: dev.isInline ? 155 : 216,
      height,
      color: dev.color,
      borderColor: dev.borderColor,
      visibleToClient: true,
      procurementStatus: "Ordered",
      internalCostINR: dev.internalCostINR,
      clientPriceINR: dev.clientPriceINR,
      ports: dev.ports.map((p) => ({ ...p, id: `${id}-${p.id}` })),
    };

    if (!isCanvasSheet) {
      setActiveSheetId(primarySchematic.id);
      setSheets((prev) =>
        prev.map((sh) => (sh.id === primarySchematic.id ? { ...sh, nodes: [...sh.nodes, newNode] } : sh))
      );
    } else {
      updateActiveSheet((s) => ({ ...s, nodes: [...s.nodes, newNode] }), true);
    }
    setSelectedNodeIds([id]);
    setSelectedRoomIds([]);
    setSelectedNoteIds([]);
    setSelectedEdgeIds([]);
    notify(`Placed ${dev.brand} ${dev.model}`);
  }

  function completePinConnection(targetNode: SchematicNode, targetPort: NodePort) {
    if (!pendingPort) return;
    if (pendingPort.nodeId === targetNode.id) {
      setPendingPort(null);
      return;
    }
    const compat = checkPortCompat(pendingPort.port.signal, targetPort.signal);
    const baseNum = 100 + activeSheet.edges.length;
    const edgeColor =
      compat.level === "error"
        ? "#ef4444"
        : compat.level === "adapter"
          ? "#eab308"
          : pendingPort.port.color || "#3b82f6";

    const newEdge: SchematicEdge = {
      id: `sc-e-${Date.now().toString(36)}`,
      from: pendingPort.nodeId,
      to: targetNode.id,
      fromPortId: pendingPort.port.id,
      toPortId: targetPort.id,
      layerId: "layer-av",
      label: compat.level === "adapter" ? `${pendingPort.port.name} (Adapter)` : pendingPort.port.name,
      color: edgeColor,
      signalType: pendingPort.port.signal,
      wireStyle: autoRoute ? "orthogonal" : "straight",
      endCap: "arrow",
      cableId: `CBL-${baseNum}`,
      cableModel: "Pro-AV Shielded Cable",
    };
    updateActiveSheet((s) => ({ ...s, edges: [...s.edges, newEdge] }), true);
    setPendingPort(null);
    setHoveredPin(null);
    notify(compat.level === "ok" ? `Connected: ${compat.note}` : compat.note);
  }

  function handlePinClick(e: React.MouseEvent, node: SchematicNode, port: NodePort) {
    e.stopPropagation();
    const coords = getPinCoords(node, port);
    if (!pendingPort) {
      setPendingPort({ nodeId: node.id, port, x: coords.x, y: coords.y, side: coords.side });
      return;
    }
    completePinConnection(node, port);
  }

  function insertInlineDeviceOnEdge(edgeId: string, adapterTmpl: ExtendedDeviceTemplate) {
    const edge = activeSheet.edges.find((e) => e.id === edgeId);
    const fn = activeSheet.nodes.find((n) => n.id === edge?.from);
    const tn = activeSheet.nodes.find((n) => n.id === edge?.to);
    if (!edge || !fn || !tn) return;

    const midX = Math.round((fn.x + fn.width / 2 + tn.x + tn.width / 2) / 2 - 75);
    const midY = Math.round((fn.y + tn.y) / 2);
    const inlineId = `inl-${Date.now().toString(36)}`;

    const inPort = adapterTmpl.ports.find((p) => p.side === "left") || adapterTmpl.ports[0];
    const outPort = adapterTmpl.ports.find((p) => p.side === "right") || adapterTmpl.ports[adapterTmpl.ports.length - 1];

    const inlineNode: SchematicNode = {
      id: inlineId,
      label: `${adapterTmpl.brand} ${adapterTmpl.model}`,
      manufacturer: adapterTmpl.brand,
      modelName: adapterTmpl.model,
      subtitle: "Inline Adapter / Converter",
      locationTag: "INLINE",
      rackUnits: 0,
      isInlineAdapter: true,
      depthMm: adapterTmpl.depthMm,
      weightKg: adapterTmpl.weightKg,
      powerWatts: adapterTmpl.powerWatts,
      unitCostUSD: adapterTmpl.unitCostUSD,
      type: "equipment",
      shape: "rect",
      layerId: "layer-av",
      x: midX,
      y: midY,
      width: 156,
      height: 62,
      color: "#1a202c",
      borderColor: adapterTmpl.borderColor,
      visibleToClient: true,
      procurementStatus: "Ordered",
      internalCostINR: adapterTmpl.internalCostINR,
      clientPriceINR: adapterTmpl.clientPriceINR,
      ports: adapterTmpl.ports.map((p) => ({ ...p, id: `${inlineId}-${p.id}` })),
    };

    const baseCid = edge.cableId || "CBL-100";
    const segA: SchematicEdge = {
      ...edge,
      id: `${edge.id}-a`,
      to: inlineId,
      toPortId: `${inlineId}-${inPort.id}`,
      cableId: `${baseCid}-A`,
      parentCableId: baseCid,
      segmentSuffix: "-A",
      waypoints: undefined,
    };
    const segB: SchematicEdge = {
      ...edge,
      id: `${edge.id}-b`,
      from: inlineId,
      fromPortId: `${inlineId}-${outPort.id}`,
      cableId: `${baseCid}-B`,
      parentCableId: baseCid,
      segmentSuffix: "-B",
      waypoints: undefined,
    };

    updateActiveSheet(
      (s) => ({
        ...s,
        nodes: [...s.nodes, inlineNode],
        edges: [...s.edges.filter((x) => x.id !== edge.id), segA, segB],
      }),
      true
    );
    setSelectedNodeIds([inlineId]);
    setSelectedEdgeIds([]);
    setContextMenu(null);
    setShowInlineSubmenu(false);
    notify(`Inserted ${adapterTmpl.model} (${baseCid}-A / ${baseCid}-B)`);
  }

  function addWaypointToEdge(edgeId: string, pt: Point2D) {
    updateActiveSheet(
      (s) => ({
        ...s,
        edges: s.edges.map((e) =>
          e.id === edgeId
            ? { ...e, waypoints: [...(e.waypoints || []), { x: Math.round(pt.x), y: Math.round(pt.y) }] }
            : e
        ),
      }),
      true
    );
    setContextMenu(null);
    notify("Added draggable routing handle on wire");
  }

  function bundleSelectedWires() {
    if (selectedEdgeIds.length < 2) {
      notify("Shift+Click 2 or more wires first to bundle them");
      return;
    }
    const bid = `BND-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    updateActiveSheet(
      (s) => ({
        ...s,
        edges: s.edges.map((e) =>
          selectedEdgeIds.includes(e.id) ? { ...e, bundleId: bid, bundleName: `Trunk ${bid}` } : e
        ),
      }),
      true
    );
    setContextMenu(null);
    notify(`Bundled ${selectedEdgeIds.length} wires into ${bid}`);
  }

  function copySelectionToClipboard(sendDirectlyToStudio = false) {
    const selSet = new Set(selectedNodeIds);
    const targetNodes = selSet.size > 0 ? activeSheet.nodes.filter((n) => selSet.has(n.id)) : activeSheet.nodes;
    const targetIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = activeSheet.edges.filter((e) => targetIds.has(e.from) && targetIds.has(e.to));

    if (targetNodes.length === 0) {
      notify("No devices to copy yet!");
      return;
    }

    saveToSchematicClipboard({
      nodes: targetNodes,
      edges: targetEdges,
      rooms: activeSheet.rooms,
      copiedAt: new Date().toISOString(),
    });

    if (sendDirectlyToStudio) {
      onSendToMainCanvas(targetNodes, targetEdges);
      notify(`Sent ${targetNodes.length} devices & ${targetEdges.length} wires to Studio!`);
      onClose();
    } else {
      notify(`Copied ${targetNodes.length} device(s) & ${targetEdges.length} wire(s)`);
    }
  }

  function pasteFromClipboard() {
    const clip = readSchematicClipboard();
    if (!clip || clip.nodes.length === 0) {
      notify("Clipboard is empty — copy devices first");
      return;
    }
    const base = Date.now().toString(36);
    const idMap = new Map<string, string>();
    const newNodes: SchematicNode[] = clip.nodes.map((n, idx) => {
      const nid = `paste-${base}-${idx}`;
      idMap.set(n.id, nid);
      return {
        ...JSON.parse(JSON.stringify(n)),
        id: nid,
        x: n.x + 56,
        y: n.y + 56,
        ports: (n.ports || []).map((p) => ({ ...p, id: `${nid}-${p.id}` })),
      };
    });
    const newEdges: SchematicEdge[] = clip.edges
      .map((e, idx) => {
        const nf = idMap.get(e.from);
        const nt = idMap.get(e.to);
        if (!nf || !nt) return null;
        return {
          ...JSON.parse(JSON.stringify(e)),
          id: `paste-e-${base}-${idx}`,
          from: nf,
          to: nt,
          fromPortId: e.fromPortId ? `${nf}-${e.fromPortId}` : undefined,
          toPortId: e.toPortId ? `${nt}-${e.toPortId}` : undefined,
        };
      })
      .filter((x): x is SchematicEdge => x !== null);

    updateActiveSheet(
      (s) => ({ ...s, nodes: [...s.nodes, ...newNodes], edges: [...s.edges, ...newEdges] }),
      true
    );
    setSelectedNodeIds(newNodes.map((n) => n.id));
    notify(`Pasted ${newNodes.length} device(s) & ${newEdges.length} wire(s)`);
  }

  function alignSelectedHorizontally() {
    if (selectedNodeIds.length < 2) {
      notify("Shift+Click or Marquee-select 2+ devices to align");
      return;
    }
    const sel = activeSheet.nodes.filter((n) => selectedNodeIds.includes(n.id));
    const avgY = Math.round(sel.reduce((a, b) => a + b.y, 0) / sel.length);
    updateActiveSheet(
      (s) => ({ ...s, nodes: s.nodes.map((n) => (selectedNodeIds.includes(n.id) ? { ...n, y: avgY } : n)) }),
      true
    );
  }

  // Filter Left Library
  const groupedDevices = (() => {
    const q = search.trim().toLowerCase();
    const list = fullCatalog.filter(
      (d) =>
        !q ||
        `${d.brand} ${d.model} ${d.category} ${d.locationTag} ${d.signalSummary.join(" ")}`.toLowerCase().includes(q)
    );
    const map = new Map<string, ExtendedDeviceTemplate[]>();
    if (filterTab === "categories") {
      EASY_CATEGORIES.forEach((cat) => {
        const items = list.filter((d) => d.category === cat);
        if (items.length > 0 || !q) map.set(cat, items);
      });
    } else if (filterTab === "brands") {
      list.forEach((d) => map.set(d.brand.toUpperCase(), [...(map.get(d.brand.toUpperCase()) || []), d]));
    }
    return Array.from(map.entries());
  })();

  // Precompute all orthogonal routes + crossing segments for line-jump arcs + parallel nesting
  const computedRoutes = (() => {
    // Collapsing inline adapters hides them visually & stitches segment A->B into virtual bridge path
    const visibleNodes = hideMinorAdapters
      ? activeSheet.nodes.filter((n) => !n.isInlineAdapter)
      : activeSheet.nodes;

    const routes: Array<{ edge: SchematicEdge; pts: Point2D[]; segs: OrthSegment[]; labelPt: Point2D }> = [];
    const seenEdges = new Set<string>();

    activeSheet.edges.forEach((edge, idx) => {
      if (seenEdges.has(edge.id)) return;
      let fn = activeSheet.nodes.find((n) => n.id === edge.from);
      let tn = activeSheet.nodes.find((n) => n.id === edge.to);
      if (!fn || !tn) return;

      let effectiveEdge = edge;
      // Visually bypass minor inline adapter if toggle ON
      if (hideMinorAdapters && tn.isInlineAdapter) {
        const nextSeg = activeSheet.edges.find((e2) => e2.from === tn!.id);
        if (nextSeg) {
          seenEdges.add(nextSeg.id);
          tn = activeSheet.nodes.find((n) => n.id === nextSeg.to);
          if (!tn) return;
          effectiveEdge = { ...edge, to: tn.id, toPortId: nextSeg.toPortId };
        }
      } else if (hideMinorAdapters && fn.isInlineAdapter) {
        return;
      }

      const fp = fn.ports?.find((p) => p.id === effectiveEdge.fromPortId);
      const tp = tn.ports?.find((p) => p.id === effectiveEdge.toPortId);
      const p1 = fp ? getPinCoords(fn, fp) : { x: fn.x + fn.width, y: fn.y + fn.height / 2, side: "right" as const };
      const p2 = tp ? getPinCoords(tn, tp) : { x: tn.x, y: tn.y + tn.height / 2, side: "left" as const };

      // Deterministic parallel track spacing (avoids stacking parallel cables)
      const laneOffset = ((idx % 7) - 3) * 7;

      const pts = effectiveEdge.isStub
        ? [p1, { x: p1.x + (p1.side === "right" ? 34 : -34), y: p1.y }]
        : computeOrthogonalRoute({
            p1,
            p2,
            fromSide: p1.side,
            toSide: p2.side,
            fromNodeId: fn.id,
            toNodeId: tn.id,
            obstacles: visibleNodes,
            waypoints: effectiveEdge.waypoints,
            laneOffset,
            autoRoute,
          });

      const segs = extractSegments(pts);
      const midPt = pts[Math.floor(pts.length / 2)] || p1;
      routes.push({ edge: effectiveEdge, pts, segs, labelPt: midPt });
    });

    return routes;
  })();

  const selectedNode = activeSheet.nodes.find((n) => n.id === selectedNodeIds[0]) || null;
  const selectedEdge = activeSheet.edges.find((e) => e.id === selectedEdgeIds[0]) || null;
  const selectedRoom = activeSheet.rooms.find((r) => r.id === selectedRoomIds[0]) || null;
  const contextEdge = contextMenu?.kind === "wire" ? activeSheet.edges.find((e) => e.id === contextMenu.edgeId) : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0a0f1c] text-slate-100 flex flex-col overflow-hidden select-none"
      onClick={() => {
        setTopMenu(null);
      }}
    >
      {/* Top Menu Bar (100% EasySchematic Style Header) */}
      <header className="h-9 bg-[#0d1322] border-b border-slate-800 px-2.5 flex items-center justify-between gap-2 text-[11px] shrink-0 z-40">
        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1.5 font-bold text-slate-100 pr-2 border-r border-slate-800">
            <span className="w-5 h-5 rounded bg-blue-600 flex items-center justify-center">
              <Cpu className="w-3 h-3 text-white" />
            </span>
            <span>Schematics</span>
          </div>

          {/* Menu Bar Dropdowns */}
          <div className="hidden md:flex items-center gap-0.5 text-slate-300" onClick={(e) => e.stopPropagation()}>
            {/* File Menu */}
            <div className="relative">
              <button onClick={() => setTopMenu(topMenu === "file" ? null : "file")} className="px-2 py-1 rounded hover:bg-slate-800">File</button>
              {topMenu === "file" && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-[#111827] border border-slate-700 rounded-xl shadow-2xl py-1 z-50">
                  <button
                    onClick={() => {
                      const id = `sheet-${Date.now().toString(36)}`;
                      setSheets((prev) => [...prev, { id, name: `Schematic ${prev.length + 1}`, sheetKind: "schematic", nodes: [], edges: [], rooms: [], notes: [] }]);
                      setActiveSheetId(id);
                      setTopMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    New Schematic Sheet
                  </button>
                  <button
                    onClick={() => {
                      const blob = new Blob([JSON.stringify({ sheets, racks, patchPanels }, null, 2)], { type: "application/json" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `${activeSheet.name.replace(/\s+/g, "-")}.schematic.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                      setTopMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    Save Project (.json)
                  </button>
                  <button onClick={() => { importJsonRef.current?.click(); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">
                    Load Project (.json)...
                  </button>
                  <div className="my-1 border-t border-slate-800" />
                  <button
                    onClick={() => { setHideMinorAdapters((v) => !v); setTopMenu(null); }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"
                  >
                    <span>Show Inline Adapters</span>
                    <span className={hideMinorAdapters ? "text-slate-500" : "text-emerald-400 font-bold"}>{hideMinorAdapters ? "Hidden" : "Visible"}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Edit Menu */}
            <div className="relative">
              <button onClick={() => setTopMenu(topMenu === "edit" ? null : "edit")} className="px-2 py-1 rounded hover:bg-slate-800">Edit</button>
              {topMenu === "edit" && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-[#111827] border border-slate-700 rounded-xl shadow-2xl py-1 z-50">
                  <button onClick={() => { handleUndo(); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Undo</span><span className="opacity-50">Ctrl+Z</span></button>
                  <button onClick={() => { handleRedo(); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Redo</span><span className="opacity-50">Ctrl+Y</span></button>
                  <button onClick={() => { copySelectionToClipboard(false); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">Copy Selected / All</button>
                  <button onClick={() => { pasteFromClipboard(); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">Paste Devices &amp; Wires</button>
                  <button onClick={() => { bundleSelectedWires(); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">Bundle Selected Wires (2+)</button>
                  <button onClick={() => { deleteAllSelected(); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-rose-900/40 text-rose-300 flex justify-between"><span>Delete Selection</span><span className="opacity-60">Del</span></button>
                </div>
              )}
            </div>

            {/* Insert Menu */}
            <div className="relative">
              <button onClick={() => setTopMenu(topMenu === "insert" ? null : "insert")} className="px-2 py-1 rounded hover:bg-slate-800">Insert</button>
              {topMenu === "insert" && (
                <div className="absolute left-0 top-full mt-1 w-52 bg-[#111827] border border-slate-700 rounded-xl shadow-2xl py-1 z-50">
                  <button onClick={() => { setShowBuilderModal(true); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">+ Custom Device Builder</button>
                  <button
                    onClick={() => {
                      updateActiveSheet((s) => ({
                        ...s,
                        rooms: [...s.rooms, { id: `rm-${Date.now().toString(36)}`, name: `ZONE ${s.rooms.length + 1}`, x: 120, y: 90, width: 290, height: 360 }],
                      }), true);
                      setTopMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    + Room / Zone Container
                  </button>
                  <button
                    onClick={() => {
                      updateActiveSheet((s) => ({
                        ...s,
                        notes: [...s.notes, { id: `sn-${Date.now().toString(36)}`, text: "Engineering Note...", x: 180, y: 150, width: 200 }],
                      }), true);
                      setTopMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    + Sticky Note
                  </button>
                </div>
              )}
            </div>

            {/* View Menu */}
            <div className="relative">
              <button onClick={() => setTopMenu(topMenu === "view" ? null : "view")} className="px-2 py-1 rounded hover:bg-slate-800">View</button>
              {topMenu === "view" && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-[#111827] border border-slate-700 rounded-xl shadow-2xl py-1 z-50">
                  <button onClick={() => { setAutoRoute((v) => !v); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>A* Auto-Route</span><span className="text-blue-400 font-bold">{autoRoute ? "ON" : "OFF"}</span></button>
                  <button onClick={() => { setGridSnap((v) => !v); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Grid Snap</span><span className="text-blue-400 font-bold">{gridSnap ? "ON" : "OFF"}</span></button>
                  <button onClick={() => { setShowMinimap((v) => !v); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Minimap</span><span className="text-blue-400 font-bold">{showMinimap ? "ON" : "OFF"}</span></button>
                  <button onClick={() => { setLightCanvas((v) => !v); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">Toggle Light / Dark Canvas</button>
                  <div className="my-1 border-t border-slate-800" />
                  <button onClick={resetLayoutNonDestructive} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 text-emerald-300 font-semibold">Reset Layout (Safe)</button>
                </div>
              )}
            </div>

            {/* Window / Modular Panels Drawer */}
            <div className="relative">
              <button onClick={() => setTopMenu(topMenu === "window" ? null : "window")} className="px-2 py-1 rounded hover:bg-slate-800">Window</button>
              {topMenu === "window" && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-[#111827] border border-slate-700 rounded-xl shadow-2xl py-1 z-50">
                  <button onClick={() => { setLeftOpen((v) => !v); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Devices Library</span><span>{leftOpen ? "✓" : ""}</span></button>
                  <button onClick={() => { setRightDrawer(rightDrawer === "inspector" ? null : "inspector"); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Properties Inspector</span><span>{rightDrawer === "inspector" ? "✓" : ""}</span></button>
                  <button onClick={() => { setRightDrawer(rightDrawer === "cables" ? null : "cables"); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Cables Schedule Dock</span><span>{rightDrawer === "cables" ? "✓" : ""}</span></button>
                  <button onClick={() => { setRightDrawer(rightDrawer === "rack" ? null : "rack"); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>Rack Elevation Dock</span><span>{rightDrawer === "rack" ? "✓" : ""}</span></button>
                  <button onClick={() => { setRightDrawer(rightDrawer === "bom" ? null : "bom"); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"><span>BOM Quick Dock</span><span>{rightDrawer === "bom" ? "✓" : ""}</span></button>
                </div>
              )}
            </div>

            {/* Export Menu */}
            <div className="relative">
              <button onClick={() => setTopMenu(topMenu === "export" ? null : "export")} className="px-2 py-1 rounded hover:bg-slate-800">Export</button>
              {topMenu === "export" && (
                <div className="absolute left-0 top-full mt-1 w-56 bg-[#111827] border border-slate-700 rounded-xl shadow-2xl py-1 z-50">
                  <button onClick={() => { exportDetailedCableCsv(allProjectEdges, allProjectNodes, activeSheet.name); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">Cable Schedule (.CSV / UTF-8)</button>
                  <button onClick={() => { exportBomCsv(allProjectNodes, racks, activeSheet.name); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">BOM / Pack List (.CSV)</button>
                  <button onClick={() => { exportSchematicSvg(activeSheet); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">Vector Diagram (.SVG)</button>
                  <button onClick={() => { exportSchematicDxf(activeSheet); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">AutoCAD Drawing (.DXF)</button>
                  <button onClick={() => { window.print(); setTopMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">Print / Vector PDF</button>
                </div>
              )}
            </div>

            {/* Reports Menu */}
            <button onClick={() => { setShowReportsModal(true); setTopMenu(null); }} className="px-2 py-1 rounded hover:bg-slate-800">Reports</button>

            {/* Help Menu */}
            <button
              onClick={() => {
                notify("Click port pins to wire • Click wire for Waypoints/Inline Adapters • Delete removes any selected item");
                setTopMenu(null);
              }}
              className="px-2 py-1 rounded hover:bg-slate-800"
            >
              Help
            </button>
          </div>
        </div>

        {/* Center Editable Title */}
        <input
          value={activeSheet.name}
          onChange={(e) => updateActiveSheet((s) => ({ ...s, name: e.target.value }))}
          className="bg-transparent border border-transparent hover:border-slate-700 focus:border-blue-500 rounded px-2 py-0.5 text-center font-semibold text-slate-200 focus:outline-none w-56 truncate"
        />

        {/* Right Toolbar */}
        <div className="flex items-center gap-1">
          <button onClick={handleUndo} disabled={!undoStack.length} className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30" title="Undo (Ctrl+Z)">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleRedo} disabled={!redoStack.length} className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30" title="Redo (Ctrl+Y)">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={alignSelectedHorizontally} className="px-2 py-1 rounded hover:bg-slate-800 border border-slate-700/70 inline-flex items-center gap-1" title="Align Selected Horizontally">
            <AlignHorizontalJustifyCenter className="w-3 h-3" /> Align
          </button>
          <button onClick={resetLayoutNonDestructive} className="px-2 py-1 rounded hover:bg-slate-800 border border-slate-700/70 inline-flex items-center gap-1 text-slate-300" title="Reset panel docks & viewport zoom safely without deleting any data">
            <RotateCw className="w-3 h-3" /> Reset Layout
          </button>
          <button onClick={() => setLightCanvas((v) => !v)} className="p-1.5 rounded hover:bg-slate-800" title="Toggle Theme">
            {lightCanvas ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => copySelectionToClipboard(true)}
            className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold inline-flex items-center gap-1"
            title="Copy selected/all blocks & paste straight back to your BuildGrid Studio canvas"
          >
            <Check className="w-3.5 h-3.5" /> Copy to Studio &amp; Close
          </button>
          <button onClick={onClose} className="p-1.5 rounded hover:bg-rose-600 text-slate-300 hover:text-white" title="Close back to Studio">
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Multi-Sheet Tab Bar */}
      <div className="h-7 bg-[#111827] border-b border-slate-800 px-2 flex items-center gap-1 text-[11px] shrink-0 overflow-x-auto">
        {sheets.map((s) => (
          <button
            key={s.id}
            onClick={() => {
              setActiveSheetId(s.id);
              setContextMenu(null);
            }}
            className={`px-3 py-0.5 rounded-t border-b-2 font-medium whitespace-nowrap flex items-center gap-1.5 ${
              s.id === activeSheet.id
                ? "bg-[#0a0f1c] border-blue-500 text-white"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            <span>{s.name}</span>
          </button>
        ))}
        <button
          onClick={() => {
            const id = `sheet-${Date.now().toString(36)}`;
            setSheets((prev) => [...prev, { id, name: `Schematic ${prev.length + 1}`, sheetKind: "schematic", nodes: [], edges: [], rooms: [], notes: [] }]);
            setActiveSheetId(id);
          }}
          className="px-2 py-0.5 rounded hover:bg-slate-800 text-slate-400"
          title="Add New Schematic Sheet"
        >
          +
        </button>

        {/* Contextual Toolbar Pills */}
        <div className="ml-auto flex items-center gap-1.5 pr-1">
          {selectedEdgeIds.length >= 2 && (
            <button onClick={bundleSelectedWires} className="px-2 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-bold inline-flex items-center gap-1">
              <Combine className="w-3 h-3" /> Bundle ({selectedEdgeIds.length}) Wires
            </button>
          )}
          <button
            onClick={() => copySelectionToClipboard(false)}
            className="px-2 py-0.5 rounded hover:bg-slate-800 text-sky-300 text-[10px] inline-flex items-center gap-1"
          >
            <Copy className="w-3 h-3" /> Copy
          </button>
          <button
            onClick={pasteFromClipboard}
            className="px-2 py-0.5 rounded hover:bg-slate-800 text-emerald-300 text-[10px] inline-flex items-center gap-1"
          >
            <ClipboardPaste className="w-3 h-3" /> Paste
          </button>
          <button
            onClick={() => setHideMinorAdapters((v) => !v)}
            className={`px-2 py-0.5 rounded border text-[10px] inline-flex items-center gap-1 ${
              hideMinorAdapters ? "border-amber-500/40 text-amber-300 bg-amber-950/30" : "border-slate-700 text-slate-300"
            }`}
          >
            {hideMinorAdapters ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            {hideMinorAdapters ? "Inline Hidden" : "Inline Shown"}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Left Collapsible DEVICES Sidebar (Shown cleanly in Schematic mode or on demand) */}
        {isCanvasSheet &&
          (leftOpen ? (
            <aside className="w-64 bg-[#0d1322] border-r border-slate-800 flex flex-col shrink-0 z-20">
              <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 text-[10px] font-bold tracking-wider text-slate-300">
                <span>DEVICES</span>
                <button onClick={() => setLeftOpen(false)} className="text-slate-400 hover:text-white" title="Minimize Devices Panel">&lt;</button>
              </div>

              <div className="p-2 space-y-1.5 border-b border-slate-800">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search devices..."
                    className="w-full pl-8 pr-2 py-1 rounded bg-[#141a24] border border-slate-700 text-[11px] focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-3 rounded bg-[#141a24] p-0.5 text-[10px] font-semibold">
                  {(["categories", "brands", "signals"] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setFilterTab(t)}
                      className={`py-0.5 rounded capitalize ${filterTab === t ? "bg-slate-700 text-white" : "text-slate-400"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                <div className="space-y-1 text-[11px]">
                  <button
                    onClick={() =>
                      updateActiveSheet(
                        (s) => ({
                          ...s,
                          notes: [...s.notes, { id: `sn-${Date.now().toString(36)}`, text: "Schematic Note...", x: 180, y: 140, width: 200 }],
                        }),
                        true
                      )
                    }
                    className="w-full px-2.5 py-1 rounded bg-[#141a24] hover:bg-slate-800 border border-slate-700/70 flex items-center gap-2 text-left"
                  >
                    <StickyNote className="w-3.5 h-3.5 text-amber-400" /> Note
                  </button>
                  <button
                    onClick={() =>
                      updateActiveSheet(
                        (s) => ({
                          ...s,
                          rooms: [
                            ...s.rooms,
                            {
                              id: `rm-${Date.now().toString(36)}`,
                              name: `ROOM ${s.rooms.length + 1}`,
                              x: 100 + s.rooms.length * 40,
                              y: 90,
                              width: 300,
                              height: 360,
                            },
                          ],
                        }),
                        true
                      )
                    }
                    className="w-full px-2.5 py-1 rounded bg-[#141a24] hover:bg-slate-800 border border-slate-700/70 flex items-center gap-2 text-left"
                  >
                    <Box className="w-3.5 h-3.5 text-sky-400" /> Room
                  </button>
                  <button
                    onClick={() => setShowBuilderModal(true)}
                    className="w-full px-2.5 py-1 rounded bg-[#1d4ed8] hover:bg-blue-600 text-white font-semibold flex items-center gap-2"
                  >
                    <Plus className="w-3.5 h-3.5" /> Create New Device
                  </button>
                </div>
              </div>

              {/* Tree List */}
              <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 text-[11px] scrollbar-thin">
                {filterTab === "signals" ? (
                  <div className="space-y-1 p-1">
                    <div className="text-[10px] font-bold text-slate-400 uppercase px-1 pb-1">
                      76 Signal Standards (AV / IT / Power)
                    </div>
                    {SIGNAL_STANDARDS.filter(
                      (st) => !search.trim() || st.name.toLowerCase().includes(search.trim().toLowerCase()) || st.group.toLowerCase().includes(search.trim().toLowerCase())
                    ).map((sig) => (
                      <div key={sig.id} className="px-2 py-1.5 rounded bg-[#141a24] border border-slate-800 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: sig.color }} />
                          <span className="truncate font-medium text-slate-200">{sig.name}</span>
                        </div>
                        <span className="text-[9px] text-slate-500">{sig.group}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  groupedDevices.map(([group, items]) => {
                    const isExp = Boolean(expandedGroups[group] || search.trim());
                    return (
                      <div key={group}>
                        <button
                          onClick={() => setExpandedGroups((prev) => ({ ...prev, [group]: !prev[group] }))}
                          className="w-full px-2 py-1 rounded hover:bg-slate-800/70 flex items-center justify-between text-slate-300 font-semibold"
                        >
                          <span className="flex items-center gap-1 truncate">
                            {isExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                            <span className="truncate text-[10px] tracking-wide">{group}</span>
                          </span>
                          <span className="text-[10px] text-slate-500">{items.length}</span>
                        </button>
                        {isExp && (
                          <div className="pl-3 pr-1 space-y-1 pb-1 pt-0.5">
                            {items.map((dev) => (
                              <button
                                key={dev.id}
                                onClick={() => dropTemplateDevice(dev)}
                                className="w-full text-left p-2 rounded bg-[#141a24] hover:bg-blue-600/20 border border-slate-800 hover:border-blue-500/50 transition"
                              >
                                <div className="font-bold text-slate-100 truncate text-[11px]">{dev.model}</div>
                                <div className="text-[10px] text-slate-400">{dev.brand}</div>
                                <div className="text-[9px] text-sky-400/90 mt-0.5 truncate">
                                  {dev.signalSummary.join(" / ")}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          ) : (
            <button
              onClick={() => setLeftOpen(true)}
              className="w-7 bg-[#0d1322] border-r border-slate-800 flex flex-col items-center justify-center gap-3 text-slate-400 hover:text-white"
              title="Expand Devices Panel"
            >
              <ChevronRight className="w-4 h-4" />
              <span className="[writing-mode:vertical-rl] text-[10px] font-bold tracking-widest">DEVICES</span>
            </button>
          ))}

        {/* Contextual Main Body */}
        {activeSheet.sheetKind === "rack" ? (
          <RackBuilderView
            racks={racks}
            activeRackId={activeRackId}
            onSelectRack={setActiveRackId}
            onAddRack={(r) => setRacks((prev) => [...prev, r])}
            onUpdateRack={(r) => setRacks((prev) => prev.map((x) => (x.id === r.id ? r : x)))}
            nodes={allProjectNodes}
            onAssignNodeToRack={assignNodeToRack}
          />
        ) : activeSheet.sheetKind === "patchbay" ? (
          <PatchBayView
            panels={patchPanels}
            onAddPanel={(p) => setPatchPanels((prev) => [...prev, p])}
            onUpdatePanel={(p) => setPatchPanels((prev) => prev.map((x) => (x.id === p.id ? p : x)))}
            edges={allProjectEdges}
            nodes={allProjectNodes}
            onUpdateEdge={updateEdgeAcrossProject}
          />
        ) : activeSheet.sheetKind === "print" ? (
          <PrintSheetComposer
            sheet={activeSheet}
            allSheets={schematicSheets}
            racks={racks}
            onUpdateSheetConfig={(cfg) => updateActiveSheet((s) => ({ ...s, printConfig: cfg }))}
          />
        ) : (
          /* Main EasySchematic Canvas */
          <div
            ref={canvasRef}
            onPointerDown={(e) => {
              setContextMenu(null);
              setShowInlineSubmenu(false);
              setShowPatchSubmenu(false);
              setTopMenu(null);

              if (e.button === 1) {
                dragRef.current = { kind: "pan", sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
                return;
              }
              const rect = canvasRef.current?.getBoundingClientRect();
              if (!e.shiftKey) {
                setPendingPort(null);
                setSelectedNodeIds([]);
                setSelectedRoomIds([]);
                setSelectedNoteIds([]);
                setSelectedEdgeIds([]);
                setSelectedWaypoint(null);
              }
              if (rect) {
                dragRef.current = {
                  kind: "marquee",
                  sx: e.clientX - rect.left,
                  sy: e.clientY - rect.top,
                  ox: e.clientX - rect.left,
                  oy: e.clientY - rect.top,
                };
              }
            }}
            onPointerMove={(e) => {
              const rect = canvasRef.current?.getBoundingClientRect();
              if (rect) {
                setMousePos({ x: (e.clientX - rect.left - pan.x) / zoom, y: (e.clientY - rect.top - pan.y) / zoom });
              }
              const d = dragRef.current;
              if (!d) return;

              if (d.kind === "pan") {
                setPan({ x: d.ox + (e.clientX - d.sx), y: d.oy + (e.clientY - d.sy) });
                return;
              }

              if (d.kind === "marquee" && rect) {
                const cx = e.clientX - rect.left;
                const cy = e.clientY - rect.top;
                setMarqueeBox({
                  left: Math.min(d.sx, cx),
                  top: Math.min(d.sy, cy),
                  width: Math.abs(cx - d.sx),
                  height: Math.abs(cy - d.sy),
                });
                return;
              }

              const rawDx = (e.clientX - d.sx) / zoom;
              const rawDy = (e.clientY - d.sy) / zoom;
              const snap = (v: number) => (gridSnap ? Math.round(v / 8) * 8 : Math.round(v));

              if (d.kind === "nodes" && d.nodeOrigins) {
                d.moved = true;
                const snappedAnchorX = snap(d.ox + rawDx) - d.ox;
                const snappedAnchorY = snap(d.oy + rawDy) - d.oy;
                updateActiveSheet((s) => ({
                  ...s,
                  nodes: s.nodes.map((n) => {
                    const orig = d.nodeOrigins?.get(n.id);
                    if (!orig || n.locked) return n;
                    return { ...n, x: orig.x + snappedAnchorX, y: orig.y + snappedAnchorY };
                  }),
                }));
              } else if (d.kind === "room" && d.id) {
                d.moved = true;
                // Compute snap ONCE on the Room anchor so enclosed devices + notes + waypoints move as one crisp unit!
                const snappedDeltaX = snap(d.ox + rawDx) - d.ox;
                const snappedDeltaY = snap(d.oy + rawDy) - d.oy;
                updateActiveSheet((s) => ({
                  ...s,
                  rooms: s.rooms.map((r) => (r.id === d.id ? { ...r, x: d.ox + snappedDeltaX, y: d.oy + snappedDeltaY } : r)),
                  nodes: s.nodes.map((n) => {
                    const orig = d.nodeOrigins?.get(n.id);
                    return orig && !n.locked ? { ...n, x: orig.x + snappedDeltaX, y: orig.y + snappedDeltaY } : n;
                  }),
                  notes: s.notes.map((nt) => {
                    const orig = d.noteOrigins?.get(nt.id);
                    return orig && !nt.locked ? { ...nt, x: orig.x + snappedDeltaX, y: orig.y + snappedDeltaY } : nt;
                  }),
                  edges: s.edges.map((ed) => {
                    const origWps = d.edgeWaypointOrigins?.get(ed.id);
                    if (!origWps) return ed;
                    return {
                      ...ed,
                      waypoints: origWps.map((wp) => ({ x: wp.x + snappedDeltaX, y: wp.y + snappedDeltaY })),
                    };
                  }),
                }));
              } else if (d.kind === "room-resize" && d.id) {
                d.moved = true;
                updateActiveSheet((s) => ({
                  ...s,
                  rooms: s.rooms.map((r) =>
                    r.id === d.id
                      ? {
                          ...r,
                          width: Math.max(180, snap((d.origRoomW || 300) + rawDx)),
                          height: Math.max(160, snap((d.origRoomH || 300) + rawDy)),
                        }
                      : r
                  ),
                }));
              } else if (d.kind === "note" && d.id) {
                d.moved = true;
                updateActiveSheet((s) => ({
                  ...s,
                  notes: s.notes.map((n) =>
                    n.id === d.id ? { ...n, x: Math.round(d.ox + rawDx), y: Math.round(d.oy + rawDy) } : n
                  ),
                }));
              } else if (d.kind === "waypoint" && d.edgeId && typeof d.wpIndex === "number") {
                d.moved = true;
                const nx = snap(d.ox + rawDx);
                const ny = snap(d.oy + rawDy);
                updateActiveSheet((s) => ({
                  ...s,
                  edges: s.edges.map((ed) =>
                    ed.id === d.edgeId
                      ? {
                          ...ed,
                          waypoints: (ed.waypoints || []).map((wp, idx) => (idx === d.wpIndex ? { x: nx, y: ny } : wp)),
                        }
                      : ed
                  ),
                }));
              }
            }}
            onPointerUp={() => {
              const d = dragRef.current;
              dragRef.current = null;
              if (d?.moved && d.preDragSnapshot) {
                pushUndoSnapshot(d.preDragSnapshot);
              }
              if (d?.kind === "marquee" && marqueeBox && marqueeBox.width > 8 && marqueeBox.height > 8) {
                const mx1 = (marqueeBox.left - pan.x) / zoom;
                const my1 = (marqueeBox.top - pan.y) / zoom;
                const mx2 = mx1 + marqueeBox.width / zoom;
                const my2 = my1 + marqueeBox.height / zoom;
                const hitNodes = activeSheet.nodes
                  .filter((n) => n.x + n.width >= mx1 && n.x <= mx2 && n.y + n.height >= my1 && n.y <= my2)
                  .map((n) => n.id);
                const hitEdges = computedRoutes
                  .filter((r) => r.pts.some((pt) => pt.x >= mx1 && pt.x <= mx2 && pt.y >= my1 && pt.y <= my2))
                  .map((r) => r.edge.id);
                setSelectedNodeIds(hitNodes);
                setSelectedEdgeIds(hitEdges);
              }
              setMarqueeBox(null);
            }}
            className={`flex-1 relative overflow-hidden ${lightCanvas ? "bg-slate-100 text-slate-900" : "bg-[#0a0f1c] text-slate-100"}`}
            style={{
              backgroundImage: lightCanvas
                ? "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.14) 1px, transparent 0)"
                : "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.14) 1px, transparent 0)",
              backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
              backgroundPosition: `${pan.x}px ${pan.y}px`,
            }}
          >
            {/* Top-Right Auto-Route Pill */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setAutoRoute((v) => !v);
              }}
              className="absolute top-3 right-3 z-20 px-3 py-1 rounded bg-[#141a24] border border-slate-700 text-[11px] font-semibold text-slate-300 hover:border-blue-500"
            >
              Auto-Route {autoRoute ? "ON" : "OFF"}
            </button>

            {/* Toast Notification */}
            {toast && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 px-4 py-1 rounded-full bg-blue-600 text-white text-xs font-semibold shadow-xl">
                {toast}
              </div>
            )}

            {/* Marquee Drag Box */}
            {marqueeBox && (
              <div
                style={{ left: marqueeBox.left, top: marqueeBox.top, width: marqueeBox.width, height: marqueeBox.height }}
                className="pointer-events-none absolute z-30 border border-blue-400 bg-blue-500/15"
              />
            )}

            {/* World Container */}
            <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "0 0" }} className="absolute inset-0 w-[2200px] h-[1400px]">
              {/* Rooms (EasySchematic Flat Gray Containers) */}
              {activeSheet.rooms.map((room) => {
                const isSel = selectedRoomIds.includes(room.id);
                return (
                  <div
                    key={room.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setContextMenu(null);
                      setSelectedRoomIds([room.id]);
                      setSelectedNodeIds([]);
                      setSelectedNoteIds([]);
                      setSelectedEdgeIds([]);
                      if (room.locked) return;

                      // Record positions of ALL enclosed devices, notes, and wire waypoints so Room drags smoothly as 1 unit!
                      const nodeOrigins = new Map<string, Point2D>();
                      const enclosedIds = new Set<string>();
                      for (const n of activeSheet.nodes) {
                        const cx = n.x + n.width / 2;
                        const cy = n.y + n.height / 2;
                        if (cx >= room.x && cx <= room.x + room.width && cy >= room.y && cy <= room.y + room.height) {
                          nodeOrigins.set(n.id, { x: n.x, y: n.y });
                          enclosedIds.add(n.id);
                        }
                      }
                      const noteOrigins = new Map<string, Point2D>();
                      for (const nt of activeSheet.notes) {
                        if (nt.x >= room.x && nt.x <= room.x + room.width && nt.y >= room.y && nt.y <= room.y + room.height) {
                          noteOrigins.set(nt.id, { x: nt.x, y: nt.y });
                        }
                      }
                      const edgeWaypointOrigins = new Map<string, Point2D[]>();
                      for (const ed of activeSheet.edges) {
                        if (ed.waypoints?.length && enclosedIds.has(ed.from) && enclosedIds.has(ed.to)) {
                          edgeWaypointOrigins.set(ed.id, ed.waypoints.map((w) => ({ ...w })));
                        }
                      }

                      dragRef.current = {
                        kind: "room",
                        id: room.id,
                        sx: e.clientX,
                        sy: e.clientY,
                        ox: room.x,
                        oy: room.y,
                        nodeOrigins,
                        noteOrigins,
                        edgeWaypointOrigins,
                        preDragSnapshot: JSON.parse(JSON.stringify(sheets)),
                      };
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setContextMenu({ kind: "room", x: e.clientX, y: e.clientY, roomId: room.id });
                    }}
                    style={{ left: room.x, top: room.y, width: room.width, height: room.height }}
                    className={`absolute rounded-[4px] ${
                      lightCanvas ? "bg-slate-300/60 border" : "bg-[#5a6372]/55 border"
                    } ${isSel ? "border-blue-400 ring-2 ring-blue-500/40" : "border-slate-400/40"} cursor-move`}
                  >
                    <div className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-200 bg-slate-800/45 flex items-center justify-between">
                      <span className="truncate">{room.name}</span>
                      <div className="flex items-center gap-1.5">
                        {room.locked && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                        <button
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (room.locked) return;
                            updateActiveSheet((s) => ({ ...s, rooms: s.rooms.filter((r) => r.id !== room.id) }), true);
                          }}
                          className="opacity-60 hover:opacity-100"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    {/* Room Bottom-Right Resize Handle */}
                    <div
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        if (room.locked) return;
                        dragRef.current = {
                          kind: "room-resize",
                          id: room.id,
                          sx: e.clientX,
                          sy: e.clientY,
                          ox: 0,
                          oy: 0,
                          origRoomW: room.width,
                          origRoomH: room.height,
                          preDragSnapshot: JSON.parse(JSON.stringify(sheets)),
                        };
                      }}
                      className="absolute right-0 bottom-0 w-3 h-3 cursor-nwse-resize opacity-40 hover:opacity-100 bg-slate-300 rounded-tl"
                      title="Resize Room"
                    />
                  </div>
                );
              })}

              {/* SVG Routed Wires + Line-Jump Hops + Draggable Waypoints */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
                {computedRoutes.map((route, idx) => {
                  const otherVerticalSegs = computedRoutes
                    .slice(0, idx)
                    .flatMap((r) => r.segs.filter((s) => !s.horizontal));
                  const d = buildRoundedSvgPathWithJumps(route.pts, otherVerticalSegs, 6);
                  const isSel = selectedEdgeIds.includes(route.edge.id);
                  const strokeDash =
                    route.edge.lineStyle === "dashed" ? "7 4" : route.edge.lineStyle === "dotted" ? "2 4" : undefined;

                  return (
                    <g key={route.edge.id} className="pointer-events-auto cursor-pointer">
                      {/* Wide invisible click hitbox */}
                      <path
                        d={d}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={12}
                        onPointerDown={(ev) => ev.stopPropagation()}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          if (ev.shiftKey) {
                            setSelectedEdgeIds((prev) =>
                              prev.includes(route.edge.id) ? prev.filter((x) => x !== route.edge.id) : [...prev, route.edge.id]
                            );
                          } else {
                            setSelectedEdgeIds([route.edge.id]);
                            setSelectedNodeIds([]);
                            setSelectedRoomIds([]);
                            setSelectedNoteIds([]);
                          }
                          const rect = canvasRef.current?.getBoundingClientRect();
                          const cx = rect ? (ev.clientX - rect.left - pan.x) / zoom : route.labelPt.x;
                          const cy = rect ? (ev.clientY - rect.top - pan.y) / zoom : route.labelPt.y;
                          setShowInlineSubmenu(false);
                          setShowPatchSubmenu(false);
                          setContextMenu({ kind: "wire", x: ev.clientX, y: ev.clientY, edgeId: route.edge.id, canvasPt: { x: cx, y: cy } });
                        }}
                        onContextMenu={(ev) => {
                          ev.preventDefault();
                          ev.stopPropagation();
                          const rect = canvasRef.current?.getBoundingClientRect();
                          const cx = rect ? (ev.clientX - rect.left - pan.x) / zoom : route.labelPt.x;
                          const cy = rect ? (ev.clientY - rect.top - pan.y) / zoom : route.labelPt.y;
                          setSelectedEdgeIds([route.edge.id]);
                          setShowInlineSubmenu(false);
                          setShowPatchSubmenu(false);
                          setContextMenu({ kind: "wire", x: ev.clientX, y: ev.clientY, edgeId: route.edge.id, canvasPt: { x: cx, y: cy } });
                        }}
                      />
                      <path
                        d={d}
                        fill="none"
                        stroke={route.edge.color}
                        strokeWidth={isSel ? (route.edge.strokeWidth || 1.75) + 1.5 : route.edge.bundleId ? 3.5 : route.edge.strokeWidth || 1.75}
                        strokeDasharray={strokeDash}
                        className="pointer-events-none"
                      />

                      {/* Wire Label / Stub / Bundle Badge */}
                      <text
                        x={route.labelPt.x}
                        y={route.labelPt.y - 5}
                        fill={route.edge.color}
                        fontSize="9"
                        fontWeight="600"
                        textAnchor="middle"
                        className="pointer-events-none select-none"
                      >
                        {route.edge.isStub
                          ? `⇥ ${route.edge.stubLabel || route.edge.cableId || "STUB"}`
                          : route.edge.bundleId
                            ? `[${route.edge.bundleId}] ${route.edge.label}`
                            : route.edge.label}
                      </text>

                      {/* Draggable Routing Handles / Waypoints */}
                      {(route.edge.waypoints || []).map((wp, wIdx) => {
                        const isWpSel = selectedWaypoint?.edgeId === route.edge.id && selectedWaypoint.index === wIdx;
                        return (
                          <rect
                            key={`${route.edge.id}-wp-${wIdx}`}
                            x={wp.x - 5}
                            y={wp.y - 5}
                            width={10}
                            height={10}
                            rx={2}
                            fill={isWpSel ? "#facc15" : "#ffffff"}
                            stroke={route.edge.color}
                            strokeWidth={2}
                            className="cursor-move pointer-events-auto"
                            onPointerDown={(ev) => {
                              ev.stopPropagation();
                              setSelectedWaypoint({ edgeId: route.edge.id, index: wIdx });
                              dragRef.current = {
                                kind: "waypoint",
                                edgeId: route.edge.id,
                                wpIndex: wIdx,
                                sx: ev.clientX,
                                sy: ev.clientY,
                                ox: wp.x,
                                oy: wp.y,
                                preDragSnapshot: JSON.parse(JSON.stringify(sheets)),
                              };
                            }}
                          />
                        );
                      })}
                    </g>
                  );
                })}

                {/* Live Magnetic Wiring Preview Line */}
                {pendingPort && (
                  <line
                    x1={pendingPort.x}
                    y1={pendingPort.y}
                    x2={hoveredPin ? hoveredPin.x : mousePos.x}
                    y2={hoveredPin ? hoveredPin.y : mousePos.y}
                    stroke={
                      hoveredPin
                        ? hoveredPin.compat.level === "error"
                          ? "#ef4444"
                          : hoveredPin.compat.level === "adapter"
                            ? "#eab308"
                            : "#22c55e"
                        : pendingPort.port.color
                    }
                    strokeWidth={2.5}
                    strokeDasharray="5 3"
                  />
                )}
              </svg>

              {/* Magnetic Port Compatibility Tooltip */}
              {pendingPort && hoveredPin && (
                <div
                  style={{ left: hoveredPin.x + 12, top: hoveredPin.y - 26 }}
                  className={`pointer-events-none absolute z-30 px-2 py-0.5 rounded text-[10px] font-bold shadow ${
                    hoveredPin.compat.level === "ok"
                      ? "bg-emerald-600 text-white"
                      : hoveredPin.compat.level === "adapter"
                        ? "bg-amber-500 text-slate-950"
                        : "bg-rose-600 text-white"
                  }`}
                >
                  {hoveredPin.compat.note}
                </div>
              )}

              {/* Compact Pin-Level Device Cards & Inline Adapter Nodes */}
              {activeSheet.nodes
                .filter((n) => !(hideMinorAdapters && n.isInlineAdapter))
                .map((node) => {
                  const isSel = selectedNodeIds.includes(node.id);
                  const ports = node.ports || [];
                  const leftPorts = ports.filter((p) => p.side === "left" || p.side === "top");
                  const rightPorts = ports.filter((p) => p.side === "right" || p.side === "bottom");

                  return (
                    <div
                      key={node.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setContextMenu(null);

                        // Body click while connecting -> auto-snap to first compatible open port!
                        if (pendingPort && pendingPort.nodeId !== node.id && ports.length > 0) {
                          const compatPort =
                            ports.find((p) => checkPortCompat(pendingPort.port.signal, p.signal).level === "ok") || ports[0];
                          completePinConnection(node, compatPort);
                          return;
                        }

                        let activeSelection = selectedNodeIds;
                        if (e.shiftKey) {
                          activeSelection = selectedNodeIds.includes(node.id)
                            ? selectedNodeIds.filter((x) => x !== node.id)
                            : [...selectedNodeIds, node.id];
                          setSelectedNodeIds(activeSelection);
                        } else if (!selectedNodeIds.includes(node.id)) {
                          activeSelection = [node.id];
                          setSelectedNodeIds(activeSelection);
                        }
                        setSelectedRoomIds([]);
                        setSelectedNoteIds([]);
                        setSelectedEdgeIds([]);
                        if (node.locked) return;

                        const nodeOrigins = new Map<string, Point2D>();
                        for (const id of activeSelection) {
                          const target = activeSheet.nodes.find((x) => x.id === id);
                          if (target) nodeOrigins.set(id, { x: target.x, y: target.y });
                        }
                        dragRef.current = {
                          kind: "nodes",
                          id: node.id,
                          sx: e.clientX,
                          sy: e.clientY,
                          ox: node.x,
                          oy: node.y,
                          nodeOrigins,
                          preDragSnapshot: JSON.parse(JSON.stringify(sheets)),
                        };
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setSelectedNodeIds([node.id]);
                        setContextMenu({ kind: "node", x: e.clientX, y: e.clientY, nodeId: node.id });
                      }}
                      style={{ left: node.x, top: node.y, width: node.width, minHeight: node.height }}
                      className={`absolute rounded-[4px] bg-[#141a24] border shadow-lg cursor-move ${
                        node.isInlineAdapter ? "border-amber-400/70" : isSel ? "border-blue-400 ring-2 ring-blue-500/40" : "border-slate-700"
                      }`}
                    >
                      <div className="px-2 py-1 bg-[#0e131d] border-b border-slate-800 flex items-center justify-between text-[10px]">
                        <span className="font-bold text-slate-100 truncate">{node.label}</span>
                        <div className="flex items-center gap-1 ml-1 shrink-0">
                          {node.locked && <Lock className="w-2.5 h-2.5 text-amber-300" />}
                          <span className="text-[8px] text-sky-400 uppercase">{node.locationTag || "AV"}</span>
                        </div>
                      </div>

                      {/* Pin Rows */}
                      <div className="flex justify-between py-1 text-[8.5px] font-mono">
                        <div className="space-y-0.5">
                          {leftPorts.map((p) => (
                            <button
                              key={p.id}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => handlePinClick(e, node, p)}
                              onMouseEnter={() => {
                                if (!pendingPort || pendingPort.nodeId === node.id) return;
                                const coords = getPinCoords(node, p);
                                setHoveredPin({
                                  nodeId: node.id,
                                  port: p,
                                  x: coords.x,
                                  y: coords.y,
                                  compat: checkPortCompat(pendingPort.port.signal, p.signal),
                                });
                              }}
                              onMouseLeave={() => setHoveredPin(null)}
                              className="flex items-center gap-1 -ml-1 hover:text-white text-slate-300"
                            >
                              <span className="w-2 h-2 rounded-full border border-slate-950 shrink-0" style={{ backgroundColor: p.color }} />
                              <span>{p.name}</span>
                            </button>
                          ))}
                        </div>
                        <div className="space-y-0.5 text-right">
                          {rightPorts.map((p) => (
                            <button
                              key={p.id}
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={(e) => handlePinClick(e, node, p)}
                              onMouseEnter={() => {
                                if (!pendingPort || pendingPort.nodeId === node.id) return;
                                const coords = getPinCoords(node, p);
                                setHoveredPin({
                                  nodeId: node.id,
                                  port: p,
                                  x: coords.x,
                                  y: coords.y,
                                  compat: checkPortCompat(pendingPort.port.signal, p.signal),
                                });
                              }}
                              onMouseLeave={() => setHoveredPin(null)}
                              className="flex items-center justify-end gap-1 -mr-1 hover:text-white text-slate-300 w-full"
                            >
                              <span>{p.name}</span>
                              <span className="w-2 h-2 rounded-full border border-slate-950 shrink-0" style={{ backgroundColor: p.color }} />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}

              {/* Cream Sticky Notes inside Schematic (Selectable, Lockable, Deletable via Keyboard!) */}
              {activeSheet.notes.map((n) => {
                const isSel = selectedNoteIds.includes(n.id);
                return (
                  <div
                    key={n.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setContextMenu(null);
                      setSelectedNoteIds([n.id]);
                      setSelectedNodeIds([]);
                      setSelectedRoomIds([]);
                      setSelectedEdgeIds([]);
                      if (n.locked) return;
                      dragRef.current = {
                        kind: "note",
                        id: n.id,
                        sx: e.clientX,
                        sy: e.clientY,
                        ox: n.x,
                        oy: n.y,
                        preDragSnapshot: JSON.parse(JSON.stringify(sheets)),
                      };
                    }}
                    style={{ left: n.x, top: n.y, width: n.width || 200 }}
                    className={`absolute rounded bg-[#fef3c7] text-slate-900 p-2 shadow-xl text-[10px] cursor-move border ${
                      isSel ? "border-blue-600 ring-2 ring-blue-500/40" : "border-amber-300"
                    }`}
                  >
                    <div className="flex justify-between items-center font-bold mb-0.5">
                      <span>Note</span>
                      <div className="flex items-center gap-1">
                        <button
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() =>
                            updateActiveSheet(
                              (s) => ({
                                ...s,
                                notes: s.notes.map((x) => (x.id === n.id ? { ...x, locked: !x.locked } : x)),
                              }),
                              true
                            )
                          }
                          title={n.locked ? "Unlock Note" : "Lock Note"}
                        >
                          {n.locked ? <Lock className="w-3 h-3 text-amber-700" /> : <Unlock className="w-3 h-3 opacity-50" />}
                        </button>
                        <button
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (n.locked) return;
                            updateActiveSheet((s) => ({ ...s, notes: s.notes.filter((x) => x.id !== n.id) }), true);
                          }}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={n.text}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          notes: s.notes.map((x) => (x.id === n.id ? { ...x, text: e.target.value } : x)),
                        }))
                      }
                      rows={4}
                      className="w-full bg-transparent resize-none focus:outline-none leading-tight"
                    />
                  </div>
                );
              })}
            </div>

            {/* Bottom-Left Interactive Minimap */}
            {showMinimap && (
              <div className="absolute bottom-3 left-3 w-44 h-28 rounded bg-[#0d1322]/95 border border-slate-700 p-1.5 z-20 overflow-hidden shadow-xl">
                <div className="flex items-center justify-between text-[8px] uppercase text-slate-400 mb-0.5">
                  <span>Minimap</span>
                  <button onClick={() => setShowMinimap(false)} className="hover:text-white">✕</button>
                </div>
                <div className="relative w-full h-full pointer-events-none">
                  {activeSheet.rooms.map((r) => (
                    <div
                      key={r.id}
                      style={{ left: r.x * 0.1, top: r.y * 0.1, width: r.width * 0.1, height: r.height * 0.1 }}
                      className="absolute bg-slate-500/45 border border-slate-400/50"
                    />
                  ))}
                  {activeSheet.nodes.map((n) => (
                    <div
                      key={n.id}
                      style={{ left: n.x * 0.1, top: n.y * 0.1, width: Math.max(6, n.width * 0.1), height: Math.max(4, n.height * 0.1) }}
                      className="absolute bg-blue-500/80"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Bottom-Right Viewport Controls */}
            <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-1 bg-[#141a24] border border-slate-700 rounded-lg p-1 text-xs shadow-xl">
              <button onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))} className="p-1 hover:bg-slate-800 rounded" title="Zoom In"><ZoomIn className="w-3.5 h-3.5" /></button>
              <button onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.1).toFixed(2))))} className="p-1 hover:bg-slate-800 rounded" title="Zoom Out"><ZoomOut className="w-3.5 h-3.5" /></button>
              <button onClick={() => { setZoom(0.9); setPan({ x: 32, y: 18 }); }} className="p-1 hover:bg-slate-800 rounded" title="Fit to Screen"><Maximize2 className="w-3.5 h-3.5" /></button>
              <button onClick={() => setGridSnap((v) => !v)} className={`p-1 rounded ${gridSnap ? "text-blue-400 bg-slate-800" : "hover:bg-slate-800"}`} title="Toggle Grid Snap"><Grid className="w-3.5 h-3.5" /></button>
            </div>
          </div>
        )}

        {/* Right Collapsible Dock Content */}
        {rightDrawer && (
          <aside className="w-72 bg-[#0d1322] border-l border-slate-800 p-3 flex flex-col gap-3 text-xs z-20 overflow-y-auto shrink-0">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 font-bold uppercase text-[10px] tracking-wider">
              <span>{rightDrawer}</span>
              <button onClick={() => setRightDrawer(null)} title="Minimize Dock">✕</button>
            </div>

            {rightDrawer === "inspector" && (
              selectedEdge ? (
                <div className="space-y-2.5">
                  <div className="font-bold text-blue-400 uppercase text-[10px]">Selected Connection</div>
                  <input
                    value={selectedEdge.cableId || ""}
                    onChange={(e) => updateEdgeAcrossProject(selectedEdge.id, { cableId: e.target.value })}
                    placeholder="Cable ID (e.g. V001)"
                    className="w-full px-2 py-1.5 rounded bg-[#141a24] border border-slate-700 font-mono"
                  />
                  <input
                    value={selectedEdge.label}
                    onChange={(e) => updateEdgeAcrossProject(selectedEdge.id, { label: e.target.value })}
                    placeholder="Signal Label"
                    className="w-full px-2 py-1.5 rounded bg-[#141a24] border border-slate-700"
                  />
                  <input
                    value={selectedEdge.cableModel || ""}
                    onChange={(e) => updateEdgeAcrossProject(selectedEdge.id, { cableModel: e.target.value })}
                    placeholder="Cable Model / Part #"
                    className="w-full px-2 py-1.5 rounded bg-[#141a24] border border-slate-700"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={selectedEdge.lineStyle || "solid"}
                      onChange={(e) => updateEdgeAcrossProject(selectedEdge.id, { lineStyle: e.target.value as SchematicEdge["lineStyle"] })}
                      className="px-2 py-1 rounded bg-[#141a24] border border-slate-700"
                    >
                      <option value="solid">Solid Line</option>
                      <option value="dashed">Dashed Line</option>
                      <option value="dotted">Dotted Line</option>
                    </select>
                    <input
                      type="color"
                      value={selectedEdge.color}
                      onChange={(e) => updateEdgeAcrossProject(selectedEdge.id, { color: e.target.value })}
                      className="w-full h-7 rounded bg-[#141a24] border border-slate-700"
                    />
                  </div>
                  <button
                    onClick={() => updateEdgeAcrossProject(selectedEdge.id, { waypoints: undefined })}
                    className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-semibold"
                  >
                    Reset Route to A* Auto
                  </button>
                  <button
                    onClick={deleteAllSelected}
                    className="w-full py-1.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-300 font-semibold"
                  >
                    Delete Connection (Del)
                  </button>
                </div>
              ) : selectedNode ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-400 uppercase text-[10px]">Selected Device</span>
                    <button
                      onClick={() =>
                        updateActiveSheet(
                          (s) => ({
                            ...s,
                            nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, locked: !n.locked } : n)),
                          }),
                          true
                        )
                      }
                      className="px-2 py-0.5 rounded bg-[#141a24] border border-slate-700 inline-flex items-center gap-1"
                    >
                      {selectedNode.locked ? <Lock className="w-3 h-3 text-amber-300" /> : <Unlock className="w-3 h-3" />}
                      {selectedNode.locked ? "Locked" : "Unlocked"}
                    </button>
                  </div>
                  <input
                    value={selectedNode.label}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({
                        ...s,
                        nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n)),
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#141a24] border border-slate-700 font-bold"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      value={selectedNode.locationTag || ""}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, locationTag: e.target.value } : n)),
                        }))
                      }
                      placeholder="Location Tag"
                      className="px-2 py-1 rounded bg-[#141a24] border border-slate-700"
                    />
                    <input
                      value={selectedNode.ipAddress || ""}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, ipAddress: e.target.value } : n)),
                        }))
                      }
                      placeholder="IP Address"
                      className="px-2 py-1 rounded bg-[#141a24] border border-slate-700 font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div>
                      <span className="text-[9px] text-slate-400">RU</span>
                      <input
                        type="number"
                        value={selectedNode.rackUnits || 0}
                        onChange={(e) =>
                          updateActiveSheet((s) => ({
                            ...s,
                            nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, rackUnits: Number(e.target.value) } : n)),
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#141a24] border border-slate-700 font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400">Watts</span>
                      <input
                        type="number"
                        value={selectedNode.powerWatts || 0}
                        onChange={(e) =>
                          updateActiveSheet((s) => ({
                            ...s,
                            nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, powerWatts: Number(e.target.value) } : n)),
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#141a24] border border-slate-700 font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-[9px] text-slate-400">Cost $</span>
                      <input
                        type="number"
                        value={selectedNode.unitCostUSD || 0}
                        onChange={(e) =>
                          updateActiveSheet((s) => ({
                            ...s,
                            nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, unitCostUSD: Number(e.target.value) } : n)),
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#141a24] border border-slate-700 font-mono"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedNode.venueProvided)}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, venueProvided: e.target.checked } : n)),
                        }))
                      }
                    />
                    <span>Venue / Client Provided Gear</span>
                  </label>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      onClick={() => setSwapTargetNodeId(selectedNode.id)}
                      className="py-1.5 rounded bg-slate-800 hover:bg-blue-600 text-white font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <ArrowRightLeft className="w-3 h-3" /> Swap Device
                    </button>
                    <button
                      onClick={() => setSlotsTargetNodeId(selectedNode.id)}
                      className="py-1.5 rounded bg-slate-800 hover:bg-cyan-600 text-white font-semibold inline-flex items-center justify-center gap-1"
                    >
                      <Cpu className="w-3 h-3" /> Exp. Slots
                    </button>
                  </div>

                  <button onClick={() => copySelectionToClipboard(false)} className="w-full py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold">
                    Copy Device for Other Canvas
                  </button>
                  <button onClick={deleteAllSelected} className="w-full py-1.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-300 font-semibold">
                    Delete Device (Del)
                  </button>
                </div>
              ) : selectedRoom ? (
                <div className="space-y-2">
                  <div className="font-bold text-sky-400 uppercase text-[10px]">Selected Room Container</div>
                  <input
                    value={selectedRoom.name}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({
                        ...s,
                        rooms: s.rooms.map((r) => (r.id === selectedRoom.id ? { ...r, name: e.target.value } : r)),
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#141a24] border border-slate-700 font-bold"
                  />
                  <button
                    onClick={() =>
                      updateActiveSheet(
                        (s) => ({
                          ...s,
                          rooms: s.rooms.map((r) => (r.id === selectedRoom.id ? { ...r, locked: !r.locked } : r)),
                        }),
                        true
                      )
                    }
                    className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 font-semibold"
                  >
                    {selectedRoom.locked ? "Unlock Room" : "Lock Room"}
                  </button>
                  <button onClick={deleteAllSelected} className="w-full py-1.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-300 font-semibold">
                    Delete Room (Del)
                  </button>
                </div>
              ) : (
                <div className="opacity-60">Click any Device, Wire, Room, or Note on the schematic to inspect or edit metadata.</div>
              )
            )}

            {rightDrawer === "cables" && (
              <div className="space-y-2">
                <button onClick={() => exportDetailedCableCsv(allProjectEdges, allProjectNodes, activeSheet.name)} className="w-full py-1.5 rounded bg-emerald-600 text-white font-semibold inline-flex items-center justify-center gap-1">
                  <Download className="w-3.5 h-3.5" /> Export Cable Schedule CSV
                </button>
                {activeSheet.edges.map((e, idx) => (
                  <div
                    key={e.id}
                    onClick={() => {
                      setSelectedEdgeIds([e.id]);
                      setRightDrawer("inspector");
                    }}
                    className="p-2 rounded bg-[#141a24] border border-slate-800 hover:border-blue-500 cursor-pointer text-[11px]"
                  >
                    <div className="font-bold" style={{ color: e.color }}>{e.cableId || `CBL-${100 + idx}`} • {e.label}</div>
                    <div className="opacity-70 truncate">
                      {activeSheet.nodes.find((n) => n.id === e.from)?.label} → {activeSheet.nodes.find((n) => n.id === e.to)?.label}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {rightDrawer === "rack" && (
              <div className="space-y-2">
                <button onClick={() => { setActiveSheetId("sheet-rack"); setRightDrawer(null); }} className="w-full py-1.5 rounded bg-blue-600 text-white font-bold">
                  Open Full Rack Elevation Sheet →
                </button>
                {allProjectNodes
                  .filter((n) => (n.rackUnits || 0) > 0 || n.rackId)
                  .map((d, i) => (
                    <div key={d.id} className="p-2 rounded bg-[#141a24] border-l-4 border-blue-500 flex justify-between">
                      <span className="truncate font-semibold">{d.label}</span>
                      <span className="text-amber-300 font-mono">U{d.rackU || i + 1} ({d.rackUnits || 1}U)</span>
                    </div>
                  ))}
              </div>
            )}

            {rightDrawer === "patch" && (
              <div className="space-y-2">
                <button onClick={() => { setActiveSheetId("sheet-patch"); setRightDrawer(null); }} className="w-full py-1.5 rounded bg-blue-600 text-white font-bold">
                  Open Patch Bay &amp; Strip Printer →
                </button>
                {patchPanels.map((p) => (
                  <div key={p.id} className="p-2 rounded bg-[#141a24] border border-slate-800">
                    <div className="font-bold">{p.name}</div>
                    <div className="text-slate-400 text-[10px]">{p.portCount} Ports • {p.roomName}</div>
                  </div>
                ))}
              </div>
            )}

            {rightDrawer === "bom" && (
              <div className="space-y-2">
                <button onClick={() => setShowReportsModal(true)} className="w-full py-1.5 rounded bg-blue-600 text-white font-bold">
                  Open Full BOM / Power / Network Reports
                </button>
                <button onClick={() => exportBomCsv(allProjectNodes, racks, activeSheet.name)} className="w-full py-1.5 rounded bg-emerald-600 text-white font-semibold">
                  Download BOM CSV
                </button>
                <div className="p-2 rounded bg-[#141a24] border border-slate-800 space-y-1 text-[11px]">
                  <div className="flex justify-between"><span>Devices</span><strong>{allProjectNodes.length}</strong></div>
                  <div className="flex justify-between"><span>Cables</span><strong>{allProjectEdges.length}</strong></div>
                  <div className="flex justify-between">
                    <span>Total Load</span>
                    <strong className="text-amber-300">{allProjectNodes.reduce((s, n) => s + (n.powerWatts || 0), 0)} W</strong>
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* Far-Right Vertical Tab Rail (Matching Image 2 rotated strips) */}
        <div className="w-7 bg-[#0d1322] border-l border-slate-800 flex flex-col items-center py-3 gap-5 text-[9px] font-bold tracking-widest text-slate-400 shrink-0 z-20">
          {(
            [
              { id: "inspector", label: "INSPECTOR", icon: <Sliders className="w-3 h-3" /> },
              { id: "cables", label: "CABLES", icon: <Cable className="w-3 h-3" /> },
              { id: "rack", label: "RACK", icon: <Server className="w-3 h-3" /> },
              { id: "patch", label: "PATCH BAY", icon: <Waypoints className="w-3 h-3" /> },
              { id: "bom", label: "BOM", icon: <FileText className="w-3 h-3" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setRightDrawer(rightDrawer === t.id ? null : t.id)}
              className={`[writing-mode:vertical-rl] hover:text-white flex items-center gap-1 ${
                rightDrawer === t.id ? "text-blue-400" : ""
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Single Active Context Menu (Never Stacks!) */}
      {contextMenu && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            left: Math.min(contextMenu.x, typeof window !== "undefined" ? window.innerWidth - 260 : contextMenu.x),
            top: Math.min(contextMenu.y, typeof window !== "undefined" ? window.innerHeight - 310 : contextMenu.y),
          }}
          className="fixed z-[85] w-60 bg-[#111827] border border-slate-600 rounded-xl shadow-2xl p-1.5 text-xs text-slate-200 space-y-0.5"
        >
          {contextMenu.kind === "wire" && contextEdge && (
            <>
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 border-b border-slate-800 flex justify-between">
                <span>Wire: {contextEdge.cableId || contextEdge.label}</span>
                <button onClick={() => setContextMenu(null)}>✕</button>
              </div>
              <button
                onClick={() => addWaypointToEdge(contextEdge.id, contextMenu.canvasPt)}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2"
              >
                <Waypoints className="w-3.5 h-3.5 text-amber-400" /> + Add Routing Handle / Waypoint
              </button>
              <button
                onClick={() => {
                  setShowInlineSubmenu((v) => !v);
                  setShowPatchSubmenu(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2"><Plus className="w-3.5 h-3.5 text-emerald-400" /> Insert Inline Device</span>
                <ChevronRight className="w-3 h-3" />
              </button>
              {showInlineSubmenu && (
                <div className="mx-1 p-1.5 rounded-lg bg-[#0d1322] border border-slate-700 space-y-1 max-h-48 overflow-y-auto">
                  <input
                    value={inlineSearch}
                    onChange={(e) => setInlineSearch(e.target.value)}
                    placeholder="Filter adapters..."
                    className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px]"
                  />
                  {INLINE_ADAPTER_PRESETS.filter(
                    (a) => !inlineSearch.trim() || a.model.toLowerCase().includes(inlineSearch.toLowerCase())
                  ).map((a) => (
                    <button
                      key={a.id}
                      onClick={() => insertInlineDeviceOnEdge(contextEdge.id, a)}
                      className="w-full px-2 py-1 rounded hover:bg-blue-600/30 text-left text-[11px] truncate"
                    >
                      {a.model}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={() => {
                  setShowPatchSubmenu((v) => !v);
                  setShowInlineSubmenu(false);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center justify-between"
              >
                <span className="inline-flex items-center gap-2"><Server className="w-3.5 h-3.5 text-sky-400" /> Route via Virtual Patch Bay</span>
                <ChevronRight className="w-3 h-3" />
              </button>
              {showPatchSubmenu && (
                <div className="mx-1 p-1.5 rounded-lg bg-[#0d1322] border border-slate-700 space-y-1">
                  {patchPanels.map((pp) => (
                    <button
                      key={pp.id}
                      onClick={() => {
                        const nextJack = ((contextEdge.patchHops?.length || 0) + 1) * 2;
                        updateActiveSheet(
                          (s) => ({
                            ...s,
                            edges: s.edges.map((e) =>
                              e.id === contextEdge.id
                                ? {
                                    ...e,
                                    patchHops: [...(e.patchHops || []), { panelId: pp.id, panelName: pp.name, portIndex: nextJack }],
                                  }
                                : e
                            ),
                          }),
                          true
                        );
                        setContextMenu(null);
                        notify(`Routed through ${pp.name} Jack #${nextJack}`);
                      }}
                      className="w-full px-2 py-1 rounded hover:bg-blue-600/30 text-left text-[11px]"
                    >
                      + Hop: {pp.name}
                    </button>
                  ))}
                </div>
              )}

              <button
                onClick={() => {
                  updateActiveSheet(
                    (s) => ({
                      ...s,
                      edges: s.edges.map((e) =>
                        e.id === contextEdge.id ? { ...e, isStub: !e.isStub, stubLabel: `TO ${e.cableId}` } : e
                      ),
                    }),
                    true
                  );
                  setContextMenu(null);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2"
              >
                <Scissors className="w-3.5 h-3.5 text-purple-400" /> {contextEdge.isStub ? "Restore Full Wire" : "Convert to Stub / Break"}
              </button>

              {selectedEdgeIds.length >= 2 && (
                <button
                  onClick={bundleSelectedWires}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2"
                >
                  <Combine className="w-3.5 h-3.5 text-indigo-400" /> Bundle {selectedEdgeIds.length} Wires
                </button>
              )}

              <button
                onClick={() => {
                  updateActiveSheet(
                    (s) => ({ ...s, edges: s.edges.map((e) => (e.id === contextEdge.id ? { ...e, waypoints: undefined } : e)) }),
                    true
                  );
                  setContextMenu(null);
                  notify("Reset route to clean A* auto-path");
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-400" /> Reset Route
              </button>

              <button
                onClick={() => {
                  setRightDrawer("inspector");
                  setContextMenu(null);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2"
              >
                <Sliders className="w-3.5 h-3.5 text-blue-400" /> Edit Signal / Style / Properties
              </button>

              <div className="border-t border-slate-800 my-0.5" />
              <button
                onClick={deleteAllSelected}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-600/30 text-rose-300 text-left flex items-center gap-2 font-semibold"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete Wire (Del)
              </button>
            </>
          )}

          {contextMenu.kind === "node" && (
            <>
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 border-b border-slate-800 flex justify-between">
                <span>Device Actions</span>
                <button onClick={() => setContextMenu(null)}>✕</button>
              </div>
              <button onClick={() => { setSwapTargetNodeId(contextMenu.nodeId); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2">
                <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" /> Swap Device &amp; Migrate Wires
              </button>
              <button onClick={() => { setSlotsTargetNodeId(contextMenu.nodeId); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" /> Add Expansion / SFP Card
              </button>
              <button onClick={() => { setRightDrawer("inspector"); setContextMenu(null); }} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2">
                <Sliders className="w-3.5 h-3.5 text-slate-300" /> Properties &amp; IP/VLAN
              </button>
              <button
                onClick={() => {
                  updateActiveSheet(
                    (s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === contextMenu.nodeId ? { ...n, locked: !n.locked } : n)) }),
                    true
                  );
                  setContextMenu(null);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" /> Toggle Lock
              </button>
              <button onClick={deleteAllSelected} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-600/30 text-rose-300 text-left flex items-center gap-2 font-semibold">
                <Trash2 className="w-3.5 h-3.5" /> Delete Device (Del)
              </button>
            </>
          )}

          {contextMenu.kind === "room" && (
            <>
              <div className="px-2 py-1 text-[10px] font-bold text-slate-400 border-b border-slate-800 flex justify-between">
                <span>Room Actions</span>
                <button onClick={() => setContextMenu(null)}>✕</button>
              </div>
              <button
                onClick={() => {
                  updateActiveSheet(
                    (s) => ({ ...s, rooms: s.rooms.map((r) => (r.id === contextMenu.roomId ? { ...r, locked: !r.locked } : r)) }),
                    true
                  );
                  setContextMenu(null);
                }}
                className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 text-left flex items-center gap-2"
              >
                <Lock className="w-3.5 h-3.5 text-amber-300" /> Toggle Lock Room
              </button>
              <button onClick={deleteAllSelected} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-600/30 text-rose-300 text-left flex items-center gap-2 font-semibold">
                <Trash2 className="w-3.5 h-3.5" /> Delete Room Container (Del)
              </button>
            </>
          )}
        </div>
      )}

      {/* Hidden Project Loader */}
      <input
        ref={importJsonRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const parsed = JSON.parse(await f.text());
            if (Array.isArray(parsed.sheets)) {
              setSheets(parsed.sheets);
              if (Array.isArray(parsed.racks)) setRacks(parsed.racks);
              if (Array.isArray(parsed.patchPanels)) setPatchPanels(parsed.patchPanels);
              notify("Loaded project JSON");
            }
          } catch {
            notify("Invalid schematic JSON file");
          }
          e.target.value = "";
        }}
      />

      {/* Modals */}
      <CustomDeviceBuilderModal
        open={showBuilderModal}
        onClose={() => setShowBuilderModal(false)}
        onCreate={(tmpl, place, saveAsTmpl) => {
          if (saveAsTmpl) {
            setUserTemplates((prev) => [...prev, { ...tmpl, category: "USER TEMPLATES" }]);
          }
          if (place) dropTemplateDevice(tmpl);
        }}
      />

      <SwapDeviceModal
        open={Boolean(swapTargetNodeId)}
        onClose={() => setSwapTargetNodeId(null)}
        targetNode={activeSheet.nodes.find((n) => n.id === swapTargetNodeId) || null}
        connectedEdges={activeSheet.edges.filter((e) => e.from === swapTargetNodeId || e.to === swapTargetNodeId)}
        catalog={fullCatalog}
        onConfirmSwap={(replacement, portMapping) => {
          const oldNode = activeSheet.nodes.find((n) => n.id === swapTargetNodeId);
          if (!oldNode) return;
          const newPorts = replacement.ports.map((p) => ({ ...p, id: `${oldNode.id}-${p.id}` }));
          updateActiveSheet(
            (s) => ({
              ...s,
              nodes: s.nodes.map((n) =>
                n.id === oldNode.id
                  ? {
                      ...n,
                      label: `${replacement.brand} ${replacement.model}`,
                      manufacturer: replacement.brand,
                      modelName: replacement.model,
                      ports: newPorts,
                      height: Math.max(70, 38 + Math.max(1, newPorts.length / 2) * 18),
                    }
                  : n
              ),
              edges: s.edges.map((ed) => ({
                ...ed,
                fromPortId:
                  ed.from === oldNode.id && ed.fromPortId && portMapping[ed.fromPortId]
                    ? `${oldNode.id}-${portMapping[ed.fromPortId]}`
                    : ed.fromPortId,
                toPortId:
                  ed.to === oldNode.id && ed.toPortId && portMapping[ed.toPortId]
                    ? `${oldNode.id}-${portMapping[ed.toPortId]}`
                    : ed.toPortId,
              })),
            }),
            true
          );
          notify(`Swapped to ${replacement.brand} ${replacement.model} with mapped wires`);
        }}
      />

      <ExpansionSlotsModal
        open={Boolean(slotsTargetNodeId)}
        onClose={() => setSlotsTargetNodeId(null)}
        node={activeSheet.nodes.find((n) => n.id === slotsTargetNodeId) || null}
        onAddCardPorts={(cardName, extraPorts) => {
          updateActiveSheet(
            (s) => ({
              ...s,
              nodes: s.nodes.map((n) =>
                n.id === slotsTargetNodeId
                  ? {
                      ...n,
                      ports: [...(n.ports || []), ...extraPorts],
                      height: n.height + extraPorts.length * 16,
                      expansionSlots: [
                        ...(n.expansionSlots || []),
                        { id: `slot-${Date.now()}`, label: cardName, cardName, portsAdded: extraPorts },
                      ],
                    }
                  : n
              ),
            }),
            true
          );
          notify(`Installed ${cardName}`);
        }}
      />

      <ReportsModal
        open={showReportsModal}
        onClose={() => setShowReportsModal(false)}
        nodes={allProjectNodes}
        edges={allProjectEdges}
        rooms={allProjectRooms}
        racks={racks}
        panels={patchPanels}
        projectName={activeSheet.name}
      />
    </div>
  );
}
