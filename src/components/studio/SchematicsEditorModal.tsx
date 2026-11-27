"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Search,
  ChevronRight,
  ChevronDown,
  Plus,
  StickyNote,
  Box,
  Cpu,
  Copy,
  ClipboardPaste,
  Undo2,
  Redo2,
  AlignHorizontalJustifyCenter,
  Download,
  X,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Server,
  Cable,
  Sliders,
  Check,
  Sparkles,
} from "lucide-react";
import {
  AV_CATEGORIES,
  AV_DEVICE_LIBRARY,
  AV_SIGNAL_COLORS,
  checkPortCompatibility,
  createSmallMeetingRoomTemplate,
  readSchematicClipboard,
  saveToSchematicClipboard,
  type AvCategory,
  type AvDeviceTemplate,
  type SchematicRoom,
} from "@/data/avDeviceLibrary";
import type { CanvasEdge, CanvasNode, NodePort } from "@/data/museumPilot";

interface SchematicSheet {
  id: string;
  name: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  rooms: SchematicRoom[];
  notes: Array<{ id: string; text: string; x: number; y: number }>;
}

interface SchematicsEditorModalProps {
  open: boolean;
  onClose: () => void;
  onSendToMainCanvas: (nodes: CanvasNode[], edges: CanvasEdge[]) => void;
}

export function SchematicsEditorModal({
  open,
  onClose,
  onSendToMainCanvas,
}: SchematicsEditorModalProps) {
  const initialTemplate = useMemo(() => createSmallMeetingRoomTemplate(), []);

  const [sheets, setSheets] = useState<SchematicSheet[]>([
    {
      id: "sheet-1",
      name: "Schematic 1 (Small Meeting Room)",
      nodes: initialTemplate.nodes,
      edges: initialTemplate.edges,
      rooms: initialTemplate.rooms,
      notes: [
        {
          id: "sn-welcome",
          text: "Welcome to Schematics Editor!\nClick any left/right port pin to wire, drag devices or rooms, or copy blocks to paste onto your main BuildGrid canvas.",
          x: 92,
          y: 230,
        },
      ],
    },
    {
      id: "sheet-2",
      name: "Audio Mixing & FOH",
      nodes: [],
      edges: [],
      rooms: [{ id: "rm-foh", name: "FOH MIXING & STAGE", x: 90, y: 70, width: 640, height: 460 }],
      notes: [],
    },
  ]);
  const [activeSheetId, setActiveSheetId] = useState("sheet-1");

  // Left Devices Sidebar
  const [leftOpen, setLeftOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [filterTab, setFilterTab] = useState<"categories" | "brands" | "signals">("categories");
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    "MIXING CONSOLES": true,
    PROCESSORS: true,
    AUDIO: true,
  });

  // Right Vertical Drawer Tabs (INSPECTOR, CABLES, RACK)
  const [rightDrawer, setRightDrawer] = useState<"inspector" | "cables" | "rack" | null>(null);

  // Canvas Interaction
  const [zoom, setZoom] = useState(0.9);
  const [pan, setPan] = useState({ x: 30, y: 20 });
  const [autoRoute, setAutoRoute] = useState(true);
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [pendingPort, setPendingPort] = useState<{
    nodeId: string;
    port: NodePort;
    x: number;
    y: number;
  } | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [toast, setToast] = useState<string | null>(null);
  const [showBuilderModal, setShowBuilderModal] = useState(false);

  // Custom Device Builder State
  const [custName, setCustName] = useState("Custom 8x8 Matrix / Mixer");
  const [custBrand, setCustBrand] = useState("Custom");
  const [custLoc, setCustLoc] = useState("IN RACK");
  const [custRu, setCustRu] = useState(2);
  const [custInCount, setCustInCount] = useState(4);
  const [custInSig, setCustInSig] = useState<NodePort["signal"]>("audio");
  const [custOutCount, setCustOutCount] = useState(4);
  const [custOutSig, setCustOutSig] = useState<NodePort["signal"]>("dante");

  // Undo / Redo for active sheet
  const [undoStack, setUndoStack] = useState<SchematicSheet[]>([]);
  const [redoStack, setRedoStack] = useState<SchematicSheet[]>([]);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    kind: "node" | "room" | "note" | "pan";
    id?: string;
    sx: number;
    sy: number;
    ox: number;
    oy: number;
  } | null>(null);

  if (!open) return null;

  const activeSheet = sheets.find((s) => s.id === activeSheetId) || sheets[0];

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  function updateActiveSheet(updater: (s: SchematicSheet) => SchematicSheet, pushUndo = false) {
    if (pushUndo) {
      setUndoStack((prev) => [...prev.slice(-24), JSON.parse(JSON.stringify(activeSheet))]);
      setRedoStack([]);
    }
    setSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? updater(s) : s)));
  }

  function handleUndo() {
    if (!undoStack.length) return;
    const prevSheet = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(activeSheet))]);
    setUndoStack((u) => u.slice(0, -1));
    setSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? prevSheet : s)));
  }

  function handleRedo() {
    if (!redoStack.length) return;
    const nextSheet = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, JSON.parse(JSON.stringify(activeSheet))]);
    setRedoStack((r) => r.slice(0, -1));
    setSheets((prev) => prev.map((s) => (s.id === activeSheet.id ? nextSheet : s)));
  }

  function getPinCoords(node: CanvasNode, port: NodePort) {
    const ports = node.ports || [];
    const leftPorts = ports.filter((p) => p.side === "left" || p.side === "top");
    const rightPorts = ports.filter((p) => p.side === "right" || p.side === "bottom");
    const isLeft = port.side === "left" || port.side === "top";
    const list = isLeft ? leftPorts : rightPorts;
    const idx = Math.max(0, list.findIndex((p) => p.id === port.id));
    const y = node.y + 38 + idx * 18;
    const x = isLeft ? node.x : node.x + node.width;
    return { x, y };
  }

  function dropDevice(dev: AvDeviceTemplate) {
    const id = "sc-n-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
    const leftCount = dev.ports.filter((p) => p.side === "left" || p.side === "top").length;
    const rightCount = dev.ports.filter((p) => p.side === "right" || p.side === "bottom").length;
    const rows = Math.max(1, leftCount, rightCount);
    const height = Math.max(78, 44 + rows * 18);

    const newNode: CanvasNode = {
      id,
      label: `${dev.brand} ${dev.model}`,
      subtitle: `${dev.locationTag} • ${dev.category}`,
      locationTag: dev.locationTag,
      rackUnits: dev.rackUnits,
      type: dev.category === "MIXING CONSOLES" || dev.category === "PROCESSORS" ? "dsp" : "equipment",
      shape: "rect",
      layerId: dev.category === "AUDIO" || dev.category === "MIXING CONSOLES" ? "layer-av-audio" : "layer-av-video",
      x: 160 + (activeSheet.nodes.length % 4) * 50,
      y: 120 + (activeSheet.nodes.length % 4) * 45,
      width: 225,
      height,
      color: dev.color,
      borderColor: dev.borderColor,
      visibleToClient: true,
      procurementStatus: "Ordered",
      internalCostINR: dev.internalCostINR,
      clientPriceINR: dev.clientPriceINR,
      ports: dev.ports.map((p) => ({ ...p, id: `${id}-${p.id}` })),
    };

    updateActiveSheet((s) => ({ ...s, nodes: [...s.nodes, newNode] }), true);
    setSelectedNodeIds([id]);
    notify(`Placed ${dev.brand} ${dev.model}`);
  }

  function handlePinClick(e: React.MouseEvent, node: CanvasNode, port: NodePort) {
    e.stopPropagation();
    const coords = getPinCoords(node, port);
    if (!pendingPort) {
      setPendingPort({ nodeId: node.id, port, x: coords.x, y: coords.y });
      return;
    }
    if (pendingPort.nodeId === node.id) {
      setPendingPort(null);
      return;
    }
    const compat = checkPortCompatibility(pendingPort.port.signal, port.signal);
    const edgeColor =
      compat.level === "error"
        ? "#ef4444"
        : compat.level === "adapter"
          ? "#eab308"
          : AV_SIGNAL_COLORS[pendingPort.port.signal] || "#3b82f6";

    const newEdge: CanvasEdge = {
      id: "sc-e-" + Date.now().toString(36),
      from: pendingPort.nodeId,
      to: node.id,
      fromPortId: pendingPort.port.id,
      toPortId: port.id,
      layerId: "layer-av",
      label: compat.level === "adapter" ? `${pendingPort.port.name} (Adapter)` : pendingPort.port.name,
      color: edgeColor,
      signalType: pendingPort.port.signal,
      wireStyle: autoRoute ? "orthogonal" : "straight",
      endCap: "arrow",
      cableId: `CBL-${100 + activeSheet.edges.length}`,
    };
    updateActiveSheet((s) => ({ ...s, edges: [...s.edges, newEdge] }), true);
    setPendingPort(null);
    notify(compat.level === "ok" ? `Connected: ${compat.note}` : `${compat.note}`);
  }

  function copySelectionToClipboard(sendDirectlyToStudio = false) {
    const selSet = new Set(selectedNodeIds);
    const targetNodes = selSet.size > 0 ? activeSheet.nodes.filter((n) => selSet.has(n.id)) : activeSheet.nodes;
    const targetIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = activeSheet.edges.filter((e) => targetIds.has(e.from) && targetIds.has(e.to));

    if (targetNodes.length === 0) {
      notify("No devices to copy yet!");
      return;
    }

    saveToSchematicClipboard({
      nodes: targetNodes,
      edges: targetEdges,
      rooms: activeSheet.rooms,
      copiedAt: new Date().toISOString(),
    });

    if (sendDirectlyToStudio) {
      onSendToMainCanvas(targetNodes, targetEdges);
      notify(`Sent ${targetNodes.length} devices & ${targetEdges.length} wires to Studio Canvas!`);
      onClose();
    } else {
      notify(`Copied ${targetNodes.length} device(s) & ${targetEdges.length} wire(s) — paste on any sheet or main Studio!`);
    }
  }

  function pasteFromClipboard() {
    const clip = readSchematicClipboard();
    if (!clip || clip.nodes.length === 0) {
      notify("Clipboard is empty. Copy devices first!");
      return;
    }
    const base = Date.now().toString(36);
    const idMap = new Map<string, string>();
    const newNodes = clip.nodes.map((n, idx) => {
      const nid = `paste-${base}-${idx}`;
      idMap.set(n.id, nid);
      return {
        ...JSON.parse(JSON.stringify(n)),
        id: nid,
        x: n.x + 50,
        y: n.y + 50,
        ports: (n.ports || []).map((p) => ({ ...p, id: `${nid}-${p.id}` })),
      };
    });
    const newEdges = clip.edges
      .map((e, idx) => {
        const nf = idMap.get(e.from);
        const nt = idMap.get(e.to);
        if (!nf || !nt) return null;
        return {
          ...JSON.parse(JSON.stringify(e)),
          id: `paste-e-${base}-${idx}`,
          from: nf,
          to: nt,
          fromPortId: e.fromPortId ? `${nf}-${e.fromPortId}` : undefined,
          toPortId: e.toPortId ? `${nt}-${e.toPortId}` : undefined,
        };
      })
      .filter((x): x is CanvasEdge => x !== null);

    updateActiveSheet(
      (s) => ({ ...s, nodes: [...s.nodes, ...newNodes], edges: [...s.edges, ...newEdges] }),
      true
    );
    setSelectedNodeIds(newNodes.map((n) => n.id));
    notify(`Pasted ${newNodes.length} device(s) & ${newEdges.length} wire(s)!`);
  }

  function alignSelectedHorizontally() {
    if (selectedNodeIds.length < 2) {
      notify("Shift+Click 2+ devices to align them");
      return;
    }
    const sel = activeSheet.nodes.filter((n) => selectedNodeIds.includes(n.id));
    const avgY = Math.round(sel.reduce((a, b) => a + b.y, 0) / sel.length);
    updateActiveSheet(
      (s) => ({ ...s, nodes: s.nodes.map((n) => (selectedNodeIds.includes(n.id) ? { ...n, y: avgY } : n)) }),
      true
    );
  }

  function exportCableCsv() {
    const rows = [
      ["Cable ID", "Signal", "From Device", "To Device"],
      ...activeSheet.edges.map((e, idx) => [
        e.cableId || `CBL-${100 + idx}`,
        e.label,
        activeSheet.nodes.find((n) => n.id === e.from)?.label || e.from,
        activeSheet.nodes.find((n) => n.id === e.to)?.label || e.to,
      ]),
    ];
    const csv = rows.map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeSheet.name.replace(/\s+/g, "-").toLowerCase()}-cables.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  // Group devices by Categories, Brands, or Signals
  const groupedDevices = (() => {
    const q = search.trim().toLowerCase();
    const list = AV_DEVICE_LIBRARY.filter(
      (d) => !q || `${d.brand} ${d.model} ${d.category} ${d.locationTag}`.toLowerCase().includes(q)
    );
    const map = new Map<string, AvDeviceTemplate[]>();
    if (filterTab === "categories") {
      AV_CATEGORIES.forEach((cat) => {
        const items = list.filter((d) => d.category === cat);
        if (items.length > 0 || !q) map.set(cat, items);
      });
    } else if (filterTab === "brands") {
      list.forEach((d) => map.set(d.brand.toUpperCase(), [...(map.get(d.brand.toUpperCase()) || []), d]));
    } else {
      (["audio", "dante", "video", "network", "control"] as const).forEach((sig) => {
        const items = list.filter((d) => d.ports.some((p) => p.signal === sig));
        if (items.length > 0) map.set(sig.toUpperCase(), items);
      });
    }
    return Array.from(map.entries());
  })();

  const selectedNode = activeSheet.nodes.find((n) => n.id === selectedNodeIds[0]) || null;
  const rackDevices = activeSheet.nodes.filter((n) => (n.rackUnits && n.rackUnits > 0) || n.locationTag?.includes("RACK"));

  return (
    <div className="fixed inset-0 z-50 bg-[#0b101d] text-slate-100 flex flex-col overflow-hidden select-none">
      {/* Top Menu Bar (Exact EasySchematic Style) */}
      <header className="h-10 bg-[#0d1322] border-b border-slate-800 px-3 flex items-center justify-between gap-3 text-xs shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 font-bold text-slate-100">
            <span className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center">
              <Cpu className="w-3.5 h-3.5 text-white" />
            </span>
            <span>Schematics Editor</span>
          </div>
          <div className="hidden md:flex items-center gap-1 text-[11px] text-slate-300">
            <button onClick={() => setShowBuilderModal(true)} className="px-2 py-1 rounded hover:bg-slate-800">Insert</button>
            <button onClick={exportCableCsv} className="px-2 py-1 rounded hover:bg-slate-800">Export CSV</button>
            <button onClick={() => setRightDrawer(rightDrawer === "cables" ? null : "cables")} className="px-2 py-1 rounded hover:bg-slate-800">Reports</button>
            <button onClick={() => copySelectionToClipboard(false)} className="px-2 py-1 rounded hover:bg-slate-800 text-sky-300 inline-flex items-center gap-1">
              <Copy className="w-3 h-3" /> Copy
            </button>
            <button onClick={pasteFromClipboard} className="px-2 py-1 rounded hover:bg-slate-800 text-emerald-300 inline-flex items-center gap-1">
              <ClipboardPaste className="w-3 h-3" /> Paste
            </button>
          </div>
        </div>

        <div className="font-semibold text-slate-200 truncate">{activeSheet.name}</div>

        <div className="flex items-center gap-1.5">
          <button onClick={handleUndo} disabled={!undoStack.length} className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30" title="Undo">
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={handleRedo} disabled={!redoStack.length} className="p-1.5 rounded hover:bg-slate-800 disabled:opacity-30" title="Redo">
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={alignSelectedHorizontally} className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] inline-flex items-center gap-1">
            <AlignHorizontalJustifyCenter className="w-3 h-3" /> Align
          </button>
          <button
            onClick={() => copySelectionToClipboard(true)}
            className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-semibold inline-flex items-center gap-1"
            title="Copy selected/all blocks & paste straight into your main BuildGrid Studio canvas"
          >
            <Check className="w-3.5 h-3.5" /> Copy to Studio &amp; Close
          </button>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white" title="Close to App Menu">
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Sheet Tabs Strip */}
      <div className="h-8 bg-[#111827] border-b border-slate-800 px-3 flex items-center gap-1.5 text-[11px] shrink-0 overflow-x-auto">
        {sheets.map((s) => (
          <button
            key={s.id}
            onClick={() => setActiveSheetId(s.id)}
            className={`px-3 py-1 rounded-t border-b-2 font-medium whitespace-nowrap ${
              s.id === activeSheet.id
                ? "bg-[#0b101d] border-blue-500 text-white"
                : "text-slate-400 border-transparent hover:text-slate-200"
            }`}
          >
            {s.name}
          </button>
        ))}
        <button
          onClick={() => {
            const id = "sheet-" + Date.now().toString(36);
            setSheets((prev) => [...prev, { id, name: `Sheet ${prev.length + 1}`, nodes: [], edges: [], rooms: [], notes: [] }]);
            setActiveSheetId(id);
          }}
          className="px-2 py-0.5 rounded hover:bg-slate-800 text-slate-400"
          title="Add New Schematic Sheet"
        >
          +
        </button>
      </div>

      {/* Main Split Body */}
      <div className="flex-1 flex relative overflow-hidden">
        {/* Left DEVICES Sidebar */}
        {leftOpen ? (
          <aside className="w-64 bg-[#0d1322] border-r border-slate-800 flex flex-col shrink-0 z-20">
            <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 text-[11px] font-bold tracking-wider text-slate-300">
              <span>DEVICES</span>
              <button onClick={() => setLeftOpen(false)} className="text-slate-400 hover:text-white">&lt;</button>
            </div>

            <div className="p-2.5 space-y-2 border-b border-slate-800">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search devices..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#161e2e] border border-slate-700 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-3 rounded-lg bg-[#161e2e] p-0.5 text-[10px] font-semibold">
                {(["categories", "brands", "signals"] as const).map((t) => (
                  <button
                    key={t}
                    onClick={() => setFilterTab(t)}
                    className={`py-1 rounded capitalize ${filterTab === t ? "bg-slate-700 text-white" : "text-slate-400"}`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              <div className="space-y-1 text-xs">
                <button
                  onClick={() =>
                    updateActiveSheet(
                      (s) => ({
                        ...s,
                        notes: [...s.notes, { id: "sn-" + Date.now().toString(36), text: "Schematic Note...", x: 180, y: 140 }],
                      }),
                      true
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#161e2e] hover:bg-slate-800 border border-slate-700/70 flex items-center gap-2 text-left"
                >
                  <StickyNote className="w-3.5 h-3.5 text-amber-400" /> Note
                </button>
                <button
                  onClick={() =>
                    updateActiveSheet(
                      (s) => ({
                        ...s,
                        rooms: [
                          ...s.rooms,
                          {
                            id: "rm-" + Date.now().toString(36),
                            name: `ROOM / RACK ${s.rooms.length + 1}`,
                            x: 100 + s.rooms.length * 40,
                            y: 90,
                            width: 300,
                            height: 360,
                          },
                        ],
                      }),
                      true
                    )
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#161e2e] hover:bg-slate-800 border border-slate-700/70 flex items-center gap-2 text-left"
                >
                  <Box className="w-3.5 h-3.5 text-sky-400" /> Room
                </button>
                <button
                  onClick={() => setShowBuilderModal(true)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5" /> Create New Device
                </button>
              </div>
            </div>

            {/* Expandable Category / Brand / Signal Accordion Tree */}
            <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5 text-[11px]">
              {groupedDevices.map(([group, items]) => {
                const isExp = Boolean(expandedGroups[group] || search.trim());
                return (
                  <div key={group}>
                    <button
                      onClick={() => setExpandedGroups((prev) => ({ ...prev, [group]: !prev[group] }))}
                      className="w-full px-2 py-1.5 rounded hover:bg-slate-800/70 flex items-center justify-between text-slate-300 font-semibold"
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        {isExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                        <span className="truncate">{group}</span>
                      </span>
                      <span className="text-[10px] text-slate-500">{items.length}</span>
                    </button>
                    {isExp && (
                      <div className="pl-4 pr-1 space-y-1 pb-1">
                        {items.map((dev) => (
                          <button
                            key={dev.id}
                            onClick={() => dropDevice(dev)}
                            className="w-full text-left p-1.5 rounded bg-[#161e2e]/80 hover:bg-blue-600/20 border border-slate-800 hover:border-blue-500/50 transition"
                          >
                            <div className="font-semibold text-slate-200 truncate">
                              {dev.brand} {dev.model}
                            </div>
                            <div className="text-[9px] text-slate-400">
                              {dev.locationTag} • {dev.ports.length} I/O pins
                            </div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </aside>
        ) : (
          <button
            onClick={() => setLeftOpen(true)}
            className="w-6 bg-[#0d1322] border-r border-slate-800 flex items-center justify-center text-slate-400 hover:text-white"
            title="Open Devices"
          >
            &gt;
          </button>
        )}

        {/* Main Blueprint Schematic Canvas */}
        <div
          ref={canvasRef}
          onPointerDown={(e) => {
            if (e.button === 1 || e.shiftKey) {
              dragRef.current = { kind: "pan", sx: e.clientX, sy: e.clientY, ox: pan.x, oy: pan.y };
              return;
            }
            setPendingPort(null);
            setSelectedNodeIds([]);
            setSelectedEdgeId(null);
          }}
          onPointerMove={(e) => {
            const rect = canvasRef.current?.getBoundingClientRect();
            if (rect) {
              setMousePos({ x: (e.clientX - rect.left - pan.x) / zoom, y: (e.clientY - rect.top - pan.y) / zoom });
            }
            const d = dragRef.current;
            if (!d) return;
            if (d.kind === "pan") {
              setPan({ x: d.ox + (e.clientX - d.sx), y: d.oy + (e.clientY - d.sy) });
              return;
            }
            const dx = (e.clientX - d.sx) / zoom;
            const dy = (e.clientY - d.sy) / zoom;
            const snap = (v: number) => Math.round(v / 8) * 8;
            if (d.kind === "node" && d.id) {
              updateActiveSheet((s) => ({
                ...s,
                nodes: s.nodes.map((n) => (n.id === d.id ? { ...n, x: snap(d.ox + dx), y: snap(d.oy + dy) } : n)),
              }));
            } else if (d.kind === "room" && d.id) {
              updateActiveSheet((s) => ({
                ...s,
                rooms: s.rooms.map((r) => (r.id === d.id ? { ...r, x: snap(d.ox + dx), y: snap(d.oy + dy) } : r)),
              }));
            } else if (d.kind === "note" && d.id) {
              updateActiveSheet((s) => ({
                ...s,
                notes: s.notes.map((n) => (n.id === d.id ? { ...n, x: Math.round(d.ox + dx), y: Math.round(d.oy + dy) } : n)),
              }));
            }
          }}
          onPointerUp={() => {
            dragRef.current = null;
          }}
          className="flex-1 relative overflow-hidden bg-[#0b101d]"
          style={{
            backgroundImage: "radial-gradient(circle at 1px 1px, rgba(148,163,184,0.14) 1px, transparent 0)",
            backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          {/* Top-Right Auto-Route Pill */}
          <button
            onClick={() => setAutoRoute((v) => !v)}
            className="absolute top-3 right-3 z-20 px-3 py-1 rounded-full bg-[#161e2e] border border-slate-700 text-[11px] font-semibold text-slate-300 hover:border-blue-500"
          >
            Auto-Route {autoRoute ? "ON" : "OFF"}
          </button>

          {/* Toast */}
          {toast && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3.5 py-1 rounded-full bg-blue-600 text-white text-xs font-semibold shadow-xl">
              {toast}
            </div>
          )}

          {/* World Container */}
          <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "0 0" }} className="absolute inset-0 w-[1800px] h-[1100px]">
            {/* Room Containers (Gray EasySchematic Boxes) */}
            {activeSheet.rooms.map((room) => (
              <div
                key={room.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragRef.current = { kind: "room", id: room.id, sx: e.clientX, sy: e.clientY, ox: room.x, oy: room.y };
                }}
                style={{ left: room.x, top: room.y, width: room.width, height: room.height }}
                className="absolute rounded bg-[#64748b]/45 border border-slate-400/50 cursor-move"
              >
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-200 bg-slate-800/70 flex items-center justify-between">
                  <span>{room.name}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateActiveSheet((s) => ({ ...s, rooms: s.rooms.filter((r) => r.id !== room.id) }), true);
                    }}
                    className="opacity-60 hover:opacity-100"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}

            {/* SVG Routed Signal Cables */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible">
              {activeSheet.edges.map((edge, idx) => {
                const fromNode = activeSheet.nodes.find((n) => n.id === edge.from);
                const toNode = activeSheet.nodes.find((n) => n.id === edge.to);
                if (!fromNode || !toNode) return null;
                const fp = fromNode.ports?.find((p) => p.id === edge.fromPortId);
                const tp = toNode.ports?.find((p) => p.id === edge.toPortId);
                const p1 = fp ? getPinCoords(fromNode, fp) : { x: fromNode.x + fromNode.width, y: fromNode.y + fromNode.height / 2 };
                const p2 = tp ? getPinCoords(toNode, tp) : { x: toNode.x, y: toNode.y + toNode.height / 2 };
                const midX = (p1.x + p2.x) / 2 + ((idx % 5) - 2) * 8;
                const d = autoRoute
                  ? `M ${p1.x} ${p1.y} L ${midX} ${p1.y} L ${midX} ${p2.y} L ${p2.x} ${p2.y}`
                  : `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`;
                const isSel = selectedEdgeId === edge.id;
                return (
                  <g key={edge.id} className="pointer-events-auto cursor-pointer">
                    <path d={d} fill="none" stroke="transparent" strokeWidth={10} onClick={(ev) => { ev.stopPropagation(); setSelectedEdgeId(edge.id); setRightDrawer("inspector"); }} />
                    <path d={d} fill="none" stroke={edge.color} strokeWidth={isSel ? 3 : 1.75} onClick={(ev) => { ev.stopPropagation(); setSelectedEdgeId(edge.id); setRightDrawer("inspector"); }} />
                    <text x={midX} y={(p1.y + p2.y) / 2 - 5} fill={edge.color} fontSize="10" fontWeight="600" textAnchor="middle">
                      {edge.label}
                    </text>
                  </g>
                );
              })}
              {pendingPort && (
                <line
                  x1={pendingPort.x}
                  y1={pendingPort.y}
                  x2={mousePos.x}
                  y2={mousePos.y}
                  stroke={pendingPort.port.color}
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
              )}
            </svg>

            {/* Pin-Level Device Cards */}
            {activeSheet.nodes.map((node) => {
              const isSel = selectedNodeIds.includes(node.id);
              const ports = node.ports || [];
              const leftPorts = ports.filter((p) => p.side === "left" || p.side === "top");
              const rightPorts = ports.filter((p) => p.side === "right" || p.side === "bottom");

              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.shiftKey) {
                      setSelectedNodeIds((prev) => (prev.includes(node.id) ? prev.filter((x) => x !== node.id) : [...prev, node.id]));
                    } else {
                      setSelectedNodeIds([node.id]);
                    }
                    setSelectedEdgeId(null);
                    dragRef.current = { kind: "node", id: node.id, sx: e.clientX, sy: e.clientY, ox: node.x, oy: node.y };
                  }}
                  style={{ left: node.x, top: node.y, width: node.width, minHeight: node.height }}
                  className={`absolute rounded bg-[#161e2e] border shadow-lg cursor-move ${
                    isSel ? "border-blue-400 ring-2 ring-blue-500/40" : "border-slate-600"
                  }`}
                >
                  <div className="px-2 py-1 bg-[#0f172a] border-b border-slate-700 flex items-center justify-between text-[10px]">
                    <span className="font-bold text-slate-100 truncate">{node.label}</span>
                    <span className="text-[9px] text-sky-400 uppercase ml-1 shrink-0">{node.locationTag || "AV"}</span>
                  </div>

                  {/* Input & Output Pin Rows */}
                  <div className="flex justify-between py-1.5 text-[9px] font-mono">
                    <div className="space-y-1">
                      {leftPorts.map((p) => (
                        <button
                          key={p.id}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => handlePinClick(e, node, p)}
                          className="flex items-center gap-1 -ml-1.5 hover:text-white text-slate-300"
                        >
                          <span className="w-2.5 h-2.5 rounded-full border border-slate-950 shrink-0" style={{ backgroundColor: p.color }} />
                          <span>{p.name}</span>
                        </button>
                      ))}
                    </div>
                    <div className="space-y-1 text-right">
                      {rightPorts.map((p) => (
                        <button
                          key={p.id}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => handlePinClick(e, node, p)}
                          className="flex items-center justify-end gap-1 -mr-1.5 hover:text-white text-slate-300 w-full"
                        >
                          <span>{p.name}</span>
                          <span className="w-2.5 h-2.5 rounded-full border border-slate-950 shrink-0" style={{ backgroundColor: p.color }} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Cream Sticky Notes inside Schematic */}
            {activeSheet.notes.map((n) => (
              <div
                key={n.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  dragRef.current = { kind: "note", id: n.id, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y };
                }}
                style={{ left: n.x, top: n.y }}
                className="absolute w-48 rounded bg-[#fef3c7] text-slate-900 p-2 shadow-xl text-[10px] cursor-move border border-amber-300"
              >
                <div className="flex justify-between font-bold mb-0.5">
                  <span>Note</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      updateActiveSheet((s) => ({ ...s, notes: s.notes.filter((x) => x.id !== n.id) }));
                    }}
                  >
                    ✕
                  </button>
                </div>
                <textarea
                  value={n.text}
                  onPointerDown={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    updateActiveSheet((s) => ({
                      ...s,
                      notes: s.notes.map((x) => (x.id === n.id ? { ...x, text: e.target.value } : x)),
                    }))
                  }
                  rows={4}
                  className="w-full bg-transparent resize-none focus:outline-none leading-tight"
                />
              </div>
            ))}
          </div>

          {/* Bottom-Left Live Minimap */}
          <div className="absolute bottom-3 left-3 w-44 h-28 rounded bg-[#0f172a]/90 border border-slate-600 p-1.5 pointer-events-none z-20 overflow-hidden">
            <div className="text-[8px] uppercase text-slate-400 mb-0.5">Minimap</div>
            <div className="relative w-full h-full">
              {activeSheet.rooms.map((r) => (
                <div
                  key={r.id}
                  style={{ left: r.x * 0.1, top: r.y * 0.1, width: r.width * 0.1, height: r.height * 0.1 }}
                  className="absolute bg-slate-500/40 border border-slate-400/50"
                />
              ))}
              {activeSheet.nodes.map((n) => (
                <div
                  key={n.id}
                  style={{ left: n.x * 0.1, top: n.y * 0.1, width: Math.max(6, n.width * 0.1), height: Math.max(4, n.height * 0.1) }}
                  className="absolute bg-blue-500/80"
                />
              ))}
            </div>
          </div>

          {/* Bottom-Right Zoom Stack */}
          <div className="absolute bottom-3 right-3 z-20 flex flex-col gap-1 bg-[#161e2e] border border-slate-700 rounded-lg p-1 text-xs">
            <button onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))} className="p-1 hover:bg-slate-800 rounded" title="Zoom In"><ZoomIn className="w-3.5 h-3.5" /></button>
            <button onClick={() => setZoom((z) => Math.max(0.4, Number((z - 0.1).toFixed(2))))} className="p-1 hover:bg-slate-800 rounded" title="Zoom Out"><ZoomOut className="w-3.5 h-3.5" /></button>
            <button onClick={() => { setZoom(0.9); setPan({ x: 30, y: 20 }); }} className="p-1 hover:bg-slate-800 rounded" title="Fit View"><Maximize2 className="w-3.5 h-3.5" /></button>
          </div>
        </div>

        {/* Right Collapsible Drawer Content */}
        {rightDrawer && (
          <aside className="w-72 bg-[#0d1322] border-l border-slate-800 p-3 flex flex-col gap-3 text-xs z-20 overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2 font-bold uppercase text-[11px]">
              <span>{rightDrawer}</span>
              <button onClick={() => setRightDrawer(null)}>✕</button>
            </div>

            {rightDrawer === "inspector" && (
              selectedNode ? (
                <div className="space-y-2">
                  <input
                    value={selectedNode.label}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({
                        ...s,
                        nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n)),
                      }))
                    }
                    className="w-full px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700 font-bold"
                  />
                  <input
                    value={selectedNode.locationTag || ""}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({
                        ...s,
                        nodes: s.nodes.map((n) => (n.id === selectedNode.id ? { ...n, locationTag: e.target.value } : n)),
                      }))
                    }
                    placeholder="Location (IN RACK, FOH...)"
                    className="w-full px-2 py-1.5 rounded bg-[#161e2e] border border-slate-700"
                  />
                  <button
                    onClick={() => copySelectionToClipboard(false)}
                    className="w-full py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                  >
                    Copy Device for Other Canvas
                  </button>
                  <button
                    onClick={() => {
                      updateActiveSheet(
                        (s) => ({
                          ...s,
                          nodes: s.nodes.filter((n) => n.id !== selectedNode.id),
                          edges: s.edges.filter((e) => e.from !== selectedNode.id && e.to !== selectedNode.id),
                        }),
                        true
                      );
                      setSelectedNodeIds([]);
                    }}
                    className="w-full py-1.5 rounded bg-rose-600/20 border border-rose-500/40 text-rose-300 font-semibold"
                  >
                    Delete Device
                  </button>
                </div>
              ) : (
                <div className="opacity-60">Click any device or cable on the schematic to inspect or copy it.</div>
              )
            )}

            {rightDrawer === "cables" && (
              <div className="space-y-2">
                <button onClick={exportCableCsv} className="w-full py-1.5 rounded bg-emerald-600 text-white font-semibold inline-flex items-center justify-center gap-1">
                  <Download className="w-3.5 h-3.5" /> Export Cable Schedule CSV
                </button>
                {activeSheet.edges.map((e, idx) => (
                  <div key={e.id} className="p-2 rounded bg-[#161e2e] border border-slate-800 text-[11px]">
                    <div className="font-bold" style={{ color: e.color }}>{e.cableId || `CBL-${100 + idx}`} • {e.label}</div>
                    <div className="opacity-70 truncate">
                      {activeSheet.nodes.find((n) => n.id === e.from)?.label} → {activeSheet.nodes.find((n) => n.id === e.to)?.label}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {rightDrawer === "rack" && (
              <div className="space-y-1.5">
                {rackDevices.map((d, i) => (
                  <div key={d.id} className="p-2 rounded bg-[#161e2e] border-l-4 border-blue-500 flex justify-between">
                    <span className="truncate font-semibold">{d.label}</span>
                    <span className="text-amber-300 font-mono">U{i + 1} ({d.rackUnits || 1}U)</span>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}

        {/* Far-Right Vertical Tab Strip (Exact EasySchematic Style) */}
        <div className="w-7 bg-[#0d1322] border-l border-slate-800 flex flex-col items-center py-3 gap-6 text-[10px] font-bold tracking-widest text-slate-400 shrink-0">
          <button onClick={() => setRightDrawer(rightDrawer === "inspector" ? null : "inspector")} className={`[writing-mode:vertical-rl] hover:text-white flex items-center gap-1 ${rightDrawer === "inspector" ? "text-blue-400" : ""}`}>
            <Sliders className="w-3 h-3" /> INSPECTOR
          </button>
          <button onClick={() => setRightDrawer(rightDrawer === "cables" ? null : "cables")} className={`[writing-mode:vertical-rl] hover:text-white flex items-center gap-1 ${rightDrawer === "cables" ? "text-blue-400" : ""}`}>
            <Cable className="w-3 h-3" /> CABLES
          </button>
          <button onClick={() => setRightDrawer(rightDrawer === "rack" ? null : "rack")} className={`[writing-mode:vertical-rl] hover:text-white flex items-center gap-1 ${rightDrawer === "rack" ? "text-blue-400" : ""}`}>
            <Server className="w-3 h-3" /> RACK
          </button>
        </div>
      </div>

      {/* Create New Device Modal */}
      {showBuilderModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const id = "sc-cust-" + Date.now().toString(36);
              const ports: NodePort[] = [];
              for (let i = 1; i <= custInCount; i++) {
                ports.push({ id: `${id}-in-${i}`, name: `IN ${i}`, side: "left", signal: custInSig, color: AV_SIGNAL_COLORS[custInSig] });
              }
              for (let i = 1; i <= custOutCount; i++) {
                ports.push({ id: `${id}-out-${i}`, name: `OUT ${i}`, side: "right", signal: custOutSig, color: AV_SIGNAL_COLORS[custOutSig] });
              }
              const rows = Math.max(1, custInCount, custOutCount);
              updateActiveSheet(
                (s) => ({
                  ...s,
                  nodes: [
                    ...s.nodes,
                    {
                      id,
                      label: `${custBrand} ${custName}`,
                      subtitle: custLoc,
                      locationTag: custLoc,
                      rackUnits: custRu,
                      type: "dsp",
                      shape: "rect",
                      layerId: "layer-av",
                      x: 240,
                      y: 160,
                      width: 225,
                      height: Math.max(82, 44 + rows * 18),
                      color: "#172554",
                      borderColor: "#3b82f6",
                      visibleToClient: true,
                      procurementStatus: "Ordered",
                      internalCostINR: 0,
                      clientPriceINR: 0,
                      ports,
                    },
                  ],
                }),
                true
              );
              setShowBuilderModal(false);
            }}
            className="w-full max-w-md rounded-2xl bg-[#0d1322] border border-slate-700 p-5 space-y-3 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between font-bold text-sm">
              <span className="inline-flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-blue-400" /> Create New AV Device</span>
              <button type="button" onClick={() => setShowBuilderModal(false)}>✕</button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={custBrand} onChange={(e) => setCustBrand(e.target.value)} placeholder="Brand" className="px-2.5 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
              <input value={custName} onChange={(e) => setCustName(e.target.value)} placeholder="Model / Name" className="px-2.5 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={custLoc} onChange={(e) => setCustLoc(e.target.value)} placeholder="Location (IN RACK)" className="px-2.5 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
              <input type="number" min={0} max={12} value={custRu} onChange={(e) => setCustRu(Number(e.target.value))} placeholder="RU" className="px-2.5 py-1.5 rounded bg-[#161e2e] border border-slate-700" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 rounded bg-[#161e2e] space-y-1">
                <div className="font-bold text-emerald-400">Left Inputs</div>
                <input type="number" min={1} max={16} value={custInCount} onChange={(e) => setCustInCount(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700" />
                <select value={custInSig} onChange={(e) => setCustInSig(e.target.value as NodePort["signal"])} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700">
                  <option value="audio">Audio</option><option value="dante">Dante</option><option value="video">Video</option><option value="network">Network</option><option value="control">Control</option>
                </select>
              </div>
              <div className="p-2 rounded bg-[#161e2e] space-y-1">
                <div className="font-bold text-blue-400">Right Outputs</div>
                <input type="number" min={1} max={16} value={custOutCount} onChange={(e) => setCustOutCount(Number(e.target.value))} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700" />
                <select value={custOutSig} onChange={(e) => setCustOutSig(e.target.value as NodePort["signal"])} className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-700">
                  <option value="dante">Dante</option><option value="audio">Audio</option><option value="video">Video</option><option value="network">Network</option><option value="control">Control</option>
                </select>
              </div>
            </div>
            <button type="submit" className="w-full py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold">
              Add Device to Schematic
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
