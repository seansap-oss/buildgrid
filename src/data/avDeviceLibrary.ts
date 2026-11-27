import type { CanvasEdge, CanvasNode, NodePort } from "@/data/museumPilot";

export type AvCategory =
  | "SOURCES"
  | "PROCESSORS"
  | "SWITCHERS"
  | "DISPLAYS"
  | "PROJECTION"
  | "RECORDING"
  | "MIXING CONSOLES"
  | "AUDIO"
  | "MICROPHONES"
  | "SPEAKERS"
  | "AMPLIFIERS"
  | "NETWORKING"
  | "CODECS"
  | "LED VIDEO"
  | "CONTROL"
  | "CONVERTERS";

export interface AvDeviceTemplate {
  id: string;
  brand: string;
  model: string;
  category: AvCategory;
  locationTag: string;
  rackUnits: number;
  color: string;
  borderColor: string;
  internalCostINR: number;
  clientPriceINR: number;
  ports: NodePort[];
}

export interface SchematicRoom {
  id: string;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
}

export interface SchematicClipboard {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  rooms: SchematicRoom[];
  copiedAt: string;
}

const CLIPBOARD_KEY = "buildgrid_schematic_clipboard_v1";

export function saveToSchematicClipboard(data: SchematicClipboard): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLIPBOARD_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function readSchematicClipboard(): SchematicClipboard | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CLIPBOARD_KEY);
    return raw ? (JSON.parse(raw) as SchematicClipboard) : null;
  } catch {
    return null;
  }
}

export const AV_CATEGORIES: AvCategory[] = [
  "SOURCES",
  "PROCESSORS",
  "SWITCHERS",
  "DISPLAYS",
  "PROJECTION",
  "RECORDING",
  "MIXING CONSOLES",
  "AUDIO",
  "MICROPHONES",
  "SPEAKERS",
  "AMPLIFIERS",
  "NETWORKING",
  "CODECS",
  "LED VIDEO",
  "CONTROL",
  "CONVERTERS",
];

export const AV_SIGNAL_COLORS: Record<NodePort["signal"], string> = {
  video: "#3b82f6",
  audio: "#10b981",
  dante: "#f97316",
  network: "#60a5fa",
  control: "#eab308",
  power: "#ef4444",
};

export const AV_DEVICE_LIBRARY: AvDeviceTemplate[] = [
  {
    id: "dev-laptop",
    brand: "Generic",
    model: "Presentation Laptop (HDMI/USB-C)",
    category: "SOURCES",
    locationTag: "AT TABLE",
    rackUnits: 0,
    color: "#1e293b",
    borderColor: "#3b82f6",
    internalCostINR: 0,
    clientPriceINR: 0,
    ports: [
      { id: "hdmi-out", name: "HDMI OUT", side: "right", signal: "video", color: "#3b82f6" },
      { id: "usb-aud", name: "USB AUDIO", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-media-player",
    brand: "BrightSign",
    model: "XD1035 4K Media Player",
    category: "SOURCES",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#1e293b",
    borderColor: "#3b82f6",
    internalCostINR: 42000,
    clientPriceINR: 54000,
    ports: [
      { id: "lan", name: "LAN", side: "left", signal: "network", color: "#60a5fa" },
      { id: "hdmi", name: "HDMI 4K", side: "right", signal: "video", color: "#3b82f6" },
      { id: "aud", name: "3.5mm AUD", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-x32",
    brand: "Behringer",
    model: "X32 / XR18 Digital Mixer",
    category: "MIXING CONSOLES",
    locationTag: "FOH",
    rackUnits: 3,
    color: "#172554",
    borderColor: "#3b82f6",
    internalCostINR: 62000,
    clientPriceINR: 78000,
    ports: [
      { id: "xlr-1", name: "XLR IN 1-8", side: "left", signal: "audio", color: "#10b981" },
      { id: "xlr-2", name: "XLR IN 9-16", side: "left", signal: "audio", color: "#10b981" },
      { id: "dnt-in", name: "DANTE IN", side: "left", signal: "dante", color: "#f97316" },
      { id: "main-l", name: "MAIN L", side: "right", signal: "audio", color: "#10b981" },
      { id: "main-r", name: "MAIN R", side: "right", signal: "audio", color: "#10b981" },
      { id: "dnt-out", name: "DANTE OUT", side: "right", signal: "dante", color: "#f97316" },
    ],
  },
  {
    id: "dev-sq5",
    brand: "Allen & Heath",
    model: "SQ-5 48ch Digital Console",
    category: "MIXING CONSOLES",
    locationTag: "FOH",
    rackUnits: 0,
    color: "#1e1b4b",
    borderColor: "#6366f1",
    internalCostINR: 245000,
    clientPriceINR: 295000,
    ports: [
      { id: "sl-in", name: "SLink IN", side: "left", signal: "dante", color: "#f97316" },
      { id: "usb-in", name: "USB AUDIO", side: "left", signal: "audio", color: "#10b981" },
      { id: "mix-1", name: "MIX 1-4", side: "right", signal: "audio", color: "#10b981" },
      { id: "dnt-64", name: "DANTE 64x64", side: "right", signal: "dante", color: "#f97316" },
    ],
  },
  {
    id: "dev-yamaha-tf",
    brand: "Yamaha",
    model: "TF-Rack 16ch Mixer",
    category: "MIXING CONSOLES",
    locationTag: "IN RACK",
    rackUnits: 3,
    color: "#1e293b",
    borderColor: "#60a5fa",
    internalCostINR: 155000,
    clientPriceINR: 192000,
    ports: [
      { id: "in-1", name: "MIC IN 1-16", side: "left", signal: "audio", color: "#10b981" },
      { id: "dnt", name: "NY64-D DANTE", side: "right", signal: "dante", color: "#f97316" },
      { id: "out", name: "OMNI OUT 1-16", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-biamp-fortex",
    brand: "Biamp",
    model: "TesiraFORTÉ X 400 DSP",
    category: "PROCESSORS",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#064e3b",
    borderColor: "#10b981",
    internalCostINR: 135000,
    clientPriceINR: 168000,
    ports: [
      { id: "usb-io", name: "USB AUDIO", side: "left", signal: "audio", color: "#10b981" },
      { id: "lan", name: "CTRL LAN", side: "left", signal: "network", color: "#60a5fa" },
      { id: "media", name: "BIAMP MEDIA", side: "right", signal: "dante", color: "#f97316" },
    ],
  },
  {
    id: "dev-qsys-110f",
    brand: "Q-SYS",
    model: "Core 110f DSP Processor",
    category: "PROCESSORS",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#0f172a",
    borderColor: "#22d3ee",
    internalCostINR: 185000,
    clientPriceINR: 228000,
    ports: [
      { id: "mic-in", name: "FLEX IN 1-8", side: "left", signal: "audio", color: "#10b981" },
      { id: "q-lan", name: "Q-LAN / DANTE", side: "left", signal: "dante", color: "#f97316" },
      { id: "flex-out", name: "FLEX OUT 1-8", side: "right", signal: "audio", color: "#10b981" },
      { id: "gpio", name: "GPIO / RS232", side: "right", signal: "control", color: "#eab308" },
    ],
  },
  {
    id: "dev-dante-stage",
    brand: "Behringer",
    model: "S16 / Dante 16x8 Stagebox",
    category: "AUDIO",
    locationTag: "STAGE",
    rackUnits: 2,
    color: "#431407",
    borderColor: "#f97316",
    internalCostINR: 48000,
    clientPriceINR: 62000,
    ports: [
      { id: "mic-1", name: "XLR IN 1-16", side: "left", signal: "audio", color: "#10b981" },
      { id: "dnt-pri", name: "DANTE PRI", side: "right", signal: "dante", color: "#f97316" },
      { id: "dnt-sec", name: "DANTE SEC", side: "right", signal: "dante", color: "#f97316" },
      { id: "xlr-out", name: "XLR OUT 1-8", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-biamp-tcm",
    brand: "Biamp",
    model: "Parlé TCM-XA Amp/Hub",
    category: "AUDIO",
    locationTag: "NEAR CEILING",
    rackUnits: 0,
    color: "#065f46",
    borderColor: "#34d399",
    internalCostINR: 72000,
    clientPriceINR: 89000,
    ports: [
      { id: "media-in", name: "MEDIA CAT", side: "left", signal: "dante", color: "#f97316" },
      { id: "mic-in", name: "MIC CAT", side: "left", signal: "audio", color: "#10b981" },
      { id: "spk-out", name: "SPK OUT", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-shure-mxa",
    brand: "Shure",
    model: "MXA920 Ceiling Array Mic",
    category: "MICROPHONES",
    locationTag: "CEILING",
    rackUnits: 0,
    color: "#064e3b",
    borderColor: "#10b981",
    internalCostINR: 195000,
    clientPriceINR: 240000,
    ports: [{ id: "dnt-out", name: "PoE+ DANTE", side: "right", signal: "dante", color: "#f97316" }],
  },
  {
    id: "dev-parle-mic",
    brand: "Biamp",
    model: "Parlé Beamtracking Mic",
    category: "MICROPHONES",
    locationTag: "CEILING",
    rackUnits: 0,
    color: "#064e3b",
    borderColor: "#10b981",
    internalCostINR: 42000,
    clientPriceINR: 54000,
    ports: [{ id: "cat-out", name: "MIC CAT", side: "right", signal: "audio", color: "#10b981" }],
  },
  {
    id: "dev-desono-spk",
    brand: "Biamp",
    model: "2 × Desono C-IC6 Speakers",
    category: "SPEAKERS",
    locationTag: "CEILING",
    rackUnits: 0,
    color: "#064e3b",
    borderColor: "#34d399",
    internalCostINR: 38000,
    clientPriceINR: 49000,
    ports: [{ id: "spk-in", name: "SPK IN", side: "left", signal: "audio", color: "#10b981" }],
  },
  {
    id: "dev-crown-amp",
    brand: "Crown",
    model: "CDi DriveCore 4|300 Amp",
    category: "AMPLIFIERS",
    locationTag: "IN RACK",
    rackUnits: 2,
    color: "#1e293b",
    borderColor: "#10b981",
    internalCostINR: 118000,
    clientPriceINR: 145000,
    ports: [
      { id: "in-1", name: "BLU/DANTE IN", side: "left", signal: "dante", color: "#f97316" },
      { id: "in-2", name: "ANALOG IN 1-4", side: "left", signal: "audio", color: "#10b981" },
      { id: "spk-1", name: "CH 1-2 SPK", side: "right", signal: "audio", color: "#10b981" },
      { id: "spk-2", name: "CH 3-4 SPK", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-atem",
    brand: "Blackmagic",
    model: "ATEM Mini Extreme ISO",
    category: "SWITCHERS",
    locationTag: "CONTROL DESK",
    rackUnits: 0,
    color: "#3b0764",
    borderColor: "#8b5cf6",
    internalCostINR: 98000,
    clientPriceINR: 122000,
    ports: [
      { id: "hdmi-1", name: "HDMI 1-4", side: "left", signal: "video", color: "#3b82f6" },
      { id: "hdmi-5", name: "HDMI 5-8", side: "left", signal: "video", color: "#3b82f6" },
      { id: "mic-in", name: "MIC 1/2", side: "left", signal: "audio", color: "#10b981" },
      { id: "pgm-1", name: "HDMI OUT 1", side: "right", signal: "video", color: "#3b82f6" },
      { id: "pgm-2", name: "HDMI OUT 2", side: "right", signal: "video", color: "#3b82f6" },
      { id: "stream", name: "LAN STREAM", side: "right", signal: "network", color: "#60a5fa" },
    ],
  },
  {
    id: "dev-avip-mtx",
    brand: "AV-over-IP",
    model: "4K60 Video Matrix Switch",
    category: "SWITCHERS",
    locationTag: "IN RACK",
    rackUnits: 2,
    color: "#3b0764",
    borderColor: "#a855f7",
    internalCostINR: 115000,
    clientPriceINR: 145000,
    ports: [
      { id: "rx-1", name: "HDMI/IP IN 1", side: "left", signal: "video", color: "#3b82f6" },
      { id: "rx-2", name: "HDMI/IP IN 2", side: "left", signal: "video", color: "#3b82f6" },
      { id: "tx-1", name: "OUT 1", side: "right", signal: "video", color: "#3b82f6" },
      { id: "tx-2", name: "OUT 2", side: "right", signal: "video", color: "#3b82f6" },
    ],
  },
  {
    id: "dev-cisco-eq",
    brand: "Cisco",
    model: "Room Kit EQ / Codec EQ",
    category: "CODECS",
    locationTag: "IN RACK",
    rackUnits: 2,
    color: "#3b0764",
    borderColor: "#9333ea",
    internalCostINR: 280000,
    clientPriceINR: 340000,
    ports: [
      { id: "cam-in", name: "PTZ IN", side: "left", signal: "video", color: "#3b82f6" },
      { id: "lan-in", name: "LAN / CTRL", side: "left", signal: "network", color: "#60a5fa" },
      { id: "hdmi-out", name: "HDMI OUT", side: "right", signal: "video", color: "#3b82f6" },
      { id: "usb-out", name: "USB AUDIO", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-cisco-ptz",
    brand: "Cisco",
    model: "Room Vision PTZ Camera",
    category: "SOURCES",
    locationTag: "AT CAMERA WALL",
    rackUnits: 0,
    color: "#4c1d95",
    borderColor: "#a855f7",
    internalCostINR: 95000,
    clientPriceINR: 118000,
    ports: [{ id: "vid-out", name: "SDI/IP VIDEO", side: "right", signal: "video", color: "#3b82f6" }],
  },
  {
    id: "dev-display",
    brand: "Commercial",
    model: "4K Room Display 75\"",
    category: "DISPLAYS",
    locationTag: "AT FRONT WALL",
    rackUnits: 0,
    color: "#1e293b",
    borderColor: "#3b82f6",
    internalCostINR: 85000,
    clientPriceINR: 108000,
    ports: [{ id: "hdmi-in", name: "HDMI IN", side: "left", signal: "video", color: "#3b82f6" }],
  },
  {
    id: "dev-epson-proj",
    brand: "Epson",
    model: "EB-PU2010B 10K Laser Projector",
    category: "PROJECTION",
    locationTag: "CEILING",
    rackUnits: 0,
    color: "#1e293b",
    borderColor: "#3b82f6",
    internalCostINR: 340000,
    clientPriceINR: 415000,
    ports: [
      { id: "hdbt-in", name: "HDBaseT IN", side: "left", signal: "video", color: "#3b82f6" },
      { id: "sdi-in", name: "3G-SDI IN", side: "left", signal: "video", color: "#3b82f6" },
    ],
  },
  {
    id: "dev-novastar",
    brand: "NovaStar",
    model: "VX600 LED Wall Controller",
    category: "LED VIDEO",
    locationTag: "IN RACK",
    rackUnits: 2,
    color: "#312e81",
    borderColor: "#6366f1",
    internalCostINR: 82000,
    clientPriceINR: 105000,
    ports: [
      { id: "hdmi-in", name: "HDMI 1.3 IN", side: "left", signal: "video", color: "#3b82f6" },
      { id: "sdi-in", name: "3G-SDI IN", side: "left", signal: "video", color: "#3b82f6" },
      { id: "eth-1", name: "LED PORT 1-3", side: "right", signal: "network", color: "#60a5fa" },
      { id: "eth-2", name: "LED PORT 4-6", side: "right", signal: "network", color: "#60a5fa" },
    ],
  },
  {
    id: "dev-hyperdeck",
    brand: "Blackmagic",
    model: "HyperDeck Studio HD Plus",
    category: "RECORDING",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#1e293b",
    borderColor: "#8b5cf6",
    internalCostINR: 54000,
    clientPriceINR: 68000,
    ports: [
      { id: "sdi-in", name: "SDI/HDMI IN", side: "left", signal: "video", color: "#3b82f6" },
      { id: "sdi-out", name: "LOOP OUT", side: "right", signal: "video", color: "#3b82f6" },
    ],
  },
  {
    id: "dev-crestron-tsw",
    brand: "Crestron",
    model: "TSW-880 Touchpanel",
    category: "CONTROL",
    locationTag: "AT TABLE",
    rackUnits: 0,
    color: "#0c4a6e",
    borderColor: "#0284c7",
    internalCostINR: 88000,
    clientPriceINR: 112000,
    ports: [{ id: "cat6-out", name: "PoE CAT6", side: "right", signal: "network", color: "#60a5fa" }],
  },
  {
    id: "dev-crestron-cp4",
    brand: "Crestron",
    model: "CP4 Control Processor",
    category: "CONTROL",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#0c4a6e",
    borderColor: "#0284c7",
    internalCostINR: 112000,
    clientPriceINR: 142000,
    ports: [
      { id: "lan-in", name: "CAT6 LAN", side: "left", signal: "network", color: "#60a5fa" },
      { id: "ctrl-out", name: "IP / RS232", side: "right", signal: "control", color: "#eab308" },
    ],
  },
  {
    id: "dev-poe-switch",
    brand: "Netgear",
    model: "M4250-26G4F PoE+ AV Switch",
    category: "NETWORKING",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#1e3a8a",
    borderColor: "#3b82f6",
    internalCostINR: 45000,
    clientPriceINR: 58000,
    ports: [
      { id: "p1", name: "UPLINK 1-2", side: "left", signal: "network", color: "#60a5fa" },
      { id: "p2", name: "PoE+ PORT 1-12", side: "right", signal: "network", color: "#60a5fa" },
      { id: "p3", name: "DANTE VLAN 30", side: "right", signal: "dante", color: "#f97316" },
    ],
  },
  {
    id: "dev-avio",
    brand: "Audinate",
    model: "Dante AVIO 2x2 Analog Adapter",
    category: "CONVERTERS",
    locationTag: "IN RACK",
    rackUnits: 0,
    color: "#431407",
    borderColor: "#f97316",
    internalCostINR: 18500,
    clientPriceINR: 24000,
    ports: [
      { id: "xlr-in", name: "XLR IN", side: "left", signal: "audio", color: "#10b981" },
      { id: "dnt-out", name: "DANTE PoE", side: "right", signal: "dante", color: "#f97316" },
    ],
  },
];

export function checkPortCompatibility(
  fromSignal?: string,
  toSignal?: string
): { level: "ok" | "adapter" | "error"; note: string } {
  if (!fromSignal || !toSignal || fromSignal === toSignal) {
    return { level: "ok", note: "Direct signal match" };
  }
  const pair = `${fromSignal}->${toSignal}`;
  if (pair === "audio->dante" || pair === "dante->audio") {
    return { level: "adapter", note: "Adapter suggested: Dante AVIO / USB Bridge" };
  }
  if (pair === "network->control" || pair === "control->network") {
    return { level: "adapter", note: "Control over IP / LAN bridge" };
  }
  if (pair === "video->network" || pair === "network->video") {
    return { level: "adapter", note: "Encoder / Decoder (AV-over-IP)" };
  }
  if (fromSignal === "power" && toSignal !== "power") {
    return { level: "error", note: "Mismatch: Power output cannot feed signal input!" };
  }
  return { level: "adapter", note: `Converter required (${fromSignal} → ${toSignal})` };
}

export function createSmallMeetingRoomTemplate(): { nodes: CanvasNode[]; edges: CanvasEdge[]; rooms: SchematicRoom[] } {
  const mk = (devId: string, id: string, x: number, y: number, w = 220, h = 104): CanvasNode => {
    const t = AV_DEVICE_LIBRARY.find((d) => d.id === devId)!;
    return {
      id,
      label: `${t.brand} ${t.model}`,
      subtitle: `${t.locationTag} • ${t.category}`,
      locationTag: t.locationTag,
      rackUnits: t.rackUnits,
      type: t.category === "PROCESSORS" || t.category === "MIXING CONSOLES" ? "dsp" : "equipment",
      shape: "rect",
      layerId: t.category === "DISPLAYS" || t.category === "CODECS" || t.category === "SOURCES" ? "layer-av-video" : t.category === "AUDIO" ? "layer-av-audio" : "layer-it",
      x,
      y,
      width: w,
      height: h,
      color: t.color,
      borderColor: t.borderColor,
      visibleToClient: true,
      procurementStatus: "Ordered",
      internalCostINR: t.internalCostINR,
      clientPriceINR: t.clientPriceINR,
      ports: t.ports.map((p) => ({ ...p, id: `${id}-${p.id}` })),
    };
  };

  const rooms: SchematicRoom[] = [
    { id: "rm-table", name: "CONFERENCE TABLE & WALLS", x: 60, y: 55, width: 270, height: 615 },
    { id: "rm-rack", name: "MAIN AV RACK (19\")", x: 355, y: 55, width: 280, height: 615 },
    { id: "rm-ceiling", name: "DISPLAY & CEILING ZONE", x: 660, y: 55, width: 265, height: 615 },
  ];

  const nodes: CanvasNode[] = [
    mk("dev-crestron-tsw", "smr-tsw", 85, 95),
    mk("dev-poe-switch", "smr-sw", 385, 95),
    mk("dev-crestron-cp4", "smr-cp4", 680, 95),
    mk("dev-cisco-ptz", "smr-ptz", 85, 245),
    mk("dev-cisco-eq", "smr-eq", 385, 245, 230, 110),
    mk("dev-display", "smr-disp", 680, 245),
    mk("dev-biamp-fortex", "smr-dsp", 385, 405, 230, 105),
    mk("dev-parle-mic", "smr-mic", 85, 550),
    mk("dev-biamp-tcm", "smr-tcm", 385, 550, 230, 105),
    mk("dev-desono-spk", "smr-spk", 680, 550),
  ];

  const edges: CanvasEdge[] = [
    { id: "es1", from: "smr-tsw", to: "smr-sw", layerId: "layer-it", label: "CAT6", color: "#3b82f6", endCap: "arrow", signalType: "network", wireStyle: "orthogonal" },
    { id: "es2", from: "smr-sw", to: "smr-cp4", layerId: "layer-it", label: "CAT6", color: "#3b82f6", endCap: "arrow", signalType: "network", wireStyle: "orthogonal" },
    { id: "es3", from: "smr-sw", to: "smr-eq", layerId: "layer-it", label: "LAN", color: "#3b82f6", endCap: "arrow", signalType: "network", wireStyle: "orthogonal" },
    { id: "es4", from: "smr-cp4", to: "smr-eq", layerId: "layer-it", label: "Cisco control over LAN*", color: "#eab308", endCap: "arrow", signalType: "control", wireStyle: "orthogonal" },
    { id: "es5", from: "smr-ptz", to: "smr-eq", layerId: "layer-av-video", label: "Video + Control", color: "#9333ea", endCap: "arrow", signalType: "video", resolution: "4K", wireStyle: "orthogonal" },
    { id: "es6", from: "smr-eq", to: "smr-disp", layerId: "layer-av-video", label: "HDMI", color: "#9333ea", endCap: "arrow", signalType: "video", resolution: "4K", wireStyle: "orthogonal" },
    { id: "es7", from: "smr-eq", to: "smr-dsp", layerId: "layer-av-audio", label: "USB bidirectional audio", color: "#10b981", endCap: "arrow", signalType: "audio", wireStyle: "orthogonal" },
    { id: "es8", from: "smr-dsp", to: "smr-tcm", layerId: "layer-av-dante", label: "Biamp media CAT", color: "#f97316", endCap: "arrow", signalType: "dante", wireStyle: "orthogonal" },
    { id: "es9", from: "smr-mic", to: "smr-tcm", layerId: "layer-av-audio", label: "Biamp mic CAT", color: "#10b981", endCap: "arrow", signalType: "audio", wireStyle: "orthogonal" },
    { id: "es10", from: "smr-tcm", to: "smr-spk", layerId: "layer-av-audio", label: "Speaker cable", color: "#10b981", endCap: "arrow", signalType: "speaker", wireStyle: "orthogonal" },
  ];

  return { nodes, edges, rooms };
}
