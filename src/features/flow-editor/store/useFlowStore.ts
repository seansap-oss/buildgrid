"use client";

import { create } from "zustand";
import type {
  FloorMaterialId,
  FlowDimensionNote,
  FlowFloor,
  FlowItem,
  FlowTextLabel,
  FlowTool,
  FlowUnit,
  OpeningKind,
  RoomZone,
  WallNode,
  WallOpening,
  WallSegment,
} from "../types";
import { FLOW_CATALOG } from "../data/flowCatalog";
import { detectRoomsFromGraph, dist2D, pointToSegmentProjection } from "../engine/planGraph";

export interface FlowSnapshot {
  nodes: WallNode[];
  walls: WallSegment[];
  openings: WallOpening[];
  rooms: RoomZone[];
  items: FlowItem[];
  dimensions: FlowDimensionNote[];
  labels: FlowTextLabel[];
}

export interface FlowEditorState {
  projectName: string;
  viewMode: "2d" | "3d";
  activeTool: FlowTool;
  units: FlowUnit;
  gridSnap: number; // meters
  defaultWallThickness: number;
  defaultWallHeight: number;
  showDimensions: boolean;
  showGrid: boolean;
  showRulers: boolean;

  floors: FlowFloor[];
  activeFloorId: string;

  nodes: WallNode[];
  walls: WallSegment[];
  openings: WallOpening[];
  rooms: RoomZone[];
  items: FlowItem[];
  dimensions: FlowDimensionNote[];
  labels: FlowTextLabel[];

  selectedKind: "wall" | "node" | "room" | "opening" | "item" | null;
  selectedId: string | null;
  pendingCatalogId: string | null;

  blueprintUnderlay: {
    url: string;
    width: number;
    depth: number;
    opacity: number;
    visible: boolean;
  } | null;

  undoStack: FlowSnapshot[];
  redoStack: FlowSnapshot[];
  statusMessage: string;

  // Actions
  setProjectName: (name: string) => void;
  setViewMode: (mode: "2d" | "3d") => void;
  setTool: (tool: FlowTool) => void;
  setUnits: (u: FlowUnit) => void;
  setShowDimensions: (v: boolean) => void;
  setShowGrid: (v: boolean) => void;
  setActiveFloorId: (id: string) => void;
  setPendingCatalogId: (id: string | null) => void;
  setSelection: (kind: FlowEditorState["selectedKind"], id: string | null) => void;
  setBlueprintUnderlay: (u: FlowEditorState["blueprintUnderlay"]) => void;
  setStatusMessage: (msg: string) => void;

  pushUndo: () => void;
  undo: () => void;
  redo: () => void;

  addWallSegment: (ax: number, ay: number, bx: number, by: number, startNodeId?: string, endNodeId?: string) => string;
  addRectRoom: (x1: number, y1: number, x2: number, y2: number) => void;
  addLShapedRoom: (cx: number, cy: number) => void;
  divideRoom: (roomId: string, count: number, axis?: "x" | "y") => void;

  moveNode: (nodeId: string, x: number, y: number, recordUndo?: boolean) => void;
  moveWall: (wallId: string, dx: number, dy: number, origStart: { x: number; y: number }, origEnd: { x: number; y: number }) => void;
  setWallExactLength: (wallId: string, newLengthMeters: number) => void;
  updateWallProps: (wallId: string, patch: Partial<WallSegment>) => void;

  addOpeningOnWall: (wallId: string, kind: OpeningKind, t: number) => void;
  flipOpeningSwing: (openingId: string) => void;

  placeCatalogItem: (catalogId: string, x: number, y: number) => void;
  moveItem: (itemId: string, x: number, y: number) => void;
  updateItemProps: (itemId: string, patch: Partial<FlowItem>) => void;

  updateRoomProps: (roomId: string, patch: { name?: string; floorMaterial?: FloorMaterialId }) => void;
  addDimensionNote: (x1: number, y1: number, x2: number, y2: number) => void;
  addTextLabel: (x: number, y: number, text: string) => void;
  deleteSelected: () => void;
  deleteEntity: (kind: NonNullable<FlowEditorState["selectedKind"]>, id: string) => void;

  clearAll: () => void;
  loadApartmentTemplate: () => void;
  loadProjectJson: (data: Partial<FlowSnapshot> & { projectName?: string }) => void;
}

const DEFAULT_FLOORS: FlowFloor[] = [
  { id: "floor-1", name: "Ground Floor", elevation: 0, height: 2.8 },
  { id: "floor-2", name: "First Floor", elevation: 2.8, height: 2.8 },
];

function recomputeRooms(nodes: WallNode[], walls: WallSegment[], floorId: string, prevRooms: RoomZone[]): RoomZone[] {
  const other = prevRooms.filter((r) => r.floorId !== floorId);
  const current = detectRoomsFromGraph(nodes, walls, floorId, prevRooms);
  return [...other, ...current];
}

function getOrCreateNodeAt(
  nodes: WallNode[],
  walls: WallSegment[],
  x: number,
  y: number,
  floorId: string,
  hintNodeId?: string
): { nodeId: string; nodes: WallNode[]; walls: WallSegment[] } {
  let nextNodes = [...nodes];
  let nextWalls = [...walls];

  if (hintNodeId) {
    const found = nextNodes.find((n) => n.id === hintNodeId);
    if (found) return { nodeId: found.id, nodes: nextNodes, walls: nextWalls };
  }

  // Check if close to existing node
  const existing = nextNodes.find((n) => n.floorId === floorId && dist2D(n.x, n.y, x, y) < 0.14);
  if (existing) return { nodeId: existing.id, nodes: nextNodes, walls: nextWalls };

  // Create new node
  const newNodeId = `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const newNode: WallNode = { id: newNodeId, x, y, floorId };
  nextNodes.push(newNode);

  // Check if point lies on any existing wall (T-junction split!)
  for (const w of walls) {
    if (w.floorId !== floorId) continue;
    const a = nextNodes.find((n) => n.id === w.startNodeId);
    const b = nextNodes.find((n) => n.id === w.endNodeId);
    if (!a || !b) continue;
    const proj = pointToSegmentProjection(x, y, a.x, a.y, b.x, b.y);
    if (proj.dist < 0.14 && proj.t > 0.04 && proj.t < 0.96) {
      newNode.x = proj.x;
      newNode.y = proj.y;
      // Split wall w into (a -> newNode) and (newNode -> b)
      nextWalls = nextWalls.filter((item) => item.id !== w.id);
      nextWalls.push(
        { ...w, id: `w-${Date.now().toString(36)}-a`, endNodeId: newNodeId },
        { ...w, id: `w-${Date.now().toString(36)}-b`, startNodeId: newNodeId }
      );
      break;
    }
  }

  return { nodeId: newNodeId, nodes: nextNodes, walls: nextWalls };
}

export const useFlowStore = create<FlowEditorState>((set, get) => ({
  projectName: "Untitled_Floor_Plan",
  viewMode: "2d",
  activeTool: "wall",
  units: "m",
  gridSnap: 0.1,
  defaultWallThickness: 0.18,
  defaultWallHeight: 2.8,
  showDimensions: true,
  showGrid: true,
  showRulers: true,

  floors: DEFAULT_FLOORS,
  activeFloorId: "floor-1",

  nodes: [],
  walls: [],
  openings: [],
  rooms: [],
  items: [],
  dimensions: [],
  labels: [],

  selectedKind: null,
  selectedId: null,
  pendingCatalogId: null,
  blueprintUnderlay: null,

  undoStack: [],
  redoStack: [],
  statusMessage: "Blank Floor Plan Ready — Draw Walls, Drop a Room, or Load Sample Apartment",

  setProjectName: (projectName) => set({ projectName }),
  setViewMode: (viewMode) =>
    set({
      viewMode,
      statusMessage: viewMode === "3d" ? "3D Dollhouse View — Orbit, Pan, Zoom" : "2D Architectural Plan Editor",
    }),
  setTool: (activeTool) => set({ activeTool, pendingCatalogId: null }),
  setUnits: (units) => set({ units }),
  setShowDimensions: (showDimensions) => set({ showDimensions }),
  setShowGrid: (showGrid) => set({ showGrid }),
  setActiveFloorId: (activeFloorId) => set({ activeFloorId }),
  setPendingCatalogId: (pendingCatalogId) =>
    set({
      pendingCatalogId,
      activeTool: pendingCatalogId ? "select" : get().activeTool,
    }),
  setSelection: (selectedKind, selectedId) => set({ selectedKind, selectedId }),
  setBlueprintUnderlay: (blueprintUnderlay) => set({ blueprintUnderlay }),
  setStatusMessage: (statusMessage) => set({ statusMessage }),

  pushUndo: () => {
    const s = get();
    const snap: FlowSnapshot = {
      nodes: JSON.parse(JSON.stringify(s.nodes)),
      walls: JSON.parse(JSON.stringify(s.walls)),
      openings: JSON.parse(JSON.stringify(s.openings)),
      rooms: JSON.parse(JSON.stringify(s.rooms)),
      items: JSON.parse(JSON.stringify(s.items)),
      dimensions: JSON.parse(JSON.stringify(s.dimensions)),
      labels: JSON.parse(JSON.stringify(s.labels)),
    };
    set({ undoStack: [...s.undoStack.slice(-39), snap], redoStack: [] });
  },

  undo: () => {
    const s = get();
    if (s.undoStack.length === 0) return;
    const prev = s.undoStack[s.undoStack.length - 1];
    const curr: FlowSnapshot = {
      nodes: JSON.parse(JSON.stringify(s.nodes)),
      walls: JSON.parse(JSON.stringify(s.walls)),
      openings: JSON.parse(JSON.stringify(s.openings)),
      rooms: JSON.parse(JSON.stringify(s.rooms)),
      items: JSON.parse(JSON.stringify(s.items)),
      dimensions: JSON.parse(JSON.stringify(s.dimensions)),
      labels: JSON.parse(JSON.stringify(s.labels)),
    };
    set({
      ...prev,
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, curr],
      selectedKind: null,
      selectedId: null,
      statusMessage: "Undo complete",
    });
  },

  redo: () => {
    const s = get();
    if (s.redoStack.length === 0) return;
    const next = s.redoStack[s.redoStack.length - 1];
    const curr: FlowSnapshot = {
      nodes: JSON.parse(JSON.stringify(s.nodes)),
      walls: JSON.parse(JSON.stringify(s.walls)),
      openings: JSON.parse(JSON.stringify(s.openings)),
      rooms: JSON.parse(JSON.stringify(s.rooms)),
      items: JSON.parse(JSON.stringify(s.items)),
      dimensions: JSON.parse(JSON.stringify(s.dimensions)),
      labels: JSON.parse(JSON.stringify(s.labels)),
    };
    set({
      ...next,
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack, curr],
      selectedKind: null,
      selectedId: null,
      statusMessage: "Redo complete",
    });
  },

  addWallSegment: (ax, ay, bx, by, startNodeId, endNodeId) => {
    const s = get();
    if (dist2D(ax, ay, bx, by) < 0.15) return "";
    s.pushUndo();
    const fid = s.activeFloorId;
    const r1 = getOrCreateNodeAt(s.nodes, s.walls, ax, ay, fid, startNodeId);
    const r2 = getOrCreateNodeAt(r1.nodes, r1.walls, bx, by, fid, endNodeId);

    // Prevent duplicate wall between same two nodes
    const dup = r2.walls.find(
      (w) =>
        w.floorId === fid &&
        ((w.startNodeId === r1.nodeId && w.endNodeId === r2.nodeId) ||
          (w.startNodeId === r2.nodeId && w.endNodeId === r1.nodeId))
    );
    if (dup) return r2.nodeId;

    const wall: WallSegment = {
      id: `w-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      startNodeId: r1.nodeId,
      endNodeId: r2.nodeId,
      thickness: s.defaultWallThickness,
      height: s.defaultWallHeight,
      color: "#f8fafc",
      floorId: fid,
    };
    const nextWalls = [...r2.walls, wall];
    const rooms = recomputeRooms(r2.nodes, nextWalls, fid, s.rooms);
    set({
      nodes: r2.nodes,
      walls: nextWalls,
      rooms,
      selectedKind: "wall",
      selectedId: wall.id,
      statusMessage: `Wall added (${dist2D(ax, ay, bx, by).toFixed(2)}m) — ${rooms.filter((r) => r.floorId === fid).length} room(s) detected`,
    });
    return r2.nodeId;
  },

  addRectRoom: (x1, y1, x2, y2) => {
    const s = get();
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);
    if (maxX - minX < 0.6 || maxY - minY < 0.6) return;
    s.pushUndo();
    const fid = s.activeFloorId;
    const stamp = Date.now().toString(36);
    const n1: WallNode = { id: `n-${stamp}-1`, x: minX, y: minY, floorId: fid };
    const n2: WallNode = { id: `n-${stamp}-2`, x: maxX, y: minY, floorId: fid };
    const n3: WallNode = { id: `n-${stamp}-3`, x: maxX, y: maxY, floorId: fid };
    const n4: WallNode = { id: `n-${stamp}-4`, x: minX, y: maxY, floorId: fid };
    const newWalls: WallSegment[] = [
      { id: `w-${stamp}-1`, startNodeId: n1.id, endNodeId: n2.id, thickness: s.defaultWallThickness, height: s.defaultWallHeight, color: "#f8fafc", floorId: fid },
      { id: `w-${stamp}-2`, startNodeId: n2.id, endNodeId: n3.id, thickness: s.defaultWallThickness, height: s.defaultWallHeight, color: "#f8fafc", floorId: fid },
      { id: `w-${stamp}-3`, startNodeId: n3.id, endNodeId: n4.id, thickness: s.defaultWallThickness, height: s.defaultWallHeight, color: "#f8fafc", floorId: fid },
      { id: `w-${stamp}-4`, startNodeId: n4.id, endNodeId: n1.id, thickness: s.defaultWallThickness, height: s.defaultWallHeight, color: "#f8fafc", floorId: fid },
    ];
    const nextNodes = [...s.nodes, n1, n2, n3, n4];
    const nextWalls = [...s.walls, ...newWalls];
    const rooms = recomputeRooms(nextNodes, nextWalls, fid, s.rooms);
    set({
      nodes: nextNodes,
      walls: nextWalls,
      rooms,
      statusMessage: `Created ${(maxX - minX).toFixed(1)}m × ${(maxY - minY).toFixed(1)}m room`,
    });
  },

  addLShapedRoom: (cx, cy) => {
    const s = get();
    s.pushUndo();
    const fid = s.activeFloorId;
    const stamp = Date.now().toString(36);
    const pts: [number, number][] = [
      [cx - 3.5, cy - 2.5],
      [cx + 3.5, cy - 2.5],
      [cx + 3.5, cy + 0.5],
      [cx + 0.5, cy + 0.5],
      [cx + 0.5, cy + 2.5],
      [cx - 3.5, cy + 2.5],
    ];
    const createdNodes: WallNode[] = pts.map(([x, y], i) => ({ id: `n-${stamp}-${i}`, x, y, floorId: fid }));
    const createdWalls: WallSegment[] = createdNodes.map((n, i) => ({
      id: `w-${stamp}-${i}`,
      startNodeId: n.id,
      endNodeId: createdNodes[(i + 1) % createdNodes.length].id,
      thickness: s.defaultWallThickness,
      height: s.defaultWallHeight,
      color: "#f8fafc",
      floorId: fid,
    }));
    const nextNodes = [...s.nodes, ...createdNodes];
    const nextWalls = [...s.walls, ...createdWalls];
    const rooms = recomputeRooms(nextNodes, nextWalls, fid, s.rooms);
    set({
      nodes: nextNodes,
      walls: nextWalls,
      rooms,
      activeTool: "select",
      statusMessage: "Inserted L-Shaped Room",
    });
  },

  divideRoom: (roomId, count, axis = "x") => {
    const s = get();
    const room = s.rooms.find((r) => r.id === roomId);
    const n = Math.max(2, Math.min(8, Math.round(count)));
    if (!room || room.polygon.length < 3) return;
    const xs = room.polygon.map((p) => p[0]);
    const ys = room.polygon.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    for (let i = 1; i < n; i++) {
      const frac = i / n;
      if (axis === "x") {
        const x = minX + (maxX - minX) * frac;
        get().addWallSegment(x, minY, x, maxY);
      } else {
        const y = minY + (maxY - minY) * frac;
        get().addWallSegment(minX, y, maxX, y);
      }
    }
    set({ statusMessage: `Divided "${room.name}" into ${n} rooms` });
  },

  moveNode: (nodeId, x, y, recordUndo = false) => {
    if (recordUndo) get().pushUndo();
    const s = get();
    const nextNodes = s.nodes.map((n) => (n.id === nodeId ? { ...n, x, y } : n));
    const rooms = recomputeRooms(nextNodes, s.walls, s.activeFloorId, s.rooms);
    set({ nodes: nextNodes, rooms });
  },

  moveWall: (wallId, dx, dy, origStart, origEnd) => {
    const s = get();
    const wall = s.walls.find((w) => w.id === wallId);
    if (!wall) return;
    const nextNodes = s.nodes.map((n) => {
      if (n.id === wall.startNodeId) return { ...n, x: origStart.x + dx, y: origStart.y + dy };
      if (n.id === wall.endNodeId) return { ...n, x: origEnd.x + dx, y: origEnd.y + dy };
      return n;
    });
    const rooms = recomputeRooms(nextNodes, s.walls, s.activeFloorId, s.rooms);
    set({ nodes: nextNodes, rooms });
  },

  setWallExactLength: (wallId, newLengthMeters) => {
    const s = get();
    const wall = s.walls.find((w) => w.id === wallId);
    if (!wall || newLengthMeters < 0.2) return;
    const a = s.nodes.find((n) => n.id === wall.startNodeId);
    const b = s.nodes.find((n) => n.id === wall.endNodeId);
    if (!a || !b) return;
    const curLen = dist2D(a.x, a.y, b.x, b.y);
    if (curLen < 1e-5) return;
    s.pushUndo();
    const ux = (b.x - a.x) / curLen;
    const uy = (b.y - a.y) / curLen;
    const nextNodes = s.nodes.map((n) =>
      n.id === b.id ? { ...n, x: a.x + ux * newLengthMeters, y: a.y + uy * newLengthMeters } : n
    );
    const rooms = recomputeRooms(nextNodes, s.walls, s.activeFloorId, s.rooms);
    set({
      nodes: nextNodes,
      rooms,
      statusMessage: `Resized wall to ${newLengthMeters.toFixed(2)} m`,
    });
  },

  updateWallProps: (wallId, patch) => {
    get().pushUndo();
    set((s) => ({
      walls: s.walls.map((w) => (w.id === wallId ? { ...w, ...patch } : w)),
    }));
  },

  addOpeningOnWall: (wallId, kind, t) => {
    const s = get();
    const wall = s.walls.find((w) => w.id === wallId);
    if (!wall) return;
    s.pushUndo();
    const width = kind === "door-double" || kind === "door-sliding" ? 1.6 : kind === "window" ? 1.4 : 0.9;
    const height = kind === "window" ? 1.2 : 2.1;
    const sillHeight = kind === "window" ? 0.9 : 0;
    const opening: WallOpening = {
      id: `op-${Date.now().toString(36)}`,
      wallId,
      kind,
      t: Math.max(0.12, Math.min(0.88, t)),
      width,
      height,
      sillHeight,
      flipSwing: false,
      flipSide: false,
    };
    set({
      openings: [...s.openings, opening],
      selectedKind: "opening",
      selectedId: opening.id,
      statusMessage: `Placed ${kind} on wall`,
    });
  },

  flipOpeningSwing: (openingId) => {
    get().pushUndo();
    set((s) => ({
      openings: s.openings.map((o) =>
        o.id === openingId ? { ...o, flipSwing: !o.flipSwing, flipSide: o.flipSwing ? !o.flipSide : o.flipSide } : o
      ),
    }));
  },

  placeCatalogItem: (catalogId, x, y) => {
    const def = FLOW_CATALOG.find((c) => c.id === catalogId);
    if (!def) return;
    const s = get();
    s.pushUndo();
    const item: FlowItem = {
      id: `it-${Date.now().toString(36)}`,
      catalogId: def.id,
      name: def.name,
      x,
      y,
      width: def.width,
      depth: def.depth,
      height: def.height,
      elevation: def.elevation,
      rotationDeg: 0,
      color: def.color,
      floorId: s.activeFloorId,
    };
    set({
      items: [...s.items, item],
      selectedKind: "item",
      selectedId: item.id,
      pendingCatalogId: null,
      statusMessage: `Placed "${def.name}"`,
    });
  },

  moveItem: (itemId, x, y) => {
    set((s) => ({
      items: s.items.map((it) => (it.id === itemId ? { ...it, x, y } : it)),
    }));
  },

  updateItemProps: (itemId, patch) => {
    set((s) => ({
      items: s.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    }));
  },

  updateRoomProps: (roomId, patch) => {
    get().pushUndo();
    set((s) => ({
      rooms: s.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r)),
    }));
  },

  addDimensionNote: (x1, y1, x2, y2) => {
    get().pushUndo();
    set((s) => ({
      dimensions: [
        ...s.dimensions,
        { id: `dim-${Date.now().toString(36)}`, x1, y1, x2, y2, floorId: s.activeFloorId },
      ],
    }));
  },

  addTextLabel: (x, y, text) => {
    get().pushUndo();
    set((s) => ({
      labels: [
        ...s.labels,
        { id: `lbl-${Date.now().toString(36)}`, x, y, text, floorId: s.activeFloorId },
      ],
    }));
  },

  deleteSelected: () => {
    const s = get();
    if (!s.selectedKind || !s.selectedId) return;
    s.deleteEntity(s.selectedKind, s.selectedId);
  },

  deleteEntity: (kind, id) => {
    const s = get();
    s.pushUndo();
    if (kind === "wall") {
      const nextWalls = s.walls.filter((w) => w.id !== id);
      const nextOpenings = s.openings.filter((o) => o.wallId !== id);
      const rooms = recomputeRooms(s.nodes, nextWalls, s.activeFloorId, s.rooms);
      set({ walls: nextWalls, openings: nextOpenings, rooms, selectedKind: null, selectedId: null });
    } else if (kind === "opening") {
      set({ openings: s.openings.filter((o) => o.id !== id), selectedKind: null, selectedId: null });
    } else if (kind === "item") {
      set({ items: s.items.filter((i) => i.id !== id), selectedKind: null, selectedId: null });
    } else if (kind === "node") {
      const nextWalls = s.walls.filter((w) => w.startNodeId !== id && w.endNodeId !== id);
      const nextNodes = s.nodes.filter((n) => n.id !== id);
      const rooms = recomputeRooms(nextNodes, nextWalls, s.activeFloorId, s.rooms);
      set({ nodes: nextNodes, walls: nextWalls, rooms, selectedKind: null, selectedId: null });
    }
  },

  clearAll: () => {
    get().pushUndo();
    set({
      nodes: [],
      walls: [],
      openings: [],
      rooms: [],
      items: [],
      dimensions: [],
      labels: [],
      selectedKind: null,
      selectedId: null,
      statusMessage: "Cleared floor plan to blank canvas",
    });
  },

  loadApartmentTemplate: () => {
    get().pushUndo();
    const fid = "floor-1";
    const nodes: WallNode[] = [
      { id: "n1", x: -5, y: -3.5, floorId: fid },
      { id: "n2", x: 0.5, y: -3.5, floorId: fid },
      { id: "n3", x: 5, y: -3.5, floorId: fid },
      { id: "n4", x: 5, y: 0.2, floorId: fid },
      { id: "n5", x: 5, y: 3.5, floorId: fid },
      { id: "n6", x: 0.5, y: 3.5, floorId: fid },
      { id: "n7", x: -5, y: 3.5, floorId: fid },
      { id: "n8", x: 0.5, y: 0.2, floorId: fid },
    ];
    const walls: WallSegment[] = [
      { id: "w1", startNodeId: "n1", endNodeId: "n2", thickness: 0.2, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w2", startNodeId: "n2", endNodeId: "n3", thickness: 0.2, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w3", startNodeId: "n3", endNodeId: "n4", thickness: 0.2, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w4", startNodeId: "n4", endNodeId: "n5", thickness: 0.2, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w5", startNodeId: "n5", endNodeId: "n6", thickness: 0.2, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w6", startNodeId: "n6", endNodeId: "n7", thickness: 0.2, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w7", startNodeId: "n7", endNodeId: "n1", thickness: 0.2, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w8", startNodeId: "n2", endNodeId: "n8", thickness: 0.14, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w9", startNodeId: "n8", endNodeId: "n6", thickness: 0.14, height: 2.8, color: "#f8fafc", floorId: fid },
      { id: "w10", startNodeId: "n8", endNodeId: "n4", thickness: 0.14, height: 2.8, color: "#f8fafc", floorId: fid },
    ];
    const openings: WallOpening[] = [
      { id: "op1", wallId: "w6", kind: "door-single", t: 0.5, width: 0.95, height: 2.1, sillHeight: 0, flipSwing: false, flipSide: false },
      { id: "op2", wallId: "w8", kind: "door-single", t: 0.5, width: 0.9, height: 2.1, sillHeight: 0, flipSwing: true, flipSide: false },
      { id: "op3", wallId: "w9", kind: "door-single", t: 0.5, width: 0.85, height: 2.1, sillHeight: 0, flipSwing: false, flipSide: false },
      { id: "op4", wallId: "w1", kind: "window", t: 0.5, width: 1.8, height: 1.2, sillHeight: 0.9, flipSwing: false, flipSide: false },
      { id: "op5", wallId: "w2", kind: "window", t: 0.5, width: 1.5, height: 1.2, sillHeight: 0.9, flipSwing: false, flipSide: false },
    ];
    const detected = detectRoomsFromGraph(nodes, walls, fid, []);
    const namedRooms = detected.map((r, i) => ({
      ...r,
      name: i === 0 ? "Living & Dining" : i === 1 ? "Master Bedroom" : "Bathroom",
      floorMaterial: (i === 2 ? "ceramic-tile" : "oak-parquet") as FloorMaterialId,
    }));
    const items: FlowItem[] = [
      { id: "it1", catalogId: "cat-sofa-l", name: "L-Shaped Sectional", x: -2.9, y: -1.4, width: 2.7, depth: 1.9, height: 0.82, elevation: 0, rotationDeg: 0, color: "#475569", floorId: fid },
      { id: "it2", catalogId: "cat-dining-4", name: "Dining Table + 4 Chairs", x: -2.4, y: 1.6, width: 1.5, depth: 1.3, height: 0.78, elevation: 0, rotationDeg: 0, color: "#c29263", floorId: fid },
      { id: "it3", catalogId: "cat-wall-tv", name: "Wall-Mounted 65\" TV", x: -0.2, y: -1.5, width: 1.45, depth: 0.1, height: 0.84, elevation: 1.15, rotationDeg: 90, color: "#0f172a", floorId: fid },
      { id: "it4", catalogId: "cat-bed-queen", name: "Queen Bed + Pillows", x: 2.8, y: -1.7, width: 1.65, depth: 2.1, height: 0.95, elevation: 0, rotationDeg: 0, color: "#f8fafc", floorId: fid },
      { id: "it5", catalogId: "cat-shower", name: "Walk-In Glass Shower", x: 4.2, y: 1.1, width: 1.05, depth: 1.05, height: 2.1, elevation: 0, rotationDeg: 0, color: "#bae6fd", floorId: fid },
      { id: "it6", catalogId: "cat-toilet", name: "WC Toilet", x: 3.1, y: 2.8, width: 0.45, depth: 0.7, height: 0.78, elevation: 0, rotationDeg: 180, color: "#f8fafc", floorId: fid },
      { id: "it7", catalogId: "cat-sink", name: "Bathroom Vanity Sink", x: 1.8, y: 2.9, width: 0.85, depth: 0.52, height: 0.85, elevation: 0, rotationDeg: 180, color: "#f1f5f9", floorId: fid },
    ];
    set({
      projectName: "Sample_1BR_Apartment",
      activeFloorId: fid,
      nodes,
      walls,
      openings,
      rooms: namedRooms,
      items,
      dimensions: [],
      labels: [],
      activeTool: "select",
      statusMessage: "Loaded 1-Bedroom Apartment — Drag any wall/corner or click 3D Dollhouse!",
    });
  },

  loadProjectJson: (data) => {
    set({
      projectName: data.projectName || "Imported_Floor_Plan",
      nodes: data.nodes || [],
      walls: data.walls || [],
      openings: data.openings || [],
      rooms: data.rooms || [],
      items: data.items || [],
      dimensions: data.dimensions || [],
      labels: data.labels || [],
      selectedKind: null,
      selectedId: null,
      statusMessage: "Loaded Flow Editor project",
    });
  },
}));
