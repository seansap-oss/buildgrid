export interface LayerItem {
  id: string;
  name: string;
  discipline: string;
  color: string;
  visible: boolean;
  locked: boolean;
  lockedBy?: string;
  parentId?: string;
  opacity?: number;
  blendMode?: "normal" | "multiply" | "screen" | "overlay";
}

export interface ActivityLogItem {
  id: string;
  time: string;
  author: string;
  discipline: "Audio" | "Video" | "Dante" | "IT" | "Lighting" | "Floor Plan" | "Miro" | "Photopea" | "General";
  action: string;
  details: string;
}

export interface NodePort {
  id: string;
  name: string;
  side: "left" | "right" | "top" | "bottom";
  signal: "video" | "audio" | "dante" | "network" | "control" | "power";
  color: string;
}

export interface BoxChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface BoxStickyNote {
  status: "unread" | "opened" | "done";
  author: string;
  updatedAt: string;
  items: BoxChecklistItem[];
}

export interface AudioNoteItem {
  id: string;
  url: string;
  transcript: string;
  createdAt: string;
  author: string;
}

export interface MediaAttachment {
  id: string;
  kind: "image" | "audio" | "video" | "pdf";
  name: string;
  url: string;
}

export interface CanvasNode {
  id: string;
  label: string;
  subtitle: string;
  type: "equipment" | "dsp" | "zone";
  shape?: "rect" | "circle" | "polygon" | "wall" | "image" | "text" | "diamond" | "cylinder" | "pill";
  layerId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  blendMode?: "normal" | "multiply" | "screen" | "overlay";
  fontFamily?: "sans" | "mono" | "serif" | "blueprint";
  textColor?: string;
  color: string;
  borderColor?: string;
  imageUrl?: string;
  videoUrl?: string;
  pdfUrl?: string;
  pdfName?: string;
  mediaItems?: MediaAttachment[];
  audioNotes?: AudioNoteItem[];
  boxNote?: BoxStickyNote;
  votes?: number;
  floorLevel?: string;
  extrudeHeight?: number;
  filterBrightness?: number;
  filterContrast?: number;
  filterSaturation?: number;
  filterBlur?: number;
  filterHue?: number;
  flipH?: boolean;
  flipV?: boolean;
  dropShadow?: boolean;
  visibleToClient: boolean;
  procurementStatus: "In Stock" | "Ordered" | "In Transit" | "Installed";
  internalCostINR: number;
  clientPriceINR: number;
  // v0.2+ single-source asset linking & ports
  assetCode?: string;
  roomName?: string;
  locationTag?: string;
  rackUnits?: number;
  requiredQty?: number;
  orderedQty?: number;
  receivedQty?: number;
  sourcingStatus?: "Not Checked" | "Quoted" | "Approved";
  installStatus?: "Not Ready" | "Rough-In" | "Terminated" | "Tested";
  ports?: NodePort[];
}

export interface CanvasEdge {
  id: string;
  from: string;
  to: string;
  fromPortId?: string;
  toPortId?: string;
  layerId: string;
  label: string;
  color: string;
  cableId?: string;
  bundleId?: string;
  signalType?: "video" | "audio" | "dante" | "network" | "control" | "power" | "speaker";
  resolution?: "480p" | "720p" | "1080p" | "4K";
  wireStyle?: "orthogonal" | "straight" | "curve" | "arc" | "zigzag" | "coil";
  endCap?: "arrow" | "dot" | "none";
  strokeWidth?: number;
  labelSide?: "left" | "right" | "top" | "bottom";
  labelOffsetX?: number;
  labelOffsetY?: number;
}

export interface PenPathItem {
  id: string;
  points: Array<{ x: number; y: number }>;
  style: "curve" | "straight" | "arc" | "zigzag" | "coil";
  color: string;
  strokeWidth: number;
  layerId: string;
}

export interface CanvasFrame {
  id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
}

export interface CanvasStamp {
  id: string;
  emoji: string;
  author: string;
  x: number;
  y: number;
}

export interface StickyNote {
  id: string;
  author: string;
  authorId?: string;
  bgColor: string;
  textColor: string;
  text: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  minimized?: boolean;
  pinColor?: string;
}

export interface CanvasPin {
  id: string;
  x: number;
  y: number;
  color: string;
  label?: string;
}

export interface TextAnnotation {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  fontFamily?: "sans" | "mono" | "serif" | "blueprint";
  layerId: string;
}

export interface Checkpoint {
  id: string;
  version: string;
  author: string;
  authorColor?: string;
  section: string;
  summary: string;
  timestamp: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  notes: StickyNote[];
}

export interface TeamUpdate {
  id: string;
  author: string;
  color: string;
  message: string;
  time: string;
  checkpointTag?: string;
  linkedTask?: string;
}

export interface CrewMember {
  id: string;
  initials: string;
  name: string;
  role: string;
  color: string;
  bgClass: string;
}

export interface FloorPlanState {
  name: string;
  dataUrl: string;
  fileType: "image" | "pdf";
  visible: boolean;
  opacity: number;
  width: number;
  height: number;
  pxPerMeter: number | null;
  unit: "m" | "ft";
}

export interface SnippetTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  nodes: Omit<CanvasNode, "id">[];
  edges: Array<{
    fromIndex: number;
    toIndex: number;
    label: string;
    color: string;
    layerId: string;
  }>;
}

export const AUTHOR_COLOR_PRESETS = [
  { name: "Blue", bg: "#2563eb", text: "#ffffff" },
  { name: "White", bg: "#f8fafc", text: "#0f172a" },
  { name: "Emerald", bg: "#059669", text: "#ffffff" },
  { name: "Amber", bg: "#d97706", text: "#ffffff" },
];

export const CREW_MEMBERS: CrewMember[] = [
  { id: "cm-alex", initials: "AH", name: "Alex", role: "AV Lead", color: "#3b82f6", bgClass: "bg-blue-600" },
  { id: "cm-priya", initials: "PK", name: "Priya", role: "IT & Network", color: "#10b981", bgClass: "bg-emerald-600" },
  { id: "cm-dl", initials: "DL", name: "Dev", role: "Lighting & MEP", color: "#f59e0b", bgClass: "bg-amber-600" },
];

export const INITIAL_LAYERS: LayerItem[] = [
  { id: "layer-av", name: "AV", discipline: "AV", color: "#38bdf8", visible: true, locked: false },
  { id: "layer-av-video", name: "Video", discipline: "AV", color: "#22d3ee", visible: true, locked: false, parentId: "layer-av" },
  { id: "layer-av-audio", name: "Audio", discipline: "AV", color: "#34d399", visible: true, locked: false, parentId: "layer-av" },
  { id: "layer-av-dante", name: "Dante", discipline: "AV", color: "#fb923c", visible: true, locked: false, parentId: "layer-av" },
  { id: "layer-it", name: "IT", discipline: "IT", color: "#818cf8", visible: true, locked: false },
  { id: "layer-lighting", name: "Lighting (DALI/DMX)", discipline: "Lighting", color: "#facc15", visible: true, locked: false },
  { id: "layer-electrical", name: "Electrical", discipline: "Electrical", color: "#f87171", visible: false, locked: false },
  { id: "layer-plumbing", name: "Plumbing", discipline: "MEP", color: "#94a3b8", visible: false, locked: false },
];

export const DEFAULT_NODE_PORTS: NodePort[] = [
  { id: "p-in-1", name: "IN 1", side: "left", signal: "video", color: "#22d3ee" },
  { id: "p-in-2", name: "IN 2", side: "left", signal: "audio", color: "#34d399" },
  { id: "p-out-1", name: "VID OUT", side: "right", signal: "video", color: "#22d3ee" },
  { id: "p-out-2", name: "AUD OUT", side: "right", signal: "audio", color: "#34d399" },
  { id: "p-dante", name: "DANTE", side: "bottom", signal: "dante", color: "#fb923c" },
  { id: "p-ctrl", name: "CTRL", side: "top", signal: "control", color: "#facc15" },
];

export const INITIAL_NODES: CanvasNode[] = [
  {
    id: "n-dsp",
    label: "DSP Mixer XR18",
    subtitle: "Illustrative • Room 01 Rack",
    type: "dsp",
    shape: "rect",
    layerId: "layer-av-audio",
    x: 130,
    y: 140,
    width: 210,
    height: 118,
    color: "#172554",
    borderColor: "#3b82f6",
    visibleToClient: true,
    procurementStatus: "Ordered",
    internalCostINR: 62000,
    clientPriceINR: 78000,
    assetCode: "AV-DSP-01",
    roomName: "Room 01 Rack",
    requiredQty: 1,
    orderedQty: 1,
    receivedQty: 0,
    sourcingStatus: "Approved",
    installStatus: "Rough-In",
    boxNote: {
      status: "unread",
      author: "Alex",
      updatedAt: "2m ago",
      items: [
        { id: "bi-1", text: "Trim Mic Ch 1-4 gain to -6dB", done: false },
        { id: "bi-2", text: "Verify Dante primary clock sync", done: true },
      ],
    },
    ports: [
      { id: "dsp-out-v1", name: "V1", side: "right", signal: "video", color: "#22d3ee" },
      { id: "dsp-out-a1", name: "A1", side: "right", signal: "audio", color: "#34d399" },
      { id: "dsp-out-d1", name: "D1", side: "right", signal: "dante", color: "#fb923c" },
      { id: "dsp-bot-v", name: "V-BOT", side: "bottom", signal: "video", color: "#22d3ee" },
      { id: "dsp-bot-a", name: "A-BOT", side: "bottom", signal: "audio", color: "#34d399" },
    ],
  },
  {
    id: "n-matrix",
    label: "AV-over-IP Matrix",
    subtitle: "Illustrative • VLAN 20 Video",
    type: "equipment",
    shape: "rect",
    layerId: "layer-av-video",
    x: 490,
    y: 120,
    width: 220,
    height: 118,
    color: "#3b0764",
    borderColor: "#c026d3",
    visibleToClient: true,
    procurementStatus: "In Transit",
    internalCostINR: 115000,
    clientPriceINR: 145000,
    assetCode: "AV-MTX-01",
    roomName: "Central MDF",
    requiredQty: 1,
    orderedQty: 1,
    receivedQty: 0,
    sourcingStatus: "Approved",
    installStatus: "Not Ready",
    boxNote: {
      status: "opened",
      author: "Priya",
      updatedAt: "15m ago",
      items: [{ id: "bi-3", text: "Confirm IGMP snooping on VLAN 20", done: false }],
    },
    ports: [
      { id: "mtx-in-v1", name: "V-IN", side: "left", signal: "video", color: "#22d3ee" },
      { id: "mtx-in-a1", name: "A-IN", side: "left", signal: "audio", color: "#34d399" },
      { id: "mtx-out-ctrl", name: "CTRL", side: "bottom", signal: "control", color: "#facc15" },
    ],
  },
  {
    id: "n-dante",
    label: "Dante Stagebox",
    subtitle: "Illustrative • Room 06 Events",
    type: "equipment",
    shape: "rect",
    layerId: "layer-av-dante",
    x: 310,
    y: 330,
    width: 205,
    height: 105,
    color: "#431407",
    borderColor: "#ea580c",
    visibleToClient: true,
    procurementStatus: "In Stock",
    internalCostINR: 48000,
    clientPriceINR: 62000,
    assetCode: "AV-DNT-02",
    roomName: "Room 06 Events",
    requiredQty: 2,
    orderedQty: 2,
    receivedQty: 2,
    sourcingStatus: "Approved",
    installStatus: "Tested",
    boxNote: {
      status: "done",
      author: "Alex",
      updatedAt: "1h ago",
      items: [{ id: "bi-4", text: "Bench test 16x8 routing", done: true }],
    },
    ports: [
      { id: "dnt-in-v", name: "V-IN", side: "left", signal: "video", color: "#22d3ee" },
      { id: "dnt-in-d", name: "D-IN", side: "top", signal: "dante", color: "#fb923c" },
    ],
  },
  {
    id: "n-dali",
    label: "DALI-2 Lighting Gateway",
    subtitle: "Illustrative • Galleries 01–06",
    type: "equipment",
    shape: "rect",
    layerId: "layer-lighting",
    x: 610,
    y: 330,
    width: 220,
    height: 105,
    color: "#422006",
    borderColor: "#eab308",
    visibleToClient: true,
    procurementStatus: "Ordered",
    internalCostINR: 34000,
    clientPriceINR: 45000,
    assetCode: "LGT-DAL-01",
    roomName: "Galleries 01–06",
    requiredQty: 1,
    orderedQty: 1,
    receivedQty: 0,
    sourcingStatus: "Quoted",
    installStatus: "Not Ready",
    ports: [{ id: "dal-in-ctrl", name: "DMX/DALI", side: "top", signal: "control", color: "#facc15" }],
  },
];

export const INITIAL_EDGES: CanvasEdge[] = [
  {
    id: "e1",
    from: "n-dsp",
    to: "n-matrix",
    fromPortId: "dsp-out-v1",
    toPortId: "mtx-in-v1",
    layerId: "layer-av-video",
    label: "Video",
    color: "#22d3ee",
    cableId: "CBL-V01",
    signalType: "video",
  },
  {
    id: "e2",
    from: "n-dsp",
    to: "n-matrix",
    fromPortId: "dsp-out-a1",
    toPortId: "mtx-in-a1",
    layerId: "layer-av-audio",
    label: "Audio",
    color: "#34d399",
    cableId: "CBL-A01",
    signalType: "audio",
  },
  {
    id: "e3",
    from: "n-dsp",
    to: "n-dante",
    fromPortId: "dsp-out-d1",
    toPortId: "dnt-in-d",
    layerId: "layer-av-dante",
    label: "Dante",
    color: "#fb923c",
    cableId: "CBL-D01",
    signalType: "dante",
  },
  {
    id: "e4",
    from: "n-dsp",
    to: "n-dante",
    fromPortId: "dsp-bot-v",
    toPortId: "dnt-in-v",
    layerId: "layer-av-video",
    label: "Video",
    color: "#22d3ee",
    cableId: "CBL-V02",
    signalType: "video",
  },
  {
    id: "e5",
    from: "n-matrix",
    to: "n-dali",
    fromPortId: "mtx-out-ctrl",
    toPortId: "dal-in-ctrl",
    layerId: "layer-lighting",
    label: "Show Control",
    color: "#facc15",
    cableId: "CBL-L01",
    signalType: "control",
  },
];

export const INITIAL_NOTES: StickyNote[] = [
  {
    id: "sn1",
    author: "Alex - Blue",
    authorId: "cm-alex",
    bgColor: "#2563eb",
    textColor: "#ffffff",
    text: "Done 1hr Dante routing",
    x: 130,
    y: 44,
  },
  {
    id: "sn2",
    author: "Priya - White",
    authorId: "cm-priya",
    bgColor: "#f8fafc",
    textColor: "#0f172a",
    text: "Check PoE budget",
    x: 610,
    y: 255,
  },
];

export const INITIAL_UPDATES: TeamUpdate[] = [
  {
    id: "u1",
    author: "Alex",
    color: "#3b82f6",
    message: "Finished, check v1.2",
    time: "2m ago",
    checkpointTag: "v1.2",
    linkedTask: "Dante Routing",
  },
  {
    id: "u2",
    author: "Priya",
    color: "#10b981",
    message: "Let's finalize the Dante routing today.",
    time: "1h ago",
    linkedTask: "PoE & VLAN Review",
  },
];

export const INITIAL_CHECKPOINTS: Checkpoint[] = [
  {
    id: "cp-12",
    version: "v1.2",
    author: "Alex",
    authorColor: "#3b82f6",
    section: "Dante Overhaul",
    summary: "Dante Overhaul • 4 blocks, 5 wires",
    timestamp: "2m ago",
    nodes: INITIAL_NODES,
    edges: INITIAL_EDGES,
    notes: INITIAL_NOTES,
  },
  {
    id: "cp-11",
    version: "v1.1",
    author: "Priya",
    authorColor: "#10b981",
    section: "Initial MEP Layout",
    summary: "Initial MEP & Matrix layout",
    timestamp: "1h ago",
    nodes: INITIAL_NODES.slice(0, 3),
    edges: INITIAL_EDGES.slice(0, 3),
    notes: INITIAL_NOTES.slice(0, 1),
  },
  {
    id: "cp-10",
    version: "v1.0",
    author: "Alex",
    authorColor: "#3b82f6",
    section: "Base Import",
    summary: "Base museum pilot schematic",
    timestamp: "3h ago",
    nodes: INITIAL_NODES.slice(0, 2),
    edges: INITIAL_EDGES.slice(0, 1),
    notes: [],
  },
];

export const INITIAL_SNIPPETS: SnippetTemplate[] = [
  {
    id: "snip-dante-rack",
    name: "Dante Stagebox + PoE Switch",
    category: "AV / Dante",
    description: "Pre-wired Dante stagebox with redundant PoE+ switch block",
    nodes: [
      {
        label: "Dante Stagebox 16x8",
        subtitle: "Snippet • Stage / Room",
        type: "equipment",
        shape: "rect",
        layerId: "layer-av-dante",
        x: 0,
        y: 0,
        width: 195,
        height: 92,
        color: "#431407",
        borderColor: "#ea580c",
        visibleToClient: true,
        procurementStatus: "In Stock",
        internalCostINR: 48000,
        clientPriceINR: 62000,
        ports: DEFAULT_NODE_PORTS,
      },
      {
        label: "PoE+ Managed Switch",
        subtitle: "Snippet • VLAN 30 Dante",
        type: "equipment",
        shape: "rect",
        layerId: "layer-it",
        x: 260,
        y: 0,
        width: 195,
        height: 92,
        color: "#1e1b4b",
        borderColor: "#818cf8",
        visibleToClient: true,
        procurementStatus: "Ordered",
        internalCostINR: 32000,
        clientPriceINR: 42000,
        ports: DEFAULT_NODE_PORTS,
      },
    ],
    edges: [
      {
        fromIndex: 0,
        toIndex: 1,
        label: "Dante Primary",
        color: "#fb923c",
        layerId: "layer-av-dante",
      },
    ],
  },
  {
    id: "snip-lighting-zone",
    name: "DALI-2 Gallery Zone",
    category: "Lighting",
    description: "Single gallery DALI-2 controller + dimming node",
    nodes: [
      {
        label: "DALI-2 Zone Controller",
        subtitle: "Snippet • Gallery Lighting",
        type: "equipment",
        shape: "rect",
        layerId: "layer-lighting",
        x: 0,
        y: 0,
        width: 205,
        height: 92,
        color: "#422006",
        borderColor: "#eab308",
        visibleToClient: true,
        procurementStatus: "Ordered",
        internalCostINR: 28000,
        clientPriceINR: 38000,
        ports: DEFAULT_NODE_PORTS,
      },
    ],
    edges: [],
  },
];
