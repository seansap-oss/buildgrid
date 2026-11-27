"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Layers,
  StickyNote as StickyIcon,
  GitBranch,
  MessageSquare,
  Printer,
  RotateCcw,
  Copy,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ArrowLeft,
  MousePointer2,
  Square,
  Circle,
  Hexagon,
  Minus,
  PenTool,
  Cable,
  Cpu,
  Sparkles,
  Type,
  Hand,
  ZoomIn,
  ZoomOut,
  Map as MapIcon,
  GitCompare,
  BookmarkPlus,
  Camera,
  Trash2,
  ChevronDown,
  ChevronRight,
  Compass,
  Ruler,
  Film,
  HelpCircle,
  AlertTriangle,
  Image as ImageIcon,
  Sun,
  Moon,
  Monitor,
  CopyPlus,
  Undo2,
  Redo2,
  Stamp,
  FolderOpen,
  Save,
  Frame as FrameIcon,
  Play,
  Pause,
  Timer,
  ThumbsUp,
  ChevronLeft,
  LayoutGrid,
  BarChart3,
  RotateCw,
  Pin,
  Maximize2,
} from "lucide-react";
import {
  AUTHOR_COLOR_PRESETS,
  CREW_MEMBERS,
  DEFAULT_NODE_PORTS,
  type ActivityLogItem,
  type CanvasEdge,
  type CanvasFrame,
  type CanvasNode,
  type CanvasPin,
  type CanvasStamp,
  type Checkpoint,
  type CrewMember,
  type FloorPlanState,
  type LayerItem,
  type MediaAttachment,
  type NodePort,
  type PenPathItem,
  type SnippetTemplate,
  type StickyNote,
  type TeamUpdate,
  type TextAnnotation,
} from "@/data/museumPilot";
import { getDefaultWorkspace, loadWorkspace, saveCustomTemplate, saveWorkspace } from "@/lib/projectStore";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import { BoxMediaAndNote } from "@/components/studio/BoxMediaAndNote";
import { AiDspImporterModal } from "@/components/studio/AiDspImporterModal";
import { CheckpointDiffModal } from "@/components/studio/CheckpointDiffModal";
import { FloorPlanModal } from "@/components/studio/FloorPlanModal";
import { VideoExportModal } from "@/components/studio/VideoExportModal";
import { HelpLessonsModal } from "@/components/studio/HelpLessonsModal";
import { SlackPanel } from "@/components/studio/SlackPanel";
import { GridDraft3DPanel } from "@/components/studio/GridDraft3DPanel";
import { DashboardPanel } from "@/components/studio/DashboardPanel";
import { MiroPanel } from "@/components/studio/MiroPanel";
import { PhotopeaPanel } from "@/components/studio/PhotopeaPanel";
import { FigJamPanel } from "@/components/studio/FigJamPanel";
import { SchematicsEditorPanel } from "@/components/studio/SchematicsEditorPanel";
import { SchematicsEditorModal } from "@/components/studio/SchematicsEditorModal";
import { DrawUpStudioEmbed } from "@/features/sketchup-studio";
import { checkPortCompatibility, readSchematicClipboard } from "@/data/avDeviceLibrary";

type ToolMode =
  | "select"
  | "box"
  | "circle"
  | "polygon"
  | "wall"
  | "frame"
  | "pen"
  | "wire"
  | "stamp"
  | "note"
  | "pin"
  | "dsp"
  | "text"
  | "pan";

interface HistorySnapshot {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  notes: StickyNote[];
  annotations: TextAnnotation[];
  penPaths: PenPathItem[];
}

interface DragState {
  kind:
    | "node"
    | "note"
    | "pin"
    | "text"
    | "resize"
    | "resizeW"
    | "resizeH"
    | "resizeNote"
    | "resizeNoteW"
    | "resizeNoteH"
    | "pan"
    | "edgeLabel";
  id?: string;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW?: number;
  origH?: number;
}

interface PendingWire {
  fromNodeId: string;
  fromPortId?: string;
  x1: number;
  y1: number;
  color: string;
  signal: NonNullable<CanvasEdge["signalType"]>;
  layerId: string;
}

const EMOJI_PALETTE = ["🎤", "🔊", "🎥", "💡", "🔌", "📡", "✅", "⚠️", "🔥"];

function PushPinGraphic({ color = "#ef4444" }: { color?: string }) {
  return (
    <svg width="22" height="26" viewBox="0 0 24 28" fill="none" className="drop-shadow-md">
      {/* Metal needle */}
      <path d="M12 16L12 27" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="12" cy="27" r="1.4" fill="#64748b" />
      {/* Plastic collar & dome head */}
      <ellipse cx="12" cy="14" rx="7.5" ry="3.2" fill={color} stroke="#0f172a" strokeWidth="1" />
      <rect x="8.5" y="6.5" width="7" height="7" rx="2" fill={color} stroke="#0f172a" strokeWidth="1" />
      <ellipse cx="12" cy="6" rx="6.5" ry="3" fill={color} stroke="#0f172a" strokeWidth="1" />
      {/* Plastic shine */}
      <ellipse cx="10.2" cy="5.2" rx="2.2" ry="0.9" fill="#ffffff" fillOpacity="0.6" />
    </svg>
  );
}

function getPortCoords(node: CanvasNode, port?: NodePort, fallbackSide: "left" | "right" = "right") {
  const ports = node.ports || DEFAULT_NODE_PORTS;
  if (!port) {
    return fallbackSide === "right"
      ? { x: node.x + node.width, y: node.y + node.height / 2 }
      : { x: node.x, y: node.y + node.height / 2 };
  }
  const sameSide = ports.filter((p) => p.side === port.side);
  const idx = Math.max(0, sameSide.findIndex((p) => p.id === port.id));
  const frac = (idx + 1) / (sameSide.length + 1);
  switch (port.side) {
    case "left":
      return { x: node.x, y: node.y + node.height * frac };
    case "right":
      return { x: node.x + node.width, y: node.y + node.height * frac };
    case "top":
      return { x: node.x + node.width * frac, y: node.y };
    case "bottom":
      return { x: node.x + node.width * frac, y: node.y + node.height };
  }
}

function buildWirePath(
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  style: CanvasEdge["wireStyle"] = "orthogonal",
  parallelOffset = 0
): string {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;

  if (style === "straight") {
    return `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
  }
  if (style === "curve") {
    const cx1 = p1.x + dx * 0.5;
    const cx2 = p2.x - dx * 0.5;
    return `M ${p1.x} ${p1.y} C ${cx1} ${p1.y}, ${cx2} ${p2.y}, ${p2.x} ${p2.y}`;
  }
  if (style === "arc") {
    const rx = dist * 0.6;
    const ry = dist * 0.6;
    return `M ${p1.x} ${p1.y} A ${rx} ${ry} 0 0 1 ${p2.x} ${p2.y}`;
  }
  if (style === "zigzag") {
    const steps = Math.max(4, Math.min(16, Math.floor(dist / 24)));
    const nx = -dy / dist;
    const ny = dx / dist;
    let d = `M ${p1.x} ${p1.y}`;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const amp = i % 2 === 0 ? 8 : -8;
      d += ` L ${p1.x + dx * t + nx * amp} ${p1.y + dy * t + ny * amp}`;
    }
    return d + ` L ${p2.x} ${p2.y}`;
  }
  if (style === "coil") {
    // Guitar-cable spiral coil path
    const loops = Math.max(4, Math.min(18, Math.floor(dist / 22)));
    const nx = -dy / dist;
    const ny = dx / dist;
    let d = `M ${p1.x} ${p1.y}`;
    for (let i = 0; i < loops; i++) {
      const t0 = i / loops;
      const t1 = (i + 0.5) / loops;
      const t2 = (i + 1) / loops;
      const cx = p1.x + dx * t1 + nx * 16;
      const cy = p1.y + dy * t1 + ny * 16;
      const ex = p1.x + dx * t2;
      const ey = p1.y + dy * t2;
      const sx = p1.x + dx * t0 - nx * 8;
      const sy = p1.y + dy * t0 - ny * 8;
      d += ` C ${sx} ${sy}, ${cx} ${cy}, ${ex} ${ey}`;
    }
    return d;
  }

  // Default orthogonal CAD stepped
  const midX = (p1.x + p2.x) / 2 + parallelOffset;
  return `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
}

export default function StudioPage({ params }: { params: { projectId: string } }) {
  const defaults = useMemo(() => getDefaultWorkspace(params.projectId), [params.projectId]);

  const [hydrated, setHydrated] = useState(false);
  const [proMode, setProMode] = useState(true);
  const [clientSnapshotMode, setClientSnapshotMode] = useState(false);
  const [tool, setTool] = useState<ToolMode>("select");

  // Theme & Photoshop UI Controls
  const [theme, setTheme] = useState<"dark" | "light" | "system">("dark");
  const [brightness, setBrightness] = useState(100);
  const [showRulers, setShowRulers] = useState(true);
  const [showGoldenRatio, setShowGoldenRatio] = useState(false);
  const [skinnyToolbar, setSkinnyToolbar] = useState(false);
  const [openMenu, setOpenMenu] = useState<"file" | "edit" | "view" | "window" | null>(null);

  const [layers, setLayers] = useState<LayerItem[]>(defaults.layers);
  const [nodes, setNodes] = useState<CanvasNode[]>(defaults.nodes);
  const [edges, setEdges] = useState<CanvasEdge[]>(defaults.edges);
  const [penPaths, setPenPaths] = useState<PenPathItem[]>([]);
  const [frames, setFrames] = useState<CanvasFrame[]>([]);
  const [notes, setNotes] = useState<StickyNote[]>(defaults.notes);

  // Miro Presentation Mode & Workshop Timer
  const [presenting, setPresenting] = useState(false);
  const [presentIdx, setPresentIdx] = useState(0);
  const [timerSec, setTimerSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [annotations, setAnnotations] = useState<TextAnnotation[]>(defaults.annotations);
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>(defaults.checkpoints);
  const [updates, setUpdates] = useState<TeamUpdate[]>(defaults.updates);
  const [floorPlan, setFloorPlan] = useState<FloorPlanState | null>(defaults.floorPlan);
  const [snippets, setSnippets] = useState<SnippetTemplate[]>(defaults.snippets);
  const [floorPlanHovered, setFloorPlanHovered] = useState(false);

  // Undo / Redo history
  const [undoStack, setUndoStack] = useState<HistorySnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<HistorySnapshot[]>([]);

  // Pen & Wire style + Clone Stamp source
  const [activeWireStyle, setActiveWireStyle] = useState<NonNullable<CanvasEdge["wireStyle"]>>("orthogonal");
  const [drawingPen, setDrawingPen] = useState<Array<{ x: number; y: number }> | null>(null);
  const [stampSourceNode, setStampSourceNode] = useState<CanvasNode | null>(null);

  const [activeCrew, setActiveCrew] = useState<CrewMember>(CREW_MEMBERS[0]);
  const [activeColorPreset, setActiveColorPreset] = useState(AUTHOR_COLOR_PRESETS[0]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("n-dsp");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [activityLog, setActivityLog] = useState<ActivityLogItem[]>([
    {
      id: "log-init-1",
      time: "10:30 AM",
      author: "Alex",
      discipline: "Dante",
      action: "Saved v1.2",
      details: "Completed 1hr Dante Stagebox & XR18 routing.",
    },
    {
      id: "log-init-2",
      time: "11:15 AM",
      author: "Priya",
      discipline: "Video",
      action: "Updated VLAN 20",
      details: "Linked AV-over-IP Matrix video lines & PoE check.",
    },
  ]);

  // Quick-Connect Popup from box corner
  const [quickConnectNodeId, setQuickConnectNodeId] = useState<string | null>(null);
  const [qcTargetId, setQcTargetId] = useState<string>("");
  const [qcSignal, setQcSignal] = useState<NonNullable<CanvasEdge["signalType"]>>("video");
  const [qcResolution, setQcResolution] = useState<NonNullable<CanvasEdge["resolution"]>>("1080p");
  const [qcLabel, setQcLabel] = useState("Video Line");

  // Floating Photoshop-style panel visibility & Productivity Apps
  const [showToolbar, setShowToolbar] = useState(true);
  const [showLayersPanel, setShowLayersPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [showAppsMenu, setShowAppsMenu] = useState(false);
  const [showSlackPanel, setShowSlackPanel] = useState(false);
  const [showGridDraftPanel, setShowGridDraftPanel] = useState(false);
  const [showDashboardPanel, setShowDashboardPanel] = useState(false);
  const [showMiroPanel, setShowMiroPanel] = useState(false);
  const [showPhotopeaPanel, setShowPhotopeaPanel] = useState(false);
  const [showFigJamPanel, setShowFigJamPanel] = useState(false);
  const [showSchematicsEditor, setShowSchematicsEditor] = useState(false);
  const [showSchematicsModal, setShowSchematicsModal] = useState(false);
  const [showDrawUpModal, setShowDrawUpModal] = useState(false);
  const [cleanCardTheme, setCleanCardTheme] = useState(false);
  const [stamps, setStamps] = useState<CanvasStamp[]>([]);
  const [pins, setPins] = useState<CanvasPin[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [fullScreenNoteId, setFullScreenNoteId] = useState<string | null>(null);
  const [activeStampEmoji, setActiveStampEmoji] = useState<string | null>(null);
  const [cursorChat, setCursorChat] = useState<{ x: number; y: number; text: string } | null>(null);
  const [resetSignal, setResetSignal] = useState(0);
  const [levels, setLevels] = useState<string[]>(["All Levels", "Ground Floor", "First Floor"]);
  const [activeLevel, setActiveLevel] = useState("All Levels");
  const [extrudedView, setExtrudedView] = useState(false);
  const [rightTab, setRightTab] = useState<"checkpoints" | "snippets" | "asset">("checkpoints");
  const [avExpanded, setAvExpanded] = useState(true);

  // Pan & zoom + Spacebar Pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const openFileInputRef = useRef<HTMLInputElement | null>(null);

  // Interactive wiring
  const [pendingWire, setPendingWire] = useState<PendingWire | null>(null);
  const [mouseCanvasPos, setMouseCanvasPos] = useState({ x: 0, y: 0 });

  // Modals & Diff overlay
  const [showImporter, setShowImporter] = useState(false);
  const [showFloorPlanModal, setShowFloorPlanModal] = useState(false);
  const [showVideoExport, setShowVideoExport] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [cherryPickCp, setCherryPickCp] = useState<Checkpoint | null>(null);
  const [diffCheckpointId, setDiffCheckpointId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // 2-Point Scale Calibration
  const [calibrating, setCalibrating] = useState(false);
  const [calibPoints, setCalibPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [calibDistance, setCalibDistance] = useState("10");

  // Chat input
  const [chatInput, setChatInput] = useState("");

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }

  function logActivity(
    discipline: ActivityLogItem["discipline"],
    action: string,
    details: string
  ) {
    setActivityLog((prev) => [
      {
        id: "log-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        author: activeCrew.name,
        discipline,
        action,
        details,
      },
      ...prev.slice(0, 79),
    ]);
  }

  function resetLayout() {
    setShowToolbar(true);
    setShowLayersPanel(true);
    setShowRightPanel(true);
    setShowSlackPanel(false);
    setShowGridDraftPanel(false);
    setShowDashboardPanel(false);
    setShowMiroPanel(false);
    setShowPhotopeaPanel(false);
    setShowFigJamPanel(false);
    setShowSchematicsEditor(false);
    setShowSchematicsModal(false);
    setShowDrawUpModal(false);
    setActiveStampEmoji(null);
    setSkinnyToolbar(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setResetSignal((s) => s + 1);
    showToast("Workspace layout reset to startup defaults");
  }

  const pushHistory = useCallback(() => {
    setUndoStack((prev) => [
      ...prev.slice(-39),
      {
        nodes: JSON.parse(JSON.stringify(nodes)),
        edges: JSON.parse(JSON.stringify(edges)),
        notes: JSON.parse(JSON.stringify(notes)),
        annotations: JSON.parse(JSON.stringify(annotations)),
        penPaths: JSON.parse(JSON.stringify(penPaths)),
      },
    ]);
    setRedoStack([]);
  }, [nodes, edges, notes, annotations, penPaths]);

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prevSnap = undoStack[undoStack.length - 1];
    const currentSnap: HistorySnapshot = {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
      notes: JSON.parse(JSON.stringify(notes)),
      annotations: JSON.parse(JSON.stringify(annotations)),
      penPaths: JSON.parse(JSON.stringify(penPaths)),
    };
    setRedoStack((r) => [...r, currentSnap]);
    setUndoStack((u) => u.slice(0, -1));
    setNodes(prevSnap.nodes);
    setEdges(prevSnap.edges);
    setNotes(prevSnap.notes);
    setAnnotations(prevSnap.annotations);
    setPenPaths(prevSnap.penPaths);
  }, [undoStack, nodes, edges, notes, annotations, penPaths]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextSnap = redoStack[redoStack.length - 1];
    const currentSnap: HistorySnapshot = {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
      notes: JSON.parse(JSON.stringify(notes)),
      annotations: JSON.parse(JSON.stringify(annotations)),
      penPaths: JSON.parse(JSON.stringify(penPaths)),
    };
    setUndoStack((u) => [...u, currentSnap]);
    setRedoStack((r) => r.slice(0, -1));
    setNodes(nextSnap.nodes);
    setEdges(nextSnap.edges);
    setNotes(nextSnap.notes);
    setAnnotations(nextSnap.annotations);
    setPenPaths(nextSnap.penPaths);
  }, [redoStack, nodes, edges, notes, annotations, penPaths]);

  const importSchematicsToCanvas = useCallback(
    (copiedNodes: CanvasNode[], copiedEdges: CanvasEdge[], sourceLabel = "Schematics Editor") => {
      if (copiedNodes.length === 0) return;
      pushHistory();
      const base = Date.now().toString(36);
      const idMap = new Map<string, string>();
      const newNodes = copiedNodes.map((n, idx) => {
        const nid = `sc-p-${base}-${idx}`;
        idMap.set(n.id, nid);
        const cloned = JSON.parse(JSON.stringify(n)) as CanvasNode;
        return {
          ...cloned,
          id: nid,
          x: (cloned.x || 120) + 40,
          y: (cloned.y || 120) + 40,
          ports: (cloned.ports || []).map((p) => ({ ...p, id: `${nid}-${p.id}` })),
        };
      });
      const newEdges: CanvasEdge[] = copiedEdges
        .map<CanvasEdge | null>((e, idx) => {
          const nf = idMap.get(e.from);
          const nt = idMap.get(e.to);
          if (!nf || !nt) return null;
          const clonedEdge = JSON.parse(JSON.stringify(e)) as CanvasEdge;
          return {
            ...clonedEdge,
            id: `sc-pe-${base}-${idx}`,
            from: nf,
            to: nt,
            fromPortId: clonedEdge.fromPortId ? `${nf}-${clonedEdge.fromPortId}` : undefined,
            toPortId: clonedEdge.toPortId ? `${nt}-${clonedEdge.toPortId}` : undefined,
          };
        })
        .filter((x): x is CanvasEdge => x !== null);
      setNodes((prev) => [...prev, ...newNodes]);
      setEdges((prev) => [...prev, ...newEdges]);
      if (newNodes[0]) setSelectedNodeId(newNodes[0].id);
      logActivity("Audio", `Pasted from ${sourceLabel}`, `${newNodes.length} block(s), ${newEdges.length} wire(s)`);
      showToast(`Pasted ${newNodes.length} schematic block(s) & ${newEdges.length} wire(s)`);
    },
    [pushHistory]
  );

  const pasteSchematicsFromClipboard = useCallback(() => {
    const clip = readSchematicClipboard();
    if (!clip || clip.nodes.length === 0) {
      showToast("Schematic clipboard is empty — open Schematics Editor & copy blocks first");
      return;
    }
    importSchematicsToCanvas(clip.nodes, clip.edges, "Schematic Clipboard");
  }, [importSchematicsToCanvas]);

  useEffect(() => {
    const stored = loadWorkspace(params.projectId);
    setLayers(stored.layers);
    setNodes(stored.nodes);
    setEdges(stored.edges);
    setPenPaths(stored.penPaths || []);
    setFrames(stored.frames || []);
    setStamps(stored.stamps || []);
    setPins(stored.pins || []);
    if (stored.activityLog?.length) setActivityLog(stored.activityLog);
    setNotes(stored.notes);
    setAnnotations(stored.annotations);
    setCheckpoints(stored.checkpoints);
    setUpdates(stored.updates);
    setFloorPlan(stored.floorPlan);
    setSnippets(stored.snippets);
    setHydrated(true);
  }, [params.projectId]);

  useEffect(() => {
    if (!hydrated) return;
    saveWorkspace({
      projectId: params.projectId,
      layers,
      nodes,
      edges,
      penPaths,
      frames,
      stamps,
      pins,
      activityLog,
      notes,
      annotations,
      checkpoints,
      updates,
      floorPlan,
      snippets,
      updatedAt: new Date().toISOString(),
    });
  }, [hydrated, params.projectId, layers, nodes, edges, penPaths, frames, stamps, pins, activityLog, notes, annotations, checkpoints, updates, floorPlan, snippets]);

  // Workshop Timer Countdown
  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setTimerSec((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          showToast("Workshop Timer Finished!");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  // Keyboard shortcuts: Spacebar = Pan, Ctrl+Z = Undo, Ctrl+Shift+Z = Redo, Ctrl+D = Duplicate, Ctrl+O = Open File, Delete = Delete Selected
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space") {
        e.preventDefault();
        setSpaceDown(true);
      } else if (e.key === "/") {
        e.preventDefault();
        setCursorChat({ x: mouseCanvasPos.x || 320, y: mouseCanvasPos.y || 220, text: "" });
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        openFileInputRef.current?.click();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "v" && !showSchematicsModal) {
        const clip = readSchematicClipboard();
        if (clip && clip.nodes.length > 0) {
          e.preventDefault();
          pasteSchematicsFromClipboard();
        }
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        if (selectedNodeId) {
          const orig = nodes.find((n) => n.id === selectedNodeId);
          if (orig) {
            pushHistory();
            const id = "n-" + Date.now().toString(36);
            setNodes((prev) => [...prev, { ...orig, id, x: orig.x + 28, y: orig.y + 28 }]);
            setSelectedNodeId(id);
          }
        }
      } else if (e.key === "Tab" && selectedNodeId) {
        e.preventDefault();
        const parent = nodes.find((n) => n.id === selectedNodeId);
        if (parent) {
          pushHistory();
          const newId = "n-br-" + Date.now().toString(36);
          const child: CanvasNode = {
            ...JSON.parse(JSON.stringify(parent)),
            id: newId,
            label: "New Branch",
            subtitle: "Mind Map Node",
            x: parent.x + parent.width + 90,
            y: parent.y + (edges.filter((ed) => ed.from === parent.id).length % 3) * 85 - 40,
            votes: 0,
          };
          setNodes((prev) => [...prev, child]);
          setEdges((prev) => [
            ...prev,
            {
              id: "e-br-" + Date.now().toString(36),
              from: parent.id,
              to: newId,
              layerId: parent.layerId,
              label: "Branch",
              color: parent.borderColor || "#38bdf8",
              wireStyle: "curve",
            },
          ]);
          setSelectedNodeId(newId);
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedNodeId) {
          pushHistory();
          setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
          setEdges((prev) => prev.filter((ed) => ed.from !== selectedNodeId && ed.to !== selectedNodeId));
          setSelectedNodeId(null);
        } else if (selectedEdgeId) {
          pushHistory();
          setEdges((prev) => prev.filter((ed) => ed.id !== selectedEdgeId));
          setSelectedEdgeId(null);
        }
      }
    }
    function onKeyUp(e: KeyboardEvent) {
      if (e.code === "Space") setSpaceDown(false);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [selectedNodeId, selectedEdgeId, nodes, handleUndo, handleRedo, pushHistory, showSchematicsModal, pasteSchematicsFromClipboard]);

  const visibleLayerIds = useMemo(() => new Set(layers.filter((l) => l.visible).map((l) => l.id)), [layers]);
  const lockedLayerIds = useMemo(() => new Set(layers.filter((l) => l.locked).map((l) => l.id)), [layers]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) || null;
  const diffCheckpoint = checkpoints.find((c) => c.id === diffCheckpointId) || null;

  const logicWarnings = useMemo(() => {
    const warnings: string[] = [];
    edges.forEach((edge) => {
      if (edge.signalType === "dante" && edge.layerId === "layer-lighting") {
        warnings.push(`Wire "${edge.label}": Dante signal routed on Lighting layer — verify converter.`);
      }
      if (edge.signalType === "power" && edge.layerId.startsWith("layer-av")) {
        warnings.push(`Wire "${edge.label}": Power line on AV layer — recommend moving to Electrical.`);
      }
    });
    return warnings;
  }, [edges]);

  const diffNodeIds = useMemo(() => {
    if (!diffCheckpoint) return { added: new Set<string>(), removed: [] as CanvasNode[] };
    const cpIds = new Set(diffCheckpoint.nodes.map((n) => n.id));
    const curIds = new Set(nodes.map((n) => n.id));
    return {
      added: new Set(nodes.filter((n) => !cpIds.has(n.id)).map((n) => n.id)),
      removed: diffCheckpoint.nodes.filter((n) => !curIds.has(n.id)),
    };
  }, [diffCheckpoint, nodes]);

  function clientToCanvas(clientX: number, clientY: number) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: (clientX - rect.left - pan.x) / zoom,
      y: (clientY - rect.top - pan.y) / zoom,
    };
  }

  function toggleLayer(id: string) {
    setLayers((prev) => {
      const target = prev.find((l) => l.id === id);
      if (!target) return prev;
      const nextVisible = !target.visible;
      return prev.map((l) => (l.id === id || l.parentId === id ? { ...l, visible: nextVisible } : l));
    });
  }

  function toggleLock(id: string) {
    setLayers((prev) =>
      prev.map((l) => (l.id === id ? { ...l, locked: !l.locked, lockedBy: !l.locked ? activeCrew.name : undefined } : l))
    );
  }

  function duplicateLayer(layer: LayerItem) {
    pushHistory();
    const newLayerId = `${layer.id}-copy-${Date.now().toString(36)}`;
    const newLayer: LayerItem = { ...layer, id: newLayerId, name: `${layer.name} Copy`, locked: false };
    const clonedNodes = nodes
      .filter((n) => n.layerId === layer.id)
      .map((n, idx) => ({
        ...JSON.parse(JSON.stringify(n)),
        id: `${n.id}-dup-${idx}-${Date.now().toString(36)}`,
        layerId: newLayerId,
        x: n.x + 28,
        y: n.y + 28,
      }));
    setLayers((prev) => [...prev, newLayer]);
    setNodes((prev) => [...prev, ...clonedNodes]);
  }

  function addNode(type: "equipment" | "dsp" | "zone", shape: CanvasNode["shape"] = "rect", atPos?: { x: number; y: number }) {
    pushHistory();
    const id = "n-" + Date.now().toString(36);
    const layerId = type === "dsp" ? "layer-av-audio" : "layer-av-video";
    const labelMap: Record<NonNullable<CanvasNode["shape"]>, string> = {
      rect: type === "dsp" ? "DSP Processor" : "Equipment Block",
      circle: "Zone / Speaker",
      polygon: "Polygon Shape",
      wall: "Architectural Wall",
      image: "Photo Collage",
      text: "Text Label",
      diamond: "Decision?",
      cylinder: "Database / Rack",
      pill: "Start / End",
    };
    const newNode: CanvasNode = {
      id,
      label: labelMap[shape || "rect"],
      subtitle: "Double-click to edit",
      type,
      shape,
      layerId,
      x: atPos ? Math.round(atPos.x - 95) : 220 + (nodes.length % 4) * 70,
      y: atPos ? Math.round(atPos.y - 48) : 160 + (nodes.length % 3) * 60,
      width: shape === "wall" ? 260 : shape === "circle" ? 130 : 200,
      height: shape === "wall" ? 28 : shape === "circle" ? 130 : 102,
      color: type === "dsp" ? "#172554" : "#1e293b",
      borderColor: type === "dsp" ? "#3b82f6" : "#64748b",
      visibleToClient: true,
      procurementStatus: "Ordered",
      internalCostINR: 0,
      clientPriceINR: 0,
      assetCode: `AV-${Math.floor(100 + Math.random() * 900)}`,
      roomName: "Gallery 01",
      ports: DEFAULT_NODE_PORTS.map((p) => ({ ...p, id: `${id}-${p.id}` })),
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(id);
    setSelectedEdgeId(null);
    setTool("select");
    logActivity(type === "dsp" ? "Audio" : "General", `Added ${newNode.label}`, `Layer: ${layerId}`);
  }

  function handleOpenAnyFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type.startsWith("image/") || file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        setFloorPlan({
          name: file.name,
          dataUrl: reader.result,
          fileType: file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "image",
          visible: true,
          opacity: 0.55,
          width: 960,
          height: 620,
          pxPerMeter: null,
          unit: "m",
        });
        showToast(`Opened ${file.name} on canvas`);
      };
      reader.readAsDataURL(file);
    } else {
      setShowImporter(true);
    }
  }

  function handleDropMediaOnNode(e: React.DragEvent, nodeId: string) {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;
    pushHistory();
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        const kind: MediaAttachment["kind"] = file.type.startsWith("video/")
          ? "video"
          : file.type.startsWith("audio/")
            ? "audio"
            : file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")
              ? "pdf"
              : "image";
        const item: MediaAttachment = {
          id: "med-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
          kind,
          name: file.name,
          url: reader.result,
        };
        setNodes((prev) => prev.map((n) => (n.id === nodeId ? { ...n, mediaItems: [...(n.mediaItems || []), item] } : n)));
      };
      reader.readAsDataURL(file);
    });
  }

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      pushHistory();
      const id = "n-img-" + Date.now().toString(36);
      setNodes((prev) => [
        ...prev,
        {
          id,
          label: file.name.replace(/\.[^.]+$/, ""),
          subtitle: "Collage Image",
          type: "zone",
          shape: "image",
          layerId: "layer-av",
          x: 240,
          y: 160,
          width: 240,
          height: 170,
          color: "#0f172a",
          borderColor: "#38bdf8",
          imageUrl: reader.result as string,
          opacity: 1,
          blendMode: "normal",
          visibleToClient: true,
          procurementStatus: "In Stock",
          internalCostINR: 0,
          clientPriceINR: 0,
          ports: DEFAULT_NODE_PORTS.map((p) => ({ ...p, id: `${id}-${p.id}` })),
        },
      ]);
      setSelectedNodeId(id);
    };
    reader.readAsDataURL(file);
  }

  function addStickyNote(atPos?: { x: number; y: number }) {
    pushHistory();
    const id = "sn-" + Date.now().toString(36);
    setNotes((prev) => [
      ...prev,
      {
        id,
        author: `${activeCrew.name} - ${activeColorPreset.name}`,
        authorId: activeCrew.id,
        bgColor: activeColorPreset.bg,
        textColor: activeColorPreset.text,
        text: "Done my 1hr section update!",
        x: atPos ? Math.round(atPos.x - 80) : 220 + (prev.length % 3) * 60,
        y: atPos ? Math.round(atPos.y - 30) : 120 + (prev.length % 3) * 50,
      },
    ]);
    setTool("select");
  }

  function saveCheckpoint() {
    const nextVer = `v1.${checkpoints.length}`;
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const cp: Checkpoint = {
      id: "cp-" + Date.now().toString(36),
      version: nextVer,
      author: activeCrew.name,
      authorColor: activeCrew.color,
      section: "Workspace Snapshot",
      summary: `${nodes.length} blocks • ${edges.length} wires`,
      timestamp: time,
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
      notes: JSON.parse(JSON.stringify(notes)),
    };
    setCheckpoints((prev) => [cp, ...prev]);
    setUpdates((prev) => [
      { id: "u-" + Date.now().toString(36), author: activeCrew.name, color: activeCrew.color, message: `Saved ${nextVer}`, time, checkpointTag: nextVer },
      ...prev,
    ]);
    showToast(`Saved Checkpoint ${nextVer}`);
  }

  function handlePortClick(e: React.MouseEvent, node: CanvasNode, port: NodePort) {
    e.stopPropagation();
    if (lockedLayerIds.has(node.layerId)) return;
    const coords = getPortCoords(node, port);
    if (!pendingWire) {
      const layerMap: Record<NodePort["signal"], string> = {
        video: "layer-av-video",
        audio: "layer-av-audio",
        dante: "layer-av-dante",
        network: "layer-it",
        control: "layer-lighting",
        power: "layer-electrical",
      };
      setPendingWire({
        fromNodeId: node.id,
        fromPortId: port.id,
        x1: coords.x,
        y1: coords.y,
        color: port.color,
        signal: port.signal,
        layerId: layerMap[port.signal] || node.layerId,
      });
      setTool("wire");
    } else {
      if (pendingWire.fromNodeId === node.id) {
        setPendingWire(null);
        return;
      }
      pushHistory();
      const compat = checkPortCompatibility(pendingWire.signal, port.signal);
      if (compat.level === "error") {
        showToast(`⚠️ ${compat.note}`);
      } else if (compat.level === "adapter") {
        showToast(`🟡 ${compat.note}`);
      } else {
        showToast(`🟢 ${compat.note}`);
      }
      const newEdge: CanvasEdge = {
        id: "e-" + Date.now().toString(36),
        from: pendingWire.fromNodeId,
        to: node.id,
        fromPortId: pendingWire.fromPortId,
        toPortId: port.id,
        layerId: pendingWire.layerId,
        label:
          compat.level === "adapter"
            ? `${pendingWire.signal.toUpperCase()} (Adapter)`
            : pendingWire.signal.charAt(0).toUpperCase() + pendingWire.signal.slice(1),
        color: compat.level === "error" ? "#ef4444" : compat.level === "adapter" ? "#eab308" : pendingWire.color,
        signalType: pendingWire.signal,
        wireStyle: activeWireStyle,
        endCap: "arrow",
        resolution: pendingWire.signal === "video" ? "1080p" : undefined,
        labelSide: "top",
        cableId: `CBL-${Math.floor(100 + Math.random() * 900)}`,
      };
      setEdges((prev) => [...prev, newEdge]);
      setPendingWire(null);
      setSelectedEdgeId(newEdge.id);
      setRightTab("asset");
    }
  }

  function createQuickConnection(e: React.FormEvent) {
    e.preventDefault();
    if (!quickConnectNodeId || !qcTargetId) return;
    pushHistory();
    const colorMap: Record<NonNullable<CanvasEdge["signalType"]>, { color: string; layerId: string }> = {
      video: { color: "#eab308", layerId: "layer-av-video" },
      audio: { color: "#ef4444", layerId: "layer-av-audio" },
      dante: { color: "#fb923c", layerId: "layer-av-dante" },
      network: { color: "#818cf8", layerId: "layer-it" },
      speaker: { color: "#34d399", layerId: "layer-av-audio" },
      control: { color: "#facc15", layerId: "layer-lighting" },
      power: { color: "#f87171", layerId: "layer-electrical" },
    };
    const meta = colorMap[qcSignal];
    const newEdge: CanvasEdge = {
      id: "e-" + Date.now().toString(36),
      from: quickConnectNodeId,
      to: qcTargetId,
      layerId: meta.layerId,
      label: qcLabel.trim() || qcSignal.toUpperCase(),
      color: meta.color,
      signalType: qcSignal,
      wireStyle: activeWireStyle,
      resolution: qcSignal === "video" ? qcResolution : undefined,
      labelSide: "right",
    };
    setEdges((prev) => [...prev, newEdge]);
    setQuickConnectNodeId(null);
    setSelectedEdgeId(newEdge.id);
    setRightTab("asset");
    logActivity(qcSignal === "audio" || qcSignal === "speaker" ? "Audio" : qcSignal === "dante" ? "Dante" : qcSignal === "video" ? "Video" : "IT", `Connected ${newEdge.label}`, `Style: ${activeWireStyle}`);
  }

  function handleCanvasPointerDown(e: React.PointerEvent) {
    setOpenMenu(null);
    const pos = clientToCanvas(e.clientX, e.clientY);

    if (calibrating) {
      const next = [...calibPoints, pos];
      if (next.length >= 2) {
        const pxDist = Math.hypot(next[1].x - next[0].x, next[1].y - next[0].y);
        const realDist = parseFloat(calibDistance) || 10;
        if (floorPlan && pxDist > 5) setFloorPlan({ ...floorPlan, pxPerMeter: pxDist / realDist });
        setCalibrating(false);
        setCalibPoints([]);
      } else {
        setCalibPoints(next);
      }
      return;
    }

    if (tool === "pan" || spaceDown) {
      dragRef.current = { kind: "pan", startX: e.clientX, startY: e.clientY, origX: pan.x, origY: pan.y };
      return;
    }

    if (activeStampEmoji) {
      setStamps((prev) => [
        ...prev,
        { id: "stp-" + Date.now().toString(36), emoji: activeStampEmoji, author: activeCrew.name, x: Math.round(pos.x), y: Math.round(pos.y) },
      ]);
      return;
    }

    if (tool === "pen") {
      setDrawingPen([pos]);
      return;
    }

    if (tool === "stamp" && stampSourceNode) {
      pushHistory();
      const id = "n-stamp-" + Date.now().toString(36);
      setNodes((prev) => [
        ...prev,
        {
          ...JSON.parse(JSON.stringify(stampSourceNode)),
          id,
          x: Math.round(pos.x - stampSourceNode.width / 2),
          y: Math.round(pos.y - stampSourceNode.height / 2),
        },
      ]);
      setSelectedNodeId(id);
      return;
    }

    if (tool === "frame") {
      const id = "fr-" + Date.now().toString(36);
      setFrames((prev) => [
        ...prev,
        { id, title: `Frame ${prev.length + 1}`, x: Math.round(pos.x), y: Math.round(pos.y), width: 440, height: 340, color: "#6366f1" },
      ]);
      setTool("select");
      return;
    }
    if (tool === "box") return addNode("equipment", "rect", pos);
    if (tool === "dsp") return addNode("dsp", "rect", pos);
    if (tool === "circle") return addNode("zone", "circle", pos);
    if (tool === "polygon") return addNode("zone", "polygon", pos);
    if (tool === "wall") return addNode("zone", "wall", pos);
    if (tool === "note") return addStickyNote(pos);
    if (tool === "pin") {
      setPins((prev) => [
        ...prev,
        { id: "pin-" + Date.now().toString(36), x: Math.round(pos.x), y: Math.round(pos.y), color: activeColorPreset.bg, label: "Pinned" },
      ]);
      setTool("select");
      return;
    }
    if (tool === "text") {
      pushHistory();
      const id = "txt-" + Date.now().toString(36);
      setAnnotations((prev) => [
        ...prev,
        { id, text: "Zone Label", x: Math.round(pos.x), y: Math.round(pos.y), color: "#e2e8f0", fontSize: 14, bold: true, layerId: "layer-av" },
      ]);
      setSelectedTextId(id);
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setRightTab("asset");
      setTool("select");
      return;
    }

    if (pendingWire) setPendingWire(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setSelectedTextId(null);
    setSelectedNoteId(null);
    setEditingNodeId(null);
  }

  function handlePointerMove(e: React.PointerEvent) {
    const pos = clientToCanvas(e.clientX, e.clientY);
    setMouseCanvasPos(pos);

    if (drawingPen) {
      setDrawingPen((prev) => (prev ? [...prev, pos] : null));
      return;
    }

    const drag = dragRef.current;
    if (!drag) return;

    if (drag.kind === "pan") {
      setPan({ x: drag.origX + (e.clientX - drag.startX), y: drag.origY + (e.clientY - drag.startY) });
      return;
    }
    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;
    const snap = (v: number) => Math.round(v / 8) * 8;

    if (drag.kind === "node" && drag.id) {
      setNodes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, x: snap(drag.origX + dx), y: snap(drag.origY + dy) } : n)));
    } else if (drag.kind === "resize" && drag.id && drag.origW && drag.origH) {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === drag.id ? { ...n, width: Math.max(96, drag.origW! + dx), height: Math.max(24, drag.origH! + dy) } : n
        )
      );
    } else if (drag.kind === "resizeW" && drag.id && drag.origW) {
      setNodes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, width: Math.max(96, drag.origW! + dx) } : n)));
    } else if (drag.kind === "resizeH" && drag.id && drag.origH) {
      setNodes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, height: Math.max(24, drag.origH! + dy) } : n)));
    } else if (drag.kind === "note" && drag.id) {
      setNotes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) } : n)));
    } else if (drag.kind === "pin" && drag.id) {
      setPins((prev) => prev.map((p) => (p.id === drag.id ? { ...p, x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) } : p)));
    } else if (drag.kind === "resizeNote" && drag.id && drag.origW && drag.origH) {
      setNotes((prev) =>
        prev.map((n) =>
          n.id === drag.id ? { ...n, width: Math.max(140, drag.origW! + dx), height: Math.max(84, drag.origH! + dy) } : n
        )
      );
    } else if (drag.kind === "resizeNoteW" && drag.id && drag.origW) {
      setNotes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, width: Math.max(140, drag.origW! + dx) } : n)));
    } else if (drag.kind === "resizeNoteH" && drag.id && drag.origH) {
      setNotes((prev) => prev.map((n) => (n.id === drag.id ? { ...n, height: Math.max(84, drag.origH! + dy) } : n)));
    } else if (drag.kind === "text" && drag.id) {
      setAnnotations((prev) => prev.map((a) => (a.id === drag.id ? { ...a, x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) } : a)));
    } else if (drag.kind === "edgeLabel" && drag.id) {
      setEdges((prev) =>
        prev.map((edge) =>
          edge.id === drag.id ? { ...edge, labelOffsetX: Math.round(drag.origX + dx), labelOffsetY: Math.round(drag.origY + dy) } : edge
        )
      );
    }
  }

  function handlePointerUp() {
    if (drawingPen && drawingPen.length > 1) {
      pushHistory();
      const penStyle = activeWireStyle === "orthogonal" ? "curve" : activeWireStyle;
      setPenPaths((prev) => [
        ...prev,
        {
          id: "pen-" + Date.now().toString(36),
          points: drawingPen,
          style: penStyle,
          color: "#38bdf8",
          strokeWidth: 2.5,
          layerId: "layer-av",
        },
      ]);
    }
    setDrawingPen(null);
    dragRef.current = null;
  }

  function postUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setUpdates((prev) => [
      {
        id: "u-" + Date.now().toString(36),
        author: activeCrew.name,
        color: activeCrew.color,
        message: chatInput.trim(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
      ...prev,
    ]);
    setChatInput("");
  }

  const activeRevision = checkpoints[0]?.version || "v1.0";
  const themeBg =
    theme === "light" ? "bg-slate-100 text-slate-900" : theme === "system" ? "bg-[#1f2124] text-zinc-100" : "bg-[#0b1120] text-slate-100";
  const headerBg =
    theme === "light" ? "bg-white border-slate-300" : theme === "system" ? "bg-[#2b2d30] border-zinc-700" : "bg-[#0f172a] border-slate-800";

  return (
    <div style={{ filter: `brightness(${brightness}%)` }} className={`h-screen w-screen flex flex-col overflow-hidden select-none ${themeBg}`}>
      {/* Hidden File Inputs */}
      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
      <input ref={openFileInputRef} type="file" accept=".json,.csv,.txt,.dxf,.pdf,image/*" className="hidden" onChange={handleOpenAnyFile} />

      {/* Top Photoshop Menu Bar + Undo/Redo + Controls */}
      <header className={`no-print flex items-center justify-between gap-2 px-3 py-1.5 border-b flex-wrap z-40 relative ${headerBg}`}>
        <div className="flex items-center gap-2">
          <Link href="/" className="p-1 rounded-lg hover:bg-slate-700/30" title="Back to Landing Page">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <BuildGridLogo size={22} />
          <span className="text-xs font-bold">BuildGrid</span>

          {/* Photoshop File / Edit / View / Window Menus */}
          <div className="flex items-center gap-0.5 text-[11px] font-medium relative">
            <div className="relative">
              <button onClick={() => setOpenMenu(openMenu === "file" ? null : "file")} className="px-2 py-1 rounded hover:bg-slate-700/30">
                File
              </button>
              {openMenu === "file" && (
                <div className="absolute left-0 top-full mt-1 w-52 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl py-1 text-slate-200 z-50">
                  <button onClick={() => { openFileInputRef.current?.click(); setOpenMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between">
                    <span className="inline-flex items-center gap-1.5"><FolderOpen className="w-3.5 h-3.5" /> Open File...</span>
                    <span className="opacity-50">Ctrl+O</span>
                  </button>
                  <button onClick={() => { setShowImporter(true); setOpenMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">
                    Import AI / DXF / Visio / PDF...
                  </button>
                  <button onClick={() => { saveCheckpoint(); setOpenMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between">
                    <span className="inline-flex items-center gap-1.5"><Save className="w-3.5 h-3.5" /> Save Checkpoint</span>
                    <span className="opacity-50">Ctrl+S</span>
                  </button>
                  <button
                    onClick={() => {
                      saveCustomTemplate({
                        title: `${params.projectId} Template`,
                        subtitle: `${nodes.length} blocks • ${edges.length} wires`,
                        disciplines: ["Custom", "AV"],
                        nodes,
                        edges,
                        layers,
                      });
                      showToast("Saved as reusable Template!");
                      setOpenMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800"
                  >
                    Save Canvas as Template...
                  </button>
                  <div className="border-t border-slate-800 my-1" />
                  <button onClick={() => { window.print(); setOpenMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">
                    Export PDF (WhatsApp)
                  </button>
                  <button onClick={() => { setShowVideoExport(true); setOpenMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800">
                    Export AV1 Walkthrough Video
                  </button>
                </div>
              )}
            </div>

            <div className="relative">
              <button onClick={() => setOpenMenu(openMenu === "edit" ? null : "edit")} className="px-2 py-1 rounded hover:bg-slate-700/30">
                Edit
              </button>
              {openMenu === "edit" && (
                <div className="absolute left-0 top-full mt-1 w-48 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl py-1 text-slate-200 z-50">
                  <button onClick={() => { handleUndo(); setOpenMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between">
                    <span>Undo</span><span className="opacity-50">Ctrl+Z</span>
                  </button>
                  <button onClick={() => { handleRedo(); setOpenMenu(null); }} className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between">
                    <span>Redo</span><span className="opacity-50">Ctrl+Shift+Z</span>
                  </button>
                  <button
                    onClick={() => {
                      if (selectedNode) {
                        pushHistory();
                        const id = "n-" + Date.now().toString(36);
                        setNodes((prev) => [...prev, { ...selectedNode, id, x: selectedNode.x + 28, y: selectedNode.y + 28 }]);
                        setSelectedNodeId(id);
                      }
                      setOpenMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between"
                  >
                    <span>Duplicate</span><span className="opacity-50">Ctrl+D</span>
                  </button>
                  <button
                    onClick={() => {
                      pasteSchematicsFromClipboard();
                      setOpenMenu(null);
                    }}
                    className="w-full px-3 py-1.5 text-left hover:bg-slate-800 flex justify-between text-sky-300"
                  >
                    <span>Paste Schematics</span><span className="opacity-50">Ctrl+V</span>
                  </button>
                </div>
              )}
            </div>

            <button onClick={() => setShowRulers((v) => !v)} className={`px-2 py-1 rounded ${showRulers ? "text-sky-400" : "hover:bg-slate-700/30"}`}>
              <Ruler className="w-3 h-3 inline mr-1" />Rulers
            </button>
            <button onClick={() => setShowGoldenRatio((v) => !v)} className={`px-2 py-1 rounded ${showGoldenRatio ? "text-amber-300" : "hover:bg-slate-700/30"}`}>
              <Compass className="w-3 h-3 inline mr-1" />φ 1.618
            </button>
            <button onClick={() => setShowHelpModal(true)} className="px-2 py-1 rounded hover:bg-slate-700/30">
              <HelpCircle className="w-3 h-3 inline mr-1 text-sky-400" />Help
            </button>
          </div>

          {/* Undo / Redo Arrows */}
          <div className="flex items-center gap-0.5 ml-1 border border-slate-700/70 rounded-lg p-0.5">
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title={`Undo (Ctrl+Z) — ${undoStack.length} step(s)`}
              className="p-1 rounded hover:bg-slate-700/40 disabled:opacity-30"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title={`Redo (Ctrl+Shift+Z) — ${redoStack.length} step(s)`}
              className="p-1 rounded hover:bg-slate-700/40 disabled:opacity-30"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {(tool === "wire" || tool === "pen") && (
            <select
              value={activeWireStyle}
              onChange={(e) => setActiveWireStyle(e.target.value as NonNullable<CanvasEdge["wireStyle"]>)}
              className="px-2 py-1 rounded-lg bg-slate-900 border border-sky-500/60 text-[11px] font-semibold text-sky-300"
              title="Wire / Pen Stroke Style"
            >
              <option value="orthogonal">CAD Stepped</option>
              <option value="straight">Straight Line</option>
              <option value="curve">Smooth Curve</option>
              <option value="arc">Semicircle / Arc</option>
              <option value="zigzag">Zigzag</option>
              <option value="coil">Guitar Cable Coil</option>
            </select>
          )}

          {logicWarnings.length > 0 && (
            <span title={logicWarnings.join("\n")} className="px-2 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-semibold inline-flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> {logicWarnings.length} Logic Tip
            </span>
          )}

          <button
            onClick={() => setProMode((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800/70 border border-slate-700 text-[11px] font-semibold text-slate-200"
          >
            <span className={!proMode ? "text-sky-400" : "text-slate-400"}>Simple</span>
            <span className={`w-7 h-3.5 rounded-full p-0.5 flex items-center ${proMode ? "bg-sky-600 justify-end" : "bg-slate-600 justify-start"}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-white" />
            </span>
            <span className={proMode ? "text-sky-400" : "text-slate-400"}>Pro</span>
          </button>

          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg border border-slate-700/60 text-xs">
            <button onClick={() => setTheme("dark")} className={`p-1 rounded ${theme === "dark" ? "bg-sky-600 text-white" : "opacity-60"}`}><Moon className="w-3 h-3" /></button>
            <button onClick={() => setTheme("system")} className={`p-1 rounded ${theme === "system" ? "bg-sky-600 text-white" : "opacity-60"}`}><Monitor className="w-3 h-3" /></button>
            <button onClick={() => setTheme("light")} className={`p-1 rounded ${theme === "light" ? "bg-sky-600 text-white" : "opacity-60"}`}><Sun className="w-3 h-3" /></button>
            <input type="range" min={65} max={120} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="w-12 accent-sky-500" />
          </div>

          <button
            onClick={() => setClientSnapshotMode((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 ${
              clientSnapshotMode ? "bg-emerald-600/20 border-emerald-500 text-emerald-300" : "border-slate-700 hover:bg-slate-700/30"
            }`}
          >
            <Camera className="w-3.5 h-3.5" /> Snapshot
          </button>

          <button onClick={() => window.print()} className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1">
            <Printer className="w-3.5 h-3.5" /> PDF
          </button>

          {/* Miro Workshop Timer */}
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg border border-slate-700/70 bg-slate-900/60 text-[11px] font-mono">
            <Timer className="w-3 h-3 text-amber-400" />
            <span>{Math.floor(timerSec / 60)}:{String(timerSec % 60).padStart(2, "0")}</span>
            <button onClick={() => setTimerRunning((r) => !r)} className="p-0.5 hover:text-sky-400" title="Start / Pause Timer">
              {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <button onClick={() => { setTimerRunning(false); setTimerSec(300); }} className="text-[9px] opacity-60 hover:opacity-100" title="Reset 5:00">↺</button>
          </div>

          {/* Miro Presentation Mode */}
          <button
            onClick={() => {
              if (frames.length === 0) {
                showToast("Add a Frame first using the Frame tool!");
                return;
              }
              const next = !presenting;
              setPresenting(next);
              if (next) {
                setPresentIdx(0);
                setPan({ x: -frames[0].x + 120, y: -frames[0].y + 80 });
                setZoom(1);
              }
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
              presenting ? "bg-indigo-600 text-white" : "bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-indigo-500/40"
            }`}
          >
            <Play className="w-3 h-3" /> {presenting ? "Exit Present" : "Present"}
          </button>
        </div>

        {/* Right: Crew + Panel Toggles + Share */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center -space-x-1.5 mr-1">
            {CREW_MEMBERS.map((member) => (
              <button
                key={member.id}
                onClick={() => setActiveCrew(member)}
                className={`w-6 h-6 rounded-full ${member.bgClass} text-[10px] font-bold flex items-center justify-center border-2 ${
                  activeCrew.id === member.id ? "border-white scale-110 z-10" : "border-slate-900 opacity-75"
                }`}
              >
                {member.initials}
              </button>
            ))}
          </div>
          <button onClick={() => setShowToolbar((v) => !v)} className="px-1.5 py-1 rounded border border-slate-700 text-[10px]">Tools</button>
          <button onClick={() => setShowLayersPanel((v) => !v)} className="px-1.5 py-1 rounded border border-slate-700 text-[10px]">Layers</button>
          <button onClick={() => setShowRightPanel((v) => !v)} className="px-1.5 py-1 rounded border border-slate-700 text-[10px]">Panels</button>
          <button
            onClick={() => setShowDashboardPanel((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[10px] font-semibold border inline-flex items-center gap-1 ${
              showDashboardPanel ? "bg-emerald-600 text-white border-emerald-500" : "border-slate-700 hover:bg-slate-700/40"
            }`}
            title="Open Activity Dashboard & Daily Report"
          >
            <BarChart3 className="w-3 h-3" /> Report
          </button>
          <button
            onClick={resetLayout}
            className="px-2 py-1 rounded-lg text-[10px] font-semibold border border-slate-700 hover:bg-slate-700/40 inline-flex items-center gap-1"
            title="Reset all floating panel positions & sizes without deleting canvas data"
          >
            <RotateCw className="w-3 h-3" /> Reset
          </button>
          {/* Productivity Toolbox (+ Apps) */}
          <div className="relative">
            <button
              onClick={() => setShowAppsMenu((v) => !v)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-purple-600 hover:bg-purple-500 text-white inline-flex items-center gap-1"
              title="Open Productivity Toolbox (Miro, Photopea, Slack, GridDraft 3D, Report)"
            >
              <LayoutGrid className="w-3.5 h-3.5" /> + Apps
            </button>
            {showAppsMenu && (
              <div className="absolute right-0 top-full mt-1 w-64 rounded-xl bg-slate-900 border border-slate-700 shadow-2xl p-2 text-xs text-slate-200 z-50 space-y-1">
                <div className="px-2 py-1 text-[10px] font-bold uppercase text-slate-400">Productivity Apps &amp; Tools</div>
                <button
                  onClick={() => { setShowDrawUpModal(true); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#0063A3]/25 hover:bg-[#0063A3]/40 border border-[#0063A3]/50 flex items-center justify-between text-sky-100 font-semibold"
                >
                  <span>DrawUp (3D CAD Studio)</span>
                  <span className="text-sky-300 font-bold">Open</span>
                </button>
                <button
                  onClick={() => { setShowSchematicsModal(true); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-sky-600/20 hover:bg-sky-600/35 border border-sky-500/30 flex items-center justify-between text-sky-200 font-semibold"
                >
                  <span>Schematics Editor (Pop-Up)</span>
                  <span className="text-sky-400 font-bold">Open</span>
                </button>
                <button
                  onClick={() => { setShowSchematicsEditor((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Schematics Quick Dock</span>
                  <span className={showSchematicsEditor ? "text-emerald-400 font-bold" : "opacity-50"}>{showSchematicsEditor ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { pasteSchematicsFromClipboard(); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between text-emerald-300"
                >
                  <span>Paste Copied Schematics</span>
                  <span className="text-[10px] opacity-70">Ctrl+V</span>
                </button>
                <button
                  onClick={() => { setShowDashboardPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Activity Dashboard &amp; Report</span>
                  <span className={showDashboardPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showDashboardPanel ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { setShowMiroPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Miro Collaboration Board</span>
                  <span className={showMiroPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showMiroPanel ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { setShowFigJamPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>FigJam Diagramming Studio</span>
                  <span className={showFigJamPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showFigJamPanel ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { setShowPhotopeaPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Photopea Image &amp; FX Studio</span>
                  <span className={showPhotopeaPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showPhotopeaPanel ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { setShowSlackPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>CrewPulse (Slack Hub)</span>
                  <span className={showSlackPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showSlackPanel ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { setShowGridDraftPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>GridDraft 3D (Floor &amp; Furniture)</span>
                  <span className={showGridDraftPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showGridDraftPanel ? "ON" : "Add"}</span>
                </button>
                <div className="border-t border-slate-800 my-1" />
                <button
                  onClick={() => { setShowToolbar((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Photoshop / CAD Toolbar</span>
                  <span className={showToolbar ? "text-emerald-400 font-bold" : "opacity-50"}>{showToolbar ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { setShowLayersPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Discipline Layers (Photoshop)</span>
                  <span className={showLayersPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showLayersPanel ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { setShowRightPanel((v) => !v); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg hover:bg-slate-800 flex items-center justify-between"
                >
                  <span>Checkpoints &amp; Inspector</span>
                  <span className={showRightPanel ? "text-emerald-400 font-bold" : "opacity-50"}>{showRightPanel ? "ON" : "Add"}</span>
                </button>
                <button
                  onClick={() => { resetLayout(); setShowAppsMenu(false); }}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold text-center mt-1"
                >
                  ↺ Reset Workspace Layout
                </button>
              </div>
            )}
          </div>

          <Link href="/c/museum-8f3k9a" className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 hover:bg-blue-500 text-white">
            Share
          </Link>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMsg && (
        <div className="no-print fixed top-14 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-emerald-600 text-white text-xs font-semibold shadow-xl">
          {toastMsg}
        </div>
      )}

      {/* Calibration / Diff Banners */}
      {calibrating && (
        <div className="no-print bg-amber-500/15 border-b border-amber-500/40 px-4 py-1.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-amber-300">Scale Calibration: Click {calibPoints.length === 0 ? "Point A" : "Point B"}</span>
            <input type="number" value={calibDistance} onChange={(e) => setCalibDistance(e.target.value)} className="w-16 px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-xs" />
            <span>meters</span>
          </div>
          <button onClick={() => { setCalibrating(false); setCalibPoints([]); }} className="px-2 py-0.5 rounded bg-slate-800">Cancel</button>
        </div>
      )}

      {tool === "stamp" && (
        <div className="no-print bg-sky-500/15 border-b border-sky-500/40 px-4 py-1 text-xs text-sky-300 flex items-center justify-between">
          <span>
            <strong>Clone Stamp Tool:</strong>{" "}
            {stampSourceNode ? `Sampled "${stampSourceNode.label}" — click anywhere on canvas to stamp clones.` : "Click any existing block to sample it first."}
          </span>
          <button onClick={() => setTool("select")} className="px-2 py-0.5 rounded bg-slate-800 text-white">Done</button>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 relative overflow-hidden">
        {/* Top & Left SketchUp-Style Rulers */}
        {showRulers && (
          <>
            <div className="no-print absolute top-0 left-5 right-0 h-5 bg-slate-900/90 border-b border-slate-700/70 z-10 flex items-end text-[9px] font-mono text-slate-400 overflow-hidden pointer-events-none">
              {Array.from({ length: 24 }).map((_, i) => (
                <div key={i} className="w-[100px] shrink-0 border-l border-slate-700 pl-1">{i * 100}</div>
              ))}
            </div>
            <div className="no-print absolute top-5 left-0 bottom-0 w-5 bg-slate-900/90 border-r border-slate-700/70 z-10 flex flex-col text-[9px] font-mono text-slate-400 overflow-hidden pointer-events-none">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={i} className="h-[100px] shrink-0 border-t border-slate-700 pt-0.5 pl-0.5">{i * 100}</div>
              ))}
            </div>
          </>
        )}

        {/* Floating Draggable Photoshop Toolbar */}
        {showToolbar && (
          <FloatingPanel
            title={skinnyToolbar ? "" : "Tools"}
            defaultX={26}
            defaultY={28}
            defaultW={skinnyToolbar ? 56 : 138}
            minW={44}
            resetSignal={resetSignal}
            theme={theme}
            onClose={() => setShowToolbar(false)}
            headerExtra={
              <button onClick={() => setSkinnyToolbar((v) => !v)} className="text-[9px] px-1 rounded bg-slate-700/50">
                {skinnyToolbar ? "»" : "«"}
              </button>
            }
          >
            <div className="flex flex-col gap-1">
              {(
                [
                  { id: "select", label: "Select", icon: MousePointer2, color: "text-slate-200" },
                  { id: "box", label: "Box", icon: Square, color: "text-sky-400" },
                  { id: "circle", label: "Circle", icon: Circle, color: "text-emerald-400" },
                  { id: "polygon", label: "Polygon", icon: Hexagon, color: "text-violet-400" },
                  { id: "wall", label: "Wall/Line", icon: Minus, color: "text-amber-300" },
                  { id: "frame", label: "Frame", icon: FrameIcon, color: "text-indigo-400" },
                  { id: "pen", label: "Pen / Coil", icon: PenTool, color: "text-pink-400" },
                  { id: "wire", label: "Wire", icon: Cable, color: "text-cyan-400" },
                  { id: "stamp", label: "Clone Stamp", icon: Stamp, color: "text-orange-400" },
                  { id: "dsp", label: "DSP Block", icon: Cpu, color: "text-blue-400" },
                  { id: "note", label: "Sticky Note", icon: StickyIcon, color: "text-amber-400" },
                  { id: "pin", label: "Drawing Pin", icon: Pin, color: "text-rose-400" },
                  { id: "text", label: "Text", icon: Type, color: "text-emerald-300" },
                  { id: "pan", label: "Pan (Space)", icon: Hand, color: "text-slate-300" },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTool(item.id);
                      if (item.id !== "wire") setPendingWire(null);
                    }}
                    className={`px-2 py-1 rounded-lg text-xs flex items-center gap-2 transition ${
                      tool === item.id ? "bg-sky-600 text-white" : "hover:bg-slate-700/40"
                    }`}
                    title={item.label}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${tool === item.id ? "text-white" : item.color}`} />
                    {!skinnyToolbar && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}

              <button onClick={() => imageInputRef.current?.click()} className="px-2 py-1 rounded-lg text-xs flex items-center gap-2 hover:bg-slate-700/40">
                <ImageIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                {!skinnyToolbar && <span>Photo</span>}
              </button>

              <button onClick={() => setShowImporter(true)} className="px-2 py-1 rounded-lg text-xs flex items-center gap-2 hover:bg-slate-700/40">
                <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                {!skinnyToolbar && <span>AI / CAD</span>}
              </button>

              <div className="border-t border-slate-700/50 my-1" />
              <div className="flex items-center justify-between gap-1">
                <button onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))} className="p-1 rounded hover:bg-slate-700/40"><ZoomOut className="w-3.5 h-3.5" /></button>
                {!skinnyToolbar && <span className="text-[10px] opacity-70">{Math.round(zoom * 100)}%</span>}
                <button onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.1).toFixed(2))))} className="p-1 rounded hover:bg-slate-700/40"><ZoomIn className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </FloatingPanel>
        )}

        {/* Floating Draggable Nested Layers Panel */}
        {showLayersPanel && proMode && (
          <FloatingPanel
            title="Layers"
            icon={<Layers className="w-3.5 h-3.5 text-sky-400" />}
            defaultX={26}
            defaultY={490}
            defaultW={250}
            defaultH={235}
            minW={150}
            resetSignal={resetSignal}
            theme={theme}
            onClose={() => setShowLayersPanel(false)}
          >
            <div className="space-y-1.5">
              {layers
                .filter((l) => !l.parentId || avExpanded)
                .map((layer) => (
                  <div
                    key={layer.id}
                    className={`rounded hover:bg-slate-700/30 p-1 space-y-1 ${layer.parentId ? "ml-3" : "font-semibold"}`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {layer.id === "layer-av" && (
                          <button onClick={() => setAvExpanded((v) => !v)}>
                            {avExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                          </button>
                        )}
                        <button onClick={() => toggleLayer(layer.id)} className="flex items-center gap-1.5 truncate">
                          {layer.visible ? <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 opacity-40 shrink-0" />}
                          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: layer.color }} />
                          <span className={`truncate ${layer.visible ? "" : "opacity-40 line-through"}`}>{layer.name}</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button onClick={() => duplicateLayer(layer)} title="Duplicate Layer" className="opacity-60 hover:opacity-100"><CopyPlus className="w-3 h-3" /></button>
                        <button onClick={() => toggleLock(layer.id)} title="Lock Layer" className="opacity-75 hover:opacity-100">
                          {layer.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                    {/* Photoshop-style Layer Opacity & Blend Mode */}
                    <div className="flex items-center gap-1.5 pl-4 text-[10px]">
                      <select
                        value={layer.blendMode || "normal"}
                        onChange={(e) =>
                          setLayers((prev) =>
                            prev.map((l) => (l.id === layer.id ? { ...l, blendMode: e.target.value as LayerItem["blendMode"] } : l))
                          )
                        }
                        className="px-1 py-0.5 rounded bg-slate-950/60 border border-slate-700/70"
                        title="Layer Blend Mode"
                      >
                        <option value="normal">Normal</option>
                        <option value="multiply">Multiply</option>
                        <option value="screen">Screen</option>
                        <option value="overlay">Overlay</option>
                      </select>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={layer.opacity ?? 1}
                        onChange={(e) =>
                          setLayers((prev) =>
                            prev.map((l) => (l.id === layer.id ? { ...l, opacity: Number(e.target.value) } : l))
                          )
                        }
                        title={`Layer Opacity: ${Math.round((layer.opacity ?? 1) * 100)}%`}
                        className="flex-1 accent-sky-500 h-1"
                      />
                    </div>
                  </div>
                ))}
            </div>
          </FloatingPanel>
        )}

        {/* Interactive Pan/Zoom Canvas */}
        <div
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`w-full h-full relative overflow-hidden ${
            tool === "pan" || spaceDown ? "cursor-grab active:cursor-grabbing" : tool === "pen" || calibrating ? "cursor-crosshair" : "cursor-default"
          }`}
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.07) 1px, transparent 1px)",
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "0 0" }} className="absolute inset-0 w-[1800px] h-[1100px]">
            {/* Miro-Style Presentation Frames */}
            {frames.map((frame) => (
              <div
                key={frame.id}
                style={{ left: frame.x, top: frame.y, width: frame.width, height: frame.height, borderColor: frame.color }}
                className="absolute rounded-2xl border-2 border-dashed bg-slate-900/20 pointer-events-none"
              >
                <div className="pointer-events-auto inline-flex items-center gap-2 -mt-7 px-2.5 py-1 rounded-t-lg text-xs font-bold text-white" style={{ backgroundColor: frame.color }}>
                  <input
                    value={frame.title}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => setFrames((prev) => prev.map((f) => (f.id === frame.id ? { ...f, title: e.target.value } : f)))}
                    className="bg-transparent focus:outline-none w-44"
                  />
                  <button
                    onClick={() => setFrames((prev) => prev.filter((f) => f.id !== frame.id))}
                    className="opacity-75 hover:opacity-100 text-[10px]"
                    title="Delete Frame"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}

            {/* Floor Plan Underlay */}
            {floorPlan && floorPlan.visible && (
              <div
                onMouseEnter={() => setFloorPlanHovered(true)}
                onMouseLeave={() => setFloorPlanHovered(false)}
                style={{ opacity: floorPlan.opacity, width: floorPlan.width, height: floorPlan.height }}
                className="absolute top-8 left-44 rounded-lg overflow-hidden border border-slate-700/50"
              >
                {floorPlan.fileType === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={floorPlan.dataUrl} alt={floorPlan.name} className="w-full h-full object-contain" />
                ) : (
                  <object data={floorPlan.dataUrl} type="application/pdf" className="w-full h-full">
                    <div className="p-4 text-xs">PDF Underlay: {floorPlan.name}</div>
                  </object>
                )}
                {floorPlanHovered && floorPlan.fileType === "image" && (
                  <div className="no-print absolute top-3 right-3 w-72 rounded-xl bg-slate-950/95 border border-sky-500/60 p-2 shadow-2xl pointer-events-none">
                    <div className="text-[10px] font-bold text-sky-300 mb-1">Floor Plan Zoom Preview • {floorPlan.name}</div>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={floorPlan.dataUrl} alt={floorPlan.name} className="w-full max-h-44 object-contain rounded" />
                  </div>
                )}
              </div>
            )}

            {/* Golden Ratio (φ = 1.618) Architectural Overlay */}
            {showGoldenRatio && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-45">
                <rect x={160} y={60} width={971} height={600} fill="none" stroke="#f59e0b" strokeWidth={1.5} strokeDasharray="6 4" />
                <line x1={760} y1={60} x2={760} y2={660} stroke="#f59e0b" strokeWidth={1.2} strokeDasharray="4 4" />
                <line x1={760} y1={431} x2={1131} y2={431} stroke="#f59e0b" strokeWidth={1.2} strokeDasharray="4 4" />
                <text x={170} y={80} fill="#fbbf24" fontSize="11" fontWeight="bold">Golden Ratio Guide (φ = 1.618)</text>
              </svg>
            )}

            {/* SVG Wires + Free-Draw Pen Paths (Curves, Arcs, Zigzag, Guitar Cable Coil) */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
              <defs>
                <marker id="fj-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
                  <path d="M0,0 L8,4 L0,8 Z" fill="#a78bfa" />
                </marker>
                <marker id="fj-dot" markerWidth="6" markerHeight="6" refX="3" refY="3">
                  <circle cx="3" cy="3" r="2.5" fill="#38bdf8" />
                </marker>
              </defs>
              {edges
                .filter((e) => visibleLayerIds.has(e.layerId))
                .map((edge, edgeIdx) => {
                  const from = nodes.find((n) => n.id === edge.from);
                  const to = nodes.find((n) => n.id === edge.to);
                  if (!from || !to) return null;
                  const fromPort = from.ports?.find((p) => p.id === edge.fromPortId);
                  const toPort = to.ports?.find((p) => p.id === edge.toPortId);
                  const p1 = getPortCoords(from, fromPort, "right");
                  const p2 = getPortCoords(to, toPort, "left");
                  const parallelOffset = (edgeIdx % 3 - 1) * 10;
                  const pathD = buildWirePath(p1, p2, edge.wireStyle || "orthogonal", parallelOffset);
                  const strokeColor = edge.color;
                  const isSelected = selectedEdgeId === edge.id;

                  const midX = (p1.x + p2.x) / 2 + parallelOffset;
                  const baseLabelX = edge.labelSide === "left" ? midX - 42 : edge.labelSide === "right" ? midX + 42 : midX;
                  const baseLabelY = edge.labelSide === "bottom" ? (p1.y + p2.y) / 2 + 16 : (p1.y + p2.y) / 2 - 8;
                  const labelX = baseLabelX + (edge.labelOffsetX || 0);
                  const labelY = baseLabelY + (edge.labelOffsetY || 0);

                  return (
                    <g key={edge.id} className="pointer-events-auto cursor-pointer">
                      <path d={pathD} fill="none" stroke="transparent" strokeWidth={14} onClick={(ev) => { ev.stopPropagation(); setSelectedEdgeId(edge.id); setSelectedNodeId(null); setRightTab("asset"); }} />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isSelected ? (edge.strokeWidth || 2.25) + 1.5 : edge.strokeWidth || 2.25}
                        markerEnd={edge.endCap === "arrow" ? "url(#fj-arrow)" : edge.endCap === "dot" ? "url(#fj-dot)" : undefined}
                        onClick={(ev) => { ev.stopPropagation(); setSelectedEdgeId(edge.id); setSelectedNodeId(null); setRightTab("asset"); }}
                      />
                      <text
                        x={labelX}
                        y={labelY}
                        fill={strokeColor}
                        fontSize="11"
                        fontWeight="700"
                        textAnchor="middle"
                        className="cursor-move select-none"
                        onPointerDown={(ev) => {
                          ev.stopPropagation();
                          setSelectedEdgeId(edge.id);
                          setSelectedNodeId(null);
                          setRightTab("asset");
                          dragRef.current = { kind: "edgeLabel", id: edge.id, startX: ev.clientX, startY: ev.clientY, origX: edge.labelOffsetX || 0, origY: edge.labelOffsetY || 0 };
                        }}
                      >
                        {edge.label}{edge.resolution ? ` (${edge.resolution})` : ""}
                      </text>
                    </g>
                  );
                })}

              {/* Saved Pen Paths */}
              {penPaths.map((p) => {
                if (p.points.length < 2) return null;
                const d =
                  p.style === "coil" || p.style === "zigzag" || p.style === "arc"
                    ? buildWirePath(p.points[0], p.points[p.points.length - 1], p.style)
                    : p.points.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
                return <path key={p.id} d={d} fill="none" stroke={p.color} strokeWidth={p.strokeWidth} strokeLinecap="round" />;
              })}

              {/* Live Pen Stroke Preview */}
              {drawingPen && drawingPen.length > 1 && (
                <path
                  d={drawingPen.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ")}
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  strokeDasharray="4 3"
                />
              )}

              {pendingWire && (
                <line x1={pendingWire.x1} y1={pendingWire.y1} x2={mouseCanvasPos.x} y2={mouseCanvasPos.y} stroke={pendingWire.color} strokeWidth={2.5} strokeDasharray="5 4" />
              )}
            </svg>

            {/* Nodes with Highlight, Multi-Handle Resize & Auto-Scaling Text */}
            {nodes
              .filter((n) => visibleLayerIds.has(n.layerId) && (activeLevel === "All Levels" || !n.floorLevel || n.floorLevel === activeLevel))
              .map((node) => {
                const isLocked = lockedLayerIds.has(node.layerId);
                const isSelected = selectedNodeId === node.id;
                const isAddedDiff = diffNodeIds.added.has(node.id);
                const ports = node.ports || DEFAULT_NODE_PORTS;
                const fontClass = node.fontFamily === "mono" ? "font-mono" : node.fontFamily === "serif" ? "font-serif" : "font-sans";
                // Auto-adjust text size proportionally to box width & height
                const autoTitlePx = Math.max(10, Math.min(24, Math.round(Math.min(node.width / 13, node.height / 5.5))));
                const autoSubPx = Math.max(9, Math.min(14, Math.round(autoTitlePx * 0.78)));

                return (
                  <div
                    key={node.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropMediaOnNode(e, node.id)}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (tool === "stamp") {
                        setStampSourceNode(node);
                        showToast(`Sampled "${node.label}" for Clone Stamp`);
                        return;
                      }
                      setSelectedNodeId(node.id);
                      setSelectedEdgeId(null);
                      if (isLocked || tool !== "select") return;
                      pushHistory();
                      dragRef.current = { kind: "node", id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y };
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setEditingNodeId(node.id);
                    }}
                    style={{
                      left: node.x,
                      top: node.y,
                      width: node.width,
                      height: node.height,
                      backgroundColor: cleanCardTheme ? "#ffffff" : node.color,
                      color: cleanCardTheme ? "#0f172a" : node.textColor || "#f8fafc",
                      opacity: (node.opacity ?? 1) * (layers.find((l) => l.id === node.layerId)?.opacity ?? 1),
                      mixBlendMode: node.blendMode || layers.find((l) => l.id === node.layerId)?.blendMode || "normal",
                      filter: `brightness(${node.filterBrightness ?? 100}%) contrast(${node.filterContrast ?? 100}%) saturate(${node.filterSaturation ?? 100}%) hue-rotate(${node.filterHue ?? 0}deg) blur(${node.filterBlur ?? 0}px)`,
                      transform: [
                        node.rotation ? `rotate(${node.rotation}deg)` : "",
                        node.flipH ? "scaleX(-1)" : "",
                        node.flipV ? "scaleY(-1)" : "",
                      ]
                        .filter(Boolean)
                        .join(" ") || undefined,
                      boxShadow: extrudedView
                        ? `${Math.round((node.extrudeHeight || 12) * 0.6)}px ${Math.round(node.extrudeHeight || 12)}px 0px rgba(15,23,42,0.85)`
                        : node.dropShadow
                          ? "0 14px 30px rgba(56, 189, 248, 0.35)"
                          : undefined,
                      borderRadius:
                        node.shape === "circle" || node.shape === "pill"
                          ? "9999px"
                          : node.shape === "cylinder"
                            ? "20px / 10px"
                            : "12px",
                      clipPath:
                        node.shape === "diamond"
                          ? "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)"
                          : undefined,
                      borderColor: isAddedDiff ? "#22c55e" : isSelected ? "#38bdf8" : cleanCardTheme ? "#cbd5e1" : node.borderColor || "#475569",
                      borderLeftWidth: cleanCardTheme ? "6px" : undefined,
                      borderLeftColor: cleanCardTheme ? node.borderColor || "#2563eb" : undefined,
                    }}
                    className={`absolute p-2.5 border-2 shadow-xl flex flex-col justify-between ${fontClass} ${
                      isLocked ? "cursor-not-allowed" : "cursor-move"
                    } ${isSelected ? "ring-4 ring-sky-400/40 shadow-sky-500/20" : ""}`}
                  >
                    {node.shape === "image" && node.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={node.imageUrl} alt={node.label} className="w-full h-full object-cover rounded-lg pointer-events-none" />
                    ) : (
                      <div className="overflow-hidden">
                        <div className="flex items-center justify-between text-[9px] uppercase font-bold tracking-wider opacity-80 truncate">
                          <span>{node.assetCode || node.type}</span>
                          <span>{node.procurementStatus}</span>
                        </div>
                        {editingNodeId === node.id ? (
                          <textarea
                            autoFocus
                            value={node.label}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) => setNodes((prev) => prev.map((x) => (x.id === node.id ? { ...x, label: e.target.value } : x)))}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey && node.label.trim().split(/\s+/).length >= 4) {
                                e.preventDefault();
                                setEditingNodeId(null);
                                addNode(node.type === "dsp" ? "dsp" : "equipment", "rect", { x: node.x + node.width + 130, y: node.y + 48 });
                              }
                            }}
                            onBlur={() => setEditingNodeId(null)}
                            rows={2}
                            className="w-full bg-slate-950/60 border border-sky-400 rounded px-1.5 py-0.5 text-xs font-bold mt-1 focus:outline-none"
                          />
                        ) : (
                          <div style={{ fontSize: autoTitlePx }} className="font-bold mt-0.5 leading-tight break-words">
                            {node.label}
                          </div>
                        )}
                        <div style={{ fontSize: autoSubPx }} className="opacity-75 mt-0.5 truncate">
                          {node.subtitle}
                        </div>
                      </div>
                    )}

                    {/* Miro Dot-Vote Pill */}
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, votes: (n.votes || 0) + 1 } : n)));
                      }}
                      title="Vote on this block / idea"
                      className="no-print absolute -bottom-2.5 right-3 z-20 px-1.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-[10px] font-bold text-amber-300 inline-flex items-center gap-1 hover:scale-110 transition"
                    >
                      <ThumbsUp className="w-2.5 h-2.5" /> {node.votes || 0}
                    </button>

                    <BoxMediaAndNote
                      node={node}
                      activeAuthor={activeCrew.name}
                      hideInternalNotes={clientSnapshotMode}
                      onUpdateNode={(patch) => setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, ...patch } : n)))}
                      onQuickConnectClick={(e) => {
                        e.stopPropagation();
                        setQuickConnectNodeId(node.id);
                        const firstOther = nodes.find((x) => x.id !== node.id);
                        setQcTargetId(firstOther?.id || "");
                      }}
                    />

                    {/* Connection Ports */}
                    {ports.map((port) => {
                      const coords = getPortCoords(node, port);
                      return (
                        <button
                          key={port.id}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => handlePortClick(e, node, port)}
                          title={`${port.name} (${port.signal}) — Click to wire`}
                          style={{ left: coords.x - node.x - 5, top: coords.y - node.y - 5, backgroundColor: port.color }}
                          className="no-print absolute w-2.5 h-2.5 rounded-full border border-slate-950 hover:scale-150 transition-transform z-10"
                        />
                      );
                    })}

                    {/* Prominent Resize Handles (Corner + Right + Bottom) */}
                    {isSelected && !isLocked && (
                      <>
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            pushHistory();
                            dragRef.current = { kind: "resize", id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y, origW: node.width, origH: node.height };
                          }}
                          title="Drag to resize width & height"
                          className="no-print absolute -right-2 -bottom-2 w-4 h-4 rounded-sm bg-sky-400 border-2 border-slate-950 cursor-nwse-resize z-30 shadow"
                        />
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            pushHistory();
                            dragRef.current = { kind: "resizeW", id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y, origW: node.width };
                          }}
                          title="Drag to resize width"
                          className="no-print absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-6 rounded-sm bg-sky-400 border border-slate-950 cursor-ew-resize z-30"
                        />
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            pushHistory();
                            dragRef.current = { kind: "resizeH", id: node.id, startX: e.clientX, startY: e.clientY, origX: node.x, origY: node.y, origH: node.height };
                          }}
                          title="Drag to resize height"
                          className="no-print absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-6 h-2.5 rounded-sm bg-sky-400 border border-slate-950 cursor-ns-resize z-30"
                        />
                        {/* FigJam 4-Way Quick-Create (+) Handles */}
                        {(
                          [
                            { dir: "right", cls: "-right-7 top-1/2 -translate-y-1/2", dx: node.width + 90, dy: 0 },
                            { dir: "left", cls: "-left-7 top-1/2 -translate-y-1/2", dx: -(node.width + 90), dy: 0 },
                            { dir: "bottom", cls: "left-1/2 -bottom-7 -translate-x-1/2", dx: 0, dy: node.height + 70 },
                            { dir: "top", cls: "left-1/2 -top-7 -translate-x-1/2", dx: 0, dy: -(node.height + 70) },
                          ] as const
                        ).map((q) => (
                          <button
                            key={q.dir}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              pushHistory();
                              const newId = "fj-q-" + Date.now().toString(36);
                              setNodes((prev) => [
                                ...prev,
                                {
                                  ...JSON.parse(JSON.stringify(node)),
                                  id: newId,
                                  label: "Next Step",
                                  x: node.x + q.dx,
                                  y: node.y + q.dy,
                                  votes: 0,
                                },
                              ]);
                              setEdges((prev) => [
                                ...prev,
                                {
                                  id: "fj-qe-" + Date.now().toString(36),
                                  from: node.id,
                                  to: newId,
                                  layerId: node.layerId,
                                  label: "Flow",
                                  color: "#a78bfa",
                                  wireStyle: "curve",
                                  endCap: "arrow",
                                  strokeWidth: 2.5,
                                },
                              ]);
                              setSelectedNodeId(newId);
                            }}
                            title={`FigJam Quick-Create (${q.dir})`}
                            className={`no-print absolute ${q.cls} w-5 h-5 rounded-full bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center justify-center shadow-lg border border-white/40 z-30`}
                          >
                            +
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                );
              })}

            {/* Draggable, Colorable, Duplicatable Text Annotations */}
            {annotations
              .filter((a) => visibleLayerIds.has(a.layerId))
              .map((ann) => (
                <div
                  key={ann.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    setSelectedTextId(ann.id);
                    setSelectedNodeId(null);
                    setSelectedEdgeId(null);
                    setRightTab("asset");
                    dragRef.current = { kind: "text", id: ann.id, startX: e.clientX, startY: e.clientY, origX: ann.x, origY: ann.y };
                  }}
                  style={{ left: ann.x, top: ann.y }}
                  className={`absolute group flex items-center gap-1 rounded px-1 py-0.5 cursor-move ${
                    selectedTextId === ann.id ? "ring-2 ring-sky-400 bg-slate-900/50" : ""
                  }`}
                >
                  <input
                    value={ann.text}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) => setAnnotations((prev) => prev.map((a) => (a.id === ann.id ? { ...a, text: e.target.value } : a)))}
                    style={{
                      color: ann.color,
                      fontSize: ann.fontSize || 13,
                      fontWeight: ann.bold ? 700 : 600,
                      fontStyle: ann.italic ? "italic" : "normal",
                    }}
                    className="bg-transparent focus:outline-none min-w-[80px]"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      pushHistory();
                      const dupId = "txt-" + Date.now().toString(36);
                      setAnnotations((prev) => [...prev, { ...ann, id: dupId, x: ann.x + 24, y: ann.y + 24 }]);
                      setSelectedTextId(dupId);
                    }}
                    title="Duplicate Text"
                    className="no-print opacity-0 group-hover:opacity-100 p-0.5 rounded bg-slate-800 text-sky-400 text-[10px]"
                  >
                    <CopyPlus className="w-3 h-3" />
                  </button>
                </div>
              ))}

            {/* Standalone Notice-Board Drawing Pins */}
            {pins.map((pin) => (
              <div
                key={pin.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragRef.current = { kind: "pin", id: pin.id, startX: e.clientX, startY: e.clientY, origX: pin.x, origY: pin.y };
                }}
                style={{ left: pin.x - 11, top: pin.y - 24 }}
                className="no-print absolute z-30 cursor-move group flex flex-col items-center"
                title="Drawing Pin — Drag anywhere"
              >
                <PushPinGraphic color={pin.color} />
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setPins((prev) => prev.filter((p) => p.id !== pin.id));
                  }}
                  className="opacity-0 group-hover:opacity-100 -mt-1 px-1 rounded bg-slate-900/90 text-[9px] text-rose-400"
                >
                  ✕
                </button>
              </div>
            ))}

            {/* Pinned, Minimizable, Resizable (Portrait/Landscape) Story Sticky Notes */}
            {!clientSnapshotMode &&
              notes.map((note) => {
                const nw = note.width || 190;
                const nh = note.height || 112;
                const isNoteSelected = selectedNoteId === note.id;

                if (note.minimized) {
                  return (
                    <div
                      key={note.id}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedNoteId(note.id);
                        dragRef.current = { kind: "note", id: note.id, startX: e.clientX, startY: e.clientY, origX: note.x, origY: note.y };
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, minimized: false } : n)));
                      }}
                      style={{ left: note.x, top: note.y }}
                      title={`Pinned note by ${note.author} — Click to expand`}
                      className="no-print absolute z-30 flex items-center gap-1 cursor-pointer group"
                    >
                      <PushPinGraphic color={note.pinColor || note.bgColor} />
                      <span
                        style={{ backgroundColor: note.bgColor, color: note.textColor }}
                        className="px-2 py-0.5 rounded-full text-[10px] font-bold shadow-lg border border-slate-900/40"
                      >
                        {note.author.split(" ")[0]}
                      </span>
                    </div>
                  );
                }

                return (
                  <div
                    key={note.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedNoteId(note.id);
                      pushHistory();
                      dragRef.current = { kind: "note", id: note.id, startX: e.clientX, startY: e.clientY, origX: note.x, origY: note.y };
                    }}
                    style={{ left: note.x, top: note.y, width: nw, height: nh, backgroundColor: note.bgColor, color: note.textColor }}
                    className={`no-print absolute rounded-lg p-2.5 pt-3.5 shadow-2xl text-xs cursor-move group flex flex-col ${
                      isNoteSelected ? "ring-2 ring-sky-400" : ""
                    }`}
                  >
                    {/* Old-School Notice Board Pushpin (Click to Minimize/Pin) */}
                    <button
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, minimized: true } : n)));
                      }}
                      title="Click Drawing Pin to minimize note to pin"
                      className="absolute -top-4 left-1/2 -translate-x-1/2 hover:scale-110 transition-transform z-20"
                    >
                      <PushPinGraphic color={note.pinColor || "#ef4444"} />
                    </button>

                    <div className="flex items-center justify-between font-bold text-[10px] opacity-85 mb-1 shrink-0">
                      <span className="truncate">{note.author}:</span>
                      <div className="flex items-center gap-1">
                        <button
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setFullScreenNoteId(note.id);
                          }}
                          title="Open Full-Screen Story Editor"
                          className="opacity-70 hover:opacity-100"
                        >
                          <Maximize2 className="w-3 h-3" />
                        </button>
                        <button
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, minimized: true } : n)));
                          }}
                          title="Minimize to Pin"
                          className="opacity-70 hover:opacity-100"
                        >
                          −
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            pushHistory();
                            setNotes((prev) => prev.filter((n) => n.id !== note.id));
                          }}
                          className="opacity-0 group-hover:opacity-100"
                        >
                          ✕
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={note.text}
                      onPointerDown={(e) => e.stopPropagation()}
                      onChange={(e) => setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n)))}
                      className="w-full flex-1 bg-transparent resize-none focus:outline-none text-xs leading-snug overflow-y-auto"
                    />

                    {/* Resize Handles (Portrait / Landscape / Custom Size) */}
                    {isNoteSelected && (
                      <>
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            dragRef.current = { kind: "resizeNote", id: note.id, startX: e.clientX, startY: e.clientY, origX: note.x, origY: note.y, origW: nw, origH: nh };
                          }}
                          title="Resize sticky note (portrait or landscape)"
                          className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 rounded-sm bg-sky-400 border border-slate-950 cursor-nwse-resize z-30"
                        />
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            dragRef.current = { kind: "resizeNoteW", id: note.id, startX: e.clientX, startY: e.clientY, origX: note.x, origY: note.y, origW: nw };
                          }}
                          className="absolute -right-1 top-1/2 -translate-y-1/2 w-2 h-5 rounded-sm bg-sky-400 border border-slate-950 cursor-ew-resize z-30"
                        />
                        <div
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            dragRef.current = { kind: "resizeNoteH", id: note.id, startX: e.clientX, startY: e.clientY, origX: note.x, origY: note.y, origH: nh };
                          }}
                          className="absolute left-1/2 -bottom-1 -translate-x-1/2 w-5 h-2 rounded-sm bg-sky-400 border border-slate-950 cursor-ns-resize z-30"
                        />
                      </>
                    )}
                  </div>
                );
              })}
          </div>

          {/* Miro Presentation Mode Slide Navigator */}
          {presenting && frames.length > 0 && (
            <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 py-2 rounded-2xl bg-slate-900/95 border border-indigo-500/60 shadow-2xl text-xs">
              <button
                onClick={() => {
                  const prevIdx = Math.max(0, presentIdx - 1);
                  setPresentIdx(prevIdx);
                  setPan({ x: -frames[prevIdx].x + 120, y: -frames[prevIdx].y + 80 });
                }}
                disabled={presentIdx === 0}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-bold text-indigo-300">
                {frames[presentIdx]?.title} ({presentIdx + 1}/{frames.length})
              </span>
              <button
                onClick={() => {
                  const nextIdx = Math.min(frames.length - 1, presentIdx + 1);
                  setPresentIdx(nextIdx);
                  setPan({ x: -frames[nextIdx].x + 120, y: -frames[nextIdx].y + 80 });
                }}
                disabled={presentIdx === frames.length - 1}
                className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button onClick={() => setPresenting(false)} className="px-2.5 py-1 rounded bg-rose-600 text-white font-semibold">
                Exit
              </button>
            </div>
          )}

            {/* FigJam Reaction Stamps */}
            {stamps.map((stp) => (
              <div
                key={stp.id}
                onClick={(e) => {
                  e.stopPropagation();
                  setStamps((prev) => prev.filter((s) => s.id !== stp.id));
                }}
                title={`${stp.author} stamped ${stp.emoji} (Click to remove)`}
                style={{ left: stp.x - 14, top: stp.y - 14 }}
                className="no-print absolute text-2xl cursor-pointer hover:scale-125 transition-transform z-20 drop-shadow-lg"
              >
                {stp.emoji}
              </div>
            ))}

            {/* FigJam Cursor Chat Bubble ("/" Key) */}
            {cursorChat && (
              <div
                onPointerDown={(e) => e.stopPropagation()}
                style={{ left: cursorChat.x + 12, top: cursorChat.y + 12 }}
                className="no-print absolute z-50 rounded-2xl rounded-tl-none bg-violet-600 text-white px-3 py-1.5 shadow-2xl flex items-center gap-2 text-xs"
              >
                <span className="font-bold opacity-80">{activeCrew.name}:</span>
                <input
                  autoFocus
                  value={cursorChat.text}
                  onChange={(e) => setCursorChat({ ...cursorChat, text: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setCursorChat(null);
                    if (e.key === "Enter" && cursorChat.text.trim()) {
                      setUpdates((prev) => [
                        { id: "u-" + Date.now().toString(36), author: activeCrew.name, color: activeCrew.color, message: `💬 ${cursorChat.text.trim()}`, time: "Now" },
                        ...prev,
                      ]);
                      setCursorChat(null);
                    }
                  }}
                  placeholder="Type cursor chat & Enter..."
                  className="bg-transparent focus:outline-none placeholder:text-violet-200 w-40"
                />
                <button onClick={() => setCursorChat(null)} className="opacity-75 hover:opacity-100">✕</button>
              </div>
            )}

            {/* Print-Only Engineering Title Block */}
          <div className="print-only hidden fixed bottom-4 left-4 right-4 border-2 border-slate-800 bg-white text-slate-900 p-3 rounded-lg text-xs justify-between items-center">
            <div>
              <div className="font-bold text-sm">BuildGrid Studio — AviT Solutions</div>
              <div>Project: {params.projectId} • Visible Layers: {layers.filter((l) => l.visible).map((l) => l.name).join(", ")}</div>
            </div>
            <div className="text-right">
              <div className="font-bold">Revision: {activeRevision}</div>
              <div>{new Date().toLocaleDateString()}</div>
            </div>
          </div>
        </div>

        {/* Floating Draggable/Resizable Right Panel */}
        {showRightPanel && proMode && (
          <FloatingPanel
            title="Studio Panels"
            icon={<GitBranch className="w-3.5 h-3.5 text-sky-400" />}
            defaultX={typeof window !== "undefined" ? Math.max(300, window.innerWidth - 335) : 920}
            defaultY={28}
            defaultW={315}
            defaultH={640}
            minW={180}
            resetSignal={resetSignal}
            theme={theme}
            onClose={() => setShowRightPanel(false)}
          >
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 border-b border-slate-700/60 text-[11px] font-semibold">
                <button onClick={() => setRightTab("checkpoints")} className={`py-1.5 border-b-2 ${rightTab === "checkpoints" ? "border-sky-400 text-sky-400" : "border-transparent opacity-60"}`}>Checkpoints</button>
                <button onClick={() => setRightTab("snippets")} className={`py-1.5 border-b-2 ${rightTab === "snippets" ? "border-sky-400 text-sky-400" : "border-transparent opacity-60"}`}>Snippets</button>
                <button onClick={() => setRightTab("asset")} className={`py-1.5 border-b-2 ${rightTab === "asset" ? "border-sky-400 text-sky-400" : "border-transparent opacity-60"}`}>Inspector</button>
              </div>

              {rightTab === "checkpoints" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold opacity-70 uppercase text-[10px]">Git-Style History</span>
                    <button onClick={saveCheckpoint} className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-[11px] font-semibold text-white">Save 1hr Checkpoint</button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {checkpoints.map((cp, idx) => (
                      <div key={cp.id} className="p-2 rounded-xl border border-slate-700/50 space-y-1">
                        <div className="flex justify-between font-bold text-sky-400">
                          <span>{cp.version} - {cp.section} {idx === 0 && "(Active)"}</span>
                          <span className="text-[10px] opacity-60">{cp.timestamp}</span>
                        </div>
                        <div className="text-[11px] opacity-70">{cp.author} • {cp.summary}</div>
                        <div className="flex gap-1.5 pt-1">
                          <button onClick={() => { pushHistory(); setNodes(JSON.parse(JSON.stringify(cp.nodes))); setEdges(JSON.parse(JSON.stringify(cp.edges))); setNotes(JSON.parse(JSON.stringify(cp.notes))); }} className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 inline-flex items-center gap-1"><RotateCcw className="w-3 h-3" /> Restore</button>
                          <button onClick={() => setCherryPickCp(cp)} className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 inline-flex items-center gap-1"><Copy className="w-3 h-3" /> Steal</button>
                          <button onClick={() => setDiffCheckpointId(diffCheckpointId === cp.id ? null : cp.id)} className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 inline-flex items-center gap-1"><GitCompare className="w-3 h-3" /> Diff</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {rightTab === "snippets" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold opacity-70 uppercase text-[10px]">My Snippets</span>
                    <button
                      disabled={!selectedNode}
                      onClick={() => {
                        if (!selectedNode) return;
                        const { id: _id, ...rest } = selectedNode;
                        setSnippets((prev) => [{ id: "snip-" + Date.now().toString(36), name: `${selectedNode.label} Snippet`, category: "Custom", description: "Saved from canvas", nodes: [{ ...rest, x: 0, y: 0 }], edges: [] }, ...prev]);
                      }}
                      className="px-2 py-1 rounded bg-sky-600 disabled:opacity-40 text-white text-[10px] font-semibold inline-flex items-center gap-1"
                    >
                      <BookmarkPlus className="w-3 h-3" /> Save Selected
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {snippets.map((snip) => (
                      <div key={snip.id} className="p-2 rounded-xl border border-slate-700/50 space-y-1">
                        <div className="font-bold">{snip.name}</div>
                        <div className="text-[11px] opacity-70">{snip.description}</div>
                        <button
                          onClick={() => {
                            pushHistory();
                            const base = Date.now().toString(36);
                            const created = snip.nodes.map((n, i) => ({ ...JSON.parse(JSON.stringify(n)), id: `n-${base}-${i}`, x: 240 + n.x, y: 180 + n.y }));
                            setNodes((prev) => [...prev, ...created]);
                          }}
                          className="w-full py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-semibold"
                        >
                          + Drop into Canvas
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {rightTab === "asset" && (
                <div className="space-y-2.5">
                  {selectedNode ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="font-bold opacity-70 uppercase text-[10px]">Block &amp; Transform</span>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => { pushHistory(); const id = "n-" + Date.now().toString(36); setNodes((prev) => [...prev, { ...selectedNode, id, x: selectedNode.x + 28, y: selectedNode.y + 28 }]); setSelectedNodeId(id); }} className="p-1 rounded hover:bg-slate-700/40 text-sky-400"><CopyPlus className="w-3.5 h-3.5" /></button>
                          <button onClick={() => { pushHistory(); setNodes((prev) => prev.filter((n) => n.id !== selectedNode.id)); setEdges((prev) => prev.filter((e) => e.from !== selectedNode.id && e.to !== selectedNode.id)); setSelectedNodeId(null); }} className="p-1 rounded hover:bg-rose-500/20 text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <input value={selectedNode.label} onChange={(e) => setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n)))} className="w-full px-2 py-1 rounded bg-slate-950/60 border border-slate-700 text-xs font-semibold" />
                      <div className="flex items-center gap-1 flex-wrap">
                        {EMOJI_PALETTE.map((em) => (
                          <button key={em} onClick={() => setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, label: `${em} ${n.label}` } : n)))} className="px-1.5 py-0.5 rounded bg-slate-800/70 hover:bg-slate-700 text-xs">{em}</button>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        <label className="flex flex-col gap-0.5"><span>Fill RGB</span><input type="color" value={selectedNode.color} onChange={(e) => setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, color: e.target.value } : n)))} className="w-full h-6 rounded cursor-pointer" /></label>
                        <label className="flex flex-col gap-0.5"><span>Text RGB</span><input type="color" value={selectedNode.textColor || "#f8fafc"} onChange={(e) => setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, textColor: e.target.value } : n)))} className="w-full h-6 rounded cursor-pointer" /></label>
                        <label className="flex flex-col gap-0.5"><span>Font</span><select value={selectedNode.fontFamily || "sans"} onChange={(e) => setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, fontFamily: e.target.value as CanvasNode["fontFamily"] } : n)))} className="px-1 py-1 rounded bg-slate-950/60 border border-slate-700"><option value="sans">Sans</option><option value="mono">Mono</option><option value="serif">Serif</option></select></label>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <label className="flex flex-col gap-0.5"><span>Rotate ({selectedNode.rotation || 0}°)</span><input type="range" min={-180} max={180} value={selectedNode.rotation || 0} onChange={(e) => setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, rotation: Number(e.target.value) } : n)))} className="accent-sky-500" /></label>
                        <label className="flex flex-col gap-0.5"><span>Opacity ({Math.round((selectedNode.opacity ?? 1) * 100)}%)</span><input type="range" min={0.2} max={1} step={0.05} value={selectedNode.opacity ?? 1} onChange={(e) => setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, opacity: Number(e.target.value) } : n)))} className="accent-sky-500" /></label>
                      </div>

                      {/* Attach Audio, Video, PDF, or Image Directly in Inspector */}
                      <div className="space-y-1.5 pt-1 border-t border-slate-700/60">
                        <div className="text-[10px] font-bold uppercase opacity-70">Attach Media (Audio / Video / PDF / Photo)</div>
                        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                          {(
                            [
                              { label: "+ Audio", accept: "audio/*", kind: "audio" },
                              { label: "+ Video", accept: "video/*", kind: "video" },
                              { label: "+ PDF", accept: "application/pdf,.pdf", kind: "pdf" },
                              { label: "+ Image", accept: "image/*", kind: "image" },
                            ] as const
                          ).map((m) => (
                            <label key={m.kind} className="cursor-pointer py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-center font-semibold text-slate-200">
                              {m.label}
                              <input
                                type="file"
                                accept={m.accept}
                                className="hidden"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    if (typeof reader.result !== "string") return;
                                    const item: MediaAttachment = { id: "med-" + Date.now().toString(36), kind: m.kind, name: f.name, url: reader.result };
                                    setNodes((prev) =>
                                      prev.map((n) =>
                                        n.id === selectedNode.id ? { ...n, mediaItems: [...(n.mediaItems || []), item] } : n
                                      )
                                    );
                                    logActivity(m.kind === "audio" ? "Audio" : m.kind === "video" ? "Video" : "General", `Attached ${m.kind}`, `${f.name} added to ${selectedNode.label}`);
                                  };
                                  reader.readAsDataURL(f);
                                }}
                              />
                            </label>
                          ))}
                        </div>
                        {selectedNode.mediaItems && selectedNode.mediaItems.length > 0 && (
                          <div className="space-y-1 max-h-24 overflow-y-auto">
                            {selectedNode.mediaItems.map((m) => (
                              <div key={m.id} className="flex items-center justify-between px-2 py-1 rounded bg-slate-950/60 border border-slate-800 text-[10px]">
                                <span className="truncate">{m.kind.toUpperCase()}: {m.name}</span>
                                <button
                                  onClick={() =>
                                    setNodes((prev) =>
                                      prev.map((n) =>
                                        n.id === selectedNode.id ? { ...n, mediaItems: (n.mediaItems || []).filter((x) => x.id !== m.id) } : n
                                      )
                                    )
                                  }
                                  className="text-rose-400 ml-1"
                                >
                                  ✕
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </>
                  ) : selectedEdge ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold opacity-70 uppercase text-[10px]">Wire &amp; Signal Tools</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              pushHistory();
                              const id = "e-dup-" + Date.now().toString(36);
                              setEdges((prev) => [
                                ...prev,
                                { ...selectedEdge, id, label: `${selectedEdge.label} Copy`, labelOffsetY: (selectedEdge.labelOffsetY || 0) + 18 },
                              ]);
                              setSelectedEdgeId(id);
                              logActivity(selectedEdge.signalType === "audio" ? "Audio" : "Video", "Duplicated wire", selectedEdge.label);
                            }}
                            title="Duplicate Wire & Text"
                            className="text-sky-400 hover:text-sky-300"
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => { pushHistory(); setEdges((prev) => prev.filter((e) => e.id !== selectedEdge.id)); setSelectedEdgeId(null); }} className="text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <input value={selectedEdge.label} onChange={(e) => setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, label: e.target.value } : x)))} className="w-full px-2 py-1.5 rounded bg-slate-950/60 border border-slate-700 text-xs font-semibold" />
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="flex flex-col gap-0.5"><span className="opacity-70">Wire &amp; Text RGB</span><input type="color" value={selectedEdge.color} onChange={(e) => setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, color: e.target.value } : x)))} className="w-full h-7 rounded cursor-pointer" /></label>
                        <label className="flex flex-col gap-0.5"><span className="opacity-70">Wire Style</span><select value={selectedEdge.wireStyle || "orthogonal"} onChange={(e) => setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, wireStyle: e.target.value as CanvasEdge["wireStyle"] } : x)))} className="px-2 py-1 rounded bg-slate-950/60 border border-slate-700"><option value="orthogonal">CAD Stepped</option><option value="straight">Straight</option><option value="curve">Smooth Curve</option><option value="arc">Semicircle / Arc</option><option value="zigzag">Zigzag</option><option value="coil">Guitar Cable Coil</option></select></label>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="flex flex-col gap-0.5"><span className="opacity-70">Label Side</span><select value={selectedEdge.labelSide || "top"} onChange={(e) => setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, labelSide: e.target.value as CanvasEdge["labelSide"], labelOffsetX: 0, labelOffsetY: 0 } : x)))} className="px-2 py-1 rounded bg-slate-950/60 border border-slate-700"><option value="left">Left</option><option value="right">Right</option><option value="top">Top</option><option value="bottom">Bottom</option></select></label>
                        <label className="flex flex-col gap-0.5"><span className="opacity-70">Resolution</span><select value={selectedEdge.resolution || ""} onChange={(e) => setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, resolution: (e.target.value || undefined) as CanvasEdge["resolution"] } : x)))} className="px-2 py-1 rounded bg-slate-950/60 border border-slate-700"><option value="">N/A</option><option value="480p">480p</option><option value="720p">720p</option><option value="1080p">1080p</option><option value="4K">4K</option></select></label>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="flex flex-col gap-0.5"><span className="opacity-70">End Cap</span><select value={selectedEdge.endCap || "none"} onChange={(e) => setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, endCap: e.target.value as CanvasEdge["endCap"] } : x)))} className="px-2 py-1 rounded bg-slate-950/60 border border-slate-700"><option value="none">None</option><option value="arrow">Arrowhead</option><option value="dot">Dot</option></select></label>
                        <label className="flex flex-col gap-0.5"><span className="opacity-70">Stroke ({selectedEdge.strokeWidth || 2.25}px)</span><input type="range" min={1.5} max={6} step={0.5} value={selectedEdge.strokeWidth || 2.25} onChange={(e) => setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, strokeWidth: Number(e.target.value) } : x)))} className="accent-violet-500 mt-1" /></label>
                      </div>
                    </div>
                  ) : selectedTextId && annotations.find((a) => a.id === selectedTextId) ? (
                    (() => {
                      const ann = annotations.find((a) => a.id === selectedTextId)!;
                      return (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold opacity-70 uppercase text-[10px]">Photoshop Text Tool</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => {
                                  pushHistory();
                                  const dupId = "txt-" + Date.now().toString(36);
                                  setAnnotations((prev) => [...prev, { ...ann, id: dupId, x: ann.x + 24, y: ann.y + 24 }]);
                                  setSelectedTextId(dupId);
                                }}
                                title="Duplicate Text"
                                className="text-sky-400"
                              >
                                <CopyPlus className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  pushHistory();
                                  setAnnotations((prev) => prev.filter((a) => a.id !== ann.id));
                                  setSelectedTextId(null);
                                }}
                                className="text-rose-400"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          <input
                            value={ann.text}
                            onChange={(e) => setAnnotations((prev) => prev.map((a) => (a.id === ann.id ? { ...a, text: e.target.value } : a)))}
                            className="w-full px-2 py-1.5 rounded bg-slate-950/60 border border-slate-700 text-xs font-semibold"
                          />
                          <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                            <label className="flex flex-col gap-0.5">
                              <span>Text RGB</span>
                              <input
                                type="color"
                                value={ann.color}
                                onChange={(e) => setAnnotations((prev) => prev.map((a) => (a.id === ann.id ? { ...a, color: e.target.value } : a)))}
                                className="w-full h-6 rounded cursor-pointer"
                              />
                            </label>
                            <label className="flex flex-col gap-0.5">
                              <span>Size ({ann.fontSize || 13}px)</span>
                              <input
                                type="range"
                                min={10}
                                max={36}
                                value={ann.fontSize || 13}
                                onChange={(e) => setAnnotations((prev) => prev.map((a) => (a.id === ann.id ? { ...a, fontSize: Number(e.target.value) } : a)))}
                                className="accent-sky-500"
                              />
                            </label>
                            <div className="flex items-end gap-1">
                              <button
                                onClick={() => setAnnotations((prev) => prev.map((a) => (a.id === ann.id ? { ...a, bold: !a.bold } : a)))}
                                className={`flex-1 py-1 rounded border font-bold ${ann.bold ? "bg-sky-600 text-white border-sky-500" : "border-slate-700"}`}
                              >
                                B
                              </button>
                              <button
                                onClick={() => setAnnotations((prev) => prev.map((a) => (a.id === ann.id ? { ...a, italic: !a.italic } : a)))}
                                className={`flex-1 py-1 rounded border italic ${ann.italic ? "bg-sky-600 text-white border-sky-500" : "border-slate-700"}`}
                              >
                                I
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="opacity-60">Select any box, wire, or text label to resize, duplicate, edit RGB colors, or attach audio/video/PDFs.</div>
                  )}
                </div>
              )}

              {/* Crew Chat */}
              {!clientSnapshotMode && (
                <div className="border-t border-slate-700/60 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase opacity-70 inline-flex items-center gap-1"><MessageSquare className="w-3 h-3 text-emerald-400" /> Crew Chat</span>
                    <div className="flex gap-1">
                      {AUTHOR_COLOR_PRESETS.map((preset) => (
                        <button key={preset.name} onClick={() => setActiveColorPreset(preset)} style={{ backgroundColor: preset.bg }} className={`w-3 h-3 rounded-full border ${activeColorPreset.name === preset.name ? "border-white scale-110" : "border-slate-700"}`} />
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1 max-h-24 overflow-y-auto">
                    {updates.map((u) => (
                      <div key={u.id} className="p-1.5 rounded bg-slate-950/50 border border-slate-800/70 text-[11px]">
                        <span className="font-bold mr-1" style={{ color: u.color }}>{u.author}:</span>
                        <span>{u.message}</span>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={postUpdate} className="flex gap-1">
                    <input value={chatInput} onChange={(e) => setChatInput(e.target.value)} placeholder="Crew update..." className="flex-1 px-2 py-1 rounded bg-slate-950/60 border border-slate-700 text-[11px]" />
                    <button type="submit" className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold">Send</button>
                  </form>
                </div>
              )}
            </div>
          </FloatingPanel>
        )}
      </div>

      {/* Quick-Connect Wire Pop-up */}
      {quickConnectNodeId && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <form onSubmit={createQuickConnection} className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3 text-xs shadow-2xl">
            <div className="font-bold text-sm">Connect Wire From Box</div>
            <select value={qcTargetId} onChange={(e) => setQcTargetId(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700">
              {nodes.filter((n) => n.id !== quickConnectNodeId).map((n) => (<option key={n.id} value={n.id}>{n.label}</option>))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={qcSignal} onChange={(e) => setQcSignal(e.target.value as NonNullable<CanvasEdge["signalType"]>)} className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700">
                <option value="video">Video Line</option>
                <option value="audio">Audio Line</option>
                <option value="network">Network Line</option>
                <option value="speaker">Speaker Line</option>
                <option value="dante">Dante / AES67</option>
                <option value="control">Control</option>
              </select>
              {qcSignal === "video" && (
                <select value={qcResolution} onChange={(e) => setQcResolution(e.target.value as NonNullable<CanvasEdge["resolution"]>)} className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700">
                  <option value="480p">480p</option><option value="720p">720p</option><option value="1080p">1080p</option><option value="4K">4K</option>
                </select>
              )}
            </div>
            <input value={qcLabel} onChange={(e) => setQcLabel(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setQuickConnectNodeId(null)} className="px-3 py-1.5 rounded-lg bg-slate-800">Cancel</button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-sky-600 text-white font-semibold">Connect</button>
            </div>
          </form>
        </div>
      )}

      {/* Modals */}
      <AiDspImporterModal
        open={showImporter}
        onClose={() => setShowImporter(false)}
        onImportApproved={(newNodes, newEdges, underlay) => {
          pushHistory();
          setNodes((prev) => [...prev, ...newNodes]);
          setEdges((prev) => [...prev, ...newEdges]);
          if (underlay) setFloorPlan(underlay);
        }}
      />
      <FloorPlanModal open={showFloorPlanModal} floorPlan={floorPlan} onClose={() => setShowFloorPlanModal(false)} onSetFloorPlan={setFloorPlan} onStartCalibration={() => { setCalibrating(true); setCalibPoints([]); }} />
      <CheckpointDiffModal checkpoint={cherryPickCp} currentNodes={nodes} currentEdges={edges} currentNotes={notes} onClose={() => setCherryPickCp(null)} onStealNode={(node) => { pushHistory(); setNodes((prev) => [...prev, { ...node, id: "n-steal-" + Date.now().toString(36), x: node.x + 30, y: node.y + 30 }]); }} onStealEdge={(edge) => { pushHistory(); setEdges((prev) => [...prev, { ...edge, id: "e-steal-" + Date.now().toString(36) }]); }} onStealNote={(note) => { pushHistory(); setNotes((prev) => [...prev, { ...note, id: "sn-steal-" + Date.now().toString(36), x: note.x + 25, y: note.y + 25 }]); }} />
      <VideoExportModal open={showVideoExport} onClose={() => setShowVideoExport(false)} />
      <HelpLessonsModal open={showHelpModal} onClose={() => setShowHelpModal(false)} />

      {/* Floating Slack Hub (CrewPulse) */}
      <SlackPanel
        open={showSlackPanel}
        onClose={() => setShowSlackPanel(false)}
        theme={theme}
        activeCrew={activeCrew}
        nodes={nodes}
        onFocusNode={(nodeId) => {
          const target = nodes.find((n) => n.id === nodeId);
          if (target) {
            setSelectedNodeId(target.id);
            setPan({ x: -target.x + 300, y: -target.y + 200 });
          }
        }}
      />

      {/* Floating GridDraft 3D (SketchUp-style Floor Plan, Levels & Furniture) */}
      <GridDraft3DPanel
        open={showGridDraftPanel}
        onClose={() => setShowGridDraftPanel(false)}
        theme={theme}
        levels={levels}
        activeLevel={activeLevel}
        extrudedView={extrudedView}
        onSelectLevel={setActiveLevel}
        onAddLevel={() => {
          const next = `Level ${levels.length}`;
          setLevels((prev) => [...prev, next]);
          setActiveLevel(next);
        }}
        onToggleExtrudedView={() => setExtrudedView((v) => !v)}
        onAddItem={(preset) => {
          pushHistory();
          const id = "gd-" + Date.now().toString(36);
          setNodes((prev) => [
            ...prev,
            {
              id,
              label: preset.label,
              subtitle: `${activeLevel === "All Levels" ? "Ground Floor" : activeLevel} • ${preset.subtitle}`,
              type: "zone",
              shape: preset.shape,
              layerId: "layer-av",
              floorLevel: activeLevel === "All Levels" ? "Ground Floor" : activeLevel,
              extrudeHeight: preset.extrudeHeight,
              x: 240 + (prev.length % 4) * 40,
              y: 180 + (prev.length % 3) * 40,
              width: preset.width,
              height: preset.height,
              color: preset.color,
              borderColor: preset.borderColor,
              visibleToClient: true,
              procurementStatus: "In Stock",
              internalCostINR: 0,
              clientPriceINR: 0,
              ports: DEFAULT_NODE_PORTS.map((p) => ({ ...p, id: `${id}-${p.id}` })),
            },
          ]);
          setSelectedNodeId(id);
          logActivity("Floor Plan", `Dropped ${preset.label}`, `Level: ${activeLevel}`);
        }}
      />

      {/* Activity Dashboard & Daily Step-by-Step Report */}
      <DashboardPanel
        open={showDashboardPanel}
        onClose={() => setShowDashboardPanel(false)}
        resetSignal={resetSignal}
        theme={theme}
        nodes={nodes}
        edges={edges}
        checkpoints={checkpoints}
        activityLog={activityLog}
      />

      {/* Miro Collaboration Board App */}
      <MiroPanel
        open={showMiroPanel}
        onClose={() => setShowMiroPanel(false)}
        resetSignal={resetSignal}
        theme={theme}
        frames={frames}
        nodes={nodes}
        onAddFrame={() => {
          const id = "fr-" + Date.now().toString(36);
          setFrames((prev) => [...prev, { id, title: `Frame ${prev.length + 1}`, x: 120 + prev.length * 40, y: 90, width: 440, height: 340, color: "#6366f1" }]);
          logActivity("Miro", "Added Slide Frame", `Frame ${frames.length + 1}`);
        }}
        onAddMindMapBranch={() => {
          const parent = selectedNode || nodes[0];
          if (!parent) return;
          pushHistory();
          const newId = "n-br-" + Date.now().toString(36);
          setNodes((prev) => [...prev, { ...JSON.parse(JSON.stringify(parent)), id: newId, label: "New Idea Branch", subtitle: "Mind Map", x: parent.x + parent.width + 90, y: parent.y, votes: 0 }]);
          setEdges((prev) => [...prev, { id: "e-br-" + Date.now().toString(36), from: parent.id, to: newId, layerId: parent.layerId, label: "Branch", color: "#38bdf8", wireStyle: "curve" }]);
          setSelectedNodeId(newId);
          logActivity("Miro", "Added Mind Map branch", `From ${parent.label}`);
        }}
        onAddKanbanBoard={() => {
          pushHistory();
          const cols = ["Backlog", "In Progress", "Done"];
          const colors = ["#1e293b", "#172554", "#064e3b"];
          const base = Date.now().toString(36);
          const created = cols.map((col, idx) => ({
            ...DEFAULT_NODE_PORTS,
            id: `kb-${base}-${idx}`,
            label: `${col} Card`,
            subtitle: "Kanban Task",
            type: "zone" as const,
            shape: "rect" as const,
            layerId: "layer-av",
            x: 140 + idx * 240,
            y: 150,
            width: 210,
            height: 110,
            color: colors[idx],
            borderColor: "#38bdf8",
            visibleToClient: true,
            procurementStatus: "Ordered" as const,
            internalCostINR: 0,
            clientPriceINR: 0,
            ports: DEFAULT_NODE_PORTS,
          }));
          setNodes((prev) => [...prev, ...created]);
          logActivity("Miro", "Added Kanban Sprint Board", "Backlog / In Progress / Done");
        }}
        onAddStickyCluster={() => {
          pushHistory();
          const base = Date.now().toString(36);
          setNotes((prev) => [
            ...prev,
            { id: `sn-${base}-1`, author: activeCrew.name, bgColor: "#2563eb", textColor: "#fff", text: "Idea 1", x: 160, y: 120 },
            { id: `sn-${base}-2`, author: activeCrew.name, bgColor: "#059669", textColor: "#fff", text: "Idea 2", x: 350, y: 120 },
            { id: `sn-${base}-3`, author: activeCrew.name, bgColor: "#d97706", textColor: "#fff", text: "Idea 3", x: 540, y: 120 },
          ]);
          logActivity("Miro", "Dropped 3x Sticky Note cluster", "Brainstorm session");
        }}
        onStartPresentation={() => {
          if (frames.length === 0) {
            showToast("Add a Frame first!");
            return;
          }
          setPresenting(true);
          setPresentIdx(0);
          setPan({ x: -frames[0].x + 120, y: -frames[0].y + 80 });
        }}
        onFocusNode={(nodeId) => {
          const target = nodes.find((n) => n.id === nodeId);
          if (target) {
            setSelectedNodeId(target.id);
            setPan({ x: -target.x + 300, y: -target.y + 200 });
          }
        }}
      />

      {/* Photopea Image & FX Studio App */}
      <PhotopeaPanel
        open={showPhotopeaPanel}
        onClose={() => setShowPhotopeaPanel(false)}
        resetSignal={resetSignal}
        theme={theme}
        selectedNode={selectedNode}
        onUpdateNode={(patch) => {
          if (!selectedNode) return;
          setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, ...patch } : n)));
          logActivity("Photopea", "Updated FX / Transform", selectedNode.label);
        }}
        onUploadPhoto={() => imageInputRef.current?.click()}
      />

      {/* FigJam Diagramming Studio App */}
      <FigJamPanel
        open={showFigJamPanel}
        onClose={() => setShowFigJamPanel(false)}
        resetSignal={resetSignal}
        theme={theme}
        activeStampEmoji={activeStampEmoji}
        onSelectStamp={setActiveStampEmoji}
        onTriggerCursorChat={() => setCursorChat({ x: mouseCanvasPos.x || 320, y: mouseCanvasPos.y || 220, text: "" })}
        onAddFigJamShape={(shape, label) => {
          pushHistory();
          const id = "fj-" + Date.now().toString(36);
          setNodes((prev) => [
            ...prev,
            {
              id,
              label,
              subtitle: "FigJam Shape",
              type: "zone",
              shape,
              layerId: "layer-av",
              x: 240 + (prev.length % 4) * 50,
              y: 180 + (prev.length % 3) * 50,
              width: shape === "diamond" ? 170 : 195,
              height: shape === "diamond" ? 115 : 92,
              color: "#1e1b4b",
              borderColor: "#a78bfa",
              visibleToClient: true,
              procurementStatus: "Ordered",
              internalCostINR: 0,
              clientPriceINR: 0,
              ports: DEFAULT_NODE_PORTS.map((p) => ({ ...p, id: `${id}-${p.id}` })),
            },
          ]);
          setSelectedNodeId(id);
          logActivity("Miro", `Added FigJam ${shape}`, label);
        }}
        onImportMermaid={(newNodes, newEdges) => {
          pushHistory();
          setNodes((prev) => [...prev, ...newNodes]);
          setEdges((prev) => [...prev, ...newEdges]);
          logActivity("Miro", "Generated Mermaid.js Flow", `${newNodes.length} shapes, ${newEdges.length} connectors`);
        }}
      />

      {/* Full-Screen Sticky Note Story Editor */}
      {fullScreenNoteId && notes.find((n) => n.id === fullScreenNoteId) && (
        (() => {
          const note = notes.find((n) => n.id === fullScreenNoteId)!;
          return (
            <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6">
              <div
                style={{ backgroundColor: note.bgColor, color: note.textColor }}
                className="w-full max-w-3xl h-[80vh] rounded-2xl p-6 shadow-2xl flex flex-col gap-3 relative"
              >
                <div className="absolute -top-5 left-1/2 -translate-x-1/2">
                  <PushPinGraphic color={note.pinColor || "#ef4444"} />
                </div>
                <div className="flex items-center justify-between border-b border-black/15 pb-2">
                  <div className="font-bold text-sm">{note.author} — Full-Screen Story Note</div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, minimized: true } : n)));
                        setFullScreenNoteId(null);
                      }}
                      className="px-3 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-xs font-semibold"
                    >
                      Minimize to Pin
                    </button>
                    <button
                      onClick={() => setFullScreenNoteId(null)}
                      className="px-3 py-1 rounded-lg bg-black/25 hover:bg-black/40 text-xs font-bold"
                    >
                      Close
                    </button>
                  </div>
                </div>
                <textarea
                  autoFocus
                  value={note.text}
                  onChange={(e) => setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n)))}
                  placeholder="Write your full story, site notes, or specifications..."
                  className="w-full flex-1 bg-transparent resize-none focus:outline-none text-base leading-relaxed"
                />
              </div>
            </div>
          );
        })()
      )}

      {/* Schematics Editor (EasySchematic + X-DRAW AV Suite) */}
      <SchematicsEditorPanel
        open={showSchematicsEditor}
        onClose={() => setShowSchematicsEditor(false)}
        resetSignal={resetSignal}
        theme={theme}
        nodes={nodes}
        edges={edges}
        cleanCardTheme={cleanCardTheme}
        onToggleCleanCardTheme={() => setCleanCardTheme((v) => !v)}
        onDropDevice={(dev) => {
          pushHistory();
          const id = "av-" + Date.now().toString(36);
          setNodes((prev) => [
            ...prev,
            {
              id,
              label: `${dev.brand} ${dev.model}`,
              subtitle: `${dev.locationTag} • ${dev.category}`,
              locationTag: dev.locationTag,
              rackUnits: dev.rackUnits,
              type: ["MIXING CONSOLES", "AUDIO", "PROCESSORS"].includes(dev.category) ? "dsp" : "equipment",
              shape: "rect",
              layerId: ["SOURCES", "SWITCHERS", "DISPLAYS", "PROJECTION", "RECORDING", "CODECS", "LED VIDEO"].includes(dev.category)
                ? "layer-av-video"
                : ["MIXING CONSOLES", "AUDIO", "PROCESSORS", "MICROPHONES", "SPEAKERS", "AMPLIFIERS"].includes(dev.category)
                  ? "layer-av-audio"
                  : "layer-it",
              x: 200 + (prev.length % 4) * 55,
              y: 160 + (prev.length % 3) * 55,
              width: 220,
              height: Math.max(104, dev.ports.length * 16 + 44),
              color: dev.color,
              borderColor: dev.borderColor,
              visibleToClient: true,
              procurementStatus: "Ordered",
              internalCostINR: dev.internalCostINR,
              clientPriceINR: dev.clientPriceINR,
              ports: dev.ports.map((p) => ({ ...p, id: `${id}-${p.id}` })),
            },
          ]);
          setSelectedNodeId(id);
          logActivity("Audio", `Placed ${dev.brand} ${dev.model}`, dev.locationTag);
        }}
        onDropCustomNode={(customNode) => {
          pushHistory();
          setNodes((prev) => [...prev, customNode]);
          setSelectedNodeId(customNode.id);
          logActivity("Audio", `Built custom ${customNode.label}`, customNode.subtitle);
        }}
        onLoadTemplate={(tmplNodes, tmplEdges) => {
          pushHistory();
          setNodes(tmplNodes);
          setEdges(tmplEdges);
          setCleanCardTheme(true);
          logActivity("Audio", "Loaded AV Room Template", `${tmplNodes.length} devices, ${tmplEdges.length} cables`);
        }}
        onFocusNode={(nodeId) => {
          const target = nodes.find((n) => n.id === nodeId);
          if (target) {
            setSelectedNodeId(target.id);
            setPan({ x: -target.x + 300, y: -target.y + 200 });
          }
        }}
      />

      <SchematicsEditorModal
        open={showSchematicsModal}
        onClose={() => setShowSchematicsModal(false)}
        onSendToMainCanvas={(copiedNodes, copiedEdges) => {
          importSchematicsToCanvas(copiedNodes, copiedEdges, "Schematics Editor");
        }}
      />

      {showDrawUpModal && (
        <div className="fixed inset-0 z-[95] bg-slate-950/80 backdrop-blur-sm p-2 md:p-4 flex items-center justify-center">
          <div className="w-full h-full rounded-2xl overflow-hidden shadow-2xl border border-slate-700 bg-white">
            <DrawUpStudioEmbed
              defaultMode="modeler"
              onClose={() => setShowDrawUpModal(false)}
              onSendToBuildGrid={(snapshotPng, summary) => {
                pushHistory();
                const id = "drawup-" + Date.now().toString(36);
                setNodes((prev) => [
                  ...prev,
                  {
                    id,
                    label: summary.projectName || "DrawUp 3D Concept",
                    subtitle: `${summary.objectCount} 3D Entities • DrawUp CAD`,
                    type: "equipment",
                    shape: snapshotPng ? "image" : "rect",
                    layerId: layers[0]?.id || "layer-av-video",
                    x: 240 + (prev.length % 4) * 45,
                    y: 180 + (prev.length % 3) * 45,
                    width: 300,
                    height: 195,
                    color: "#0c4a6e",
                    borderColor: "#0063A3",
                    visibleToClient: true,
                    procurementStatus: "In Stock",
                    internalCostINR: 0,
                    clientPriceINR: 0,
                    imageUrl: snapshotPng || undefined,
                  },
                ]);
                setSelectedNodeId(id);
                setShowDrawUpModal(false);
                showToast(`Imported DrawUp 3D View (${summary.projectName})`);
                logActivity("Floor Plan", `Imported DrawUp 3D Model`, `${summary.objectCount} entities`);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
