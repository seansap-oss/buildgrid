import {
  INITIAL_NODES,
  INITIAL_EDGES,
  INITIAL_LAYERS,
  INITIAL_NOTES,
  INITIAL_UPDATES,
  INITIAL_CHECKPOINTS,
  INITIAL_SNIPPETS,
  DEFAULT_NODE_PORTS,
  type CanvasNode,
  type CanvasEdge,
  type LayerItem,
  type StickyNote,
  type TextAnnotation,
  type Checkpoint,
  type TeamUpdate,
  type FloorPlanState,
  type SnippetTemplate,
  type PenPathItem,
  type CanvasFrame,
  type ActivityLogItem,
  type CanvasStamp,
  type CanvasPin,
} from "@/data/museumPilot";
import { createSmallMeetingRoomTemplate } from "@/data/avDeviceLibrary";

export type ProjectTemplateId =
  | "av-basic"
  | "av-level-1"
  | "av-level-2"
  | "av-level-3"
  | "control-system"
  | "construction"
  | "av-smart"
  | "project-mgmt"
  | "procurement"
  | "blank"
  | string;

export interface CustomTemplateItem {
  id: string;
  title: string;
  subtitle: string;
  disciplines: string[];
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  layers: LayerItem[];
}

export interface ProjectSummary {
  id: string;
  name: string;
  client: string;
  template: ProjectTemplateId;
  templateLabel: string;
  orientation: "landscape" | "portrait";
  token: string;
  updatedAt: string;
  progress: string;
}

export interface StoredWorkspace {
  projectId: string;
  name?: string;
  orientation?: "landscape" | "portrait";
  layers: LayerItem[];
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  penPaths?: PenPathItem[];
  frames?: CanvasFrame[];
  stamps?: CanvasStamp[];
  pins?: CanvasPin[];
  activityLog?: ActivityLogItem[];
  notes: StickyNote[];
  annotations: TextAnnotation[];
  checkpoints: Checkpoint[];
  updates: TeamUpdate[];
  floorPlan: FloorPlanState | null;
  snippets: SnippetTemplate[];
  updatedAt: string;
}

export const PROJECT_TEMPLATES: Array<{
  id: ProjectTemplateId;
  title: string;
  subtitle: string;
  disciplines: string[];
}> = [
  {
    id: "small-meeting-room",
    title: "Small Meeting Room (Crestron + Cisco + Biamp)",
    subtitle: "Clean AV signal & control schematic with CAT6, HDMI, USB & Biamp media CAT",
    disciplines: ["AV", "Video", "Audio", "Control"],
  },
  {
    id: "av-basic",
    title: "AV Basic (Source → Display + Audio)",
    subtitle: "HDMI/Video source, Display/Projector, 2x Speakers & basic wiring",
    disciplines: ["Video", "Audio"],
  },
  {
    id: "av-level-1",
    title: "AV Level 1 (Conference / Classroom)",
    subtitle: "BYOD Switcher, Ceiling Mic, DSP Mixer, Amplifier & Display",
    disciplines: ["AV", "Audio", "Video", "IT"],
  },
  {
    id: "av-level-2",
    title: "AV Level 2 (Auditorium / Stage + Dante)",
    subtitle: "XR18/Q-SYS DSP, Dante Stagebox, Wireless Mics, Line Array & LED Wall",
    disciplines: ["AV", "Dante", "Audio", "Video"],
  },
  {
    id: "av-level-3",
    title: "AV Level 3 (Multi-Room Matrix + Control + Auto String)",
    subtitle: "AV-over-IP Matrix, PoE+ Core, Touch Panel Control & Auto-String Macro",
    disciplines: ["AV", "Dante", "IT", "Control"],
  },
  {
    id: "control-system",
    title: "Control System & Automation",
    subtitle: "Central Processor, Touch Panel, RS-232/IP Strings, DALI-2 & Relay Triggers",
    disciplines: ["Control", "Lighting", "IT"],
  },
  {
    id: "construction",
    title: "Construction & Architecture",
    subtitle: "Civil, Electrical, IT, Plumbing, HVAC & Golden Ratio Floor Plan",
    disciplines: ["Civil", "Electrical", "IT", "Plumbing", "HVAC"],
  },
  {
    id: "av-smart",
    title: "AV & Smart Building (Museum Pilot)",
    subtitle: "DSP, Dante/AES67, AV-over-IP Matrix, Video PIP & DALI Lighting",
    disciplines: ["AV", "Video", "Audio", "Dante", "Lighting"],
  },
  {
    id: "project-mgmt",
    title: "Project Management",
    subtitle: "Zone milestones, crew handoffs, blinking sticky tasks & daily logs",
    disciplines: ["Zones", "Milestones", "Crew Tasks"],
  },
  {
    id: "procurement",
    title: "Procurement & BOQ",
    subtitle: "Single-source asset registry, internal margins & client portal sync",
    disciplines: ["Sourcing", "Purchasing", "Install"],
  },
  {
    id: "software-sprint",
    title: "Software Production & Sprint Planning",
    subtitle: "Miro-style Kanban columns, API/DB architecture flow & team voting",
    disciplines: ["Software", "Planning", "Sprint"],
  },
  {
    id: "mind-map",
    title: "Interactive Mind Map & Brainstorm",
    subtitle: "Central concept with Tab-branching nodes, sticky notes & voting",
    disciplines: ["Mind Map", "Brainstorm"],
  },
  {
    id: "edu-architecture",
    title: "Teaching: Architecture Studio & Critique",
    subtitle: "Frames for Site Analysis, Golden Ratio Concept & Student Peer Review",
    disciplines: ["Education", "Architecture"],
  },
  {
    id: "edu-graphic-design",
    title: "Teaching: Graphic Design & Moodboard",
    subtitle: "Color Theory, Typography, Photo Collage & Critique Frames",
    disciplines: ["Education", "Graphic Design"],
  },
  {
    id: "edu-history",
    title: "Teaching: History Visual Timeline",
    subtitle: "Era Frames, Cause → Effect Connectors, Primary Sources & Class Quiz",
    disciplines: ["Education", "History"],
  },
  {
    id: "blank",
    title: "Blank Photoshop / SketchUp Canvas",
    subtitle: "Freeform vector shapes, photo collage, rulers & custom wiring",
    disciplines: ["Layer 1", "Vector", "Media"],
  },
];

const SEED_PROJECTS: ProjectSummary[] = [
  {
    id: "heritage-museum-pilot",
    name: "Interactive Heritage Museum (6 Rooms)",
    client: "Heritage Trust Pilot",
    template: "av-smart",
    templateLabel: "AV & Smart Building",
    orientation: "landscape",
    token: "museum-8f3k9a",
    updatedAt: new Date().toISOString(),
    progress: "Design 85% • Procurement 40%",
  },
  {
    id: "ibemhal-ias-web",
    name: "Ibemhal IAS Website & Portal",
    client: "Ibemhal IAS",
    template: "project-mgmt",
    templateLabel: "Project Management",
    orientation: "landscape",
    token: "ibemhal-4c9x2p",
    updatedAt: new Date().toISOString(),
    progress: "Design 100% • Review",
  },
];

const STORAGE_PREFIX = "buildgrid_studio_v02_";
const PROJECTS_INDEX_KEY = "buildgrid_projects_index_v03";
const CUSTOM_TEMPLATES_KEY = "buildgrid_custom_templates_v04";

export function listCustomTemplates(): CustomTemplateItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEMPLATES_KEY);
    return raw ? (JSON.parse(raw) as CustomTemplateItem[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomTemplate(tmpl: Omit<CustomTemplateItem, "id">): CustomTemplateItem {
  const item: CustomTemplateItem = { ...tmpl, id: "custom-" + Date.now().toString(36) };
  if (typeof window !== "undefined") {
    const prev = listCustomTemplates();
    window.localStorage.setItem(CUSTOM_TEMPLATES_KEY, JSON.stringify([item, ...prev]));
  }
  return item;
}

export function getDefaultWorkspace(projectId: string): StoredWorkspace {
  return {
    projectId,
    layers: INITIAL_LAYERS,
    nodes: INITIAL_NODES,
    edges: INITIAL_EDGES,
    penPaths: [],
    notes: INITIAL_NOTES,
    annotations: [],
    checkpoints: INITIAL_CHECKPOINTS,
    updates: INITIAL_UPDATES,
    floorPlan: null,
    snippets: INITIAL_SNIPPETS,
    updatedAt: new Date().toISOString(),
  };
}

export function listProjects(): ProjectSummary[] {
  if (typeof window === "undefined") return SEED_PROJECTS;
  try {
    const raw = window.localStorage.getItem(PROJECTS_INDEX_KEY);
    if (!raw) return SEED_PROJECTS;
    const parsed = JSON.parse(raw) as ProjectSummary[];
    return parsed.length ? parsed : SEED_PROJECTS;
  } catch {
    return SEED_PROJECTS;
  }
}

export function createProjectFromTemplate(input: {
  name: string;
  client: string;
  template: ProjectTemplateId;
  orientation: "landscape" | "portrait";
}): ProjectSummary {
  const slug =
    input.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 28) || "project";
  const id = `${slug}-${Date.now().toString(36)}`;
  const tmplMeta = PROJECT_TEMPLATES.find((t) => t.id === input.template) || PROJECT_TEMPLATES[0];

  const summary: ProjectSummary = {
    id,
    name: input.name.trim() || "Untitled BuildGrid Project",
    client: input.client.trim() || "Internal Draft",
    template: input.template,
    templateLabel: tmplMeta.title,
    orientation: input.orientation,
    token: `${slug.slice(0, 8)}-${Math.random().toString(36).slice(2, 8)}`,
    updatedAt: new Date().toISOString(),
    progress: "New Draft • 0%",
  };

  let nodes: CanvasNode[] = [];
  let edges: CanvasEdge[] = [];
  let frames: CanvasFrame[] = [];
  let layers: LayerItem[] = INITIAL_LAYERS.map((l) => ({ ...l, visible: true }));

  if (input.template === "construction") {
    layers = [
      { id: "layer-civil", name: "Civil & Walls", discipline: "Civil", color: "#94a3b8", visible: true, locked: false },
      { id: "layer-electrical", name: "Electrical", discipline: "Electrical", color: "#f87171", visible: true, locked: false },
      { id: "layer-it", name: "IT / Network", discipline: "IT", color: "#818cf8", visible: true, locked: false },
      { id: "layer-plumbing", name: "Plumbing / HVAC", discipline: "MEP", color: "#38bdf8", visible: true, locked: false },
    ];
    nodes = [
      {
        id: "n-zone-1",
        label: "Main Hall / Living Zone",
        subtitle: "Golden Ratio 1.618x Zone",
        type: "zone",
        shape: "rect",
        layerId: "layer-civil",
        x: 120,
        y: 110,
        width: 324,
        height: 200,
        color: "#1e293b",
        borderColor: "#94a3b8",
        visibleToClient: true,
        procurementStatus: "In Stock",
        internalCostINR: 0,
        clientPriceINR: 0,
        ports: DEFAULT_NODE_PORTS,
      },
      {
        id: "n-db-1",
        label: "Main DB & Surge Panel",
        subtitle: "3-Phase Electrical Feed",
        type: "equipment",
        shape: "rect",
        layerId: "layer-electrical",
        x: 520,
        y: 140,
        width: 200,
        height: 100,
        color: "#450a0a",
        borderColor: "#f87171",
        visibleToClient: true,
        procurementStatus: "Ordered",
        internalCostINR: 28000,
        clientPriceINR: 36000,
        ports: DEFAULT_NODE_PORTS,
      },
    ];
  } else if (input.template === "small-meeting-room") {
    const smr = createSmallMeetingRoomTemplate();
    nodes = smr.nodes;
    edges = smr.edges;
  } else if (input.template === "av-basic") {
    nodes = [
      { ...INITIAL_NODES[0], id: "avb-src", label: "HDMI / Media Source", subtitle: "Laptop / Player", layerId: "layer-av-video", x: 140, y: 150, width: 190, height: 95, color: "#1e293b", borderColor: "#22d3ee" },
      { ...INITIAL_NODES[1], id: "avb-disp", label: "4K Display / Projector", subtitle: "Main Screen", layerId: "layer-av-video", x: 460, y: 120, width: 205, height: 95, color: "#0f172a", borderColor: "#22d3ee" },
      { ...INITIAL_NODES[2], id: "avb-spk", label: "Stereo Speakers (L/R)", subtitle: "Audio Out", layerId: "layer-av-audio", x: 460, y: 270, width: 205, height: 95, color: "#064e3b", borderColor: "#34d399" },
    ];
    edges = [
      { id: "e-avb1", from: "avb-src", to: "avb-disp", layerId: "layer-av-video", label: "HDMI 4K", color: "#22d3ee", signalType: "video", resolution: "4K" },
      { id: "e-avb2", from: "avb-src", to: "avb-spk", layerId: "layer-av-audio", label: "Audio L/R", color: "#34d399", signalType: "audio" },
    ];
  } else if (input.template === "av-level-1" || input.template === "av-level-2" || input.template === "av-level-3") {
    nodes = INITIAL_NODES;
    edges = INITIAL_EDGES;
    if (input.template === "av-level-3") {
      nodes = [
        ...INITIAL_NODES,
        {
          ...INITIAL_NODES[0],
          id: "av3-ctrl",
          label: "Control Processor + Auto String",
          subtitle: "RS-232 / IP Macros",
          layerId: "layer-lighting",
          x: 130,
          y: 330,
          width: 215,
          height: 100,
          color: "#312e81",
          borderColor: "#818cf8",
        },
      ];
      edges = [
        ...INITIAL_EDGES,
        { id: "e-av3-ctrl", from: "av3-ctrl", to: "n-matrix", layerId: "layer-it", label: "Auto String Macro", color: "#818cf8", signalType: "control" },
      ];
    }
  } else if (input.template === "control-system") {
    nodes = [
      { ...INITIAL_NODES[0], id: "cs-proc", label: "Central Control Processor", subtitle: "IP / RS-232 / Relay", layerId: "layer-it", x: 150, y: 160, width: 220, height: 105, color: "#1e1b4b", borderColor: "#818cf8" },
      { ...INITIAL_NODES[3], id: "cs-tp", label: "10\" Wall Touch Panel", subtitle: "PoE Control UI", layerId: "layer-it", x: 490, y: 120, width: 205, height: 95, color: "#172554", borderColor: "#38bdf8" },
      { ...INITIAL_NODES[3], id: "cs-dali", label: "DALI-2 Lighting + Relay", subtitle: "Scene Triggers", layerId: "layer-lighting", x: 490, y: 270, width: 205, height: 95, color: "#422006", borderColor: "#facc15" },
    ];
    edges = [
      { id: "e-cs1", from: "cs-tp", to: "cs-proc", layerId: "layer-it", label: "PoE Control", color: "#38bdf8", signalType: "network" },
      { id: "e-cs2", from: "cs-proc", to: "cs-dali", layerId: "layer-lighting", label: "RS-232 String", color: "#facc15", signalType: "control" },
    ];
  } else if (input.template === "software-sprint") {
    frames = [
      { id: "fr-1", title: "1. Sprint Backlog & API Flow", x: 100, y: 80, width: 420, height: 340, color: "#3b82f6" },
      { id: "fr-2", title: "2. In Progress & DB Schema", x: 560, y: 80, width: 420, height: 340, color: "#10b981" },
    ];
    nodes = [
      { ...INITIAL_NODES[0], id: "sw-api", label: "Next.js API Gateway", subtitle: "Auth + Rate Limit", layerId: "layer-it", x: 140, y: 150, width: 200, height: 95, color: "#1e1b4b", borderColor: "#818cf8", votes: 3 },
      { ...INITIAL_NODES[1], id: "sw-db", label: "Supabase PostgreSQL", subtitle: "RLS Multi-Tenant", layerId: "layer-it", x: 600, y: 150, width: 210, height: 95, color: "#064e3b", borderColor: "#10b981", votes: 5 },
    ];
    edges = [
      { id: "e-sw1", from: "sw-api", to: "sw-db", layerId: "layer-it", label: "REST / RPC", color: "#38bdf8", wireStyle: "curve" },
    ];
  } else if (input.template === "mind-map") {
    frames = [{ id: "fr-mm", title: "Brainstorm & Mind Map", x: 90, y: 70, width: 880, height: 420, color: "#8b5cf6" }];
    nodes = [
      { ...INITIAL_NODES[0], id: "mm-root", label: "Central Concept", subtitle: "Press Tab to Branch", layerId: "layer-av", x: 140, y: 210, width: 190, height: 90, color: "#4c1d95", borderColor: "#a78bfa", votes: 4 },
      { ...INITIAL_NODES[1], id: "mm-b1", label: "Branch 1: User Flow", subtitle: "Wireframes & UX", layerId: "layer-av-video", x: 460, y: 120, width: 190, height: 85, color: "#172554", borderColor: "#38bdf8", votes: 2 },
      { ...INITIAL_NODES[2], id: "mm-b2", label: "Branch 2: Tech Stack", subtitle: "API + Storage", layerId: "layer-av-audio", x: 460, y: 300, width: 190, height: 85, color: "#064e3b", borderColor: "#34d399", votes: 3 },
    ];
    edges = [
      { id: "e-mm1", from: "mm-root", to: "mm-b1", layerId: "layer-av-video", label: "Idea 1", color: "#38bdf8", wireStyle: "curve" },
      { id: "e-mm2", from: "mm-root", to: "mm-b2", layerId: "layer-av-audio", label: "Idea 2", color: "#34d399", wireStyle: "curve" },
    ];
  } else if (input.template === "edu-architecture" || input.template === "edu-graphic-design" || input.template === "edu-history") {
    const isHist = input.template === "edu-history";
    const isGfx = input.template === "edu-graphic-design";
    frames = [
      { id: "fr-e1", title: isHist ? "1. Historical Context & Era" : isGfx ? "1. Moodboard & Color Theory" : "1. Site Analysis & Golden Ratio", x: 100, y: 80, width: 420, height: 350, color: "#f59e0b" },
      { id: "fr-e2", title: isHist ? "2. Cause → Effect & Class Quiz" : isGfx ? "2. Typography & Layout Critique" : "2. Floor Plan & Peer Critique", x: 560, y: 80, width: 420, height: 350, color: "#0ea5e9" },
    ];
    nodes = [
      { ...INITIAL_NODES[0], id: "edu-1", label: isHist ? "1789: Key Turning Point" : isGfx ? "Primary Palette & Grid" : "Site Massing & Sun Path", subtitle: "Teacher Prompt • Vote Below", layerId: "layer-av", x: 140, y: 150, width: 220, height: 100, color: "#422006", borderColor: "#f59e0b", votes: 6 },
      { ...INITIAL_NODES[1], id: "edu-2", label: isHist ? "Long-Term Impact" : isGfx ? "Student Critique Board" : "Studio Review & Pin-Up", subtitle: "Add Sticky Notes & Videos", layerId: "layer-av-video", x: 600, y: 150, width: 220, height: 100, color: "#172554", borderColor: "#38bdf8", votes: 4 },
    ];
    edges = [
      { id: "e-edu1", from: "edu-1", to: "edu-2", layerId: "layer-av", label: isHist ? "Led To →" : "Critique →", color: "#fbbf24", wireStyle: "curve" },
    ];
  } else if (input.template === "av-smart") {
    nodes = INITIAL_NODES;
    edges = INITIAL_EDGES;
  } else if (input.template === "blank") {
    layers = [{ id: "layer-av", name: "Layer 1", discipline: "Design", color: "#38bdf8", visible: true, locked: false }];
  } else {
    const customMatch = listCustomTemplates().find((c) => c.id === input.template);
    if (customMatch) {
      nodes = JSON.parse(JSON.stringify(customMatch.nodes));
      edges = JSON.parse(JSON.stringify(customMatch.edges));
      layers = JSON.parse(JSON.stringify(customMatch.layers));
    } else {
      nodes = INITIAL_NODES.slice(0, 2);
      edges = INITIAL_EDGES.slice(0, 1);
    }
  }

  const workspace: StoredWorkspace = {
    projectId: id,
    name: summary.name,
    orientation: input.orientation,
    layers,
    nodes,
    edges,
    frames,
    notes: [],
    annotations: [],
    checkpoints: [
      {
        id: "cp-init",
        version: "v1.0",
        author: "You",
        section: tmplMeta.title,
        summary: "Initial project creation",
        timestamp: "Just now",
        nodes,
        edges,
        notes: [],
      },
    ],
    updates: [],
    floorPlan: null,
    snippets: INITIAL_SNIPPETS,
    updatedAt: summary.updatedAt,
  };

  if (typeof window !== "undefined") {
    const existing = listProjects();
    window.localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify([summary, ...existing]));
    saveWorkspace(workspace);
  }

  return summary;
}

export function deleteProject(projectId: string): ProjectSummary[] {
  const next = listProjects().filter((p) => p.id !== projectId);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(PROJECTS_INDEX_KEY, JSON.stringify(next));
    window.localStorage.removeItem(STORAGE_PREFIX + projectId);
  }
  return next;
}

export function loadWorkspace(projectId: string): StoredWorkspace {
  if (typeof window === "undefined") {
    return getDefaultWorkspace(projectId);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + projectId);
    if (!raw) return getDefaultWorkspace(projectId);
    const parsed = JSON.parse(raw) as Partial<StoredWorkspace>;
    const defaults = getDefaultWorkspace(projectId);
    return {
      ...defaults,
      ...parsed,
      projectId,
      layers: parsed.layers?.length ? parsed.layers : defaults.layers,
      nodes: parsed.nodes ?? defaults.nodes,
      edges: parsed.edges ?? defaults.edges,
      notes: parsed.notes ?? defaults.notes,
      annotations: parsed.annotations ?? [],
      checkpoints: parsed.checkpoints?.length ? parsed.checkpoints : defaults.checkpoints,
      updates: parsed.updates ?? defaults.updates,
      snippets: parsed.snippets?.length ? parsed.snippets : defaults.snippets,
    };
  } catch {
    return getDefaultWorkspace(projectId);
  }
}

export function saveWorkspace(workspace: StoredWorkspace): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      STORAGE_PREFIX + workspace.projectId,
      JSON.stringify({ ...workspace, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function mapTokenToProjectId(token: string): string {
  const all = listProjects();
  const match = all.find((p) => p.token === token);
  if (match) return match.id;
  if (token.startsWith("ibemhal")) return "ibemhal-ias-web";
  return "heritage-museum-pilot";
}
