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
  PanelLeft,
  PanelRight,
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
  type NodePort,
  type SnippetTemplate,
  type StickyNote,
  type TeamUpdate,
  type TextAnnotation,
} from "@/data/museumPilot";
import { getDefaultWorkspace, loadWorkspace, saveWorkspace } from "@/lib/projectStore";
import { AiDspImporterModal } from "@/components/studio/AiDspImporterModal";
import { CheckpointDiffModal } from "@/components/studio/CheckpointDiffModal";
import { FloorPlanModal } from "@/components/studio/FloorPlanModal";

type ToolMode = "select" | "box" | "wire" | "note" | "dsp" | "text" | "pan";

interface DragState {
  kind: "node" | "note" | "resize" | "pan";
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

  const [layers, setLayers] = useState<LayerItem[]>(defaults.layers);
  const [nodes, setNodes] = useState<CanvasNode[]>(defaults.nodes);
  const [edges, setEdges] = useState<CanvasEdge[]>(defaults.edges);
  const [notes, setNotes] = useState<StickyNote[]>(defaults.notes);
  const [annotations, setAnnotations] = useState<TextAnnotation[]>(defaults.annotations);
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>(defaults.checkpoints);
  const [updates, setUpdates] = useState<TeamUpdate[]>(defaults.updates);
  const [floorPlan, setFloorPlan] = useState<FloorPlanState | null>(defaults.floorPlan);
  const [snippets, setSnippets] = useState<SnippetTemplate[]>(defaults.snippets);

  const [activeCrew, setActiveCrew] = useState<CrewMember>(CREW_MEMBERS[0]);
  const [activeColorPreset, setActiveColorPreset] = useState(AUTHOR_COLOR_PRESETS[0]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>("n-dsp");
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);

  // Floating Photoshop-style panel toggles
  const [showToolbar, setShowToolbar] = useState(true);
  const [showLayersPanel, setShowLayersPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [rightTab, setRightTab] = useState<"checkpoints" | "snippets" | "asset">("checkpoints");
  const [avExpanded, setAvExpanded] = useState(true);

  // Pan & zoom
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<DragState | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);

  // Interactive wiring
  const [pendingWire, setPendingWire] = useState<PendingWire | null>(null);
  const [mouseCanvasPos, setMouseCanvasPos] = useState({ x: 0, y: 0 });

  // Modals & Diff overlay
  const [showImporter, setShowImporter] = useState(false);
  const [showFloorPlanModal, setShowFloorPlanModal] = useState(false);
  const [cherryPickCp, setCherryPickCp] = useState<Checkpoint | null>(null);
  const [diffCheckpointId, setDiffCheckpointId] = useState<string | null>(null);

  // 2-Point Scale Calibration
  const [calibrating, setCalibrating] = useState(false);
  const [calibPoints, setCalibPoints] = useState<Array<{ x: number; y: number }>>([]);
  const [calibDistance, setCalibDistance] = useState("10");

  // Chat input
  const [chatInput, setChatInput] = useState("");

  // Load persisted workspace on mount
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

  // Persist workspace on change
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

  const visibleLayerIds = useMemo(
    () => new Set(layers.filter((l) => l.visible).map((l) => l.id)),
    [layers]
  );
  const lockedLayerIds = useMemo(
    () => new Set(layers.filter((l) => l.locked).map((l) => l.id)),
    [layers]
  );

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) || null;
  const diffCheckpoint = checkpoints.find((c) => c.id === diffCheckpointId) || null;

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
        l.id === id
          ? { ...l, locked: !l.locked, lockedBy: !l.locked ? activeCrew.name : undefined }
          : l
      )
    );
  }

  function addNode(type: "equipment" | "dsp", atPos?: { x: number; y: number }) {
    const id = "n-" + Date.now().toString(36);
    const layerId = type === "dsp" ? "layer-av-audio" : "layer-av-video";
    const newNode: CanvasNode = {
      id,
      label: type === "dsp" ? "DSP Processor" : "Equipment Block",
      subtitle: "Draft • Click to edit",
      type,
      layerId,
      x: atPos ? Math.round(atPos.x - 95) : 160 + (nodes.length % 4) * 80,
      y: atPos ? Math.round(atPos.y - 48) : 160 + (nodes.length % 3) * 65,
      width: 200,
      height: 100,
      color: type === "dsp" ? "#172554" : "#1e293b",
      borderColor: type === "dsp" ? "#3b82f6" : "#64748b",
      visibleToClient: true,
      procurementStatus: "Ordered",
      internalCostINR: 0,
      clientPriceINR: 0,
      assetCode: `AV-${Math.floor(100 + Math.random() * 900)}`,
      roomName: "Gallery 01",
      requiredQty: 1,
      orderedQty: 0,
      receivedQty: 0,
      sourcingStatus: "Not Checked",
      installStatus: "Not Ready",
      ports: DEFAULT_NODE_PORTS.map((p) => ({ ...p, id: `${id}-${p.id}` })),
    };
    setNodes((prev) => [...prev, newNode]);
    setSelectedNodeId(id);
    setSelectedEdgeId(null);
    setTool("select");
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
    const nextMinor = checkpoints.length;
    const nextVer = `v1.${nextMinor}`;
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

  function restoreCheckpoint(cp: Checkpoint) {
    setNodes(JSON.parse(JSON.stringify(cp.nodes)));
    setEdges(JSON.parse(JSON.stringify(cp.edges)));
    setNotes(JSON.parse(JSON.stringify(cp.notes)));
    setDiffCheckpointId(null);
  }

  function saveSelectedAsSnippet() {
    if (!selectedNode) return;
    const connectedEdges = edges.filter((e) => e.from === selectedNode.id && e.to === selectedNode.id);
    const { id: _id, ...rest } = selectedNode;
    const newSnip: SnippetTemplate = {
      id: "snip-" + Date.now().toString(36),
      name: `${selectedNode.label} Snippet`,
      category: "Custom",
      description: `Saved from ${selectedNode.roomName || "Canvas"}`,
      nodes: [{ ...rest, x: 0, y: 0 }],
      edges: connectedEdges.map((e) => ({
        fromIndex: 0,
        toIndex: 0,
        label: e.label,
        color: e.color,
        layerId: e.layerId,
      })),
    };
    setSnippets((prev) => [newSnip, ...prev]);
    setRightTab("snippets");
  }

  function insertSnippet(snip: SnippetTemplate) {
    const baseTime = Date.now().toString(36);
    const createdNodes: CanvasNode[] = snip.nodes.map((n, idx) => {
      const id = `n-${baseTime}-${idx}`;
      return {
        ...JSON.parse(JSON.stringify(n)),
        id,
        x: 180 + n.x + (nodes.length % 4) * 30,
        y: 180 + n.y + (nodes.length % 3) * 30,
      };
    });
    const createdEdges: CanvasEdge[] = snip.edges
      .map((e, idx) => {
        const from = createdNodes[e.fromIndex];
        const to = createdNodes[e.toIndex];
        if (!from || !to) return null;
        return {
          id: `e-${baseTime}-${idx}`,
          from: from.id,
          to: to.id,
          layerId: e.layerId,
          label: e.label,
          color: e.color,
        } as CanvasEdge;
      })
      .filter((x): x is CanvasEdge => x !== null);

    setNodes((prev) => [...prev, ...createdNodes]);
    setEdges((prev) => [...prev, ...createdEdges]);
    if (createdNodes[0]) setSelectedNodeId(createdNodes[0].id);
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
        cableId: `CBL-${Math.floor(100 + Math.random() * 900)}`,
      };
      setEdges((prev) => [...prev, newEdge]);
      setPendingWire(null);
      setSelectedEdgeId(newEdge.id);
    }
  }

  function handleCanvasPointerDown(e: React.PointerEvent) {
    const pos = clientToCanvas(e.clientX, e.clientY);

    if (calibrating) {
      const next = [...calibPoints, pos];
      if (next.length >= 2) {
        const dx = next[1].x - next[0].x;
        const dy = next[1].y - next[0].y;
        const pxDist = Math.hypot(dx, dy);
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

    if (tool === "pan") {
      dragRef.current = {
        kind: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origX: pan.x,
        origY: pan.y,
      };
      return;
    }

    if (tool === "box") {
      addNode("equipment", pos);
      return;
    }
    if (tool === "dsp") {
      addNode("dsp", pos);
      return;
    }
    if (tool === "note") {
      addStickyNote(pos);
      return;
    }
    if (tool === "text") {
      const id = "txt-" + Date.now().toString(36);
      setAnnotations((prev) => [
        ...prev,
        { id, text: "Zone Label", x: Math.round(pos.x), y: Math.round(pos.y), color: "#e2e8f0", layerId: "layer-av" },
      ]);
      setTool("select");
      return;
    }

    if (pendingWire) {
      setPendingWire(null);
    }
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  }

  function handlePointerMove(e: React.PointerEvent) {
    const pos = clientToCanvas(e.clientX, e.clientY);
    setMouseCanvasPos(pos);

    const drag = dragRef.current;
    if (!drag) return;

    if (drag.kind === "pan") {
      setPan({
        x: drag.origX + (e.clientX - drag.startX),
        y: drag.origY + (e.clientY - drag.startY),
      });
      return;
    }

    const dx = (e.clientX - drag.startX) / zoom;
    const dy = (e.clientY - drag.startY) / zoom;

    if (drag.kind === "node" && drag.id) {
      const snap = (v: number) => Math.round(v / 8) * 8;
      setNodes((prev) =>
        prev.map((n) => (n.id === drag.id ? { ...n, x: snap(drag.origX + dx), y: snap(drag.origY + dy) } : n))
      );
    } else if (drag.kind === "resize" && drag.id && drag.origW && drag.origH) {
      setNodes((prev) =>
        prev.map((n) =>
          n.id === drag.id
            ? { ...n, width: Math.max(140, drag.origW! + dx), height: Math.max(76, drag.origH! + dy) }
            : n
        )
      );
    } else if (drag.kind === "note" && drag.id) {
      setNotes((prev) =>
        prev.map((n) => (n.id === drag.id ? { ...n, x: Math.round(drag.origX + dx), y: Math.round(drag.origY + dy) } : n))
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

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0b1120] text-slate-100 overflow-hidden select-none">
      {/* Top Studio Header */}
      <header className="no-print flex items-center justify-between gap-3 px-4 py-2 bg-[#0f172a] border-b border-slate-800 flex-wrap z-30">
        <div className="flex items-center gap-3">
          <Link href="/" className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700" title="Back to Projects">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight">BuildGrid Studio</span>
              <span className="text-[11px] text-slate-400">by AviT Solutions</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                {params.projectId} • {activeRevision}
              </span>
            </div>
          </div>
        </div>

        {/* Center Controls: Simple / Pro Mode + Floor Plan + Client Snapshot + Export */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setProMode((v) => !v)}
            className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-semibold"
            title="Toggle Simple Mode / Pro Mode"
          >
            <span className={!proMode ? "text-sky-400" : "text-slate-400"}>Simple Mode</span>
            <span
              className={`w-8 h-4 rounded-full p-0.5 transition flex items-center ${
                proMode ? "bg-sky-600 justify-end" : "bg-slate-700 justify-start"
              }`}
            >
              <span className="w-3 h-3 rounded-full bg-white" />
            </span>
            <span className={proMode ? "text-sky-400" : "text-slate-400"}>Pro Mode</span>
          </button>

          {proMode && (
            <button
              onClick={() => setShowFloorPlanModal(true)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-800 hover:bg-slate-700 inline-flex items-center gap-1.5"
            >
              <MapIcon className="w-3.5 h-3.5 text-amber-400" />
              Floor Plan
              {floorPlan?.pxPerMeter && (
                <span className="text-[10px] text-emerald-400">({floorPlan.pxPerMeter.toFixed(0)}px/m)</span>
              )}
            </button>
          )}

          <button
            onClick={() => setClientSnapshotMode((v) => !v)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 ${
              clientSnapshotMode
                ? "bg-emerald-600/20 border-emerald-500 text-emerald-300"
                : "bg-slate-800 border-slate-700 hover:bg-slate-700"
            }`}
            title="1-Click Client Snapshot hides internal crew sticky notes, chat, and internal costs"
          >
            <Camera className="w-3.5 h-3.5" />
            {clientSnapshotMode ? "Client Snapshot ON" : "Client Snapshot"}
          </button>

          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" /> Export PDF for WhatsApp
          </button>
        </div>

        {/* Right: Crew Avatars + Panel Toggles + Share */}
        <div className="flex items-center gap-2">
          <div className="flex items-center -space-x-1.5 mr-1">
            {CREW_MEMBERS.map((member) => (
              <button
                key={member.id}
                onClick={() => setActiveCrew(member)}
                title={`Switch active engineer: ${member.name} (${member.role})`}
                className={`w-7 h-7 rounded-full ${member.bgClass} text-[10px] font-bold flex items-center justify-center border-2 transition ${
                  activeCrew.id === member.id ? "border-white scale-110 z-10" : "border-slate-900 opacity-75 hover:opacity-100"
                }`}
              >
                {member.initials}
              </button>
            ))}
          </div>

          {proMode && (
            <>
              <button
                onClick={() => setShowToolbar((v) => !v)}
                className={`p-1.5 rounded-lg border text-xs ${
                  showToolbar ? "bg-slate-800 border-slate-600" : "bg-slate-900 border-slate-800 text-slate-500"
                }`}
                title="Toggle Toolbar"
              >
                <PanelLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowLayersPanel((v) => !v)}
                className={`p-1.5 rounded-lg border text-xs ${
                  showLayersPanel ? "bg-slate-800 border-slate-600" : "bg-slate-900 border-slate-800 text-slate-500"
                }`}
                title="Toggle Layers Panel"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setShowRightPanel((v) => !v)}
                className={`p-1.5 rounded-lg border text-xs ${
                  showRightPanel ? "bg-slate-800 border-slate-600" : "bg-slate-900 border-slate-800 text-slate-500"
                }`}
                title="Toggle Checkpoints & Crew Panel"
              >
                <PanelRight className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <Link
            href="/c/museum-8f3k9a"
            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white"
          >
            Share
          </Link>
        </div>
      </header>

      {/* Calibration / Diff / Client Snapshot Banners */}
      {calibrating && (
        <div className="no-print bg-amber-500/15 border-b border-amber-500/40 px-4 py-2 flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="font-bold text-amber-300">
              Scale Calibration: Click {calibPoints.length === 0 ? "Point A" : "Point B"} on the floor plan
            </span>
            <label className="flex items-center gap-1.5">
              <span>Known Distance (m):</span>
              <input
                type="number"
                value={calibDistance}
                onChange={(e) => setCalibDistance(e.target.value)}
                className="w-16 px-2 py-0.5 rounded bg-slate-950 border border-slate-700 text-xs"
              />
            </label>
          </div>
          <button
            onClick={() => {
              setCalibrating(false);
              setCalibPoints([]);
            }}
            className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700"
          >
            Cancel
          </button>
        </div>
      )}

      {diffCheckpoint && (
        <div className="no-print bg-slate-900 border-b border-slate-700 px-4 py-1.5 flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <span className="font-bold text-sky-300 inline-flex items-center gap-1.5">
              <GitCompare className="w-3.5 h-3.5" /> Visual Diff vs {diffCheckpoint.version}
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Added ({diffNodeIds.added.size} blocks,{" "}
              {diffEdgeIds.added.size} wires)
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-400">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Removed ({diffNodeIds.removed.length} blocks,{" "}
              {diffEdgeIds.removed.length} wires)
            </span>
          </div>
          <button onClick={() => setDiffCheckpointId(null)} className="px-2.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700">
            Exit Diff
          </button>
        </div>
      )}

      {/* Main Studio Workspace */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Floating Photoshop-Style Vertical Toolbar */}
        {showToolbar && (
          <aside className="no-print absolute top-3 left-3 z-20 flex flex-col gap-1 p-1.5 rounded-xl bg-slate-900/95 border border-slate-700/80 shadow-2xl backdrop-blur">
            {(
              [
                { id: "select", label: "Select", icon: MousePointer2, color: "text-slate-200" },
                { id: "box", label: "Box", icon: Square, color: "text-sky-400" },
                { id: "wire", label: "Wire", icon: Cable, color: "text-cyan-400" },
                { id: "note", label: "Sticky Note", icon: StickyIcon, color: "text-amber-400" },
                { id: "dsp", label: "DSP Block", icon: Cpu, color: "text-blue-400" },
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
                  className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 transition ${
                    tool === item.id ? "bg-slate-800 ring-1 ring-sky-500/60 text-white" : "hover:bg-slate-800/70 text-slate-300"
                  }`}
                  title={item.label}
                >
                  <Icon className={`w-3.5 h-3.5 ${item.color}`} />
                  {proMode && <span>{item.label}</span>}
                </button>
              );
            })}

            <button
              onClick={() => setShowImporter(true)}
              className="px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 hover:bg-slate-800/70 text-slate-300"
              title="AI & DSP Schematic Importer"
            >
              <Sparkles className="w-3.5 h-3.5 text-violet-400" />
              {proMode && <span>AI Import</span>}
            </button>

            <button
              onClick={() => setTool("text")}
              className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 transition ${
                tool === "text" ? "bg-slate-800 ring-1 ring-sky-500/60 text-white" : "hover:bg-slate-800/70 text-slate-300"
              }`}
              title="Text Annotation"
            >
              <Type className="w-3.5 h-3.5 text-emerald-400" />
              {proMode && <span>Text</span>}
            </button>

            <button
              onClick={() => setTool("pan")}
              className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-2 transition ${
                tool === "pan" ? "bg-slate-800 ring-1 ring-sky-500/60 text-white" : "hover:bg-slate-800/70 text-slate-300"
              }`}
              title="Pan Canvas"
            >
              <Hand className="w-3.5 h-3.5 text-slate-300" />
              {proMode && <span>Pan</span>}
            </button>

            <div className="border-t border-slate-800 my-1" />
            <div className="flex items-center justify-between gap-1 px-1">
              <button
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                className="p-1 rounded hover:bg-slate-800 text-slate-400"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] text-slate-400">{Math.round(zoom * 100)}%</span>
              <button
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
                className="p-1 rounded hover:bg-slate-800 text-slate-400"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </aside>
        )}

        {/* Floating Nested Layers Panel */}
        {showLayersPanel && proMode && (
          <aside className="no-print absolute bottom-3 left-3 z-20 w-60 rounded-xl bg-slate-900/95 border border-slate-700/80 p-3 shadow-2xl backdrop-blur space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-200">
              <span>Layers</span>
              <button onClick={() => setShowLayersPanel(false)} className="text-slate-400 hover:text-white text-xs">
                ✕
              </button>
            </div>
            <div className="space-y-1 max-h-52 overflow-y-auto pr-1">
              {layers
                .filter((l) => !l.parentId || avExpanded)
                .map((layer) => (
                  <div
                    key={layer.id}
                    className={`flex items-center justify-between text-xs px-1.5 py-1 rounded hover:bg-slate-800/80 ${
                      layer.parentId ? "ml-4" : "font-semibold"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {layer.id === "layer-av" && (
                        <button onClick={() => setAvExpanded((v) => !v)} className="text-slate-400">
                          {avExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                        </button>
                      )}
                      <button onClick={() => toggleLayer(layer.id)} className="flex items-center gap-1.5 truncate">
                        {layer.visible ? (
                          <Eye className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        )}
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: layer.color }} />
                        <span className={`truncate ${layer.visible ? "text-slate-100" : "text-slate-500 line-through"}`}>
                          {layer.name}
                        </span>
                      </button>
                    </div>
                    <button
                      onClick={() => toggleLock(layer.id)}
                      title={layer.locked ? `Locked by ${layer.lockedBy || "Engineer"}` : "Lock layer for editing"}
                      className="text-slate-400 hover:text-white shrink-0"
                    >
                      {layer.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  </div>
                ))}
            </div>
          </aside>
        )}

        {/* Interactive Pan/Zoom Canvas */}
        <div
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className={`flex-1 relative overflow-hidden ${
            tool === "pan" ? "cursor-grab active:cursor-grabbing" : calibrating ? "cursor-crosshair" : "cursor-default"
          }`}
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(148,163,184,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.06) 1px, transparent 1px)",
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          {/* Transformed World Container */}
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "0 0",
            }}
            className="absolute inset-0 w-[1600px] h-[1000px]"
          >
            {/* Floor Plan Underlay */}
            {floorPlan && floorPlan.visible && (
              <div
                style={{ opacity: floorPlan.opacity, width: floorPlan.width, height: floorPlan.height }}
                className="absolute top-6 left-6 pointer-events-none rounded-lg overflow-hidden border border-slate-700/50"
              >
                {floorPlan.fileType === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={floorPlan.dataUrl} alt={floorPlan.name} className="w-full h-full object-contain" />
                ) : (
                  <object data={floorPlan.dataUrl} type="application/pdf" className="w-full h-full">
                    <div className="p-4 text-xs text-slate-300 bg-slate-900">PDF Underlay: {floorPlan.name}</div>
                  </object>
                )}
              </div>
            )}

            {/* Calibration Markers */}
            {calibPoints.map((pt, idx) => (
              <div
                key={idx}
                style={{ left: pt.x - 6, top: pt.y - 6 }}
                className="absolute w-3 h-3 rounded-full bg-amber-400 border-2 border-slate-950 z-30 pointer-events-none"
              />
            ))}

            {/* SVG Wires + Diff Removed Wires + Pending Wire */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
              {edges
                .filter((e) => visibleLayerIds.has(e.layerId))
                .map((edge) => {
                  const from = nodes.find((n) => n.id === edge.from);
                  const to = nodes.find((n) => n.id === edge.to);
                  if (!from || !to) return null;
                  const fromPort = from.ports?.find((p) => p.id === edge.fromPortId);
                  const toPort = to.ports?.find((p) => p.id === edge.toPortId);
                  const p1 = getPortCoords(from, fromPort, "right");
                  const p2 = getPortCoords(to, toPort, "left");
                  const midX = (p1.x + p2.x) / 2;
                  const pathD = `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`;
                  const isAddedDiff = diffEdgeIds.added.has(edge.id);
                  const strokeColor = isAddedDiff ? "#22c55e" : edge.color;
                  const isSelected = selectedEdgeId === edge.id;
                  const distMeters =
                    floorPlan?.pxPerMeter ? Math.hypot(p2.x - p1.x, p2.y - p1.y) / floorPlan.pxPerMeter : null;

                  return (
                    <g
                      key={edge.id}
                      className="pointer-events-auto cursor-pointer"
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setSelectedEdgeId(edge.id);
                        setSelectedNodeId(null);
                      }}
                    >
                      <path d={pathD} fill="none" stroke="transparent" strokeWidth={12} />
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isSelected ? 3.5 : 2.25}
                        strokeDasharray={isAddedDiff ? "6 3" : undefined}
                      />
                      <text
                        x={midX}
                        y={(p1.y + p2.y) / 2 - 6}
                        fill={strokeColor}
                        fontSize="11"
                        fontWeight="600"
                        textAnchor="middle"
                      >
                        {edge.label}
                        {distMeters ? ` (${distMeters.toFixed(1)}m)` : ""}
                      </text>
                    </g>
                  );
                })}

              {/* Visual Diff: Removed Edges from Comparison Checkpoint */}
              {diffEdgeIds.removed.map((edge) => {
                const from = diffCheckpoint?.nodes.find((n) => n.id === edge.from);
                const to = diffCheckpoint?.nodes.find((n) => n.id === edge.to);
                if (!from || !to) return null;
                const p1 = getPortCoords(from, undefined, "right");
                const p2 = getPortCoords(to, undefined, "left");
                const midX = (p1.x + p2.x) / 2;
                return (
                  <path
                    key={`rem-${edge.id}`}
                    d={`M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth={2}
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* Pending Interactive Wire */}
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

            {/* Visual Diff: Removed Nodes Ghost Overlay */}
            {diffNodeIds.removed.map((node) => (
              <div
                key={`rem-${node.id}`}
                style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
                className="absolute rounded-xl p-3 border-2 border-dashed border-rose-500 bg-rose-950/30 text-rose-200 pointer-events-none"
              >
                <div className="text-[10px] font-bold uppercase text-rose-400">Removed in current</div>
                <div className="text-sm font-bold">{node.label}</div>
              </div>
            ))}

            {/* Equipment & DSP Nodes */}
            {nodes
              .filter((n) => visibleLayerIds.has(n.layerId))
              .map((node) => {
                const isLocked = lockedLayerIds.has(node.layerId);
                const isSelected = selectedNodeId === node.id;
                const isAddedDiff = diffNodeIds.added.has(node.id);
                const ports = node.ports || DEFAULT_NODE_PORTS;

                return (
                  <div
                    key={node.id}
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
                    style={{
                      left: node.x,
                      top: node.y,
                      width: node.width,
                      height: node.height,
                      backgroundColor: node.color,
                      borderColor: isAddedDiff
                        ? "#22c55e"
                        : isSelected
                          ? "#38bdf8"
                          : node.borderColor || "#475569",
                    }}
                    className={`absolute rounded-xl p-3 border-2 shadow-xl transition-shadow flex flex-col justify-between ${
                      isLocked ? "cursor-not-allowed opacity-90" : "cursor-move"
                    } ${isSelected ? "ring-2 ring-sky-400/30" : ""}`}
                  >
                    <div>
                      <div className="flex items-center justify-between text-[10px] uppercase font-bold tracking-wider opacity-80">
                        <span>{node.assetCode || node.type}</span>
                        <span className="flex items-center gap-1">
                          {isLocked && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                          {node.procurementStatus}
                        </span>
                      </div>
                      <div className="text-sm font-bold mt-1 leading-tight">{node.label}</div>
                      <div className="text-[11px] opacity-75 mt-0.5 truncate">{node.subtitle}</div>
                    </div>

                    {/* Connection Ports */}
                    {ports.map((port) => {
                      const coords = getPortCoords(node, port);
                      return (
                        <button
                          key={port.id}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => handlePortClick(e, node, port)}
                          title={`${port.name} (${port.signal}) — Click to wire`}
                          style={{
                            left: coords.x - node.x - 5,
                            top: coords.y - node.y - 5,
                            backgroundColor: port.color,
                          }}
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
                  className="absolute bg-transparent border border-transparent focus:border-slate-600 rounded px-1.5 py-0.5 text-xs font-semibold focus:outline-none"
                />
              ))}

            {/* Author Color-Coded Sticky Notes (hidden in Client Snapshot Mode & Print) */}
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
                      className="opacity-0 group-hover:opacity-100 hover:text-rose-300"
                      title="Delete note"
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

          {/* Print-Only Engineering Title Block & Revision Stamp (WhatsApp PDF Export) */}
          <div className="print-only hidden fixed bottom-4 left-4 right-4 border-2 border-slate-800 bg-white text-slate-900 p-3 rounded-lg text-xs justify-between items-center">
            <div>
              <div className="font-bold text-sm">BuildGrid Studio — AviT Solutions</div>
              <div>
                Project: {params.projectId} • Visible Layers:{" "}
                {layers
                  .filter((l) => l.visible)
                  .map((l) => l.name)
                  .join(", ")}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold">Revision: {activeRevision}</div>
              <div>
                {floorPlan?.pxPerMeter ? `Scale: ${floorPlan.pxPerMeter.toFixed(1)} px/m` : "Schematic View"} •{" "}
                {new Date().toLocaleDateString()}
              </div>
            </div>
          </div>
        </div>

        {/* Right Floating/Dockable Panel (Checkpoints, Snippets, Asset Inspector, Crew Chat) */}
        {showRightPanel && proMode && (
          <aside className="no-print w-80 bg-[#0f172a] border-l border-slate-800 flex flex-col overflow-hidden z-20">
            {/* Panel Tabs */}
            <div className="grid grid-cols-3 border-b border-slate-800 text-[11px] font-semibold">
              <button
                onClick={() => setRightTab("checkpoints")}
                className={`py-2.5 border-b-2 ${
                  rightTab === "checkpoints" ? "border-sky-400 text-sky-300 bg-slate-900/60" : "border-transparent text-slate-400"
                }`}
              >
                Checkpoints
              </button>
              <button
                onClick={() => setRightTab("snippets")}
                className={`py-2.5 border-b-2 ${
                  rightTab === "snippets" ? "border-sky-400 text-sky-300 bg-slate-900/60" : "border-transparent text-slate-400"
                }`}
              >
                My Snippets
              </button>
              <button
                onClick={() => setRightTab("asset")}
                className={`py-2.5 border-b-2 ${
                  rightTab === "asset" ? "border-sky-400 text-sky-300 bg-slate-900/60" : "border-transparent text-slate-400"
                }`}
              >
                Inspector
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
              {/* TAB 1: GitHub-Style Section Checkpoints */}
              {rightTab === "checkpoints" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
                      <GitBranch className="w-3.5 h-3.5 text-sky-400" /> Git-style
                    </span>
                    <button
                      onClick={saveCheckpoint}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-xs font-semibold text-white"
                    >
                      Save 1hr Checkpoint
                    </button>
                  </div>

                  <div className="space-y-2">
                    {checkpoints.map((cp, idx) => (
                      <div key={cp.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-sky-300">
                            {cp.version} - {cp.section} {idx === 0 && <span className="text-emerald-400">(Active)</span>}
                          </span>
                          <span className="text-[10px] text-slate-500">{cp.timestamp}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {cp.author} • {cp.summary}
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          <button
                            onClick={() => restoreCheckpoint(cp)}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" /> Restore
                          </button>
                          <button
                            onClick={() => setCherryPickCp(cp)}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] inline-flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" /> Steal Element
                          </button>
                          <button
                            onClick={() => setDiffCheckpointId(diffCheckpointId === cp.id ? null : cp.id)}
                            className={`px-2 py-1 rounded text-[10px] inline-flex items-center gap-1 ${
                              diffCheckpointId === cp.id ? "bg-sky-600 text-white" : "bg-slate-800 hover:bg-slate-700"
                            }`}
                          >
                            <GitCompare className="w-3 h-3" /> Diff
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: Reusable My Snippets Library */}
              {rightTab === "snippets" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">My Snippets</span>
                    <button
                      disabled={!selectedNode}
                      onClick={saveSelectedAsSnippet}
                      className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-[11px] font-semibold text-white inline-flex items-center gap-1"
                    >
                      <BookmarkPlus className="w-3 h-3" /> Save Selected
                    </button>
                  </div>
                  <div className="space-y-2">
                    {snippets.map((snip) => (
                      <div key={snip.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-100">{snip.name}</span>
                          <span className="text-[10px] text-sky-400">{snip.category}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">{snip.description}</div>
                        <button
                          onClick={() => insertSnippet(snip)}
                          className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-sky-300"
                        >
                          + Drop into Canvas
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 3: Selected Block / Single-Source Asset & Wire Inspector */}
              {rightTab === "asset" && (
                <div className="space-y-3 text-xs">
                  {selectedNode ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase tracking-wider text-slate-400">Single-Source Asset</span>
                        <button
                          onClick={() => {
                            setNodes((prev) => prev.filter((n) => n.id !== selectedNode.id));
                            setEdges((prev) => prev.filter((e) => e.from !== selectedNode.id && e.to !== selectedNode.id));
                            setSelectedNodeId(null);
                          }}
                          className="text-rose-400 hover:text-rose-300 p-1"
                          title="Delete block"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-2">
                        <input
                          value={selectedNode.label}
                          onChange={(e) =>
                            setNodes((prev) => prev.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n)))
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold"
                        />
                        <input
                          value={selectedNode.subtitle}
                          onChange={(e) =>
                            setNodes((prev) =>
                              prev.map((n) => (n.id === selectedNode.id ? { ...n, subtitle: e.target.value } : n))
                            )
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px] text-slate-300"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={selectedNode.layerId}
                            onChange={(e) =>
                              setNodes((prev) =>
                                prev.map((n) => (n.id === selectedNode.id ? { ...n, layerId: e.target.value } : n))
                              )
                            }
                            className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px]"
                          >
                            {layers.map((l) => (
                              <option key={l.id} value={l.id}>
                                {l.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={selectedNode.procurementStatus}
                            onChange={(e) =>
                              setNodes((prev) =>
                                prev.map((n) =>
                                  n.id === selectedNode.id
                                    ? { ...n, procurementStatus: e.target.value as CanvasNode["procurementStatus"] }
                                    : n
                                )
                              )
                            }
                            className="px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-[11px]"
                          >
                            <option value="In Stock">In Stock</option>
                            <option value="Ordered">Ordered</option>
                            <option value="In Transit">In Transit</option>
                            <option value="Installed">Installed</option>
                          </select>
                        </div>

                        <label className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                          <span>Publish to Client Portal</span>
                          <input
                            type="checkbox"
                            checked={selectedNode.visibleToClient}
                            onChange={(e) =>
                              setNodes((prev) =>
                                prev.map((n) =>
                                  n.id === selectedNode.id ? { ...n, visibleToClient: e.target.checked } : n
                                )
                              )
                            }
                          />
                        </label>

                        {!clientSnapshotMode && (
                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                              <div className="text-slate-400">Internal Cost</div>
                              <div className="font-bold text-amber-400">
                                ₹{selectedNode.internalCostINR.toLocaleString()}
                              </div>
                            </div>
                            <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                              <div className="text-slate-400">Client Price</div>
                              <div className="font-bold text-emerald-400">
                                ₹{selectedNode.clientPriceINR.toLocaleString()}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  ) : selectedEdge ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold uppercase tracking-wider text-slate-400">Selected Wire</span>
                        <button
                          onClick={() => {
                            setEdges((prev) => prev.filter((e) => e.id !== selectedEdge.id));
                            setSelectedEdgeId(null);
                          }}
                          className="text-rose-400 hover:text-rose-300 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <input
                        value={selectedEdge.label}
                        onChange={(e) =>
                          setEdges((prev) => prev.map((x) => (x.id === selectedEdge.id ? { ...x, label: e.target.value } : x)))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                      />
                    </div>
                  ) : (
                    <div className="text-slate-400">Select a block or wire on the canvas to inspect its linked asset.</div>
                  )}
                </div>
              )}
            </div>

            {/* Crew Chat & Daily Updates (hidden in Client Snapshot Mode) */}
            {!clientSnapshotMode && (
              <div className="border-t border-slate-800 p-3.5 space-y-2 bg-slate-950/60">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-400" /> Crew Chat &amp; Daily Updates
                  </span>
                  <div className="flex gap-1" title="Sticky note color">
                    {AUTHOR_COLOR_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        onClick={() => setActiveColorPreset(preset)}
                        style={{ backgroundColor: preset.bg }}
                        className={`w-3.5 h-3.5 rounded-full border ${
                          activeColorPreset.name === preset.name ? "border-white scale-110" : "border-slate-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {updates.map((u) => (
                    <div key={u.id} className="p-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
                      <div className="flex items-center justify-between text-[10px] mb-0.5">
                        <span className="font-bold" style={{ color: u.color }}>
                          {u.author}
                        </span>
                        <span className="text-slate-500">{u.time}</span>
                      </div>
                      <div className="text-slate-300">{u.message}</div>
                    </div>
                  ))}
                </div>

                <form onSubmit={postUpdate} className="flex gap-1.5">
                  <input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Message..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs focus:outline-none focus:border-sky-500"
                  />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white">
                    Send
                  </button>
                </form>
              </div>
            )}
          </aside>
        )}
      </div>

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
        onStartCalibration={() => {
          setCalibrating(true);
          setCalibPoints([]);
        }}
      />

      <CheckpointDiffModal
        checkpoint={cherryPickCp}
        currentNodes={nodes}
        currentEdges={edges}
        currentNotes={notes}
        onClose={() => setCherryPickCp(null)}
        onStealNode={(node) => {
          const id = "n-steal-" + Date.now().toString(36);
          setNodes((prev) => [...prev, { ...node, id, x: node.x + 30, y: node.y + 30 }]);
        }}
        onStealEdge={(edge) => {
          setEdges((prev) => [...prev, { ...edge, id: "e-steal-" + Date.now().toString(36) }]);
        }}
        onStealNote={(note) => {
          setNotes((prev) => [...prev, { ...note, id: "sn-steal-" + Date.now().toString(36), x: note.x + 25, y: note.y + 25 }]);
        }}
      />
    </div>
  );
}
