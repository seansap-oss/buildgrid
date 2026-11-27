export type SignalCategory =
  | "Video"
  | "Audio"
  | "Network"
  | "Control/Data"
  | "Sync/Clock"
  | "Power";

export type LineStyle = "solid" | "dashed" | "dotted";

export interface SignalTypeDef {
  id: string;
  label: string;
  category: SignalCategory;
  defaultColor: string;
  lineStyle: LineStyle;
  prefix: string;
}

export type PortDirection = "in" | "out" | "bi";

export interface PortDef {
  id: string;
  name: string;
  direction: PortDirection;
  signalId: string;
  connector: string;
}

export interface DeviceTemplate {
  id: string;
  brand: string;
  model: string;
  category: string;
  rackUnits: number;
  powerWatts: number;
  locationTag: string;
  description?: string;
  ports: PortDef[];
}

export type NodeKind = "device" | "room" | "note" | "shape";
export type ShapeKind = "rectangle" | "ellipse" | "circle" | "diamond" | "triangle";

export interface SchematicNodeData extends Record<string, unknown> {
  kind: NodeKind;
  label: string;
  brand?: string;
  model?: string;
  category?: string;
  locationTag?: string;
  rackUnits?: number;
  powerWatts?: number;
  ipAddress?: string;
  owned?: boolean;
  accentColor?: string;
  ports?: PortDef[];
  roomWidth?: number;
  roomHeight?: number;
  noteText?: string;
  noteColor?: string;
  shapeKind?: ShapeKind;
  shapeWidth?: number;
  shapeHeight?: number;
  templateId?: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface CrossingArc {
  x: number;
  y: number;
  orientation: "h" | "v";
}

export interface SchematicEdgeData extends Record<string, unknown> {
  cableId: string;
  signalId: string;
  label?: string;
  lengthFt?: number;
  lineStyle?: LineStyle;
  adapterNote?: string;
  sourcePortName?: string;
  targetPortName?: string;
  routedPoints?: Point2D[];
  crossings?: CrossingArc[];
}

export type PageKind = "schematic" | "rack" | "print" | "patchbay";

export interface SchematicPage {
  id: string;
  title: string;
  kind: PageKind;
  paperSize?: "A3" | "A4" | "ANSI-B" | "ANSI-C";
  orientation?: "landscape" | "portrait";
}

export interface RackPlacement {
  instanceId: string;
  nodeId: string;
  label: string;
  brand: string;
  model: string;
  uStart: number;
  uHeight: number;
  powerWatts: number;
  color: string;
  isAccessory?: boolean;
}

export interface RackDefinition {
  id: string;
  pageId: string;
  name: string;
  totalU: number;
  placements: RackPlacement[];
}

export interface PatchJack {
  index: number;
  label: string;
  deviceLabel: string;
  portName: string;
  cableId: string;
  signalId: string;
  normalMode: "Half-Normal" | "Full-Normal" | "Thru";
}

export interface PatchBayDefinition {
  id: string;
  pageId: string;
  name: string;
  bays: number;
  signalId: string;
  jacks: PatchJack[];
}

export interface CustomField {
  id: string;
  label: string;
  value: string;
}

export interface ShowInfo {
  showProject: string;
  venueLocation: string;
  designer: string;
  engineer: string;
  date: string;
  drawingTitle: string;
  revision: string;
  scale: string;
  customFields: CustomField[];
}

export interface ViewOptions {
  hideUnconnectedPorts: boolean;
  showIoCounts: boolean;
  showLineJumps: boolean;
  showCableIds: boolean;
  showCustomLabels: boolean;
  showCableLengths: boolean;
  cableIdPosition: "center" | "ends";
  showAdapters: boolean;
  showRackFaceplates: boolean;
  showMinimap: boolean;
  autoRouteEdges: boolean;
  debugEdges: boolean;
  showOwnedOnly: boolean;
  printView: boolean;
  darkCanvas: boolean;
  hiddenSignals: Record<string, boolean>;
  pinnedSignals: Record<string, boolean>;
  signalLineStyles: Record<string, LineStyle>;
}

export interface SchematicPreferences {
  lengthUnit: "ft" | "m";
  snapToGrid: boolean;
  gridSize: 10 | 20 | 40;
  portCompatibility: "warn" | "strict" | "off";
  cableIdDigits: 2 | 3 | 4;
}

export interface SystemTemplateMeta {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
}
