import type { CanvasEdge, CanvasNode, NodePort } from "@/data/museumPilot";

export interface AvDeviceTemplate {
  id: string;
  brand: string;
  model: string;
  category: "Mixing & DSP" | "Video & Broadcast" | "Microphones & Speakers" | "Control & Network";
  locationTag: string;
  rackUnits: number;
  color: string;
  borderColor: string;
  internalCostINR: number;
  clientPriceINR: number;
  ports: NodePort[];
}

export const AV_SIGNAL_COLORS: Record<NodePort["signal"], string> = {
  video: "#9333ea",
  audio: "#10b981",
  dante: "#f97316",
  network: "#2563eb",
  control: "#eab308",
  power: "#ef4444",
};

export const AV_DEVICE_LIBRARY: AvDeviceTemplate[] = [
  {
    id: "dev-x32",
    brand: "Behringer",
    model: "X32 / XR18 Digital Mixer",
    category: "Mixing & DSP",
    locationTag: "FOH / IN RACK",
    rackUnits: 3,
    color: "#172554",
    borderColor: "#3b82f6",
    internalCostINR: 62000,
    clientPriceINR: 78000,
    ports: [
      { id: "xlr-in-1", name: "XLR IN 1-8", side: "left", signal: "audio", color: "#10b981" },
      { id: "dnt-in", name: "DANTE IN", side: "left", signal: "dante", color: "#f97316" },
      { id: "main-out", name: "MAIN L/R", side: "right", signal: "audio", color: "#10b981" },
      { id: "dnt-out", name: "DANTE OUT", side: "right", signal: "dante", color: "#f97316" },
      { id: "ctrl", name: "ETH CTRL", side: "top", signal: "network", color: "#2563eb" },
    ],
  },
  {
    id: "dev-sq5",
    brand: "Allen & Heath",
    model: "SQ-5 48ch Mixer",
    category: "Mixing & DSP",
    locationTag: "FOH",
    rackUnits: 0,
    color: "#1e1b4b",
    borderColor: "#6366f1",
    internalCostINR: 245000,
    clientPriceINR: 295000,
    ports: [
      { id: "sl-in", name: "SLink IN", side: "left", signal: "dante", color: "#f97316" },
      { id: "usb-in", name: "USB AUDIO", side: "left", signal: "audio", color: "#10b981" },
      { id: "mix-out", name: "MIX OUT", side: "right", signal: "audio", color: "#10b981" },
      { id: "dnt-out", name: "DANTE 64x64", side: "right", signal: "dante", color: "#f97316" },
    ],
  },
  {
    id: "dev-biamp-fortex",
    brand: "Biamp",
    model: "TesiraFORTÉ X 400",
    category: "Mixing & DSP",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#064e3b",
    borderColor: "#10b981",
    internalCostINR: 135000,
    clientPriceINR: 168000,
    ports: [
      { id: "usb-io", name: "USB AUDIO", side: "top", signal: "audio", color: "#10b981" },
      { id: "lan", name: "CONTROL LAN", side: "left", signal: "network", color: "#2563eb" },
      { id: "media", name: "BIAMP MEDIA", side: "bottom", signal: "dante", color: "#f97316" },
    ],
  },
  {
    id: "dev-biamp-tcm",
    brand: "Biamp",
    model: "Parlé TCM-XA",
    category: "Microphones & Speakers",
    locationTag: "NEAR CEILING",
    rackUnits: 0,
    color: "#065f46",
    borderColor: "#34d399",
    internalCostINR: 72000,
    clientPriceINR: 89000,
    ports: [
      { id: "media-in", name: "MEDIA CAT", side: "top", signal: "dante", color: "#f97316" },
      { id: "mic-in", name: "MIC CAT", side: "left", signal: "audio", color: "#10b981" },
      { id: "spk-out", name: "SPK OUT", side: "right", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-parle-mic",
    brand: "Biamp",
    model: "Parlé Beamtracking Mic",
    category: "Microphones & Speakers",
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
    category: "Microphones & Speakers",
    locationTag: "CEILING",
    rackUnits: 0,
    color: "#064e3b",
    borderColor: "#34d399",
    internalCostINR: 38000,
    clientPriceINR: 49000,
    ports: [{ id: "spk-in", name: "SPK IN", side: "left", signal: "audio", color: "#10b981" }],
  },
  {
    id: "dev-cisco-eq",
    brand: "Cisco",
    model: "Room Kit EQ / Codec EQ",
    category: "Video & Broadcast",
    locationTag: "IN RACK",
    rackUnits: 2,
    color: "#3b0764",
    borderColor: "#9333ea",
    internalCostINR: 280000,
    clientPriceINR: 340000,
    ports: [
      { id: "cam-in", name: "PTZ IN", side: "left", signal: "video", color: "#9333ea" },
      { id: "lan-in", name: "LAN / CTRL", side: "top", signal: "network", color: "#2563eb" },
      { id: "hdmi-out", name: "HDMI OUT", side: "right", signal: "video", color: "#9333ea" },
      { id: "usb-out", name: "USB AUDIO", side: "bottom", signal: "audio", color: "#10b981" },
    ],
  },
  {
    id: "dev-cisco-ptz",
    brand: "Cisco",
    model: "Room Vision PTZ",
    category: "Video & Broadcast",
    locationTag: "AT CAMERA WALL",
    rackUnits: 0,
    color: "#4c1d95",
    borderColor: "#a855f7",
    internalCostINR: 95000,
    clientPriceINR: 118000,
    ports: [{ id: "vid-out", name: "VIDEO + CTRL", side: "right", signal: "video", color: "#9333ea" }],
  },
  {
    id: "dev-atem",
    brand: "Blackmagic",
    model: "ATEM Mini Extreme ISO",
    category: "Video & Broadcast",
    locationTag: "CONTROL DESK",
    rackUnits: 0,
    color: "#4c1d95",
    borderColor: "#c084fc",
    internalCostINR: 98000,
    clientPriceINR: 122000,
    ports: [
      { id: "hdmi-1", name: "HDMI 1-4", side: "left", signal: "video", color: "#9333ea" },
      { id: "mic-in", name: "MIC 1/2", side: "left", signal: "audio", color: "#10b981" },
      { id: "pgm-out", name: "PGM HDMI", side: "right", signal: "video", color: "#9333ea" },
      { id: "stream", name: "LAN STREAM", side: "right", signal: "network", color: "#2563eb" },
    ],
  },
  {
    id: "dev-display",
    brand: "Commercial",
    model: "4K Room Display",
    category: "Video & Broadcast",
    locationTag: "AT FRONT WALL",
    rackUnits: 0,
    color: "#3b0764",
    borderColor: "#9333ea",
    internalCostINR: 85000,
    clientPriceINR: 108000,
    ports: [{ id: "hdmi-in", name: "HDMI IN", side: "left", signal: "video", color: "#9333ea" }],
  },
  {
    id: "dev-crestron-tsw",
    brand: "Crestron",
    model: "TSW-880 Touchpanel",
    category: "Control & Network",
    locationTag: "AT TABLE",
    rackUnits: 0,
    color: "#0c4a6e",
    borderColor: "#0284c7",
    internalCostINR: 88000,
    clientPriceINR: 112000,
    ports: [{ id: "cat6-out", name: "PoE CAT6", side: "right", signal: "network", color: "#2563eb" }],
  },
  {
    id: "dev-crestron-cp4",
    brand: "Crestron",
    model: "CP4 Control Processor",
    category: "Control & Network",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#0c4a6e",
    borderColor: "#0284c7",
    internalCostINR: 112000,
    clientPriceINR: 142000,
    ports: [
      { id: "lan-in", name: "CAT6 LAN", side: "left", signal: "network", color: "#2563eb" },
      { id: "ctrl-out", name: "IP CTRL", side: "bottom", signal: "control", color: "#eab308" },
    ],
  },
  {
    id: "dev-poe-switch",
    brand: "Managed",
    model: "PoE+ Network Switch 24P",
    category: "Control & Network",
    locationTag: "IN RACK",
    rackUnits: 1,
    color: "#1e3a8a",
    borderColor: "#3b82f6",
    internalCostINR: 45000,
    clientPriceINR: 58000,
    ports: [
      { id: "p1", name: "PoE IN", side: "left", signal: "network", color: "#2563eb" },
      { id: "p2", name: "CAT6 OUT", side: "right", signal: "network", color: "#2563eb" },
      { id: "p3", name: "VLAN DOWN", side: "bottom", signal: "network", color: "#2563eb" },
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

export function createSmallMeetingRoomTemplate(): { nodes: CanvasNode[]; edges: CanvasEdge[] } {
  const mk = (devId: string, id: string, x: number, y: number, w = 220, h = 104): CanvasNode => {
    const t = AV_DEVICE_LIBRARY.find((d) => d.id === devId)!;
    return {
      id,
      label: `${t.brand} ${t.model}`,
      subtitle: `${t.locationTag} • ${t.category}`,
      locationTag: t.locationTag,
      rackUnits: t.rackUnits,
      type: t.category === "Mixing & DSP" ? "dsp" : "equipment",
      shape: "rect",
      layerId: t.category === "Video & Broadcast" ? "layer-av-video" : t.category === "Mixing & DSP" ? "layer-av-audio" : "layer-it",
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

  const nodes: CanvasNode[] = [
    mk("dev-crestron-tsw", "smr-tsw", 90, 90),
    mk("dev-poe-switch", "smr-sw", 380, 90),
    mk("dev-crestron-cp4", "smr-cp4", 670, 90),
    mk("dev-cisco-ptz", "smr-ptz", 90, 240),
    mk("dev-cisco-eq", "smr-eq", 380, 240, 230, 110),
    mk("dev-display", "smr-disp", 680, 240),
    mk("dev-biamp-fortex", "smr-dsp", 380, 400, 230, 105),
    mk("dev-parle-mic", "smr-mic", 90, 550),
    mk("dev-biamp-tcm", "smr-tcm", 380, 550, 230, 105),
    mk("dev-desono-spk", "smr-spk", 680, 550),
  ];

  const edges: CanvasEdge[] = [
    { id: "es1", from: "smr-tsw", to: "smr-sw", layerId: "layer-it", label: "CAT6", color: "#2563eb", endCap: "arrow", signalType: "network", wireStyle: "orthogonal" },
    { id: "es2", from: "smr-sw", to: "smr-cp4", layerId: "layer-it", label: "CAT6", color: "#2563eb", endCap: "arrow", signalType: "network", wireStyle: "orthogonal" },
    { id: "es3", from: "smr-sw", to: "smr-eq", layerId: "layer-it", label: "LAN", color: "#2563eb", endCap: "arrow", signalType: "network", wireStyle: "orthogonal" },
    { id: "es4", from: "smr-cp4", to: "smr-eq", layerId: "layer-it", label: "Cisco control over LAN*", color: "#2563eb", endCap: "arrow", signalType: "control", wireStyle: "orthogonal" },
    { id: "es5", from: "smr-ptz", to: "smr-eq", layerId: "layer-av-video", label: "Video + Control", color: "#9333ea", endCap: "arrow", signalType: "video", resolution: "4K", wireStyle: "orthogonal" },
    { id: "es6", from: "smr-eq", to: "smr-disp", layerId: "layer-av-video", label: "HDMI", color: "#9333ea", endCap: "arrow", signalType: "video", resolution: "4K", wireStyle: "orthogonal" },
    { id: "es7", from: "smr-eq", to: "smr-dsp", layerId: "layer-av-audio", label: "USB bidirectional audio", color: "#10b981", endCap: "arrow", signalType: "audio", wireStyle: "orthogonal" },
    { id: "es8", from: "smr-dsp", to: "smr-tcm", layerId: "layer-av-dante", label: "Biamp media CAT", color: "#10b981", endCap: "arrow", signalType: "dante", wireStyle: "orthogonal" },
    { id: "es9", from: "smr-mic", to: "smr-tcm", layerId: "layer-av-audio", label: "Biamp mic CAT", color: "#10b981", endCap: "arrow", signalType: "audio", wireStyle: "orthogonal" },
    { id: "es10", from: "smr-tcm", to: "smr-spk", layerId: "layer-av-audio", label: "Speaker cable", color: "#10b981", endCap: "arrow", signalType: "speaker", wireStyle: "orthogonal" },
  ];

  return { nodes, edges };
}
