"use client";

import { create } from "zustand";
import { buildStarterTemplateEntities } from "../data/starterTemplates";
import { computeDirectionalPushPull, type FaceAxis } from "../engine/FaceOperations";
import { computeSplitEntities } from "../engine/FloorPlanTools";
import { performCsgOperation } from "../engine/GeometryBuilder";

export type CadTool =
  | "select"
  | "eraser"
  | "paint"
  | "line"
  | "freehand"
  | "rect"
  | "rotated-rect"
  | "circle"
  | "polygon"
  | "arc"
  | "pushpull"
  | "followme"
  | "offset"
  | "move"
  | "rotate"
  | "scale"
  | "tape"
  | "dimension"
  | "protractor"
  | "text3d"
  | "orbit"
  | "pan"
  | "zoom"
  | "walk"
  | "section"
  | "wall"
  | "door"
  | "window";

export type UnitSystem = "m" | "mm" | "cm" | "arch";

export type ViewStyle = "shaded-textures" | "monochrome" | "hidden-line" | "xray" | "wireframe";

export type StandardView = "iso" | "top" | "front" | "right" | "back" | "left";

export type AxisLock = "none" | "x" | "y" | "z";

export type ViewportTheme = "sky" | "blueprint" | "studio";

export type StarterTemplateId = "pavilion" | "residence" | "boardroom" | "stage" | "blank";

export interface MaterialDef {
  id: string;
  name: string;
  category: "Wood" | "Brick & Cladding" | "Concrete & Stone" | "Glass & Glazing" | "Metal" | "Landscape & Tile" | "Colors";
  color: string;
  opacity: number;
  roughness: number;
  metalness: number;
  pattern: "solid" | "wood" | "brick" | "concrete" | "glass" | "metal" | "grass" | "water" | "tile";
}

export interface TagLayer {
  id: string;
  name: string;
  color: string;
  visible: boolean;
}

export interface WarehousePartSpec {
  name: string;
  shape: "box" | "cylinder" | "cone";
  size: [number, number, number]; // box: w,h,d | cylinder: radius,height,segments
  pos: [number, number, number];
  rot?: [number, number, number];
  color: string;
  materialId?: string;
  opacity?: number;
}

export interface SerializedGeometryData {
  positions: number[];
  normals: number[];
}

export interface CadEntity {
  id: string;
  name: string;
  kind: "solid" | "face" | "edge" | "guide" | "dimension" | "text3d" | "warehouse" | "csg";
  primitive: "box" | "cylinder" | "polygon" | "extrusion" | "freehand" | "edge" | "warehouse" | "csg";
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  width: number;
  depth: number;
  height: number;
  radius?: number;
  sides?: number;
  profile2d?: [number, number][]; // XZ local polygon vertices relative to position
  points?: [number, number, number][]; // world/local edge/guide/dimension endpoints
  parts?: WarehousePartSpec[];
  csgGeometry?: SerializedGeometryData;
  textString?: string;
  dimensionLabel?: string;
  materialId: string;
  color: string;
  opacity: number;
  castShadow: boolean;
  receiveShadow: boolean;
  tagId: string;
  visible: boolean;
  locked?: boolean;
  hideEdges?: boolean;
  groupId?: string;
  componentDefId?: string;
  floorLevel?: number;
  wallSubtype?: "wall" | "door" | "window";
}

export interface SavedSceneView {
  id: string;
  name: string;
  cameraPos: [number, number, number];
  target: [number, number, number];
  parallelProjection: boolean;
  style: ViewStyle;
}

export interface CadSnapshot {
  entities: CadEntity[];
  tags: TagLayer[];
  activeMaterialId: string;
}

export const DEFAULT_MATERIALS: MaterialDef[] = [
  { id: "mat-white", name: "Architectural White", category: "Colors", color: "#f8fafc", opacity: 1, roughness: 0.72, metalness: 0.05, pattern: "solid" },
  { id: "mat-slate", name: "Drafting Slate", category: "Colors", color: "#64748b", opacity: 1, roughness: 0.65, metalness: 0.1, pattern: "solid" },
  { id: "mat-navy", name: "DrawUp Blue", category: "Colors", color: "#0063A3", opacity: 1, roughness: 0.55, metalness: 0.15, pattern: "solid" },
  { id: "mat-amber", name: "Terracotta Accent", category: "Colors", color: "#d97706", opacity: 1, roughness: 0.68, metalness: 0.05, pattern: "solid" },
  { id: "mat-oak", name: "Warm White Oak", category: "Wood", color: "#c29263", opacity: 1, roughness: 0.62, metalness: 0.04, pattern: "wood" },
  { id: "mat-walnut", name: "American Walnut", category: "Wood", color: "#5c3a21", opacity: 1, roughness: 0.58, metalness: 0.05, pattern: "wood" },
  { id: "mat-cedar", name: "Cedar Cladding", category: "Wood", color: "#9c5634", opacity: 1, roughness: 0.7, metalness: 0.02, pattern: "wood" },
  { id: "mat-brick-red", name: "Heritage Red Brick", category: "Brick & Cladding", color: "#9a3b2c", opacity: 1, roughness: 0.85, metalness: 0.02, pattern: "brick" },
  { id: "mat-brick-charcoal", name: "Charcoal Facade Brick", category: "Brick & Cladding", color: "#374151", opacity: 1, roughness: 0.82, metalness: 0.04, pattern: "brick" },
  { id: "mat-concrete", name: "Architectural Concrete", category: "Concrete & Stone", color: "#9ca3af", opacity: 1, roughness: 0.88, metalness: 0.02, pattern: "concrete" },
  { id: "mat-marble", name: "Travertine Stone", category: "Concrete & Stone", color: "#e5dfd3", opacity: 1, roughness: 0.45, metalness: 0.04, pattern: "concrete" },
  { id: "mat-glass-clear", name: "Curtain Wall Glass", category: "Glass & Glazing", color: "#7dd3fc", opacity: 0.36, roughness: 0.08, metalness: 0.2, pattern: "glass" },
  { id: "mat-glass-tinted", name: "Smoked Acoustic Glazing", category: "Glass & Glazing", color: "#334155", opacity: 0.48, roughness: 0.1, metalness: 0.25, pattern: "glass" },
  { id: "mat-steel", name: "Brushed Steel", category: "Metal", color: "#cbd5e1", opacity: 1, roughness: 0.28, metalness: 0.82, pattern: "metal" },
  { id: "mat-anodized", name: "Anodized Aluminum Black", category: "Metal", color: "#1e293b", opacity: 1, roughness: 0.32, metalness: 0.78, pattern: "metal" },
  { id: "mat-brass", name: "Brushed Brass", category: "Metal", color: "#d4af37", opacity: 1, roughness: 0.3, metalness: 0.85, pattern: "metal" },
  { id: "mat-grass", name: "Courtyard Turf", category: "Landscape & Tile", color: "#4d7c0f", opacity: 1, roughness: 0.92, metalness: 0.0, pattern: "grass" },
  { id: "mat-water", name: "Reflecting Pool Water", category: "Landscape & Tile", color: "#0284c7", opacity: 0.72, roughness: 0.12, metalness: 0.1, pattern: "water" },
  { id: "mat-tile", name: "Ceramic Terrazzo Tile", category: "Landscape & Tile", color: "#e2e8f0", opacity: 1, roughness: 0.38, metalness: 0.05, pattern: "tile" },
];

export const DEFAULT_TAGS: TagLayer[] = [
  { id: "tag-untagged", name: "Untagged", color: "#94a3b8", visible: true },
  { id: "tag-arch", name: "Architecture", color: "#0063A3", visible: true },
  { id: "tag-furniture", name: "Furniture", color: "#d97706", visible: true },
  { id: "tag-terrain", name: "Terrain & Site", color: "#16a34a", visible: true },
  { id: "tag-dimensions", name: "Dimensions", color: "#9333ea", visible: true },
];

function createStarterScene(): CadEntity[] {
  return [
    {
      id: "ent-plinth",
      name: "Site Plinth & Deck",
      kind: "solid",
      primitive: "box",
      position: [0, 0.1, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 9.0,
      depth: 6.4,
      height: 0.2,
      materialId: "mat-concrete",
      color: "#9ca3af",
      opacity: 1,
      castShadow: true,
      receiveShadow: true,
      tagId: "tag-terrain",
      visible: true,
    },
    {
      id: "ent-pavilion-wall-back",
      name: "Pavilion Core Wall",
      kind: "solid",
      primitive: "box",
      position: [0, 1.7, -2.1],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 7.4,
      depth: 0.32,
      height: 3.0,
      materialId: "mat-white",
      color: "#f8fafc",
      opacity: 1,
      castShadow: true,
      receiveShadow: true,
      tagId: "tag-arch",
      visible: true,
    },
    {
      id: "ent-pavilion-glazing",
      name: "Curtain Wall Glazing",
      kind: "solid",
      primitive: "box",
      position: [-1.4, 1.6, 0.4],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 4.2,
      depth: 0.12,
      height: 2.8,
      materialId: "mat-glass-clear",
      color: "#7dd3fc",
      opacity: 0.36,
      castShadow: false,
      receiveShadow: true,
      tagId: "tag-arch",
      visible: true,
    },
    {
      id: "ent-timber-canopy",
      name: "Cantilever Timber Roof",
      kind: "solid",
      primitive: "box",
      position: [0.2, 3.35, -0.4],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 8.2,
      depth: 4.8,
      height: 0.3,
      materialId: "mat-oak",
      color: "#c29263",
      opacity: 1,
      castShadow: true,
      receiveShadow: true,
      tagId: "tag-arch",
      visible: true,
    },
    {
      id: "ent-column-1",
      name: "Steel Feature Column",
      kind: "solid",
      primitive: "cylinder",
      position: [3.2, 1.7, 1.3],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 0.36,
      depth: 0.36,
      height: 3.0,
      radius: 0.18,
      sides: 24,
      materialId: "mat-anodized",
      color: "#1e293b",
      opacity: 1,
      castShadow: true,
      receiveShadow: true,
      tagId: "tag-arch",
      visible: true,
    },
  ];
}

export interface CadStoreState {
  mode: "portal" | "modeler";
  projectName: string;
  units: UnitSystem;
  activeTool: CadTool;
  axisLock: AxisLock;
  polygonSides: number;
  viewStyle: ViewStyle;
  viewportTheme: ViewportTheme;
  viewMode: "3d" | "2d";
  activeFloor: number;
  wallThickness: number;
  wallHeight: number;
  blueprintUnderlay: {
    url: string;
    width: number;
    depth: number;
    opacity: number;
    visible: boolean;
  } | null;
  edgeThickness: number;
  parallelProjection: boolean;
  showGrid: boolean;
  showAxes: boolean;
  showScaleFigure: boolean;
  showSectionPlane: boolean;
  sectionHeight: number;
  pendingStandardView: { view: StandardView; seq: number } | null;
  zoomExtentsSeq: number;

  // Shadows
  shadowsEnabled: boolean;
  sunHour: number; // 6.0 to 20.0
  sunMonth: number; // 1 to 12
  shadowDarkness: number; // 0.1 to 1.0

  // Materials & Tags
  materials: MaterialDef[];
  activeMaterialId: string;
  customColor: string;
  customOpacity: number;
  tags: TagLayer[];

  // Scene Graph & Selection
  entities: CadEntity[];
  selectedIds: string[];
  hoveredEntityId: string | null;
  activeInferenceLabel: string;
  vcbPrompt: string;
  vcbValue: string;
  lastPushPullDelta: number;
  lastCommandMeta: {
    type: "rect" | "circle" | "polygon" | "pushpull" | "move" | "scale" | "rotate" | "offset" | "line";
    entityId?: string;
    copyVector?: [number, number, number];
    faceAxis?: "+x" | "-x" | "+y" | "-y" | "+z" | "-z";
    plane?: "xz" | "xy" | "yz";
    origDim?: number;
  } | null;

  // Undo/Redo
  undoStack: CadSnapshot[];
  redoStack: CadSnapshot[];

  // Saved Scenes
  scenes: SavedSceneView[];

  // UI & Modals
  showAiModal: boolean;
  showLayoutModal: boolean;
  showHelpModal: boolean;
  pendingPlaceAssetId: string | null;
  statusMessage: string;
  pendingSnapshotSeq: number;
  latestScreenshotUrl: string | null;

  // Actions
  setMode: (mode: "portal" | "modeler") => void;
  setProjectName: (name: string) => void;
  setUnits: (u: UnitSystem) => void;
  setTool: (tool: CadTool) => void;
  setAxisLock: (lock: AxisLock) => void;
  setPolygonSides: (sides: number) => void;
  setViewStyle: (style: ViewStyle) => void;
  setViewportTheme: (theme: ViewportTheme) => void;
  setViewMode: (mode: "3d" | "2d") => void;
  setActiveFloor: (floor: number) => void;
  setWallThickness: (t: number) => void;
  setWallHeight: (h: number) => void;
  setBlueprintUnderlay: (u: CadStoreState["blueprintUnderlay"]) => void;
  cutWallOpening: (wallId: string, cutter: CadEntity, insert?: CadEntity) => boolean;
  splitEntityByLine: (entityId: string, p1: [number, number, number], p2: [number, number, number]) => boolean;
  setEdgeThickness: (px: number) => void;
  setParallelProjection: (p: boolean) => void;
  toggleGrid: () => void;
  toggleAxes: () => void;
  toggleScaleFigure: () => void;
  toggleSectionPlane: () => void;
  setSectionHeight: (h: number) => void;
  triggerStandardView: (view: StandardView) => void;
  triggerZoomExtents: () => void;

  setShadowsEnabled: (v: boolean) => void;
  setSunHour: (h: number) => void;
  setSunMonth: (m: number) => void;
  setShadowDarkness: (d: number) => void;

  setActiveMaterialId: (id: string) => void;
  setCustomColor: (color: string) => void;
  setCustomOpacity: (op: number) => void;

  addTag: (name: string, color?: string) => void;
  toggleTagVisibility: (id: string) => void;
  renameTag: (id: string, name: string) => void;

  pushUndo: () => void;
  undo: () => void;
  redo: () => void;

  selectOnly: (id: string | null) => void;
  toggleSelect: (id: string) => void;
  setSelection: (ids: string[]) => void;
  selectAllConnected: (seedId: string) => void;
  setHoveredEntityId: (id: string | null) => void;

  addEntity: (entity: CadEntity, recordUndo?: boolean) => void;
  addEntities: (entities: CadEntity[], recordUndo?: boolean) => void;
  updateEntity: (id: string, patch: Partial<CadEntity>, recordUndo?: boolean) => void;
  deleteEntities: (ids: string[]) => void;
  makeGroup: () => void;
  makeComponent: () => void;
  explodeSelection: () => void;
  toggleLockSelected: () => void;
  flipSelected: (axis: "x" | "y" | "z") => void;
  hideSelected: () => void;
  unhideAll: () => void;
  snapSelectedToGround: () => void;
  duplicateSelected: () => void;
  divideEntityIntoBays: (entityId: string, count: number, axis?: "x" | "z") => void;
  setPendingPlaceAssetId: (id: string | null) => void;
  setShowHelpModal: (v: boolean) => void;

  setInferenceInfo: (label: string, vcbValue?: string, vcbPrompt?: string) => void;
  setLastPushPullDelta: (delta: number) => void;
  setLastCommandMeta: (meta: CadStoreState["lastCommandMeta"]) => void;
  applyVcbInput: (rawInput: string) => boolean;
  loadStarterTemplate: (templateId: StarterTemplateId) => void;

  addScene: (scene: SavedSceneView) => void;
  deleteScene: (id: string) => void;

  setShowAiModal: (v: boolean) => void;
  setShowLayoutModal: (v: boolean) => void;
  setStatusMessage: (msg: string) => void;
  requestScreenshot: () => void;
  setLatestScreenshotUrl: (url: string | null) => void;

  resetNewProject: () => void;
  loadProjectData: (payload: { projectName?: string; units?: UnitSystem; entities: CadEntity[]; tags?: TagLayer[]; scenes?: SavedSceneView[] }) => void;
}

export function parseVcbNumber(raw: string, units: UnitSystem): number | null {
  const s = raw.trim().toLowerCase();
  if (!s) return null;
  // Explicit suffixes override current workspace units
  if (s.endsWith("mm")) {
    const n = parseFloat(s.slice(0, -2));
    return Number.isFinite(n) ? n / 1000 : null;
  }
  if (s.endsWith("cm")) {
    const n = parseFloat(s.slice(0, -2));
    return Number.isFinite(n) ? n / 100 : null;
  }
  if (s.endsWith("m")) {
    const n = parseFloat(s.slice(0, -1));
    return Number.isFinite(n) ? n : null;
  }
  if (s.includes("'") || s.endsWith('"')) {
    const feetMatch = s.match(/([-+]?\d*\.?\d+)\s*'/);
    const inchMatch = s.match(/([-+]?\d*\.?\d+)\s*"/);
    const feet = feetMatch ? parseFloat(feetMatch[1]) : 0;
    const inches = inchMatch ? parseFloat(inchMatch[1]) : 0;
    const totalMeters = feet * 0.3048 + inches * 0.0254;
    return Number.isFinite(totalMeters) ? totalMeters : null;
  }
  const num = parseFloat(s);
  if (!Number.isFinite(num)) return null;
  if (units === "mm") return num / 1000;
  if (units === "cm") return num / 100;
  if (units === "arch") return num * 0.3048; // default bare number in architectural mode = feet
  return num;
}

export function formatLength(meters: number, units: UnitSystem): string {
  const abs = Math.abs(meters);
  const sign = meters < 0 ? "-" : "";
  if (units === "mm") return `${Math.round(meters * 1000)}mm`;
  if (units === "cm") return `${(meters * 100).toFixed(1)}cm`;
  if (units === "arch") {
    const totalInches = abs / 0.0254;
    const feet = Math.floor(totalInches / 12);
    const inches = (totalInches % 12).toFixed(1);
    return `${sign}${feet}' ${inches}"`;
  }
  return `${meters.toFixed(2)}m`;
}

export const useCadStore = create<CadStoreState>((set, get) => ({
  mode: "modeler",
  projectName: "Pavilion_Concept_DrawUp",
  units: "m",
  activeTool: "select",
  axisLock: "none",
  polygonSides: 6,
  viewStyle: "shaded-textures",
  viewportTheme: "sky",
  viewMode: "3d",
  activeFloor: 0,
  wallThickness: 0.2,
  wallHeight: 2.8,
  blueprintUnderlay: null,
  edgeThickness: 1,
  parallelProjection: false,
  showGrid: true,
  showAxes: true,
  showScaleFigure: false,
  showSectionPlane: false,
  sectionHeight: 1.6,
  pendingStandardView: null,
  zoomExtentsSeq: 0,

  shadowsEnabled: true,
  sunHour: 14.2,
  sunMonth: 6,
  shadowDarkness: 0.45,

  materials: DEFAULT_MATERIALS,
  activeMaterialId: "mat-oak",
  customColor: "#0063A3",
  customOpacity: 1,
  tags: DEFAULT_TAGS,

  entities: [],
  selectedIds: [],
  hoveredEntityId: null,
  activeInferenceLabel: "Blank Canvas Ready — Pick Wall (W), Rectangle (R), or click Help & Guide",
  vcbPrompt: "Measurements",
  vcbValue: "",
  lastPushPullDelta: 1.0,
  lastCommandMeta: null,

  undoStack: [],
  redoStack: [],

  scenes: [
    { id: "scene-iso", name: "Scene 1 — Exterior Iso", cameraPos: [10, 7.5, 11], target: [0, 1.2, 0], parallelProjection: false, style: "shaded-textures" },
    { id: "scene-plan", name: "Scene 2 — Floor Plan", cameraPos: [0, 16, 0.01], target: [0, 0, 0], parallelProjection: true, style: "hidden-line" },
  ],

  showAiModal: false,
  showLayoutModal: false,
  showHelpModal: false,
  pendingPlaceAssetId: null,
  statusMessage: "Blank Canvas Ready — Draw Walls (W) or open Help & Guide",
  pendingSnapshotSeq: 0,
  latestScreenshotUrl: null,

  setMode: (mode) => set({ mode }),
  setProjectName: (projectName) => set({ projectName }),
  setUnits: (units) => set({ units }),
  setTool: (activeTool) =>
    set({
      activeTool,
      axisLock: "none",
      statusMessage: `Tool: ${activeTool.toUpperCase()}`,
    }),
  setAxisLock: (axisLock) => set({ axisLock }),
  setPolygonSides: (polygonSides) => set({ polygonSides: Math.max(3, Math.min(24, polygonSides)) }),
  setViewStyle: (viewStyle) => set({ viewStyle }),
  setViewportTheme: (viewportTheme) => set({ viewportTheme }),
  setViewMode: (viewMode) =>
    set({
      viewMode,
      parallelProjection: viewMode === "2d",
      pendingStandardView: {
        view: viewMode === "2d" ? "top" : "iso",
        seq: (get().pendingStandardView?.seq ?? 0) + 1,
      },
      statusMessage: viewMode === "2d" ? "2D Floor Plan Mode (Auto-Dimensions + Room Areas)" : "3D Modeling Mode",
    }),
  setActiveFloor: (activeFloor) =>
    set({
      activeFloor,
      statusMessage: `Active Level: ${activeFloor === 0 ? "Ground Floor (0.0m)" : activeFloor === 1 ? "Level 2 (+3.0m)" : "Roof (+6.0m)"}`,
    }),
  setWallThickness: (wallThickness) => set({ wallThickness: Math.max(0.08, Math.min(0.8, wallThickness)) }),
  setWallHeight: (wallHeight) => set({ wallHeight: Math.max(0.5, Math.min(8, wallHeight)) }),
  setBlueprintUnderlay: (blueprintUnderlay) => set({ blueprintUnderlay }),
  cutWallOpening: (wallId, cutter, insert) => {
    const s = get();
    const wall = s.entities.find((e) => e.id === wallId);
    if (!wall) return false;
    const cutResult = performCsgOperation(wall, cutter, "subtract", s.materials);
    if (!cutResult) return false;
    s.pushUndo();
    cutResult.name = wall.name;
    cutResult.wallSubtype = "wall";
    cutResult.floorLevel = wall.floorLevel ?? 0;
    const nextEntities = s.entities.map((e) => (e.id === wallId ? cutResult : e));
    if (insert) nextEntities.push(insert);
    set({
      entities: nextEntities,
      selectedIds: [insert ? insert.id : cutResult.id],
      statusMessage: insert ? `Inserted ${insert.name} with live CSG wall cutout` : "Punched hollow cutout through wall",
    });
    return true;
  },
  splitEntityByLine: (entityId, p1, p2) => {
    const s = get();
    const target = s.entities.find((e) => e.id === entityId);
    if (!target) return false;
    const split = computeSplitEntities(target, p1, p2);
    if (!split) return false;
    s.pushUndo();
    set({
      entities: [...s.entities.filter((e) => e.id !== entityId), split[0], split[1]],
      selectedIds: [split[0].id],
      statusMessage: `Split "${target.name}" into 2 independent faces for Push/Pull`,
    });
    return true;
  },
  setEdgeThickness: (edgeThickness) => set({ edgeThickness }),
  setParallelProjection: (parallelProjection) => set({ parallelProjection }),
  toggleGrid: () => set((s) => ({ showGrid: !s.showGrid })),
  toggleAxes: () => set((s) => ({ showAxes: !s.showAxes })),
  toggleScaleFigure: () => set((s) => ({ showScaleFigure: !s.showScaleFigure })),
  toggleSectionPlane: () => set((s) => ({ showSectionPlane: !s.showSectionPlane })),
  setSectionHeight: (sectionHeight) => set({ sectionHeight }),
  triggerStandardView: (view) =>
    set((s) => ({
      pendingStandardView: { view, seq: (s.pendingStandardView?.seq ?? 0) + 1 },
    })),
  triggerZoomExtents: () => set((s) => ({ zoomExtentsSeq: s.zoomExtentsSeq + 1 })),

  setShadowsEnabled: (shadowsEnabled) => set({ shadowsEnabled }),
  setSunHour: (sunHour) => set({ sunHour }),
  setSunMonth: (sunMonth) => set({ sunMonth }),
  setShadowDarkness: (shadowDarkness) => set({ shadowDarkness }),

  setActiveMaterialId: (activeMaterialId) => {
    const mat = get().materials.find((m) => m.id === activeMaterialId);
    set({
      activeMaterialId,
      customColor: mat?.color ?? get().customColor,
      customOpacity: mat?.opacity ?? 1,
    });
  },
  setCustomColor: (customColor) => set({ customColor }),
  setCustomOpacity: (customOpacity) => set({ customOpacity }),

  addTag: (name, color = "#0063A3") =>
    set((s) => ({
      tags: [...s.tags, { id: `tag-${Date.now().toString(36)}`, name: name.trim() || "New Tag", color, visible: true }],
    })),
  toggleTagVisibility: (id) =>
    set((s) => ({
      tags: s.tags.map((t) => (t.id === id ? { ...t, visible: !t.visible } : t)),
    })),
  renameTag: (id, name) =>
    set((s) => ({
      tags: s.tags.map((t) => (t.id === id ? { ...t, name } : t)),
    })),

  pushUndo: () => {
    const s = get();
    const snap: CadSnapshot = {
      entities: JSON.parse(JSON.stringify(s.entities)),
      tags: JSON.parse(JSON.stringify(s.tags)),
      activeMaterialId: s.activeMaterialId,
    };
    set({
      undoStack: [...s.undoStack.slice(-39), snap],
      redoStack: [],
    });
  },

  undo: () => {
    const s = get();
    if (s.undoStack.length === 0) return;
    const prev = s.undoStack[s.undoStack.length - 1];
    const current: CadSnapshot = {
      entities: JSON.parse(JSON.stringify(s.entities)),
      tags: JSON.parse(JSON.stringify(s.tags)),
      activeMaterialId: s.activeMaterialId,
    };
    set({
      entities: prev.entities,
      tags: prev.tags,
      activeMaterialId: prev.activeMaterialId,
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, current],
      selectedIds: [],
      statusMessage: "Undo complete",
    });
  },

  redo: () => {
    const s = get();
    if (s.redoStack.length === 0) return;
    const next = s.redoStack[s.redoStack.length - 1];
    const current: CadSnapshot = {
      entities: JSON.parse(JSON.stringify(s.entities)),
      tags: JSON.parse(JSON.stringify(s.tags)),
      activeMaterialId: s.activeMaterialId,
    };
    set({
      entities: next.entities,
      tags: next.tags,
      activeMaterialId: next.activeMaterialId,
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack, current],
      selectedIds: [],
      statusMessage: "Redo complete",
    });
  },

  selectOnly: (id) => set({ selectedIds: id ? [id] : [] }),
  toggleSelect: (id) =>
    set((s) => ({
      selectedIds: s.selectedIds.includes(id) ? s.selectedIds.filter((x) => x !== id) : [...s.selectedIds, id],
    })),
  setSelection: (selectedIds) => set({ selectedIds }),
  selectAllConnected: (seedId) => {
    const s = get();
    const seed = s.entities.find((e) => e.id === seedId);
    if (!seed) return;
    if (seed.groupId) {
      const grp = s.entities.filter((e) => e.groupId === seed.groupId).map((e) => e.id);
      set({ selectedIds: grp });
      return;
    }
    if (seed.componentDefId) {
      const comp = s.entities.filter((e) => e.componentDefId === seed.componentDefId).map((e) => e.id);
      set({ selectedIds: comp });
      return;
    }
    // Flood-fill touching bounding boxes
    const connected = new Set<string>([seedId]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const a of s.entities) {
        if (!connected.has(a.id)) continue;
        for (const b of s.entities) {
          if (connected.has(b.id)) continue;
          const dx = Math.abs(a.position[0] - b.position[0]);
          const dy = Math.abs(a.position[1] - b.position[1]);
          const dz = Math.abs(a.position[2] - b.position[2]);
          const rx = (a.width * a.scale[0] + b.width * b.scale[0]) / 2 + 0.12;
          const ry = (a.height * a.scale[1] + b.height * b.scale[1]) / 2 + 0.12;
          const rz = (a.depth * a.scale[2] + b.depth * b.scale[2]) / 2 + 0.12;
          if (dx <= rx && dy <= ry && dz <= rz) {
            connected.add(b.id);
            changed = true;
          }
        }
      }
    }
    set({ selectedIds: Array.from(connected) });
  },
  setHoveredEntityId: (hoveredEntityId) => set({ hoveredEntityId }),

  addEntity: (entity, recordUndo = true) => {
    if (recordUndo) get().pushUndo();
    set((s) => ({
      entities: [...s.entities, entity],
      selectedIds: [entity.id],
    }));
  },

  addEntities: (newItems, recordUndo = true) => {
    if (newItems.length === 0) return;
    if (recordUndo) get().pushUndo();
    set((s) => ({
      entities: [...s.entities, ...newItems],
      selectedIds: newItems.map((n) => n.id),
    }));
  },

  updateEntity: (id, patch, recordUndo = false) => {
    if (recordUndo) get().pushUndo();
    set((s) => {
      const target = s.entities.find((e) => e.id === id);
      const compId = target?.componentDefId;
      return {
        entities: s.entities.map((e) => {
          if (e.id === id) return { ...e, ...patch };
          // Component instance live propagation (geometry, color, material, dimensions — keep position/rotation unique)
          if (compId && e.componentDefId === compId) {
            const { position: _p, rotation: _r, id: _i, ...shared } = patch;
            return { ...e, ...shared };
          }
          return e;
        }),
      };
    });
  },

  deleteEntities: (ids) => {
    if (ids.length === 0) return;
    get().pushUndo();
    const idSet = new Set(ids);
    set((s) => ({
      entities: s.entities.filter((e) => !idSet.has(e.id)),
      selectedIds: s.selectedIds.filter((id) => !idSet.has(id)),
      statusMessage: `Erased ${ids.length} object(s)`,
    }));
  },

  makeGroup: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const gid = `grp-${Date.now().toString(36)}`;
    const setIds = new Set(s.selectedIds);
    set({
      entities: s.entities.map((e) => (setIds.has(e.id) ? { ...e, groupId: gid, componentDefId: undefined } : e)),
      statusMessage: `Grouped ${s.selectedIds.length} entity(ies)`,
    });
  },

  makeComponent: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const cid = `cmp-${Date.now().toString(36)}`;
    const setIds = new Set(s.selectedIds);
    set({
      entities: s.entities.map((e) => (setIds.has(e.id) ? { ...e, componentDefId: cid, groupId: undefined } : e)),
      statusMessage: `Created Component Definition (${s.selectedIds.length} entity)`,
    });
  },

  explodeSelection: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const setIds = new Set(s.selectedIds);
    set({
      entities: s.entities.map((e) => (setIds.has(e.id) ? { ...e, groupId: undefined, componentDefId: undefined } : e)),
      statusMessage: "Exploded group/component",
    });
  },

  toggleLockSelected: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const setIds = new Set(s.selectedIds);
    const anyUnlocked = s.entities.some((e) => setIds.has(e.id) && !e.locked);
    set({
      entities: s.entities.map((e) => (setIds.has(e.id) ? { ...e, locked: anyUnlocked } : e)),
      statusMessage: anyUnlocked ? "Locked selected entity(ies)" : "Unlocked selected entity(ies)",
    });
  },

  flipSelected: (axis) => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const setIds = new Set(s.selectedIds);
    set({
      entities: s.entities.map((e) => {
        if (!setIds.has(e.id) || e.locked) return e;
        const rot: [number, number, number] = [...e.rotation];
        if (axis === "x") rot[0] += Math.PI;
        if (axis === "y") rot[1] += Math.PI;
        if (axis === "z") rot[2] += Math.PI;
        return { ...e, rotation: rot };
      }),
      statusMessage: `Flipped selection along ${axis.toUpperCase()} axis`,
    });
  },

  hideSelected: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const setIds = new Set(s.selectedIds);
    set({
      entities: s.entities.map((e) => (setIds.has(e.id) ? { ...e, visible: false } : e)),
      selectedIds: [],
      statusMessage: `Hid ${setIds.size} entity(ies) — Use Unhide All in Outliner/Menu`,
    });
  },

  unhideAll: () => {
    const s = get();
    s.pushUndo();
    set({
      entities: s.entities.map((e) => ({ ...e, visible: true })),
      statusMessage: "Unhid all entities",
    });
  },

  snapSelectedToGround: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const setIds = new Set(s.selectedIds);
    set({
      entities: s.entities.map((e) => {
        if (!setIds.has(e.id) || e.locked) return e;
        const halfH = (e.height * e.scale[1]) / 2;
        return { ...e, position: [e.position[0], halfH, e.position[2]] };
      }),
      statusMessage: "Dropped selection flush to Ground Plane (Z=0)",
    });
  },

  duplicateSelected: () => {
    const s = get();
    if (s.selectedIds.length === 0) return;
    s.pushUndo();
    const setIds = new Set(s.selectedIds);
    const clones: CadEntity[] = s.entities
      .filter((e) => setIds.has(e.id))
      .map((e, idx) => ({
        ...JSON.parse(JSON.stringify(e)),
        id: `ent-dup-${Date.now().toString(36)}-${idx}`,
        name: `${e.name} Copy`,
        position: [e.position[0] + 0.6, e.position[1], e.position[2] + 0.6],
      }));
    set({
      entities: [...s.entities, ...clones],
      selectedIds: clones.map((c) => c.id),
      statusMessage: `Duplicated ${clones.length} entity(ies)`,
    });
  },

  setInferenceInfo: (activeInferenceLabel, vcbValue, vcbPrompt) =>
    set((s) => ({
      activeInferenceLabel,
      vcbValue: vcbValue !== undefined ? vcbValue : s.vcbValue,
      vcbPrompt: vcbPrompt !== undefined ? vcbPrompt : s.vcbPrompt,
    })),

  setLastPushPullDelta: (lastPushPullDelta) => set({ lastPushPullDelta }),
  setLastCommandMeta: (lastCommandMeta) => set({ lastCommandMeta }),

  applyVcbInput: (rawInput) => {
    const s = get();
    const trimmed = rawInput.trim();
    if (!trimmed) return false;

    // Handle Linear Array expressions *N or /N after Move copy
    if ((trimmed.startsWith("*") || trimmed.startsWith("x") || trimmed.startsWith("/")) && s.lastCommandMeta?.type === "move" && s.lastCommandMeta.entityId && s.lastCommandMeta.copyVector) {
      const op = trimmed[0];
      const count = Math.max(1, Math.min(24, Math.round(parseFloat(trimmed.slice(1)) || 0)));
      const src = s.entities.find((e) => e.id === s.lastCommandMeta?.entityId);
      const [dx, dy, dz] = s.lastCommandMeta.copyVector;
      if (src && count >= 1 && (dx !== 0 || dy !== 0 || dz !== 0)) {
        s.pushUndo();
        const clones: CadEntity[] = [];
        for (let i = 1; i <= count; i++) {
          const factor = op === "/" ? i / count : i + 1;
          if (op === "/" && i === count) continue; // end already exists at 1.0
          clones.push({
            ...JSON.parse(JSON.stringify(src)),
            id: `ent-arr-${Date.now().toString(36)}-${i}`,
            name: `${src.name} #${i}`,
            position: [src.position[0] + dx * (op === "/" ? i / count - 1 : i), src.position[1] + dy * (op === "/" ? i / count - 1 : i), src.position[2] + dz * (op === "/" ? i / count - 1 : i)],
          });
        }
        set((st) => ({
          entities: [...st.entities, ...clones],
          statusMessage: `Created ${clones.length} array copy(ies) via VCB (${trimmed})`,
          vcbValue: trimmed,
        }));
        return true;
      }
    }

    const meta = s.lastCommandMeta;
    const targetId = meta?.entityId || s.selectedIds[0];
    let target = s.entities.find((e) => e.id === targetId);

    // 2-value dimensions (e.g. 4000,3000 or 4, 3): resize active object OR spawn new Rectangle if Rect tool active
    if (trimmed.includes(",") || trimmed.includes("x")) {
      const parts = trimmed.split(/[,x]/).map((p) => parseVcbNumber(p, s.units));
      if (parts[0] && parts[1]) {
        const w = Math.abs(parts[0]);
        const d = Math.abs(parts[1]);
        if (!target || (s.activeTool === "rect" && meta?.type !== "rect")) {
          const newId = `ent-rect-${Date.now().toString(36)}`;
          s.addEntity(
            {
              id: newId,
              name: "Planar Rectangle",
              kind: "face",
              primitive: "box",
              position: [0, 0.03, 0],
              rotation: [0, 0, 0],
              scale: [1, 1, 1],
              width: w,
              depth: d,
              height: 0.06,
              materialId: "mat-white",
              color: "#f8fafc",
              opacity: 1,
              castShadow: true,
              receiveShadow: true,
              tagId: "tag-arch",
              visible: true,
            },
            true
          );
          set({
            lastCommandMeta: { type: "rect", entityId: newId },
            statusMessage: `Created ${formatLength(w, s.units)} × ${formatLength(d, s.units)} Rectangle`,
            vcbValue: trimmed,
          });
          return true;
        }
        s.pushUndo();
        s.updateEntity(target.id, { width: w, depth: d });
        set({ statusMessage: `VCB applied: ${formatLength(w, s.units)} × ${formatLength(d, s.units)}`, vcbValue: trimmed });
        return true;
      }
    }

    if (!target) return false;

    const val = parseVcbNumber(trimmed, s.units);
    if (val === null) return false;

    s.pushUndo();
    if (meta?.type === "pushpull" || s.activeTool === "pushpull") {
      const axis: FaceAxis = meta?.faceAxis || "+y";
      // In SketchUp, typing a number after Push/Pull sets the extrusion distance from the pre-drag face (or adds if no drag)
      const origSize =
        meta?.origDim ??
        (axis === "+x" || axis === "-x" ? target.width : axis === "+z" || axis === "-z" ? target.depth : target.height);
      const basePos = target.position;
      const result = computeDirectionalPushPull(
        {
          width: axis === "+x" || axis === "-x" ? origSize : target.width,
          height: axis === "+y" || axis === "-y" ? origSize : target.height,
          depth: axis === "+z" || axis === "-z" ? origSize : target.depth,
          position: basePos,
          rotation: target.rotation,
          scale: target.scale,
        },
        axis,
        val
      );
      s.updateEntity(target.id, {
        kind: "solid",
        width: result.width,
        height: result.height,
        depth: result.depth,
        position: result.position,
      });
      set({
        lastPushPullDelta: val,
        statusMessage: `Push/Pull extruded ${formatLength(val, s.units)} along ${axis.toUpperCase()}`,
        vcbValue: formatLength(val, s.units),
      });
      return true;
    }

    if (meta?.type === "circle" || target.primitive === "cylinder") {
      const r = Math.max(0.05, Math.abs(val));
      s.updateEntity(target.id, { radius: r, width: r * 2, depth: r * 2 });
      set({ statusMessage: `Radius set to ${formatLength(r, s.units)}`, vcbValue: formatLength(r, s.units) });
      return true;
    }

    if (meta?.type === "scale" || s.activeTool === "scale") {
      const factor = Math.max(0.05, Math.min(20, parseFloat(trimmed) || 1));
      s.updateEntity(target.id, { scale: [factor, factor, factor] });
      set({ statusMessage: `Uniform scale set to ${factor}x`, vcbValue: `${factor}` });
      return true;
    }

    if (meta?.type === "rotate" || s.activeTool === "rotate") {
      const deg = parseFloat(trimmed) || 0;
      const rad = (deg * Math.PI) / 180;
      s.updateEntity(target.id, { rotation: [target.rotation[0], rad, target.rotation[2]] });
      set({ statusMessage: `Rotated to ${deg}°`, vcbValue: `${deg}°` });
      return true;
    }

    if (meta?.type === "offset" || s.activeTool === "offset") {
      const off = Math.max(0.05, Math.abs(val));
      const clone: CadEntity = {
        ...JSON.parse(JSON.stringify(target)),
        id: `ent-off-${Date.now().toString(36)}`,
        name: `${target.name} Offset`,
        width: Math.max(0.2, target.width - off * 2),
        depth: Math.max(0.2, target.depth - off * 2),
        height: target.height + 0.02,
        position: [target.position[0], target.position[1] + 0.01, target.position[2]],
      };
      s.addEntity(clone, false);
      set({ statusMessage: `Created Offset ${formatLength(off, s.units)}`, vcbValue: formatLength(off, s.units) });
      return true;
    }

    // Default fallback: resize width/depth uniformly or extrude height
    const side = Math.max(0.1, Math.abs(val));
    s.updateEntity(target.id, { width: side, depth: side });
    set({ statusMessage: `Dimension set to ${formatLength(side, s.units)}`, vcbValue: formatLength(side, s.units) });
    return true;
  },

  addScene: (scene) => set((s) => ({ scenes: [...s.scenes, scene], statusMessage: `Saved Scene "${scene.name}"` })),
  deleteScene: (id) => set((s) => ({ scenes: s.scenes.filter((sc) => sc.id !== id) })),

  setShowAiModal: (showAiModal) => set({ showAiModal }),
  setShowLayoutModal: (showLayoutModal) => set({ showLayoutModal }),
  setShowHelpModal: (showHelpModal) => set({ showHelpModal }),
  setPendingPlaceAssetId: (pendingPlaceAssetId) => set({ pendingPlaceAssetId }),
  divideEntityIntoBays: (entityId, count, axis = "x") => {
    const s = get();
    const target = s.entities.find((e) => e.id === entityId);
    const n = Math.max(2, Math.min(12, Math.round(count)));
    if (!target || target.primitive !== "box") return;
    s.pushUndo();
    const wallH = s.viewMode === "2d" ? 0.25 : s.wallHeight;
    const wallT = Math.min(0.16, s.wallThickness);
    const baseY = target.position[1] + (target.height * target.scale[1]) / 2;
    const w = target.width * target.scale[0];
    const d = target.depth * target.scale[2];
    const cx = target.position[0];
    const cz = target.position[2];
    const stamp = Date.now().toString(36);
    const dividers: CadEntity[] = [];

    for (let i = 1; i < n; i++) {
      const frac = i / n - 0.5;
      if (axis === "x") {
        dividers.push({
          id: `ent-div-${stamp}-${i}`,
          name: `Room Divider ${i}/${n}`,
          kind: "solid",
          primitive: "box",
          position: [cx + frac * w, baseY + wallH / 2, cz],
          rotation: [...target.rotation],
          scale: [1, 1, 1],
          width: wallT,
          height: wallH,
          depth: d,
          materialId: "mat-white",
          color: "#f8fafc",
          opacity: 1,
          castShadow: true,
          receiveShadow: true,
          tagId: "tag-arch",
          floorLevel: target.floorLevel ?? s.activeFloor,
          wallSubtype: "wall",
          visible: true,
        });
      } else {
        dividers.push({
          id: `ent-div-${stamp}-${i}`,
          name: `Room Divider ${i}/${n}`,
          kind: "solid",
          primitive: "box",
          position: [cx, baseY + wallH / 2, cz + frac * d],
          rotation: [...target.rotation],
          scale: [1, 1, 1],
          width: w,
          height: wallH,
          depth: wallT,
          materialId: "mat-white",
          color: "#f8fafc",
          opacity: 1,
          castShadow: true,
          receiveShadow: true,
          tagId: "tag-arch",
          floorLevel: target.floorLevel ?? s.activeFloor,
          wallSubtype: "wall",
          visible: true,
        });
      }
    }

    set({
      entities: [...s.entities, ...dividers],
      selectedIds: dividers.map((x) => x.id),
      statusMessage: `Divided "${target.name}" into ${n} equal rooms/bays`,
    });
  },
  setStatusMessage: (statusMessage) => set({ statusMessage }),
  requestScreenshot: () => set((s) => ({ pendingSnapshotSeq: s.pendingSnapshotSeq + 1 })),
  setLatestScreenshotUrl: (latestScreenshotUrl) => set({ latestScreenshotUrl }),

  resetNewProject: () =>
    set({
      projectName: "Untitled_DrawUp_Model",
      entities: [],
      selectedIds: [],
      undoStack: [],
      redoStack: [],
      blueprintUnderlay: null,
      statusMessage: "Started clean blank canvas",
    }),

  loadStarterTemplate: (templateId) => {
    const ents = buildStarterTemplateEntities(templateId);
    const names: Record<StarterTemplateId, string> = {
      pavilion: "Pavilion_Concept_DrawUp",
      residence: "Modern_Residence_DrawUp",
      boardroom: "AV_Boardroom_DrawUp",
      stage: "Live_Stage_Rig_DrawUp",
      blank: "Untitled_Blank_DrawUp",
    };
    set({
      projectName: names[templateId],
      entities: ents,
      selectedIds: [],
      undoStack: [],
      redoStack: [],
      statusMessage: `Loaded "${names[templateId]}" template (${ents.length} objects)`,
    });
  },

  loadProjectData: (payload) =>
    set({
      projectName: payload.projectName || "Loaded_DrawUp_Model",
      units: payload.units || "m",
      entities: payload.entities,
      tags: payload.tags || DEFAULT_TAGS,
      scenes: payload.scenes || get().scenes,
      selectedIds: [],
      undoStack: [],
      redoStack: [],
      statusMessage: `Loaded ${payload.entities.length} objects`,
    }),
}));
