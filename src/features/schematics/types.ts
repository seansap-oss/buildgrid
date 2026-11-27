import type { CanvasEdge, CanvasNode, NodePort } from "@/data/museumPilot";

export type EasySchematicCategory =
  | "SOURCES"
  | "PERIPHERALS"
  | "SWITCHING"
  | "PROCESSING"
  | "DISTRIBUTION"
  | "DISPLAY"
  | "AUDIO"
  | "NETWORK"
  | "POWER"
  | "USER TEMPLATES";

export interface SignalStandard {
  id: string;
  name: string;
  group: "Video" | "Audio" | "Network" | "Control" | "Power" | "Sync";
  baseSignal: NodePort["signal"];
  color: string;
  width: number;
  dash?: string;
}

export interface ExpansionSlotSpec {
  id: string;
  label: string;
  cardName: string;
  portsAdded: NodePort[];
}

export interface ExtendedDeviceTemplate {
  id: string;
  brand: string;
  model: string;
  category: EasySchematicCategory;
  locationTag: string;
  rackUnits: number;
  halfRack?: boolean;
  depthMm: number;
  weightKg: number;
  powerWatts: number;
  poeWatts?: number;
  signalSummary: string[];
  color: string;
  borderColor: string;
  internalCostINR: number;
  clientPriceINR: number;
  unitCostUSD: number;
  ports: NodePort[];
  isInline?: boolean;
  hasExpansionSlots?: boolean;
}

export interface SchematicWaypoint {
  x: number;
  y: number;
}

export interface PatchHop {
  panelId: string;
  panelName: string;
  portIndex: number;
}

export interface SchematicEdge extends CanvasEdge {
  waypoints?: SchematicWaypoint[];
  signalStandardId?: string;
  cableModel?: string;
  strokeWidth?: number;
  lineStyle?: "solid" | "dashed" | "dotted";
  isStub?: boolean;
  stubLabel?: string;
  bundleId?: string;
  bundleName?: string;
  patchHops?: PatchHop[];
  parentCableId?: string;
  segmentSuffix?: string;
}

export interface SchematicNode extends CanvasNode {
  locked?: boolean;
  isInlineAdapter?: boolean;
  hiddenInline?: boolean;
  halfRack?: boolean;
  rackId?: string;
  rackU?: number;
  rackSide?: "full" | "left" | "right";
  depthMm?: number;
  weightKg?: number;
  powerWatts?: number;
  poeWatts?: number;
  hostname?: string;
  ipAddress?: string;
  vlan?: string;
  dhcp?: boolean;
  venueProvided?: boolean;
  unitCostUSD?: number;
  manufacturer?: string;
  modelName?: string;
  signalSummary?: string[];
  expansionSlots?: ExpansionSlotSpec[];
}

export interface SchematicRoom {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  locked?: boolean;
}

export interface SchematicNote {
  id: string;
  text: string;
  x: number;
  y: number;
  width?: number;
  locked?: boolean;
}

export interface RackAccessory {
  id: string;
  name: string;
  kind: "shelf" | "vent" | "blank" | "drawer" | "cable-mgr" | "fan";
  startU: number;
  uHeight: number;
}

export interface RackUnitPreset {
  id: string;
  name: string;
  preset: "4-post" | "2-post" | "wall-mount" | "desktop" | "custom";
  uHeight: number;
  depthMm: number;
  roomName: string;
  accessories: RackAccessory[];
}

export interface VirtualPatchPanel {
  id: string;
  name: string;
  roomName: string;
  portCount: number;
}

export interface PrintViewportBox {
  id: string;
  title: string;
  sourceSheetId: string;
  kind: "schematic" | "rack" | "notes";
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PrintSheetConfig {
  paperSize: "Letter" | "Tabloid" | "A4" | "A3" | "A2" | "A1" | "A0";
  projectNumber: string;
  drawnBy: string;
  revision: string;
  viewports: PrintViewportBox[];
}

export interface SchematicSheet {
  id: string;
  name: string;
  sheetKind: "schematic" | "rack" | "patchbay" | "print";
  nodes: SchematicNode[];
  edges: SchematicEdge[];
  rooms: SchematicRoom[];
  notes: SchematicNote[];
  rackViewPresetId?: string;
  printConfig?: PrintSheetConfig;
}
