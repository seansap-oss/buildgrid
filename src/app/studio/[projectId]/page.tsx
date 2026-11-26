"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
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
} from "lucide-react";
import {
  AUTHOR_COLOR_PRESETS,
  CREW_MEMBERS,
  DEFAULT_NODE_PORTS,
  type CanvasEdge,
  type CanvasNode,
  type Checkpoint,
  type CrewMember,
  type FloorPlanState,
  type LayerItem,
  type MediaAttachment,
  type NodePort,
  type SnippetTemplate,
  type StickyNote,
  type TeamUpdate,
  type TextAnnotation,
} from "@/data/museumPilot";
import { getDefaultWorkspace, loadWorkspace, saveWorkspace } from "@/lib/projectStore";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import { FloatingPanel } from "@/components/studio/FloatingPanel";
import { BoxMediaAndNote } from "@/components/studio/BoxMediaAndNote";
import { AiDspImporterModal } from "@/components/studio/AiDspImporterModal";
import { CheckpointDiffModal } from "@/components/studio/CheckpointDiffModal";
import { FloorPlanModal } from "@/components/studio/FloorPlanModal";
import { VideoExportModal } from "@/components/studio/VideoExportModal";
import { HelpLessonsModal } from "@/components/studio/HelpLessonsModal";

type ToolMode =
  | "select"
  | "box"
  | "circle"
  | "polygon"
  | "wall"
  | "pen"
  | "wire"
  | "note"
  | "dsp"
  | "text"
  | "pan";

interface DragState {
  kind: "node" | "note" | "resize" | "pan" | "edgeLabel";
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

  const [layers, setLayers] = useState<LayerItem[]>(defaults.layers);
  const [nodes, setNodes] = useState<CanvasNode[]>(defaults.nodes);
  const [edges, setEdges] = useState<CanvasEdge[]>(defaults.edges);
  const [notes, setNotes] = useState<StickyNote[]>(defaults.notes);
  const [annotations, setAnnotations] = useState<TextAnnotation[]>(defaults.annotations);
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>(defaults.checkpoints);
  const [updates, setUpdates] = useState<TeamUpdate[]>(defaults.updates);
  const [floorPlan, setFloorPlan] = useState<FloorPlanState | null>(defaults.floorPlan);
  const [snippets, setSnippets] = useState<SnippetTemplate[]>(defaults.snippets);
  const [floorPlanHovered, setFloorPlanHovered] = useState(false);

  const [activeCrew, setActiveCrew] = useState<CrewMember>(CREW_MEMBERS[0]);
  const [activeColorPreset, setActiveColorPreset] = useState(AUTHOR_COLOR_PRESETS[0]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("n-dsp");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);

  // Quick-Connect Popup from box corner
  const [quickConnectNodeId, setQuickConnectNodeId] = useState<string | null>(null);
  const [qcTargetId, setQcTargetId] = useState<string>("");
  const [qcSignal, setQcSignal] = useState<NonNullable<CanvasEdge["signalType"]>>("video");
  const [qcResolution, setQcResolution] = useState<NonNullable<CanvasEdge["resolution"]>>("1080p");
  const [qcLabel, setQcLabel] = useState("Video Line");

  // Floating Photoshop-style panel visibility
  const [showToolbar, setShowToolbar] = useState(true);
  const [showLayersPanel, setShowLayersPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [rightTab, setRightTab] = useState<"checkpoints" | "snippets" | "asset">("checkpoints");
  const [avExpanded, setAvExpanded] = useState(true);

  // Pan & zoom + Spacebar Pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spaceDown, setSpaceDown] = useState(false);
  const dragRef = useRef<DragState | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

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

  // 2-Point Scale Calibration
  const [calibrating, setCalibrating] = useState(false);
  const [calibPoints, setCalibPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [calibDistance, setCalibDistance] = useState("10");

  // Chat input
  const [chatInput, setChatInput] = useState("");

  useEffect(() => {
    const stored = loadWorkspace(params.projectId);
    setLayers(stored.layers);
    setNodes(stored.nodes);
    setEdges(stored.edges);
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
      notes,
      annotations,
      checkpoints,
      updates,
      floorPlan,
      snippets,
      updatedAt: new Date().toISOString(),
    });
  }, [
    hydrated,
    params.projectId,
    layers,
    nodes,
    edges,
    notes,
    annotations,
    checkpoints,
    updates,
    floorPlan,
    snippets,
  ]);

  // Keyboard shortcuts: Spacebar = Pan, Ctrl+D = Duplicate Selected
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (e.code === "Space") {
        e.preventDefault();
        setSpaceDown(true);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d") {
        e.preventDefault();
        if (selectedNodeId) {
          const orig = nodes.find((n) => n.id === selectedNodeId);
          if (orig) {
            const id = "n-" + Date.now().toString(36);
            setNodes((prev) => [...prev, { ...orig, id, x: orig.x + 28, y: orig.y + 28 }]);
            setSelectedNodeId(id);
          }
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
  }, [selectedNodeId, nodes]);

  const visibleLayerIds = useMemo(() => new Set(layers.filter((l) => l.visible).map((l) => l.id)), [layers]);
  const lockedLayerIds = useMemo(() => new Set(layers.filter((l) => l.locked).map((l) => l.id)), [layers]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) || null;
  const diffCheckpoint = checkpoints.find((c) => c.id === diffCheckpointId) || null;

  // Non-blocking Logic Advisor: flags unusual wiring without preventing freeform connections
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

  const diffEdgeIds = useMemo(() => {
    if (!diffCheckpoint) return { added: new Set<string>(), removed: [] as CanvasEdge[] };
    const cpIds = new Set(diffCheckpoint.edges.map((e) => e.id));
    const curIds = new Set(edges.map((e) => e.id));
    return {
      added: new Set(edges.filter((e) => !cpIds.has(e.id)).map((e) => e.id)),
      removed: diffCheckpoint.edges.filter((e) => !curIds.has(e.id)),
    };
  }, [diffCheckpoint, edges]);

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
      prev.map((l) =>
        l.id === id ? { ...l, locked: !l.locked, lockedBy: !l.locked ? activeCrew.name : undefined } : l
      )
    );
  }

  function duplicateLayer(layer: LayerItem) {
    const newLayerId = `${layer.id}-copy-${Date.now().toString(36)}`;
    const newLayer: LayerItem = {
      ...layer,
      id: newLayerId,
      name: `${layer.name} Copy`,
      locked: false,
    };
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

  function addNode(
    type: "equipment" | "dsp" | "zone",
    shape: CanvasNode["shape"] = "rect",
    atPos?: { x: number; y: number }
  ) {
    const id = "n-" + Date.now().toString(36);
    const layerId = type === "dsp" ? "layer-av-audio" : "layer-av-video";
    const labelMap: Record<NonNullable<CanvasNode["shape"]>, string> = {
      rect: type === "dsp" ? "DSP Processor" : "Equipment Block",
      circle: "Zone / Speaker",
      polygon: "Polygon Shape",
      wall: "Architectural Wall",
      image: "Photo Collage",
      text: "Text Label",
    };
    const newNode: CanvasNode = {
      id,
      label: labelMap[shape || "rect"],
      subtitle: "Click inside to edit",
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
  }

  function handleDropMediaOnNode(e: React.DragEvent, nodeId: string) {
    e.preventDefault();
    e.stopPropagation();
    const files = Array.from(e.dataTransfer.files || []);
    if (!files.length) return;

    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== "string") return;
        const url = reader.result;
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
          url,
        };
        setNodes((prev) =>
          prev.map((n) => (n.id === nodeId ? { ...n, mediaItems: [...(n.mediaItems || []), item] } : n))
        );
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
      {
        id: "u-" + Date.now().toString(36),
        author: activeCrew.name,
        color: activeCrew.color,
        message: `Saved ${nextVer} (${cp.summary})`,
        time,
        checkpointTag: nextVer,
      },
      ...prev,
    ]);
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
      const newEdge: CanvasEdge = {
        id: "e-" + Date.now().toString(36),
        from: pendingWire.fromNodeId,
        to: node.id,
        fromPortId: pendingWire.fromPortId,
        toPortId: port.id,
        layerId: pendingWire.layerId,
        label: pendingWire.signal.charAt(0).toUpperCase() + pendingWire.signal.slice(1),
        color: pendingWire.color,
        signalType: pendingWire.signal,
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
      resolution: qcSignal === "video" ? qcResolution : undefined,
      labelSide: "right",
    };
    setEdges((prev) => [...prev, newEdge]);
    setQuickConnectNodeId(null);
    setSelectedEdgeId(newEdge.id);
    setRightTab("asset");
  }

  function handleCanvasPointerDown(e: React.PointerEvent) {
    const pos = clientToCanvas(e.clientX, e.clientY);

    if (calibrating) {
      const next = [...calibPoints, pos];
      if (next.length >= 2) {
        const pxDist = Math.hypot(next[1].x - next[0].x, next[1].y - next[0].y);
        const realDist = parseFloat(calibDistance) || 10;
        if (floorPlan && pxDist > 5) {
          setFloorPlan({ ...floorPlan, pxPerMeter: pxDist / realDist });
        }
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

    if (tool === "box") return addNode("equipment", "rect", pos);
    if (tool === "dsp") return addNode("dsp", "rect", pos);
    if (tool === "circle") return addNode("zone", "circle", pos);
    if (tool === "polygon") return addNode("zone", "polygon", pos);
    if (tool === "wall") return addNode("zone", "wall", pos);
    if (tool === "note") return addStickyNote(pos);
    if (tool === "text") {
      const id = "txt-" + Date.now().toString(36);
      setAnnotations((prev) => [
        ...prev,
        { id, text: "Zone Label", x: Math.round(pos.x), y: Math.round(pos.y), color: "#e2e8f0", layerId: "layer-av" },
      ]);
      setTool("select");
      return;
    }

    if (pendingWire) setPendingWire(null);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    setEditingNodeId(null);
  }

  function handlePointerMove(e: React.PointerEvent) {
    const pos = clientToCanvas(e.clientX, e.clientY);
    setMouseCanvasPos(pos);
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
      setNodes((prev) =>
        prev.map((n) => (n.id === drag.id ? { ...n, x: snap(drag.origX + dx), y: snap(drag.origY + dy) } : n))
      );
    } else if (drag.kind === "resize" && drag.id && drag.origW && drag.origH) {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === drag.id
            ? { ...n, width: Math.max(120, drag.origW! + dx), height: Math.max(24, drag.origH! + dy) }
            : n
        )
      );
    } else if (drag.kind === "note" && drag.id) {
      setNotes((prev) =>
        prev.map((n) => (n.id === drag.id ? { ...n, x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) } : n))
      );
    } else if (drag.kind === "edgeLabel" && drag.id) {
      setEdges((prev) =>
        prev.map((edge) =>
          edge.id === drag.id
            ? { ...edge, labelOffsetX: Math.round(drag.origX + dx), labelOffsetY: Math.round(drag.origY + dy) }
            : edge
        )
      );
    }
  }

  function handlePointerUp() {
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
    <div
      style={{ filter: `brightness(${brightness}%)` }}
      className={`h-screen w-screen flex flex-col overflow-hidden select-none ${themeBg}`}
    >
      {/* Top Photoshop-Style Menu Bar & Controls */}
      <header className={`no-print flex items-center justify-between gap-2 px-3 py-1.5 border-b flex-wrap z-30 ${headerBg}`}>
        <div className="flex items-center gap-2.5">
          <Link href="/" className="p-1 rounded-lg hover:bg-slate-700/30" title="Back to Landing Page">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <BuildGridLogo size={24} />
          <div className="text-xs font-bold tracking-tight">BuildGrid Studio</div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-400 border border-sky-500/30">
            {params.projectId} • {activeRevision}
          </span>

          {/* Classic Menu Strip */}
          {proMode && (
            <div className="hidden xl:flex items-center gap-1 ml-2 text-[11px] font-medium">
              <button onClick={() => setShowRulers((v) => !v)} className={`px-2 py-1 rounded ${showRulers ? "bg-sky-600/20 text-sky-400" : "hover:bg-slate-700/30"}`}>
                <Ruler className="w-3 h-3 inline mr-1" />Rulers
              </button>
              <button onClick={() => setShowGoldenRatio((v) => !v)} className={`px-2 py-1 rounded ${showGoldenRatio ? "bg-amber-500/20 text-amber-300" : "hover:bg-slate-700/30"}`}>
                <Compass className="w-3 h-3 inline mr-1" />φ 1.618
              </button>
              <button onClick={() => setShowFloorPlanModal(true)} className="px-2 py-1 rounded hover:bg-slate-700/30">
                <MapIcon className="w-3 h-3 inline mr-1 text-amber-400" />Floor Plan
              </button>
              <button onClick={() => setShowVideoExport(true)} className="px-2 py-1 rounded hover:bg-slate-700/30">
                <Film className="w-3 h-3 inline mr-1 text-purple-400" />AV1 Video
              </button>
              <button onClick={() => setShowHelpModal(true)} className="px-2 py-1 rounded hover:bg-slate-700/30">
                <HelpCircle className="w-3 h-3 inline mr-1 text-sky-400" />Lessons
              </button>
            </div>
          )}
        </div>

        {/* Center Controls: Simple/Pro, Logic Advisor, Theme/Brightness, Snapshot, PDF */}
        <div className="flex items-center gap-2 flex-wrap">
          {logicWarnings.length > 0 && (
            <span
              title={logicWarnings.join("\n")}
              className="px-2 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[10px] font-semibold inline-flex items-center gap-1 cursor-help"
            >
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

          {/* Theme + Brightness */}
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg border border-slate-700/60 text-xs">
            <button onClick={() => setTheme("dark")} className={`p-1 rounded ${theme === "dark" ? "bg-sky-600 text-white" : "opacity-60"}`} title="Dark">
              <Moon className="w-3 h-3" />
            </button>
            <button onClick={() => setTheme("system")} className={`p-1 rounded ${theme === "system" ? "bg-sky-600 text-white" : "opacity-60"}`} title="Neutral Gray">
              <Monitor className="w-3 h-3" />
            </button>
            <button onClick={() => setTheme("light")} className={`p-1 rounded ${theme === "light" ? "bg-sky-600 text-white" : "opacity-60"}`} title="Light">
              <Sun className="w-3 h-3" />
            </button>
            <input
              type="range"
              min={65}
              max={120}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              title={`Brightness: ${brightness}%`}
              className="w-12 accent-sky-500"
            />
          </div>

          <button
            onClick={() => setClientSnapshotMode((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border inline-flex items-center gap-1 ${
              clientSnapshotMode ? "bg-emerald-600/20 border-emerald-500 text-emerald-300" : "border-slate-700 hover:bg-slate-700/30"
            }`}
          >
            <Camera className="w-3.5 h-3.5" /> Snapshot
          </button>

          <button
            onClick={() => window.print()}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1"
          >
            <Printer className="w-3.5 h-3.5" /> WhatsApp PDF
          </button>
        </div>

        {/* Right: Crew + Panel Toggles + Share */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center -space-x-1.5 mr-1">
            {CREW_MEMBERS.map((member) => (
              <button
                key={member.id}
                onClick={() => setActiveCrew(member)}
                title={`Active engineer: ${member.name}`}
                className={`w-6 h-6 rounded-full ${member.bgClass} text-[10px] font-bold flex items-center justify-center border-2 ${
                  activeCrew.id === member.id ? "border-white scale-110 z-10" : "border-slate-900 opacity-75"
                }`}
              >
                {member.initials}
              </button>
            ))}
          </div>

          <button onClick={() => setShowToolbar((v) => !v)} className="px-1.5 py-1 rounded border border-slate-700 text-[10px]" title="Toggle Toolbar">
            Tools
          </button>
          <button onClick={() => setShowLayersPanel((v) => !v)} className="px-1.5 py-1 rounded border border-slate-700 text-[10px]" title="Toggle Layers">
            Layers
          </button>
          <button onClick={() => setShowRightPanel((v) => !v)} className="px-1.5 py-1 rounded border border-slate-700 text-[10px]" title="Toggle Inspector">
            Panels
          </button>
          <Link href="/c/museum-8f3k9a" className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-600 hover:bg-blue-500 text-white">
            Share
          </Link>
        </div>
      </header>

      {/* Calibration / Diff Banners */}
      {calibrating && (
        <div className="no-print bg-amber-500/15 border-b border-amber-500/40 px-4 py-1.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-amber-300">
              Scale Calibration: Click {calibPoints.length === 0 ? "Point A" : "Point B"} on the floor plan
            </span>
            <input
              type="number"
              value={calibDistance}
              onChange={(e) => setCalibDistance(e.target.value)}
              className="w-16 px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-xs"
            />
            <span>meters</span>
          </div>
          <button onClick={() => { setCalibrating(false); setCalibPoints([]); }} className="px-2 py-0.5 rounded bg-slate-800">
            Cancel
          </button>
        </div>
      )}

      {diffCheckpoint && (
        <div className="no-print bg-slate-900 border-b border-slate-700 px-4 py-1 flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <span className="font-bold text-sky-300 inline-flex items-center gap-1">
              <GitCompare className="w-3.5 h-3.5" /> Diff vs {diffCheckpoint.version}
            </span>
            <span className="text-emerald-400">Green = Added ({diffNodeIds.added.size})</span>
            <span className="text-rose-400">Red = Removed ({diffNodeIds.removed.length})</span>
          </div>
          <button onClick={() => setDiffCheckpointId(null)} className="px-2 py-0.5 rounded bg-slate-800">
            Exit Diff
          </button>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 relative overflow-hidden">
        {/* Top & Left SketchUp-Style Rulers */}
        {showRulers && (
          <>
            <div className="no-print absolute top-0 left-5 right-0 h-5 bg-slate-900/90 border-b border-slate-700/70 z-10 flex items-end text-[9px] font-mono text-slate-400 overflow-hidden pointer-events-none">
              {Array.from({ length: 24 }).map((_, i) => (
                <div key={i} className="w-[100px] shrink-0 border-l border-slate-700 pl-1">
                  {i * 100}
                </div>
              ))}
            </div>
            <div className="no-print absolute top-5 left-0 bottom-0 w-5 bg-slate-900/90 border-r border-slate-700/70 z-10 flex flex-col text-[9px] font-mono text-slate-400 overflow-hidden pointer-events-none">
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={i} className="h-[100px] shrink-0 border-t border-slate-700 pt-0.5 pl-0.5">
                  {i * 100}
                </div>
              ))}
            </div>
          </>
        )}

        {/* Hidden Image Upload Input */}
        <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />

        {/* Floating Draggable Photoshop Toolbar */}
        {showToolbar && (
          <FloatingPanel
            title={skinnyToolbar ? "" : "Tools"}
            defaultX={26}
            defaultY={28}
            defaultW={skinnyToolbar ? 56 : 138}
            minW={52}
            theme={theme}
            onClose={() => setShowToolbar(false)}
            headerExtra={
              <button
                onClick={() => setSkinnyToolbar((v) => !v)}
                className="text-[9px] px-1 rounded bg-slate-700/50 hover:bg-slate-600/60"
                title="Toggle Skinny / Expanded Toolbar"
              >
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
                  { id: "pen", label: "Pen", icon: PenTool, color: "text-pink-400" },
                  { id: "wire", label: "Wire", icon: Cable, color: "text-cyan-400" },
                  { id: "dsp", label: "DSP Block", icon: Cpu, color: "text-blue-400" },
                  { id: "note", label: "Sticky Note", icon: StickyIcon, color: "text-amber-400" },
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
                    className={`px-2 py-1.5 rounded-lg text-xs flex items-center gap-2 transition ${
                      tool === item.id ? "bg-sky-600 text-white" : "hover:bg-slate-700/40"
                    }`}
                    title={item.label}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${tool === item.id ? "text-white" : item.color}`} />
                    {!skinnyToolbar && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}

              <button
                onClick={() => imageInputRef.current?.click()}
                className="px-2 py-1.5 rounded-lg text-xs flex items-center gap-2 hover:bg-slate-700/40"
                title="Add Photo / Collage"
              >
                <ImageIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                {!skinnyToolbar && <span>Photo</span>}
              </button>

              <button
                onClick={() => setShowImporter(true)}
                className="px-2 py-1.5 rounded-lg text-xs flex items-center gap-2 hover:bg-slate-700/40"
                title="AI & DSP Importer"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                {!skinnyToolbar && <span>AI Import</span>}
              </button>

              <div className="border-t border-slate-700/50 my-1" />
              <div className="flex items-center justify-between gap-1">
                <button onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))} className="p-1 rounded hover:bg-slate-700/40">
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                {!skinnyToolbar && <span className="text-[10px] opacity-70">{Math.round(zoom * 100)}%</span>}
                <button onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.1).toFixed(2))))} className="p-1 rounded hover:bg-slate-700/40">
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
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
            defaultY={460}
            defaultW={235}
            defaultH={230}
            theme={theme}
            onClose={() => setShowLayersPanel(false)}
          >
            <div className="space-y-1">
              {layers
                .filter((l) => !l.parentId || avExpanded)
                .map((layer) => (
                  <div
                    key={layer.id}
                    className={`flex items-center justify-between text-xs px-1.5 py-1 rounded hover:bg-slate-700/30 ${
                      layer.parentId ? "ml-3" : "font-semibold"
                    }`}
                  >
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
                      <button onClick={() => duplicateLayer(layer)} title="Duplicate Layer" className="opacity-60 hover:opacity-100">
                        <CopyPlus className="w-3 h-3" />
                      </button>
                      <button onClick={() => toggleLock(layer.id)} title="Lock Layer" className="opacity-75 hover:opacity-100">
                        {layer.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                      </button>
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
            tool === "pan" || spaceDown ? "cursor-grab active:cursor-grabbing" : calibrating ? "cursor-crosshair" : "cursor-default"
          }`}
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(148,163,184,0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.07) 1px, transparent 1px)",
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          <div
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "0 0" }}
            className="absolute inset-0 w-[1800px] h-[1100px]"
          >
            {/* Floor Plan Underlay with Hover Enlarged Preview */}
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
                <text x={170} y={80} fill="#fbbf24" fontSize="11" fontWeight="bold">
                  Golden Ratio Guide (φ = 1.618)
                </text>
              </svg>
            )}

            {/* SVG Wires + Individually Movable Side-Offset Labels */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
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
                  // Slight parallel offset so multiple wires between same nodes never overlap
                  const parallelOffset = (edgeIdx % 3 - 1) * 10;
                  const midX = (p1.x + p2.x) / 2 + parallelOffset;
                  const pathD = `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
                  const isAddedDiff = diffEdgeIds.added.has(edge.id);
                  const strokeColor = isAddedDiff ? "#22c55e" : edge.color;
                  const isSelected = selectedEdgeId === edge.id;

                  const baseLabelX =
                    edge.labelSide === "left"
                      ? midX - 42
                      : edge.labelSide === "right"
                        ? midX + 42
                        : midX;
                  const baseLabelY =
                    edge.labelSide === "bottom" ? (p1.y + p2.y) / 2 + 16 : (p1.y + p2.y) / 2 - 8;
                  const labelX = baseLabelX + (edge.labelOffsetX || 0);
                  const labelY = baseLabelY + (edge.labelOffsetY || 0);
                  const distMeters = floorPlan?.pxPerMeter ? Math.hypot(p2.x - p1.x, p2.y - p1.y) / floorPlan.pxPerMeter : null;

                  return (
                    <g key={edge.id} className="pointer-events-auto cursor-pointer">
                      <path
                        d={pathD}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={14}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelectedEdgeId(edge.id);
                          setSelectedNodeId(null);
                          setRightTab("asset");
                        }}
                      />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 3.5 : 2.25}
                        strokeDasharray={isAddedDiff ? "6 3" : undefined}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelectedEdgeId(edge.id);
                          setSelectedNodeId(null);
                          setRightTab("asset");
                        }}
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
                          dragRef.current = {
                            kind: "edgeLabel",
                            id: edge.id,
                            startX: ev.clientX,
                            startY: ev.clientY,
                            origX: edge.labelOffsetX || 0,
                            origY: edge.labelOffsetY || 0,
                          };
                        }}
                      >
                        {edge.label}
                        {edge.resolution ? ` (${edge.resolution})` : ""}
                        {distMeters ? ` • ${distMeters.toFixed(1)}m` : ""}
                      </text>
                    </g>
                  );
                })}

              {pendingWire && (
                <line
                  x1={pendingWire.x1}
                  y1={pendingWire.y1}
                  x2={mouseCanvasPos.x}
                  y2={mouseCanvasPos.y}
                  stroke={pendingWire.color}
                  strokeWidth={2.5}
                  strokeDasharray="5 4"
                />
              )}
            </svg>

            {/* Nodes (Equipment, DSP, Vector Shapes, Photo Collage, Drop Target) */}
            {nodes
              .filter((n) => visibleLayerIds.has(n.layerId))
              .map((node) => {
                const isLocked = lockedLayerIds.has(node.layerId);
                const isSelected = selectedNodeId === node.id;
                const isAddedDiff = diffNodeIds.added.has(node.id);
                const ports = node.ports || DEFAULT_NODE_PORTS;
                const fontClass =
                  node.fontFamily === "mono"
                    ? "font-mono"
                    : node.fontFamily === "serif"
                      ? "font-serif"
                      : "font-sans";

                return (
                  <div
                    key={node.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => handleDropMediaOnNode(e, node.id)}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedNodeId(node.id);
                      setSelectedEdgeId(null);
                      if (isLocked || tool !== "select") return;
                      dragRef.current = {
                        kind: "node",
                        id: node.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: node.x,
                        origY: node.y,
                      };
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
                      backgroundColor: node.color,
                      color: node.textColor || "#f8fafc",
                      opacity: node.opacity ?? 1,
                      mixBlendMode: node.blendMode || "normal",
                      transform: node.rotation ? `rotate(${node.rotation}deg)` : undefined,
                      borderRadius: node.shape === "circle" ? "9999px" : "12px",
                      borderColor: isAddedDiff
                        ? "#22c55e"
                        : isSelected
                          ? "#38bdf8"
                          : node.borderColor || "#475569",
                    }}
                    className={`absolute p-3 border-2 shadow-xl flex flex-col justify-between ${fontClass} ${
                      isLocked ? "cursor-not-allowed" : "cursor-move"
                    } ${isSelected ? "ring-2 ring-sky-400/30" : ""}`}
                  >
                    {node.shape === "image" && node.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={node.imageUrl} alt={node.label} className="w-full h-full object-cover rounded-lg pointer-events-none" />
                    ) : (
                      <div>
                        <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-wider opacity-80">
                          <span>{node.assetCode || node.type}</span>
                          <span>{node.procurementStatus}</span>
                        </div>
                        {editingNodeId === node.id ? (
                          <textarea
                            autoFocus
                            value={node.label}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) =>
                              setNodes((prev) => prev.map((x) => (x.id === node.id ? { ...x, label: e.target.value } : x)))
                            }
                            onKeyDown={(e) => {
                              // Typing ~4 words and pressing Enter starts the next box quickly
                              if (e.key === "Enter" && !e.shiftKey && node.label.trim().split(/\s+/).length >= 4) {
                                e.preventDefault();
                                setEditingNodeId(null);
                                addNode(node.type === "dsp" ? "dsp" : "equipment", "rect", {
                                  x: node.x + node.width + 130,
                                  y: node.y + 48,
                                });
                              }
                            }}
                            onBlur={() => setEditingNodeId(null)}
                            rows={2}
                            className="w-full bg-slate-950/60 border border-sky-400 rounded px-1.5 py-0.5 text-xs font-bold mt-1 focus:outline-none"
                          />
                        ) : (
                          <div className="text-sm font-bold mt-1 leading-tight">{node.label}</div>
                        )}
                        <div className="text-[11px] opacity-75 mt-0.5 truncate">{node.subtitle}</div>
                      </div>
                    )}

                    {/* Per-Box Corner Blinking Sticky Note + Side Media Rail + Quick Wire Icon */}
                    <BoxMediaAndNote
                      node={node}
                      activeAuthor={activeCrew.name}
                      hideInternalNotes={clientSnapshotMode}
                      onUpdateNode={(patch) =>
                        setNodes((prev) => prev.map((n) => (n.id === node.id ? { ...n, ...patch } : n)))
                      }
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

                    {/* Resize Handle */}
                    {isSelected && !isLocked && (
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          dragRef.current = {
                            kind: "resize",
                            id: node.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: node.x,
                            origY: node.y,
                            origW: node.width,
                            origH: node.height,
                          };
                        }}
                        className="no-print absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 rounded-sm bg-sky-400 border border-slate-950 cursor-nwse-resize"
                      />
                    )}
                  </div>
                );
              })}

            {/* Text Annotations */}
            {annotations
              .filter((a) => visibleLayerIds.has(a.layerId))
              .map((ann) => (
                <input
                  key={ann.id}
                  value={ann.text}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setAnnotations((prev) => prev.map((a) => (a.id === ann.id ? { ...a, text: e.target.value } : a)))
                  }
                  style={{ left: ann.x, top: ann.y, color: ann.color }}
                  className="absolute bg-transparent border border-transparent focus:border-slate-500 rounded px-1.5 py-0.5 text-xs font-semibold focus:outline-none"
                />
              ))}

            {/* Floating Canvas Sticky Notes */}
            {!clientSnapshotMode &&
              notes.map((note) => (
                <div
                  key={note.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    dragRef.current = {
                      kind: "note",
                      id: note.id,
                      startX: e.clientX,
                      startY: e.clientY,
                      origX: note.x,
                      origY: note.y,
                    };
                  }}
                  style={{ left: note.x, top: note.y, backgroundColor: note.bgColor, color: note.textColor }}
                  className="no-print absolute w-44 rounded-lg p-2.5 shadow-2xl text-xs cursor-move group"
                >
                  <div className="flex items-center justify-between font-bold text-[10px] opacity-85 mb-1">
                    <span>{note.author}:</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setNotes((prev) => prev.filter((n) => n.id !== note.id));
                      }}
                      className="opacity-0 group-hover:opacity-100"
                    >
                      ✕
                    </button>
                  </div>
                  <textarea
                    value={note.text}
                    onPointerDown={(e) => e.stopPropagation()}
                    onChange={(e) =>
                      setNotes((prev) => prev.map((n) => (n.id === note.id ? { ...n, text: e.target.value } : n)))
                    }
                    rows={2}
                    className="w-full bg-transparent resize-none focus:outline-none text-xs leading-snug"
                  />
                </div>
              ))}
          </div>

          {/* Print-Only Engineering Title Block */}
          <div className="print-only hidden fixed bottom-4 left-4 right-4 border-2 border-slate-800 bg-white text-slate-900 p-3 rounded-lg text-xs justify-between items-center">
            <div>
              <div className="font-bold text-sm">BuildGrid Studio — AviT Solutions</div>
              <div>
                Project: {params.projectId} • Visible Layers:{" "}
                {layers.filter((l) => l.visible).map((l) => l.name).join(", ")}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold">Revision: {activeRevision}</div>
              <div>{new Date().toLocaleDateString()}</div>
            </div>
          </div>
        </div>

        {/* Floating Draggable/Resizable Right Panel: Checkpoints, Snippets, Inspector & Crew Chat */}
        {showRightPanel && proMode && (
          <FloatingPanel
            title="Studio Panels"
            icon={<GitBranch className="w-3.5 h-3.5 text-sky-400" />}
            defaultX={typeof window !== "undefined" ? Math.max(300, window.innerWidth - 335) : 920}
            defaultY={28}
            defaultW={315}
            defaultH={640}
            theme={theme}
            onClose={() => setShowRightPanel(false)}
          >
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 border-b border-slate-700/60 text-[11px] font-semibold">
                <button
                  onClick={() => setRightTab("checkpoints")}
                  className={`py-1.5 border-b-2 ${rightTab === "checkpoints" ? "border-sky-400 text-sky-400" : "border-transparent opacity-60"}`}
                >
                  Checkpoints
                </button>
                <button
                  onClick={() => setRightTab("snippets")}
                  className={`py-1.5 border-b-2 ${rightTab === "snippets" ? "border-sky-400 text-sky-400" : "border-transparent opacity-60"}`}
                >
                  Snippets
                </button>
                <button
                  onClick={() => setRightTab("asset")}
                  className={`py-1.5 border-b-2 ${rightTab === "asset" ? "border-sky-400 text-sky-400" : "border-transparent opacity-60"}`}
                >
                  Inspector
                </button>
              </div>

              {rightTab === "checkpoints" && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold opacity-70 uppercase text-[10px]">Git-Style History</span>
                    <button onClick={saveCheckpoint} className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-500 text-[11px] font-semibold text-white">
                      Save 1hr Checkpoint
                    </button>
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
                          <button
                            onClick={() => {
                              setNodes(JSON.parse(JSON.stringify(cp.nodes)));
                              setEdges(JSON.parse(JSON.stringify(cp.edges)));
                              setNotes(JSON.parse(JSON.stringify(cp.notes)));
                            }}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" /> Restore
                          </button>
                          <button
                            onClick={() => setCherryPickCp(cp)}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 inline-flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" /> Steal
                          </button>
                          <button
                            onClick={() => setDiffCheckpointId(diffCheckpointId === cp.id ? null : cp.id)}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200 inline-flex items-center gap-1"
                          >
                            <GitCompare className="w-3 h-3" /> Diff
                          </button>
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
                        setSnippets((prev) => [
                          {
                            id: "snip-" + Date.now().toString(36),
                            name: `${selectedNode.label} Snippet`,
                            category: "Custom",
                            description: "Saved from canvas",
                            nodes: [{ ...rest, x: 0, y: 0 }],
                            edges: [],
                          },
                          ...prev,
                        ]);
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
                            const base = Date.now().toString(36);
                            const created = snip.nodes.map((n, i) => ({
                              ...JSON.parse(JSON.stringify(n)),
                              id: `n-${base}-${i}`,
                              x: 240 + n.x,
                              y: 180 + n.y,
                            }));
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
                          <button
                            onClick={() => {
                              const id = "n-" + Date.now().toString(36);
                              setNodes((prev) => [...prev, { ...selectedNode, id, x: selectedNode.x + 28, y: selectedNode.y + 28 }]);
                              setSelectedNodeId(id);
                            }}
                            title="Duplicate (Ctrl+D)"
                            className="p-1 rounded hover:bg-slate-700/40 text-sky-400"
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setNodes((prev) => prev.filter((n) => n.id !== selectedNode.id));
                              setEdges((prev) => prev.filter((e) => e.from !== selectedNode.id && e.to !== selectedNode.id));
                              setSelectedNodeId(null);
                            }}
                            className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <input
                        value={selectedNode.label}
                        onChange={(e) =>
                          setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n)))
                        }
                        className="w-full px-2 py-1 rounded bg-slate-950/60 border border-slate-700 text-xs font-semibold"
                      />

                      {/* Emoji Quick Insert */}
                      <div className="flex items-center gap-1 flex-wrap">
                        {EMOJI_PALETTE.map((em) => (
                          <button
                            key={em}
                            onClick={() =>
                              setNodes((prev) =>
                                prev.map((n) => (n.id === selectedNode.id ? { ...n, label: `${em} ${n.label}` } : n))
                              )
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-800/70 hover:bg-slate-700 text-xs"
                          >
                            {em}
                          </button>
                        ))}
                      </div>

                      {/* RGB Colors + Font + Rotation + Opacity */}
                      <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                        <label className="flex flex-col gap-0.5">
                          <span>Fill RGB</span>
                          <input
                            type="color"
                            value={selectedNode.color}
                            onChange={(e) =>
                              setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, color: e.target.value } : n)))
                            }
                            className="w-full h-6 rounded cursor-pointer"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span>Text RGB</span>
                          <input
                            type="color"
                            value={selectedNode.textColor || "#f8fafc"}
                            onChange={(e) =>
                              setNodes((prev) =>
                                prev.map((n) => (n.id === selectedNode.id ? { ...n, textColor: e.target.value } : n))
                              )
                            }
                            className="w-full h-6 rounded cursor-pointer"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span>Font</span>
                          <select
                            value={selectedNode.fontFamily || "sans"}
                            onChange={(e) =>
                              setNodes((prev) =>
                                prev.map((n) =>
                                  n.id === selectedNode.id
                                    ? { ...n, fontFamily: e.target.value as CanvasNode["fontFamily"] }
                                    : n
                                )
                              )
                            }
                            className="px-1 py-1 rounded bg-slate-950/60 border border-slate-700"
                          >
                            <option value="sans">Sans</option>
                            <option value="mono">Mono</option>
                            <option value="serif">Serif</option>
                          </select>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <label className="flex flex-col gap-0.5">
                          <span>Rotate ({selectedNode.rotation || 0}°)</span>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={selectedNode.rotation || 0}
                            onChange={(e) =>
                              setNodes((prev) =>
                                prev.map((n) => (n.id === selectedNode.id ? { ...n, rotation: Number(e.target.value) } : n))
                              )
                            }
                            className="accent-sky-500"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span>Opacity ({Math.round((selectedNode.opacity ?? 1) * 100)}%)</span>
                          <input
                            type="range"
                            min={0.2}
                            max={1}
                            step={0.05}
                            value={selectedNode.opacity ?? 1}
                            onChange={(e) =>
                              setNodes((prev) =>
                                prev.map((n) => (n.id === selectedNode.id ? { ...n, opacity: Number(e.target.value) } : n))
                              )
                            }
                            className="accent-sky-500"
                          />
                        </label>
                      </div>

                      {/* Attach Video PIP or PDF */}
                      <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                        <label className="cursor-pointer py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-center font-semibold">
                          + Attach Video
                          <input
                            type="file"
                            accept="video/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = URL.createObjectURL(f);
                              const item: MediaAttachment = { id: "vid-" + Date.now(), kind: "video", name: f.name, url };
                              setNodes((prev) =>
                                prev.map((n) =>
                                  n.id === selectedNode.id ? { ...n, mediaItems: [...(n.mediaItems || []), item] } : n
                                )
                              );
                            }}
                          />
                        </label>
                        <label className="cursor-pointer py-1.5 px-2 rounded bg-slate-800 hover:bg-slate-700 text-center font-semibold">
                          + Attach PDF
                          <input
                            type="file"
                            accept="application/pdf,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (!f) return;
                              const url = URL.createObjectURL(f);
                              const item: MediaAttachment = { id: "pdf-" + Date.now(), kind: "pdf", name: f.name, url };
                              setNodes((prev) =>
                                prev.map((n) =>
                                  n.id === selectedNode.id ? { ...n, mediaItems: [...(n.mediaItems || []), item] } : n
                                )
                              );
                            }}
                          />
                        </label>
                      </div>
                    </>
                  ) : selectedEdge ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold opacity-70 uppercase text-[10px]">Wire &amp; Signal Tools</span>
                        <button
                          onClick={() => {
                            setEdges((prev) => prev.filter((e) => e.id !== selectedEdge.id));
                            setSelectedEdgeId(null);
                          }}
                          className="text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        value={selectedEdge.label}
                        onChange={(e) =>
                          setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, label: e.target.value } : x)))
                        }
                        placeholder="Wire label..."
                        className="w-full px-2 py-1.5 rounded bg-slate-950/60 border border-slate-700 text-xs font-semibold"
                      />
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="flex flex-col gap-0.5">
                          <span className="opacity-70">Wire &amp; Text RGB</span>
                          <input
                            type="color"
                            value={selectedEdge.color}
                            onChange={(e) =>
                              setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, color: e.target.value } : x)))
                            }
                            className="w-full h-7 rounded cursor-pointer"
                          />
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span className="opacity-70">Label Side</span>
                          <select
                            value={selectedEdge.labelSide || "top"}
                            onChange={(e) =>
                              setEdges((prev) =>
                                prev.map((x) =>
                                  x.id === selectedEdge.id
                                    ? { ...x, labelSide: e.target.value as CanvasEdge["labelSide"], labelOffsetX: 0, labelOffsetY: 0 }
                                    : x
                                )
                              )
                            }
                            className="px-2 py-1 rounded bg-slate-950/60 border border-slate-700"
                          >
                            <option value="left">Left of Wire</option>
                            <option value="right">Right of Wire</option>
                            <option value="top">Top</option>
                            <option value="bottom">Bottom</option>
                          </select>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <label className="flex flex-col gap-0.5">
                          <span className="opacity-70">Signal Type</span>
                          <select
                            value={selectedEdge.signalType || "video"}
                            onChange={(e) =>
                              setEdges((prev) =>
                                prev.map((x) =>
                                  x.id === selectedEdge.id
                                    ? { ...x, signalType: e.target.value as CanvasEdge["signalType"] }
                                    : x
                                )
                              )
                            }
                            className="px-2 py-1 rounded bg-slate-950/60 border border-slate-700"
                          >
                            <option value="audio">Audio</option>
                            <option value="video">Video</option>
                            <option value="dante">Dante / AES67</option>
                            <option value="network">Network / VLAN</option>
                            <option value="speaker">Speaker Line</option>
                            <option value="control">Control (DALI/DMX)</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-0.5">
                          <span className="opacity-70">Resolution</span>
                          <select
                            value={selectedEdge.resolution || ""}
                            onChange={(e) =>
                              setEdges((prev) =>
                                prev.map((x) =>
                                  x.id === selectedEdge.id
                                    ? { ...x, resolution: (e.target.value || undefined) as CanvasEdge["resolution"] }
                                    : x
                                )
                              )
                            }
                            className="px-2 py-1 rounded bg-slate-950/60 border border-slate-700"
                          >
                            <option value="">N/A</option>
                            <option value="480p">480p</option>
                            <option value="720p">720p</option>
                            <option value="1080p">1080p</option>
                            <option value="4K">4K UHD</option>
                          </select>
                        </label>
                      </div>
                      <div className="text-[10px] opacity-60">Tip: Drag the text label directly on the canvas to place it anywhere.</div>
                    </div>
                  ) : (
                    <div className="opacity-60">Select any box or wire to edit properties, colors, media, or signal resolution.</div>
                  )}
                </div>
              )}

              {/* Crew Chat & Daily Updates */}
              {!clientSnapshotMode && (
                <div className="border-t border-slate-700/60 pt-2.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase opacity-70 inline-flex items-center gap-1">
                      <MessageSquare className="w-3 h-3 text-emerald-400" /> Crew Chat
                    </span>
                    <div className="flex gap-1">
                      {AUTHOR_COLOR_PRESETS.map((preset) => (
                        <button
                          key={preset.name}
                          onClick={() => setActiveColorPreset(preset)}
                          style={{ backgroundColor: preset.bg }}
                          className={`w-3 h-3 rounded-full border ${
                            activeColorPreset.name === preset.name ? "border-white scale-110" : "border-slate-700"
                          }`}
                        />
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
                    <input
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Crew update..."
                      className="flex-1 px-2 py-1 rounded bg-slate-950/60 border border-slate-700 text-[11px]"
                    />
                    <button type="submit" className="px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold">
                      Send
                    </button>
                  </form>
                </div>
              )}
            </div>
          </FloatingPanel>
        )}
      </div>

      {/* Quick-Connect Wire Pop-up from Box Corner */}
      {quickConnectNodeId && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 flex items-center justify-center p-4">
          <form onSubmit={createQuickConnection} className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3 text-xs shadow-2xl">
            <div className="font-bold text-sm">Connect Wire From Box</div>
            <div className="space-y-1">
              <label className="text-slate-400">Target Box</label>
              <select value={qcTargetId} onChange={(e) => setQcTargetId(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700">
                {nodes.filter((n) => n.id !== quickConnectNodeId).map((n) => (
                  <option key={n.id} value={n.id}>{n.label}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-slate-400">Connection Type</label>
                <select value={qcSignal} onChange={(e) => setQcSignal(e.target.value as NonNullable<CanvasEdge["signalType"]>)} className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700">
                  <option value="video">Video Line</option>
                  <option value="audio">Audio Line</option>
                  <option value="network">Network Line</option>
                  <option value="speaker">Speaker Line</option>
                  <option value="dante">Dante / AES67</option>
                  <option value="control">Control</option>
                </select>
              </div>
              {qcSignal === "video" && (
                <div className="space-y-1">
                  <label className="text-slate-400">Resolution</label>
                  <select value={qcResolution} onChange={(e) => setQcResolution(e.target.value as NonNullable<CanvasEdge["resolution"]>)} className="w-full px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700">
                    <option value="480p">480p</option>
                    <option value="720p">720p</option>
                    <option value="1080p">1080p</option>
                    <option value="4K">4K</option>
                  </select>
                </div>
              )}
            </div>
            <div className="space-y-1">
              <label className="text-slate-400">Wire Name / Label</label>
              <input value={qcLabel} onChange={(e) => setQcLabel(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700" />
            </div>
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
        onImportApproved={(newNodes, newEdges) => {
          setNodes((prev) => [...prev, ...newNodes]);
          setEdges((prev) => [...prev, ...newEdges]);
        }}
      />
      <FloorPlanModal
        open={showFloorPlanModal}
        floorPlan={floorPlan}
        onClose={() => setShowFloorPlanModal(false)}
        onSetFloorPlan={setFloorPlan}
        onStartCalibration={() => { setCalibrating(true); setCalibPoints([]); }}
      />
      <CheckpointDiffModal
        checkpoint={cherryPickCp}
        currentNodes={nodes}
        currentEdges={edges}
        currentNotes={notes}
        onClose={() => setCherryPickCp(null)}
        onStealNode={(node) => setNodes((prev) => [...prev, { ...node, id: "n-steal-" + Date.now().toString(36), x: node.x + 30, y: node.y + 30 }])}
        onStealEdge={(edge) => setEdges((prev) => [...prev, { ...edge, id: "e-steal-" + Date.now().toString(36) }])}
        onStealNote={(note) => setNotes((prev) => [...prev, { ...note, id: "sn-steal-" + Date.now().toString(36), x: note.x + 25, y: note.y + 25 }])}
      />
      <VideoExportModal open={showVideoExport} onClose={() => setShowVideoExport(false)} />
      <HelpLessonsModal open={showHelpModal} onClose={() => setShowHelpModal(false)} />
    </div>
  );
}
