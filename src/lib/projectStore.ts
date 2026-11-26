import {
  INITIAL_NODES,
  INITIAL_EDGES,
  INITIAL_LAYERS,
  INITIAL_NOTES,
  INITIAL_UPDATES,
  INITIAL_CHECKPOINTS,
  INITIAL_SNIPPETS,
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

export interface StoredWorkspace {
  projectId: string;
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

const STORAGE_PREFIX = "buildgrid_studio_v02_";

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
      nodes: parsed.nodes?.length ? parsed.nodes : defaults.nodes,
      edges: parsed.edges ?? defaults.edges,
      notes: parsed.notes ?? defaults.notes,
      annotations: parsed.annotations ?? [],
      checkpoints: parsed.checkpoints?.length ? parsed.checkpoints : defaults.checkpoints,
      updates: parsed.updates?.length ? parsed.updates : defaults.updates,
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
    // Ignore storage quota errors (e.g. very large floorplan data URLs)
  }
}

export function mapTokenToProjectId(token: string): string {
  if (token.startsWith("ibemhal")) return "ibemhal-ias-web";
  return "heritage-museum-pilot";
}
