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
} from "@/data/museumPilot";

export type ProjectTemplateId =
  | "construction"
  | "av-smart"
  | "project-mgmt"
  | "procurement"
  | "blank";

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
    id: "construction",
    title: "Construction & Architecture",
    subtitle: "Civil, Electrical, IT, Plumbing, HVAC & Golden Ratio Floor Plan",
    disciplines: ["Civil", "Electrical", "IT", "Plumbing", "HVAC"],
  },
  {
    id: "av-smart",
    title: "AV & Smart Building",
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

export function getDefaultWorkspace(projectId: string): StoredWorkspace {
  return {
    projectId,
    layers: INITIAL_LAYERS,
    nodes: INITIAL_NODES,
    edges: INITIAL_EDGES,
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
  } else if (input.template === "av-smart") {
    nodes = INITIAL_NODES;
    edges = INITIAL_EDGES;
  } else if (input.template === "blank") {
    layers = [{ id: "layer-av", name: "Layer 1", discipline: "Design", color: "#38bdf8", visible: true, locked: false }];
  } else {
    nodes = INITIAL_NODES.slice(0, 2);
    edges = INITIAL_EDGES.slice(0, 1);
  }

  const workspace: StoredWorkspace = {
    projectId: id,
    name: summary.name,
    orientation: input.orientation,
    layers,
    nodes,
    edges,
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
