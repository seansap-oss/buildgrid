"use client";

import { create } from "zustand";
import {
  addEdge,
  reconnectEdge as xyReconnectEdge,
  type Connection,
  type Edge,
  type EdgeChangeset,
  type Node,
  type NodeChangeset,
} from "@xyflow/react";
import type { CanvasEdge, CanvasNode, NodePort } from "@/data/museumPilot";
import {
  buildSystemTemplate,
  checkSignalCompatibility,
  createDemoSchematicGraph,
  DEFAULT_PREFERENCES,
  DEFAULT_SHOW_INFO,
  DEFAULT_SIGNAL_COLORS,
  DEFAULT_VIEW_OPTIONS,
  DEVICE_TEMPLATES,
  SIGNAL_MAP,
} from "../catalog";
import type {
  CrossingArc,
  DeviceTemplate,
  LineStyle,
  PageKind,
  PatchBayDefinition,
  PatchJack,
  Point2D,
  PortDef,
  RackDefinition,
  SchematicEdgeData,
  SchematicNodeData,
  SchematicPage,
  SchematicPreferences,
  ShapeKind,
  ShowInfo,
  ViewOptions,
} from "../types";

const STORAGE_KEY = "buildgrid_schematics_studio_v2";

interface GraphSnapshot {
  nodesByPage: Record<string, Node<SchematicNodeData>[]>;
  edgesByPage: Record<string, Edge<SchematicEdgeData>[]>;
}

interface SchematicState {
  documentTitle: string;
  activePageId: string;
  pages: SchematicPage[];
  nodesByPage: Record<string, Node<SchematicNodeData>[]>;
  edgesByPage: Record<string, Edge<SchematicEdgeData>[]>;
  racks: RackDefinition[];
  patchBays: PatchBayDefinition[];
  customDevices: DeviceTemplate[];
  showInfo: ShowInfo;
  viewOptions: ViewOptions;
  preferences: SchematicPreferences;
  signalColors: Record<string, string>;
  undoStack: GraphSnapshot[];
  redoStack: GraphSnapshot[];
  clipboard: {
    nodes: Node<SchematicNodeData>[];
    edges: Edge<SchematicEdgeData>[];
  } | null;
  statusToast: string | null;

  hydrateFromStorage: () => void;
  persistToStorage: () => void;
  setToast: (msg: string | null) => void;
  setDocumentTitle: (title: string) => void;
  resetToDemo: () => void;
  newBlankProject: () => void;
  loadSystemTemplate: (templateId: string) => void;

  setActivePage: (pageId: string) => void;
  addPage: (kind: PageKind, title?: string) => void;
  renamePage: (pageId: string, title: string) => void;
  deletePage: (pageId: string) => void;
  updatePagePaper: (pageId: string, paperSize: SchematicPage["paperSize"], orientation: SchematicPage["orientation"]) => void;

  pushHistory: () => void;
  undo: () => void;
  redo: () => void;
  onNodesChange: (changes: NodeChangeset<Node<SchematicNodeData>>) => void;
  onEdgesChange: (changes: EdgeChangeset<Edge<SchematicEdgeData>>) => void;
  onConnect: (connection: Connection) => void;
  onReconnectEdge: (oldEdge: Edge<SchematicEdgeData>, newConn: Connection) => void;
  flipEdgeDirection: (edgeId: string) => void;
  applyBatchRoutes: (pageId: string, routes: Record<string, Point2D[]>, crossings: Record<string, CrossingArc[]>) => void;
  resetAllRoutes: () => void;

  addDeviceFromTemplate: (tmpl: DeviceTemplate, position?: { x: number; y: number }) => void;
  addRoom: (position?: { x: number; y: number }) => void;
  addNote: (position?: { x: number; y: number }) => void;
  addShape: (shapeKind: ShapeKind, position?: { x: number; y: number }) => void;
  addCustomDevice: (tmpl: DeviceTemplate, placeOnCanvas?: boolean) => void;
  updateNodeData: (nodeId: string, patch: Partial<SchematicNodeData>) => void;
  updateEdgeData: (edgeId: string, patch: Partial<SchematicEdgeData>) => void;
  editDevicePorts: (nodeId: string, ports: PortDef[]) => void;
  swapDeviceTemplate: (nodeId: string, tmpl: DeviceTemplate) => void;
  bringToFront: (nodeId: string) => void;
  sendToBack: (nodeId: string) => void;

  selectAll: () => void;
  deleteSelected: () => void;
  copySelected: () => void;
  pasteClipboard: () => void;
  duplicateSelected: () => void;
  alignSelected: (mode: "left" | "center" | "right" | "top" | "middle" | "bottom" | "distributeH" | "distributeV") => void;

  updateViewOptions: (patch: Partial<ViewOptions>) => void;
  updatePreferences: (patch: Partial<SchematicPreferences>) => void;
  toggleSignalHidden: (signalId: string) => void;
  toggleSignalPinned: (signalId: string) => void;
  setSignalLineStyle: (signalId: string, style: LineStyle) => void;
  updateShowInfo: (patch: Partial<ShowInfo>) => void;
  addCustomShowField: () => void;
  updateCustomShowField: (id: string, field: "label" | "value", val: string) => void;
  removeCustomShowField: (id: string) => void;
  setSignalColor: (signalId: string, color: string) => void;
  resetSignalColors: () => void;

  addRackUnitPlacement: (rackId: string, nodeId: string, uStart?: number) => void;
  addRackAccessory: (rackId: string, label: string, uHeight: number, color: string, uStart?: number) => void;
  moveRackPlacement: (rackId: string, instanceId: string, newUStart: number) => void;
  removeRackPlacement: (rackId: string, instanceId: string) => void;
  autoPopulateRack: (rackId: string) => void;
  updatePatchJack: (patchBayId: string, jackIndex: number, patch: Partial<PatchJack>) => void;

  loadProjectJson: (raw: unknown) => boolean;
  importDeviceArchive: (raw: unknown) => number;
  importCableScheduleCsv: (csvText: string) => number;
  toBuildGridCanvasPayload: () => { nodes: CanvasNode[]; edges: CanvasEdge[] };
}

function createInitialData() {
  const demo = createDemoSchematicGraph();
  const pages: SchematicPage[] = [
    { id: "page-1", title: "Schematic 1", kind: "schematic" },
    { id: "page-rack-1", title: "Rack Elevation", kind: "rack" },
    { id: "page-patch-1", title: "Patch Bay", kind: "patchbay" },
    { id: "page-print-1", title: "Print Sheet 1", kind: "print", paperSize: "A3", orientation: "landscape" },
  ];
  return {
    documentTitle: "BuildGrid Production Schematic",
    activePageId: "page-1",
    pages,
    nodesByPage: { "page-1": demo.nodes },
    edgesByPage: { "page-1": demo.edges },
    racks: demo.racks,
    patchBays: demo.patchBays,
    customDevices: [] as DeviceTemplate[],
    showInfo: { ...DEFAULT_SHOW_INFO },
    viewOptions: { ...DEFAULT_VIEW_OPTIONS },
    preferences: { ...DEFAULT_PREFERENCES },
    signalColors: { ...DEFAULT_SIGNAL_COLORS },
  };
}

function cloneSnap(
  nodesByPage: Record<string, Node<SchematicNodeData>[]>,
  edgesByPage: Record<string, Edge<SchematicEdgeData>[]>
): GraphSnapshot {
  return {
    nodesByPage: JSON.parse(JSON.stringify(nodesByPage)),
    edgesByPage: JSON.parse(JSON.stringify(edgesByPage)),
  };
}

function nextCableId(signalId: string, edges: Edge<SchematicEdgeData>[], digits = 3): string {
  const prefix = SIGNAL_MAP[signalId]?.prefix || "W";
  const existing = edges.filter((e) => (e.data?.cableId || "").startsWith(`${prefix}-`)).length;
  return `${prefix}-${String(existing + 1).padStart(digits, "0")}`;
}

function mapSignalToLegacy(signalId: string): NodePort["signal"] {
  const cat = SIGNAL_MAP[signalId]?.category;
  if (signalId === "dante" || signalId === "aes67") return "dante";
  if (cat === "Video") return "video";
  if (cat === "Audio") return "audio";
  if (cat === "Network") return "network";
  if (cat === "Power") return "power";
  return "control";
}

const init = createInitialData();

export const useSchematicStore = create<SchematicState>((set, get) => ({
  ...init,
  undoStack: [],
  redoStack: [],
  clipboard: null,
  statusToast: null,

  setToast: (msg) => {
    set({ statusToast: msg });
    if (msg) {
      setTimeout(() => {
        if (get().statusToast === msg) set({ statusToast: null });
      }, 3000);
    }
  },

  hydrateFromStorage: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.pages) && parsed.nodesByPage) {
        set({
          documentTitle: parsed.documentTitle || init.documentTitle,
          activePageId: parsed.activePageId || parsed.pages[0]?.id || "page-1",
          pages: parsed.pages,
          nodesByPage: parsed.nodesByPage,
          edgesByPage: parsed.edgesByPage || {},
          racks: parsed.racks || init.racks,
          patchBays: parsed.patchBays || init.patchBays,
          customDevices: parsed.customDevices || [],
          showInfo: { ...DEFAULT_SHOW_INFO, ...(parsed.showInfo || {}) },
          viewOptions: { ...DEFAULT_VIEW_OPTIONS, ...(parsed.viewOptions || {}) },
          preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) },
          signalColors: { ...DEFAULT_SIGNAL_COLORS, ...(parsed.signalColors || {}) },
        });
      }
    } catch {
      // keep defaults
    }
  },

  persistToStorage: () => {
    if (typeof window === "undefined") return;
    try {
      const s = get();
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          documentTitle: s.documentTitle,
          activePageId: s.activePageId,
          pages: s.pages,
          nodesByPage: s.nodesByPage,
          edgesByPage: s.edgesByPage,
          racks: s.racks,
          patchBays: s.patchBays,
          customDevices: s.customDevices,
          showInfo: s.showInfo,
          viewOptions: s.viewOptions,
          preferences: s.preferences,
          signalColors: s.signalColors,
        })
      );
    } catch {
      // ignore quota error
    }
  },

  setDocumentTitle: (title) => {
    set({ documentTitle: title });
    get().persistToStorage();
  },

  resetToDemo: () => {
    const fresh = createInitialData();
    set({ ...fresh, undoStack: [], redoStack: [] });
    get().persistToStorage();
    get().setToast("Loaded Demo Production Schematic");
  },

  loadSystemTemplate: (templateId) => {
    const built = buildSystemTemplate(templateId);
    const pages: SchematicPage[] = [
      { id: "page-1", title: "Schematic 1", kind: "schematic" },
      { id: "page-rack-1", title: "Rack Elevation", kind: "rack" },
      { id: "page-patch-1", title: "Patch Bay", kind: "patchbay" },
      { id: "page-print-1", title: "Print Sheet 1", kind: "print", paperSize: "A3", orientation: "landscape" },
    ];
    set({
      documentTitle: built.title,
      activePageId: "page-1",
      pages,
      nodesByPage: { "page-1": built.nodes },
      edgesByPage: { "page-1": built.edges },
      racks: built.racks,
      patchBays: built.patchBays,
      undoStack: [],
      redoStack: [],
    });
    get().persistToStorage();
    get().setToast(`Loaded template: ${built.title}`);
  },

  newBlankProject: () => {
    const pageId = "page-1";
    set({
      documentTitle: "Untitled Schematic",
      activePageId: pageId,
      pages: [
        { id: pageId, title: "Schematic 1", kind: "schematic" },
        { id: "page-rack-1", title: "Rack 1 (42U)", kind: "rack" },
        { id: "page-patch-1", title: "Patch Bay 1", kind: "patchbay" },
        { id: "page-print-1", title: "Print Sheet 1", kind: "print", paperSize: "A3", orientation: "landscape" },
      ],
      nodesByPage: { [pageId]: [] },
      edgesByPage: { [pageId]: [] },
      racks: [{ id: "rack-1", pageId: "page-rack-1", name: "Main Rack (42U)", totalU: 42, placements: [] }],
      patchBays: [
        {
          id: "pb-1",
          pageId: "page-patch-1",
          name: "Patch Bay 1 (24-Pt)",
          bays: 24,
          signalId: "12g-sdi",
          jacks: Array.from({ length: 24 }, (_, idx) => ({
            index: idx + 1,
            label: `JACK ${idx + 1}`,
            deviceLabel: "Unassigned",
            portName: "-",
            cableId: "",
            signalId: "12g-sdi",
            normalMode: "Half-Normal",
          })),
        },
      ],
      undoStack: [],
      redoStack: [],
    });
    get().persistToStorage();
    get().setToast("Created blank schematic");
  },

  setActivePage: (pageId) => {
    set({ activePageId: pageId });
    get().persistToStorage();
  },

  addPage: (kind, title) => {
    const s = get();
    const id = `page-${kind}-${Date.now().toString(36)}`;
    const count = s.pages.filter((p) => p.kind === kind).length + 1;
    const defaultTitle =
      title ||
      (kind === "schematic"
        ? `Schematic ${count}`
        : kind === "rack"
          ? `Rack ${count}`
          : kind === "patchbay"
            ? `Patch Bay ${count}`
            : `Print Sheet ${count}`);

    const newPage: SchematicPage = {
      id,
      title: defaultTitle,
      kind,
      ...(kind === "print" ? { paperSize: "A3", orientation: "landscape" } : {}),
    };

    const nextRacks =
      kind === "rack"
        ? [...s.racks, { id: `rack-${Date.now().toString(36)}`, pageId: id, name: `${defaultTitle} (42U)`, totalU: 42, placements: [] }]
        : s.racks;

    const nextPbs =
      kind === "patchbay"
        ? [
            ...s.patchBays,
            {
              id: `pb-${Date.now().toString(36)}`,
              pageId: id,
              name: `${defaultTitle} (24-Pt)`,
              bays: 24,
              signalId: "12g-sdi",
              jacks: Array.from({ length: 24 }, (_, idx) => ({
                index: idx + 1,
                label: `JACK ${idx + 1}`,
                deviceLabel: "Unassigned",
                portName: "-",
                cableId: "",
                signalId: "12g-sdi",
                normalMode: "Half-Normal" as const,
              })),
            },
          ]
        : s.patchBays;

    set({
      pages: [...s.pages, newPage],
      activePageId: id,
      nodesByPage: kind === "schematic" ? { ...s.nodesByPage, [id]: [] } : s.nodesByPage,
      edgesByPage: kind === "schematic" ? { ...s.edgesByPage, [id]: [] } : s.edgesByPage,
      racks: nextRacks,
      patchBays: nextPbs,
    });
    get().persistToStorage();
  },

  renamePage: (pageId, title) => {
    set((s) => ({
      pages: s.pages.map((p) => (p.id === pageId ? { ...p, title: title.trim() || p.title } : p)),
    }));
    get().persistToStorage();
  },

  deletePage: (pageId) => {
    const s = get();
    if (s.pages.length <= 1) return;
    const remaining = s.pages.filter((p) => p.id !== pageId);
    const nextActive = s.activePageId === pageId ? remaining[0].id : s.activePageId;
    set({
      pages: remaining,
      activePageId: nextActive,
      racks: s.racks.filter((r) => r.pageId !== pageId),
      patchBays: s.patchBays.filter((pb) => pb.pageId !== pageId),
    });
    get().persistToStorage();
  },

  updatePagePaper: (pageId, paperSize, orientation) => {
    set((s) => ({
      pages: s.pages.map((p) => (p.id === pageId ? { ...p, paperSize, orientation } : p)),
    }));
    get().persistToStorage();
  },

  pushHistory: () => {
    const s = get();
    const snap = cloneSnap(s.nodesByPage, s.edgesByPage);
    set({ undoStack: [...s.undoStack.slice(-24), snap], redoStack: [] });
  },

  undo: () => {
    const s = get();
    if (s.undoStack.length === 0) return;
    const prev = s.undoStack[s.undoStack.length - 1];
    const current = cloneSnap(s.nodesByPage, s.edgesByPage);
    set({
      nodesByPage: prev.nodesByPage,
      edgesByPage: prev.edgesByPage,
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, current],
    });
    get().persistToStorage();
  },

  redo: () => {
    const s = get();
    if (s.redoStack.length === 0) return;
    const next = s.redoStack[s.redoStack.length - 1];
    const current = cloneSnap(s.nodesByPage, s.edgesByPage);
    set({
      nodesByPage: next.nodesByPage,
      edgesByPage: next.edgesByPage,
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack, current],
    });
    get().persistToStorage();
  },

  onNodesChange: (changes) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    const nextNodes = changes.applyTo(cur);
    if (nextNodes.length < cur.length) s.pushHistory();
    set({ nodesByPage: { ...s.nodesByPage, [pid]: nextNodes } });
    const posChanged = nextNodes.some((n) => {
      const prev = cur.find((p) => p.id === n.id);
      return prev && !n.dragging && (prev.position.x !== n.position.x || prev.position.y !== n.position.y);
    });
    if (posChanged || nextNodes.length !== cur.length) get().persistToStorage();
  },

  onEdgesChange: (changes) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.edgesByPage[pid] || [];
    const nextEdges = changes.applyTo(cur);
    if (nextEdges.length < cur.length) s.pushHistory();
    set({ edgesByPage: { ...s.edgesByPage, [pid]: nextEdges } });
    if (nextEdges.length !== cur.length) get().persistToStorage();
  },

  onConnect: (connection) => {
    const s = get();
    const pid = s.activePageId;
    const curNodes = s.nodesByPage[pid] || [];
    const curEdges = s.edgesByPage[pid] || [];
    const srcNode = curNodes.find((n) => n.id === connection.source);
    const tgtNode = curNodes.find((n) => n.id === connection.target);
    const srcPort = srcNode?.data.ports?.find((p) => p.id === connection.sourceHandle);
    const tgtPort = tgtNode?.data.ports?.find((p) => p.id === connection.targetHandle);

    if (srcPort && tgtPort && s.preferences.portCompatibility !== "off") {
      const compat = checkSignalCompatibility(srcPort.signalId, tgtPort.signalId);
      if (!compat.ok) {
        if (s.preferences.portCompatibility === "strict") {
          get().setToast(`Blocked: ${compat.reason}`);
          return;
        }
        get().setToast(`Warning: ${compat.reason}`);
      }
    }

    const signalId = srcPort?.signalId || tgtPort?.signalId || "eth-1g";
    const cableId = nextCableId(signalId, curEdges, s.preferences.cableIdDigits);
    s.pushHistory();

    const newEdge: Edge<SchematicEdgeData> = {
      id: `edge-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      type: "routedWire",
      source: connection.source,
      sourceHandle: connection.sourceHandle,
      target: connection.target,
      targetHandle: connection.targetHandle,
      data: {
        cableId,
        signalId,
        label: srcPort?.name && tgtPort?.name ? `${srcPort.name} → ${tgtPort.name}` : SIGNAL_MAP[signalId]?.label,
        lengthFt: 25,
        sourcePortName: srcPort?.name || "OUT",
        targetPortName: tgtPort?.name || "IN",
        adapterNote:
          srcPort && tgtPort && srcPort.signalId !== tgtPort.signalId
            ? `${SIGNAL_MAP[srcPort.signalId]?.label || srcPort.signalId} → ${SIGNAL_MAP[tgtPort.signalId]?.label || tgtPort.signalId}`
            : undefined,
      },
    };

    set({ edgesByPage: { ...s.edgesByPage, [pid]: addEdge(newEdge, curEdges) } });
    get().persistToStorage();
    get().setToast(`Connected ${cableId} (${SIGNAL_MAP[signalId]?.label || signalId})`);
  },

  onReconnectEdge: (oldEdge, newConn) => {
    const s = get();
    const pid = s.activePageId;
    const curNodes = s.nodesByPage[pid] || [];
    const curEdges = s.edgesByPage[pid] || [];
    s.pushHistory();

    const srcNode = curNodes.find((n) => n.id === newConn.source);
    const tgtNode = curNodes.find((n) => n.id === newConn.target);
    const srcPort = srcNode?.data.ports?.find((p) => p.id === newConn.sourceHandle);
    const tgtPort = tgtNode?.data.ports?.find((p) => p.id === newConn.targetHandle);

    const updated = xyReconnectEdge(oldEdge, newConn, curEdges).map((e) =>
      e.id === oldEdge.id
        ? {
            ...e,
            data: {
              ...(e.data || { cableId: oldEdge.id, signalId: "eth-1g" }),
              sourcePortName: srcPort?.name || e.data?.sourcePortName,
              targetPortName: tgtPort?.name || e.data?.targetPortName,
              routedPoints: undefined,
            },
          }
        : e
    );

    set({ edgesByPage: { ...s.edgesByPage, [pid]: updated } });
    get().persistToStorage();
    get().setToast(`Reconnected ${oldEdge.data?.cableId || "wire"}`);
  },

  flipEdgeDirection: (edgeId) => {
    const s = get();
    const pid = s.activePageId;
    const curEdges = s.edgesByPage[pid] || [];
    s.pushHistory();
    set({
      edgesByPage: {
        ...s.edgesByPage,
        [pid]: curEdges.map((e) =>
          e.id !== edgeId
            ? e
            : {
                ...e,
                source: e.target,
                target: e.source,
                sourceHandle: e.targetHandle,
                targetHandle: e.sourceHandle,
                data: {
                  ...(e.data || { cableId: edgeId, signalId: "eth-1g" }),
                  sourcePortName: e.data?.targetPortName,
                  targetPortName: e.data?.sourcePortName,
                  routedPoints: undefined,
                },
              }
        ),
      },
    });
    get().persistToStorage();
  },

  applyBatchRoutes: (pageId, routes, crossings) => {
    set((s) => {
      const curEdges = s.edgesByPage[pageId];
      if (!curEdges) return s;
      return {
        edgesByPage: {
          ...s.edgesByPage,
          [pageId]: curEdges.map((edge) => ({
            ...edge,
            data: {
              ...(edge.data || { cableId: edge.id, signalId: "eth-1g" }),
              routedPoints: routes[edge.id] || edge.data?.routedPoints,
              crossings: crossings[edge.id] || [],
            },
          })),
        },
      };
    });
  },

  resetAllRoutes: () => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.edgesByPage[pid] || [];
    s.pushHistory();
    set({
      edgesByPage: {
        ...s.edgesByPage,
        [pid]: cur.map((e) => ({
          ...e,
          data: { ...(e.data || { cableId: e.id, signalId: "eth-1g" }), routedPoints: undefined, crossings: [] },
        })),
      },
    });
    get().setToast("Reset wire routes");
  },

  addDeviceFromTemplate: (tmpl, position) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    s.pushHistory();
    const count = cur.filter((n) => n.data.kind === "device").length;
    const pos = position || { x: 180 + (count % 5) * 48, y: 120 + (count % 4) * 48 };
    const firstSig = tmpl.ports[0]?.signalId || "eth-1g";
    const accent = s.signalColors[firstSig] || SIGNAL_MAP[firstSig]?.defaultColor || "#38bdf8";

    const node: Node<SchematicNodeData> = {
      id: `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      type: "deviceNode",
      position: pos,
      data: {
        kind: "device",
        templateId: tmpl.id,
        label: tmpl.model,
        brand: tmpl.brand,
        model: tmpl.model,
        category: tmpl.category,
        locationTag: tmpl.locationTag,
        rackUnits: tmpl.rackUnits,
        powerWatts: tmpl.powerWatts,
        owned: true,
        accentColor: accent,
        ports: tmpl.ports.map((p) => ({ ...p })),
      },
    };
    set({ nodesByPage: { ...s.nodesByPage, [pid]: [...cur, node] } });
    get().persistToStorage();
  },

  addRoom: (position) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    s.pushHistory();
    const count = cur.filter((n) => n.data.kind === "room").length + 1;
    const node: Node<SchematicNodeData> = {
      id: `room-${Date.now().toString(36)}`,
      type: "roomNode",
      position: position || { x: 120 + count * 30, y: 100 + count * 30 },
      style: { width: 480, height: 360, zIndex: -1 },
      data: {
        kind: "room",
        label: `ROOM / ZONE ${count}`,
        roomWidth: 480,
        roomHeight: 360,
        accentColor: count % 2 === 0 ? "#a855f7" : "#38bdf8",
      },
    };
    set({ nodesByPage: { ...s.nodesByPage, [pid]: [node, ...cur] } });
    get().persistToStorage();
  },

  addNote: (position) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    s.pushHistory();
    const node: Node<SchematicNodeData> = {
      id: `note-${Date.now().toString(36)}`,
      type: "noteNode",
      position: position || { x: 300, y: 200 },
      data: {
        kind: "note",
        label: "Engineering Note",
        noteText: "Double-click to edit note...",
        noteColor: "#0ea5e9",
      },
    };
    set({ nodesByPage: { ...s.nodesByPage, [pid]: [...cur, node] } });
    get().persistToStorage();
  },

  addShape: (shapeKind, position) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    s.pushHistory();
    const node: Node<SchematicNodeData> = {
      id: `shape-${Date.now().toString(36)}`,
      type: "shapeNode",
      position: position || { x: 260, y: 220 },
      style: { width: 160, height: shapeKind === "circle" ? 160 : 100 },
      data: {
        kind: "shape",
        shapeKind,
        label: shapeKind.toUpperCase(),
        shapeWidth: 160,
        shapeHeight: shapeKind === "circle" ? 160 : 100,
        accentColor: "#38bdf8",
      },
    };
    set({ nodesByPage: { ...s.nodesByPage, [pid]: [...cur, node] } });
    get().persistToStorage();
  },

  addCustomDevice: (tmpl, placeOnCanvas = true) => {
    set((s) => ({ customDevices: [tmpl, ...s.customDevices] }));
    if (placeOnCanvas) get().addDeviceFromTemplate(tmpl);
    get().persistToStorage();
    get().setToast(`Created device: ${tmpl.brand} ${tmpl.model}`);
  },

  updateNodeData: (nodeId, patch) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    set({
      nodesByPage: {
        ...s.nodesByPage,
        [pid]: cur.map((n) => (n.id === nodeId ? { ...n, data: { ...n.data, ...patch } } : n)),
      },
    });
    get().persistToStorage();
  },

  updateEdgeData: (edgeId, patch) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.edgesByPage[pid] || [];
    set({
      edgesByPage: {
        ...s.edgesByPage,
        [pid]: cur.map((e) =>
          e.id === edgeId
            ? { ...e, data: { ...(e.data || { cableId: e.id, signalId: "eth-1g" }), ...patch } }
            : e
        ),
      },
    });
    get().persistToStorage();
  },

  editDevicePorts: (nodeId, ports) => {
    const s = get();
    const pid = s.activePageId;
    s.pushHistory();
    const validIds = new Set(ports.map((p) => p.id));
    set({
      nodesByPage: {
        ...s.nodesByPage,
        [pid]: (s.nodesByPage[pid] || []).map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ports } } : n
        ),
      },
      edgesByPage: {
        ...s.edgesByPage,
        [pid]: (s.edgesByPage[pid] || []).filter(
          (e) =>
            (e.source !== nodeId || !e.sourceHandle || validIds.has(e.sourceHandle)) &&
            (e.target !== nodeId || !e.targetHandle || validIds.has(e.targetHandle))
        ),
      },
    });
    get().persistToStorage();
    get().setToast("Updated device ports");
  },

  swapDeviceTemplate: (nodeId, tmpl) => {
    const s = get();
    const pid = s.activePageId;
    const curNodes = s.nodesByPage[pid] || [];
    const curEdges = s.edgesByPage[pid] || [];
    const targetNode = curNodes.find((n) => n.id === nodeId);
    if (!targetNode) return;

    s.pushHistory();
    const oldPorts = targetNode.data.ports || [];
    const newPorts = tmpl.ports.map((p) => ({ ...p }));
    const handleRemap = new Map<string, string>();
    oldPorts.forEach((op, idx) => {
      const sameSignal = newPorts.find((np) => np.signalId === op.signalId && np.direction === op.direction);
      const fallback = newPorts[idx] || newPorts[0];
      if (sameSignal) handleRemap.set(op.id, sameSignal.id);
      else if (fallback) handleRemap.set(op.id, fallback.id);
    });

    const firstSig = newPorts[0]?.signalId || "eth-1g";
    const accent = s.signalColors[firstSig] || SIGNAL_MAP[firstSig]?.defaultColor || "#38bdf8";

    set({
      nodesByPage: {
        ...s.nodesByPage,
        [pid]: curNodes.map((n) =>
          n.id === nodeId
            ? {
                ...n,
                data: {
                  ...n.data,
                  templateId: tmpl.id,
                  label: tmpl.model,
                  brand: tmpl.brand,
                  model: tmpl.model,
                  category: tmpl.category,
                  locationTag: tmpl.locationTag,
                  rackUnits: tmpl.rackUnits,
                  powerWatts: tmpl.powerWatts,
                  accentColor: accent,
                  ports: newPorts,
                },
              }
            : n
        ),
      },
      edgesByPage: {
        ...s.edgesByPage,
        [pid]: curEdges.map((e) => {
          const next = { ...e };
          if (e.source === nodeId && e.sourceHandle && handleRemap.has(e.sourceHandle)) {
            next.sourceHandle = handleRemap.get(e.sourceHandle)!;
          }
          if (e.target === nodeId && e.targetHandle && handleRemap.has(e.targetHandle)) {
            next.targetHandle = handleRemap.get(e.targetHandle)!;
          }
          return next;
        }),
      },
    });
    get().persistToStorage();
    get().setToast(`Swapped to ${tmpl.brand} ${tmpl.model}`);
  },

  bringToFront: (nodeId) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    const target = cur.find((n) => n.id === nodeId);
    if (!target) return;
    set({
      nodesByPage: {
        ...s.nodesByPage,
        [pid]: [...cur.filter((n) => n.id !== nodeId), { ...target, zIndex: 10 }],
      },
    });
    get().persistToStorage();
  },

  sendToBack: (nodeId) => {
    const s = get();
    const pid = s.activePageId;
    const cur = s.nodesByPage[pid] || [];
    const target = cur.find((n) => n.id === nodeId);
    if (!target) return;
    set({
      nodesByPage: {
        ...s.nodesByPage,
        [pid]: [{ ...target, zIndex: -1 }, ...cur.filter((n) => n.id !== nodeId)],
      },
    });
    get().persistToStorage();
  },

  selectAll: () => {
    const s = get();
    const pid = s.activePageId;
    set({
      nodesByPage: { ...s.nodesByPage, [pid]: (s.nodesByPage[pid] || []).map((n) => ({ ...n, selected: true })) },
      edgesByPage: { ...s.edgesByPage, [pid]: (s.edgesByPage[pid] || []).map((e) => ({ ...e, selected: true })) },
    });
  },

  deleteSelected: () => {
    const s = get();
    const pid = s.activePageId;
    const curNodes = s.nodesByPage[pid] || [];
    const curEdges = s.edgesByPage[pid] || [];
    const selectedIds = new Set(curNodes.filter((n) => n.selected).map((n) => n.id));
    if (selectedIds.size === 0 && !curEdges.some((e) => e.selected)) return;
    s.pushHistory();
    set({
      nodesByPage: { ...s.nodesByPage, [pid]: curNodes.filter((n) => !n.selected) },
      edgesByPage: {
        ...s.edgesByPage,
        [pid]: curEdges.filter((e) => !e.selected && !selectedIds.has(e.source) && !selectedIds.has(e.target)),
      },
    });
    get().persistToStorage();
  },

  copySelected: () => {
    const s = get();
    const pid = s.activePageId;
    const selNodes = (s.nodesByPage[pid] || []).filter((n) => n.selected);
    if (selNodes.length === 0) return;
    const selIds = new Set(selNodes.map((n) => n.id));
    const selEdges = (s.edgesByPage[pid] || []).filter((e) => selIds.has(e.source) && selIds.has(e.target));
    set({
      clipboard: {
        nodes: JSON.parse(JSON.stringify(selNodes)),
        edges: JSON.parse(JSON.stringify(selEdges)),
      },
    });
    get().setToast(`Copied ${selNodes.length} item(s)`);
  },

  pasteClipboard: () => {
    const s = get();
    if (!s.clipboard || s.clipboard.nodes.length === 0) return;
    const pid = s.activePageId;
    s.pushHistory();
    const idMap = new Map<string, string>();
    const suffix = Date.now().toString(36);
    const pastedNodes = s.clipboard.nodes.map((n, idx) => {
      const nid = `${n.id}-copy-${suffix}-${idx}`;
      idMap.set(n.id, nid);
      return { ...n, id: nid, selected: true, position: { x: n.position.x + 50, y: n.position.y + 50 } };
    });
    const pastedEdges: Edge<SchematicEdgeData>[] = s.clipboard.edges
      .map<Edge<SchematicEdgeData> | null>((e, idx) => {
        const ns = idMap.get(e.source);
        const nt = idMap.get(e.target);
        if (!ns || !nt) return null;
        return { ...e, id: `${e.id}-copy-${suffix}-${idx}`, source: ns, target: nt, selected: false };
      })
      .filter((x): x is Edge<SchematicEdgeData> => x !== null);

    set({
      nodesByPage: {
        ...s.nodesByPage,
        [pid]: [...(s.nodesByPage[pid] || []).map((n) => ({ ...n, selected: false })), ...pastedNodes],
      },
      edgesByPage: { ...s.edgesByPage, [pid]: [...(s.edgesByPage[pid] || []), ...pastedEdges] },
    });
    get().persistToStorage();
  },

  duplicateSelected: () => {
    get().copySelected();
    get().pasteClipboard();
  },

  alignSelected: (mode) => {
    const s = get();
    const pid = s.activePageId;
    const curNodes = s.nodesByPage[pid] || [];
    const selected = curNodes.filter((n) => n.selected && n.data.kind !== "room");
    if (selected.length < 2) {
      get().setToast("Select 2+ devices to align or distribute");
      return;
    }
    s.pushHistory();

    const getW = (n: Node<SchematicNodeData>) => n.measured?.width || 240;
    const getH = (n: Node<SchematicNodeData>) => n.measured?.height || 180;

    const minX = Math.min(...selected.map((n) => n.position.x));
    const maxRight = Math.max(...selected.map((n) => n.position.x + getW(n)));
    const midX = (minX + maxRight) / 2;
    const minY = Math.min(...selected.map((n) => n.position.y));
    const maxBottom = Math.max(...selected.map((n) => n.position.y + getH(n)));
    const midY = (minY + maxBottom) / 2;

    const posMap = new Map<string, { x: number; y: number }>();

    if (mode === "distributeH" && selected.length >= 3) {
      const sorted = [...selected].sort((a, b) => a.position.x - b.position.x);
      const first = sorted[0].position.x;
      const last = sorted[sorted.length - 1].position.x;
      const step = (last - first) / (sorted.length - 1);
      sorted.forEach((n, i) => posMap.set(n.id, { x: first + step * i, y: n.position.y }));
    } else if (mode === "distributeV" && selected.length >= 3) {
      const sorted = [...selected].sort((a, b) => a.position.y - b.position.y);
      const first = sorted[0].position.y;
      const last = sorted[sorted.length - 1].position.y;
      const step = (last - first) / (sorted.length - 1);
      sorted.forEach((n, i) => posMap.set(n.id, { x: n.position.x, y: first + step * i }));
    } else {
      selected.forEach((n) => {
        const w = getW(n);
        const h = getH(n);
        if (mode === "left") posMap.set(n.id, { x: minX, y: n.position.y });
        if (mode === "center") posMap.set(n.id, { x: midX - w / 2, y: n.position.y });
        if (mode === "right") posMap.set(n.id, { x: maxRight - w, y: n.position.y });
        if (mode === "top") posMap.set(n.id, { x: n.position.x, y: minY });
        if (mode === "middle") posMap.set(n.id, { x: n.position.x, y: midY - h / 2 });
        if (mode === "bottom") posMap.set(n.id, { x: n.position.x, y: maxBottom - h });
      });
    }

    set({
      nodesByPage: {
        ...s.nodesByPage,
        [pid]: curNodes.map((n) => (posMap.has(n.id) ? { ...n, position: posMap.get(n.id)! } : n)),
      },
    });
    get().persistToStorage();
  },

  updateViewOptions: (patch) => {
    set((s) => ({ viewOptions: { ...s.viewOptions, ...patch } }));
    get().persistToStorage();
  },

  updatePreferences: (patch) => {
    set((s) => ({ preferences: { ...s.preferences, ...patch } }));
    get().persistToStorage();
  },

  toggleSignalHidden: (signalId) => {
    set((s) => ({
      viewOptions: {
        ...s.viewOptions,
        hiddenSignals: { ...s.viewOptions.hiddenSignals, [signalId]: !s.viewOptions.hiddenSignals[signalId] },
      },
    }));
    get().persistToStorage();
  },

  toggleSignalPinned: (signalId) => {
    set((s) => ({
      viewOptions: {
        ...s.viewOptions,
        pinnedSignals: { ...s.viewOptions.pinnedSignals, [signalId]: !s.viewOptions.pinnedSignals[signalId] },
      },
    }));
    get().persistToStorage();
  },

  setSignalLineStyle: (signalId, style) => {
    set((s) => ({
      viewOptions: { ...s.viewOptions, signalLineStyles: { ...s.viewOptions.signalLineStyles, [signalId]: style } },
    }));
    get().persistToStorage();
  },

  updateShowInfo: (patch) => {
    set((s) => ({ showInfo: { ...s.showInfo, ...patch } }));
    get().persistToStorage();
  },

  addCustomShowField: () => {
    set((s) => ({
      showInfo: {
        ...s.showInfo,
        customFields: [...s.showInfo.customFields, { id: `cf-${Date.now().toString(36)}`, label: "Field", value: "Value" }],
      },
    }));
    get().persistToStorage();
  },

  updateCustomShowField: (id, field, val) => {
    set((s) => ({
      showInfo: {
        ...s.showInfo,
        customFields: s.showInfo.customFields.map((f) => (f.id === id ? { ...f, [field]: val } : f)),
      },
    }));
    get().persistToStorage();
  },

  removeCustomShowField: (id) => {
    set((s) => ({
      showInfo: { ...s.showInfo, customFields: s.showInfo.customFields.filter((f) => f.id !== id) },
    }));
    get().persistToStorage();
  },

  setSignalColor: (signalId, color) => {
    set((s) => ({ signalColors: { ...s.signalColors, [signalId]: color } }));
    get().persistToStorage();
  },

  resetSignalColors: () => {
    set({ signalColors: { ...DEFAULT_SIGNAL_COLORS } });
    get().persistToStorage();
    get().setToast("Reset signal colors to defaults");
  },

  addRackUnitPlacement: (rackId, nodeId, uStart) => {
    const s = get();
    const allDevices = Object.values(s.nodesByPage).flat().filter((n) => n.data.kind === "device");
    const dev = allDevices.find((n) => n.id === nodeId);
    if (!dev) return;
    const uHeight = Math.max(1, dev.data.rackUnits || 1);

    set((prev) => ({
      racks: prev.racks.map((r) => {
        if (r.id !== rackId) return r;
        const used = new Set<number>();
        r.placements.forEach((p) => {
          for (let u = p.uStart; u < p.uStart + p.uHeight; u++) used.add(u);
        });
        let chosen = uStart || r.totalU - uHeight + 1;
        if (!uStart) {
          for (let candidate = r.totalU - uHeight + 1; candidate >= 1; candidate--) {
            let fits = true;
            for (let u = candidate; u < candidate + uHeight; u++) {
              if (used.has(u)) fits = false;
            }
            if (fits) {
              chosen = candidate;
              break;
            }
          }
        }
        return {
          ...r,
          placements: [
            ...r.placements,
            {
              instanceId: `rp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
              nodeId: dev.id,
              label: dev.data.label,
              brand: dev.data.brand || "Generic",
              model: dev.data.model || dev.data.label,
              uStart: Math.max(1, Math.min(r.totalU - uHeight + 1, chosen)),
              uHeight,
              powerWatts: dev.data.powerWatts || 0,
              color: dev.data.accentColor || "#38bdf8",
            },
          ],
        };
      }),
    }));
    get().persistToStorage();
  },

  addRackAccessory: (rackId, label, uHeight, color, uStart) => {
    set((prev) => ({
      racks: prev.racks.map((r) => {
        if (r.id !== rackId) return r;
        const used = new Set<number>();
        r.placements.forEach((p) => {
          for (let u = p.uStart; u < p.uStart + p.uHeight; u++) used.add(u);
        });
        let chosen = uStart || 1;
        if (!uStart) {
          for (let candidate = r.totalU - uHeight + 1; candidate >= 1; candidate--) {
            let fits = true;
            for (let u = candidate; u < candidate + uHeight; u++) {
              if (used.has(u)) fits = false;
            }
            if (fits) {
              chosen = candidate;
              break;
            }
          }
        }
        return {
          ...r,
          placements: [
            ...r.placements,
            {
              instanceId: `acc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 4)}`,
              nodeId: `acc-${Date.now().toString(36)}`,
              label,
              brand: "Middle Atlantic",
              model: label,
              uStart: Math.max(1, Math.min(r.totalU - uHeight + 1, chosen)),
              uHeight,
              powerWatts: 0,
              color,
              isAccessory: true,
            },
          ],
        };
      }),
    }));
    get().persistToStorage();
  },

  moveRackPlacement: (rackId, instanceId, newUStart) => {
    set((s) => ({
      racks: s.racks.map((r) =>
        r.id !== rackId
          ? r
          : {
              ...r,
              placements: r.placements.map((p) =>
                p.instanceId === instanceId
                  ? { ...p, uStart: Math.max(1, Math.min(r.totalU - p.uHeight + 1, newUStart)) }
                  : p
              ),
            }
      ),
    }));
    get().persistToStorage();
  },

  removeRackPlacement: (rackId, instanceId) => {
    set((s) => ({
      racks: s.racks.map((r) =>
        r.id !== rackId ? r : { ...r, placements: r.placements.filter((p) => p.instanceId !== instanceId) }
      ),
    }));
    get().persistToStorage();
  },

  autoPopulateRack: (rackId) => {
    const s = get();
    const rack = s.racks.find((r) => r.id === rackId);
    if (!rack) return;
    const placedIds = new Set(rack.placements.map((p) => p.nodeId));
    const rackable = Object.values(s.nodesByPage)
      .flat()
      .filter((n) => n.data.kind === "device" && (n.data.rackUnits || 0) > 0 && !placedIds.has(n.id));
    rackable.forEach((dev) => s.addRackUnitPlacement(rackId, dev.id));
    get().setToast(`Synced ${rackable.length} rackable device(s)`);
  },

  updatePatchJack: (patchBayId, jackIndex, patch) => {
    set((s) => ({
      patchBays: s.patchBays.map((pb) =>
        pb.id !== patchBayId
          ? pb
          : { ...pb, jacks: pb.jacks.map((j) => (j.index === jackIndex ? { ...j, ...patch } : j)) }
      ),
    }));
    get().persistToStorage();
  },

  loadProjectJson: (raw) => {
    if (!raw || typeof raw !== "object") return false;
    const obj = raw as Record<string, unknown>;
    if (!Array.isArray(obj.pages) || !obj.nodesByPage) return false;
    set({
      documentTitle: typeof obj.documentTitle === "string" ? obj.documentTitle : "Imported Schematic",
      activePageId: typeof obj.activePageId === "string" ? obj.activePageId : (obj.pages[0] as SchematicPage).id,
      pages: obj.pages as SchematicPage[],
      nodesByPage: obj.nodesByPage as Record<string, Node<SchematicNodeData>[]>,
      edgesByPage: (obj.edgesByPage as Record<string, Edge<SchematicEdgeData>[]>) || {},
      racks: Array.isArray(obj.racks) ? (obj.racks as RackDefinition[]) : get().racks,
      patchBays: Array.isArray(obj.patchBays) ? (obj.patchBays as PatchBayDefinition[]) : get().patchBays,
      customDevices: Array.isArray(obj.customDevices) ? (obj.customDevices as DeviceTemplate[]) : get().customDevices,
      showInfo: obj.showInfo ? { ...DEFAULT_SHOW_INFO, ...(obj.showInfo as Partial<ShowInfo>) } : get().showInfo,
      preferences: obj.preferences ? { ...DEFAULT_PREFERENCES, ...(obj.preferences as Partial<SchematicPreferences>) } : get().preferences,
      signalColors: obj.signalColors
        ? { ...DEFAULT_SIGNAL_COLORS, ...(obj.signalColors as Record<string, string>) }
        : get().signalColors,
      undoStack: [],
      redoStack: [],
    });
    get().persistToStorage();
    get().setToast("Loaded schematic file");
    return true;
  },

  importDeviceArchive: (raw) => {
    if (!Array.isArray(raw)) return 0;
    const valid = raw.filter(
      (item): item is DeviceTemplate =>
        Boolean(item && typeof item === "object" && "brand" in item && "model" in item && Array.isArray((item as DeviceTemplate).ports))
    );
    if (valid.length === 0) return 0;
    set((s) => ({ customDevices: [...valid, ...s.customDevices] }));
    get().persistToStorage();
    get().setToast(`Imported ${valid.length} device template(s)`);
    return valid.length;
  },

  importCableScheduleCsv: (csvText) => {
    const s = get();
    const pid = s.activePageId;
    const curNodes = s.nodesByPage[pid] || [];
    const curEdges = s.edgesByPage[pid] || [];
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return 0;
    let added = 0;
    const newEdges = [...curEdges];

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const [cableId, signalLabel, fromDev, toDev, lengthStr] = cols;
      if (!fromDev || !toDev) continue;
      const src = curNodes.find((n) => n.data.label.toLowerCase().includes(fromDev.toLowerCase()));
      const tgt = curNodes.find((n) => n.data.label.toLowerCase().includes(toDev.toLowerCase()));
      if (!src || !tgt) continue;
      const matchedSig =
        Object.values(SIGNAL_MAP).find((sig) => sig.label.toLowerCase() === (signalLabel || "").toLowerCase())?.id ||
        "eth-1g";
      newEdges.push({
        id: `csv-edge-${Date.now().toString(36)}-${i}`,
        type: "routedWire",
        source: src.id,
        sourceHandle: src.data.ports?.[0]?.id,
        target: tgt.id,
        targetHandle: tgt.data.ports?.[0]?.id,
        data: {
          cableId: cableId || nextCableId(matchedSig, newEdges, s.preferences.cableIdDigits),
          signalId: matchedSig,
          label: `${fromDev} → ${toDev}`,
          lengthFt: Number(lengthStr) || 25,
        },
      });
      added++;
    }
    if (added > 0) {
      s.pushHistory();
      set({ edgesByPage: { ...s.edgesByPage, [pid]: newEdges } });
      get().persistToStorage();
      get().setToast(`Imported ${added} cable connection(s)`);
    }
    return added;
  },

  toBuildGridCanvasPayload: () => {
    const s = get();
    const pid = s.activePageId;
    const curNodes = (s.nodesByPage[pid] || []).filter((n) => n.data.kind === "device");
    const curEdges = s.edgesByPage[pid] || [];

    const canvasNodes: CanvasNode[] = curNodes.map((n) => ({
      id: n.id,
      label: n.data.label,
      subtitle: `${n.data.brand || ""} • ${n.data.locationTag || "AV"}`,
      locationTag: n.data.locationTag,
      rackUnits: n.data.rackUnits,
      type: n.data.category?.includes("Audio") ? "dsp" : "equipment",
      shape: "rect",
      layerId: "layer-av-video",
      x: Math.round(n.position.x),
      y: Math.round(n.position.y),
      width: 220,
      height: Math.max(110, (n.data.ports?.length || 2) * 18 + 44),
      color: "#0f172a",
      borderColor: n.data.accentColor || "#38bdf8",
      visibleToClient: true,
      procurementStatus: n.data.owned ? "In Stock" : "Ordered",
      internalCostINR: 0,
      clientPriceINR: 0,
      ports: (n.data.ports || []).map((p) => ({
        id: p.id,
        name: p.name,
        side: p.direction === "in" ? "left" : "right",
        signal: mapSignalToLegacy(p.signalId),
        color: s.signalColors[p.signalId] || "#38bdf8",
      })),
    }));

    const canvasEdges: CanvasEdge[] = curEdges.map((e) => ({
      id: e.id,
      from: e.source,
      to: e.target,
      fromPortId: e.sourceHandle || undefined,
      toPortId: e.targetHandle || undefined,
      label: e.data?.cableId || e.data?.label || "Wire",
      color: s.signalColors[e.data?.signalId || "eth-1g"] || "#38bdf8",
      signalType: mapSignalToLegacy(e.data?.signalId || "eth-1g"),
      wireStyle: "orthogonal",
      layerId: "layer-av-video",
    }));

    return { nodes: canvasNodes, edges: canvasEdges };
  },
}));

export function getAllAvailableTemplates(customDevices: DeviceTemplate[]): DeviceTemplate[] {
  return [...customDevices, ...DEVICE_TEMPLATES];
}
