"use client";

import React, { useEffect, useRef, useState } from "react";
import { FLOOR_MATERIALS, FLOW_CATALOG } from "../data/flowCatalog";
import {
  dist2D,
  formatPlanArea,
  formatPlanLength,
  pointToSegmentProjection,
  snapPlanPoint,
} from "../engine/planGraph";
import { useFlowStore } from "../store/useFlowStore";
import type { FlowItem, OpeningKind, WallOpening, WallSegment } from "../types";

export function PlanCanvas2D() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const store = useFlowStore();
  const [cam, setCam] = useState({ x: 0, y: 0, zoom: 54 }); // zoom = px per meter
  const [hoverWorld, setHoverWorld] = useState<{ x: number; y: number } | null>(null);
  const [wallAnchor, setWallAnchor] = useState<{ x: number; y: number; nodeId?: string } | null>(null);
  const [rectAnchor, setRectAnchor] = useState<{ x: number; y: number } | null>(null);
  const [dimAnchor, setDimAnchor] = useState<{ x: number; y: number } | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ gx?: number; gy?: number }>({});
  const [editingWallDim, setEditingWallDim] = useState<{
    wallId: string;
    sx: number;
    sy: number;
    value: string;
  } | null>(null);
  const [bpImg, setBpImg] = useState<HTMLImageElement | null>(null);

  const dragRef = useRef<
    | { kind: "pan"; startX: number; startY: number; origCamX: number; origCamY: number }
    | { kind: "node"; nodeId: string }
    | {
        kind: "wall";
        wallId: string;
        startWorldX: number;
        startWorldY: number;
        origStart: { x: number; y: number };
        origEnd: { x: number; y: number };
      }
    | { kind: "item"; itemId: string; offsetX: number; offsetY: number }
    | null
  >(null);

  useEffect(() => {
    if (!store.blueprintUnderlay?.url) {
      setBpImg(null);
      return;
    }
    const img = new Image();
    img.onload = () => setBpImg(img);
    img.src = store.blueprintUnderlay.url;
  }, [store.blueprintUnderlay?.url]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        setWallAnchor(null);
        setRectAnchor(null);
        setDimAnchor(null);
        store.setPendingCatalogId(null);
        store.setTool("select");
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        store.undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        store.redo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        store.deleteSelected();
      } else if (e.key.toLowerCase() === "r" && store.selectedKind === "item" && store.selectedId) {
        const it = store.items.find((x) => x.id === store.selectedId);
        if (it) store.updateItemProps(it.id, { rotationDeg: (it.rotationDeg + 45) % 360 });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [store.selectedKind, store.selectedId, store.items]);

  function screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const sx = clientX - rect.left - rect.width / 2;
    const sy = clientY - rect.top - rect.height / 2;
    return {
      x: cam.x + sx / cam.zoom,
      y: cam.y + sy / cam.zoom,
    };
  }

  function worldToScreen(wx: number, wy: number, w: number, h: number): [number, number] {
    return [(wx - cam.x) * cam.zoom + w / 2, (wy - cam.y) * cam.zoom + h / 2];
  }

  // Draw crisp 2D architectural plan
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(300, container.clientWidth);
    const h = Math.max(240, container.clientHeight);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Architectural drafting paper background
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, w, h);

    const fid = store.activeFloorId;
    const floorNodes = store.nodes.filter((n) => n.floorId === fid);
    const floorWalls = store.walls.filter((wl) => wl.floorId === fid);
    const floorRooms = store.rooms.filter((r) => r.floorId === fid);
    const floorItems = store.items.filter((it) => it.floorId === fid);
    const nodeMap = new Map(floorNodes.map((n) => [n.id, n]));

    // Blueprint underlay
    if (bpImg && store.blueprintUnderlay?.visible) {
      ctx.save();
      ctx.globalAlpha = store.blueprintUnderlay.opacity;
      const [bx, by] = worldToScreen(-store.blueprintUnderlay.width / 2, -store.blueprintUnderlay.depth / 2, w, h);
      ctx.drawImage(
        bpImg,
        bx,
        by,
        store.blueprintUnderlay.width * cam.zoom,
        store.blueprintUnderlay.depth * cam.zoom
      );
      ctx.restore();
    }

    // 1m & 0.5m Grid
    if (store.showGrid) {
      const startX = Math.floor(cam.x - w / (2 * cam.zoom));
      const endX = Math.ceil(cam.x + w / (2 * cam.zoom));
      const startY = Math.floor(cam.y - h / (2 * cam.zoom));
      const endY = Math.ceil(cam.y + h / (2 * cam.zoom));

      ctx.lineWidth = 1;
      for (let gx = startX; gx <= endX; gx += 0.5) {
        const [sx] = worldToScreen(gx, 0, w, h);
        ctx.strokeStyle = Math.abs(gx % 1) < 0.01 ? "#e2e8f0" : "#f1f5f9";
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, h);
        ctx.stroke();
      }
      for (let gy = startY; gy <= endY; gy += 0.5) {
        const [, sy] = worldToScreen(0, gy, w, h);
        ctx.strokeStyle = Math.abs(gy % 1) < 0.01 ? "#e2e8f0" : "#f1f5f9";
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();
      }
    }

    // 1. Detected Rooms (floor fill + name + area)
    for (const room of floorRooms) {
      if (room.polygon.length < 3) continue;
      const mat = FLOOR_MATERIALS.find((m) => m.id === room.floorMaterial);
      ctx.beginPath();
      room.polygon.forEach(([px, py], idx) => {
        const [sx, sy] = worldToScreen(px, py, w, h);
        if (idx === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
      ctx.fillStyle = mat?.color2d || "#fef3c7";
      ctx.fill();
      if (store.selectedKind === "room" && store.selectedId === room.id) {
        ctx.strokeStyle = "#0ea5e9";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Room label
      const [cx, cy] = worldToScreen(room.centroid[0], room.centroid[1], w, h);
      ctx.textAlign = "center";
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px Inter, system-ui, sans-serif";
      ctx.fillText(room.name, cx, cy - 4);
      ctx.fillStyle = "#0369a1";
      ctx.font = "600 11px monospace";
      ctx.fillText(formatPlanArea(room.areaM2, store.units), cx, cy + 12);
    }

    // 2. Furniture & AV Items (Top-down 2D architectural symbols)
    for (const item of floorItems) {
      drawCatalogSymbol2D(ctx, item, w, h, cam, store.selectedKind === "item" && store.selectedId === item.id);
    }

    // 3. Connected Walls + Dimension Lines
    for (const wall of floorWalls) {
      const a = nodeMap.get(wall.startNodeId);
      const b = nodeMap.get(wall.endNodeId);
      if (!a || !b) continue;
      const [ax, ay] = worldToScreen(a.x, a.y, w, h);
      const [bx, by] = worldToScreen(b.x, b.y, w, h);
      const isSelected = store.selectedKind === "wall" && store.selectedId === wall.id;
      const thickPx = Math.max(4, wall.thickness * cam.zoom);

      ctx.save();
      ctx.lineCap = "round";
      ctx.lineWidth = thickPx;
      ctx.strokeStyle = isSelected ? "#0284c7" : "#1e293b";
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      // Inner architectural core highlight
      ctx.lineWidth = Math.max(2, thickPx - 3);
      ctx.strokeStyle = isSelected ? "#38bdf8" : "#334155";
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.restore();

      // Openings on this wall (Doors with swing arcs & Windows)
      const wallOpenings = store.openings.filter((o) => o.wallId === wall.id);
      for (const op of wallOpenings) {
        drawOpeningSymbol2D(
          ctx,
          a,
          b,
          wall.thickness,
          op,
          w,
          h,
          cam,
          store.selectedKind === "opening" && store.selectedId === op.id
        );
      }

      // Wall Dimension Line + Length Pill
      if (store.showDimensions) {
        const len = dist2D(a.x, a.y, b.x, b.y);
        const angle = Math.atan2(by - ay, bx - ax);
        const nx = -Math.sin(angle);
        const ny = Math.cos(angle);
        const offset = thickPx / 2 + 18;
        const d1x = ax + nx * offset;
        const d1y = ay + ny * offset;
        const d2x = bx + nx * offset;
        const d2y = by + ny * offset;

        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(d1x, d1y);
        ctx.lineTo(d2x, d2y);
        ctx.stroke();

        const mx = (d1x + d2x) / 2;
        const my = (d1y + d2y) / 2;
        const txt = formatPlanLength(len, store.units);
        ctx.font = "600 10px monospace";
        const tw = ctx.measureText(txt).width + 8;
        ctx.fillStyle = isSelected ? "#0284c7" : "#ffffff";
        ctx.strokeStyle = isSelected ? "#0284c7" : "#cbd5e1";
        ctx.beginPath();
        ctx.roundRect(mx - tw / 2, my - 8, tw, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isSelected ? "#ffffff" : "#0f172a";
        ctx.textAlign = "center";
        ctx.fillText(txt, mx, my + 3.5);
      }
    }

    // 4. Corner Nodes (Handles)
    for (const n of floorNodes) {
      const [sx, sy] = worldToScreen(n.x, n.y, w, h);
      const isSel = store.selectedKind === "node" && store.selectedId === n.id;
      ctx.fillStyle = isSel ? "#0ea5e9" : "#ffffff";
      ctx.strokeStyle = isSel ? "#0369a1" : "#334155";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, isSel ? 5.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 5. Orthogonal Snap Guides
    if (snapGuides.gx !== undefined) {
      const [gx] = worldToScreen(snapGuides.gx, 0, w, h);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#10b981";
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (snapGuides.gy !== undefined) {
      const [, gy] = worldToScreen(0, snapGuides.gy, w, h);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = "#10b981";
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 6. Live Drawing Previews
    if (store.activeTool === "wall" && wallAnchor && hoverWorld) {
      const [ax, ay] = worldToScreen(wallAnchor.x, wallAnchor.y, w, h);
      const [bx, by] = worldToScreen(hoverWorld.x, hoverWorld.y, w, h);
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(4, store.defaultWallThickness * cam.zoom);
      ctx.strokeStyle = "rgba(14, 165, 233, 0.55)";
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();

      const len = dist2D(wallAnchor.x, wallAnchor.y, hoverWorld.x, hoverWorld.y);
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(formatPlanLength(len, store.units), (ax + bx) / 2, (ay + by) / 2 - 12);
    }

    if (store.activeTool === "room-rect" && rectAnchor && hoverWorld) {
      const [ax, ay] = worldToScreen(rectAnchor.x, rectAnchor.y, w, h);
      const [bx, by] = worldToScreen(hoverWorld.x, hoverWorld.y, w, h);
      ctx.fillStyle = "rgba(14, 165, 233, 0.14)";
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2;
      ctx.fillRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
      ctx.strokeRect(Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay));
      const rw = Math.abs(hoverWorld.x - rectAnchor.x);
      const rd = Math.abs(hoverWorld.y - rectAnchor.y);
      ctx.fillStyle = "#0369a1";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`${rw.toFixed(1)}m × ${rd.toFixed(1)}m (${(rw * rd).toFixed(1)} m²)`, (ax + bx) / 2, (ay + by) / 2);
    }

    if (store.pendingCatalogId && hoverWorld) {
      const def = FLOW_CATALOG.find((c) => c.id === store.pendingCatalogId);
      if (def) {
        const [px, py] = worldToScreen(hoverWorld.x, hoverWorld.y, w, h);
        ctx.strokeStyle = "#10b981";
        ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
        ctx.lineWidth = 1.5;
        ctx.fillRect(px - (def.width * cam.zoom) / 2, py - (def.depth * cam.zoom) / 2, def.width * cam.zoom, def.depth * cam.zoom);
        ctx.strokeRect(px - (def.width * cam.zoom) / 2, py - (def.depth * cam.zoom) / 2, def.width * cam.zoom, def.depth * cam.zoom);
      }
    }
  }, [
    cam,
    store.nodes,
    store.walls,
    store.openings,
    store.rooms,
    store.items,
    store.activeFloorId,
    store.selectedKind,
    store.selectedId,
    store.showDimensions,
    store.showGrid,
    store.units,
    store.activeTool,
    store.pendingCatalogId,
    store.blueprintUnderlay,
    bpImg,
    wallAnchor,
    rectAnchor,
    hoverWorld,
    snapGuides,
  ]);

  function findHitWall(wx: number, wy: number): { wall: WallSegment; t: number; dist: number } | null {
    const floorNodes = store.nodes.filter((n) => n.floorId === store.activeFloorId);
    const nodeMap = new Map(floorNodes.map((n) => [n.id, n]));
    let best: { wall: WallSegment; t: number; dist: number } | null = null;
    for (const w of store.walls) {
      if (w.floorId !== store.activeFloorId) continue;
      const a = nodeMap.get(w.startNodeId);
      const b = nodeMap.get(w.endNodeId);
      if (!a || !b) continue;
      const proj = pointToSegmentProjection(wx, wy, a.x, a.y, b.x, b.y);
      if (proj.dist < Math.max(0.24, w.thickness) && (!best || proj.dist < best.dist)) {
        best = { wall: w, t: proj.t, dist: proj.dist };
      }
    }
    return best;
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    setEditingWallDim(null);
    if (e.button === 1 || e.button === 2 || store.activeTool === "pan") {
      dragRef.current = {
        kind: "pan",
        startX: e.clientX,
        startY: e.clientY,
        origCamX: cam.x,
        origCamY: cam.y,
      };
      return;
    }

    const raw = screenToWorld(e.clientX, e.clientY);
    const floorNodes = store.nodes.filter((n) => n.floorId === store.activeFloorId);
    const snapped = snapPlanPoint({ rawX: raw.x, rawY: raw.y, anchor: wallAnchor, nodes: floorNodes });

    // Click-to-place Catalog item
    if (store.pendingCatalogId) {
      store.placeCatalogItem(store.pendingCatalogId, snapped.x, snapped.y);
      return;
    }

    // Room Rect Preset
    if (store.activeTool === "room-rect") {
      if (!rectAnchor) {
        setRectAnchor({ x: snapped.x, y: snapped.y });
      } else {
        store.addRectRoom(rectAnchor.x, rectAnchor.y, snapped.x, snapped.y);
        setRectAnchor(null);
        store.setTool("select");
      }
      return;
    }

    // L-Shaped Room Preset
    if (store.activeTool === "room-l") {
      store.addLShapedRoom(snapped.x, snapped.y);
      return;
    }

    // Wall drawing chain
    if (store.activeTool === "wall") {
      if (!wallAnchor) {
        setWallAnchor({ x: snapped.x, y: snapped.y, nodeId: snapped.snappedNodeId });
      } else {
        const endNodeId = store.addWallSegment(
          wallAnchor.x,
          wallAnchor.y,
          snapped.x,
          snapped.y,
          wallAnchor.nodeId,
          snapped.snappedNodeId
        );
        // Stop chain if user clicked back onto an existing node to close loop
        if (snapped.snappedNodeId && dist2D(wallAnchor.x, wallAnchor.y, snapped.x, snapped.y) > 0.2) {
          setWallAnchor(null);
        } else {
          setWallAnchor({ x: snapped.x, y: snapped.y, nodeId: endNodeId || undefined });
        }
      }
      return;
    }

    // Doors & Windows snap-to-wall
    if (
      store.activeTool === "door-single" ||
      store.activeTool === "door-double" ||
      store.activeTool === "door-sliding" ||
      store.activeTool === "window"
    ) {
      const hit = findHitWall(raw.x, raw.y);
      if (hit) {
        store.addOpeningOnWall(hit.wall.id, store.activeTool as OpeningKind, hit.t);
      } else {
        store.setStatusMessage("Click directly on a wall to place Door/Window");
      }
      return;
    }

    // Eraser
    if (store.activeTool === "eraser") {
      const hitItem = store.items.find(
        (it) => it.floorId === store.activeFloorId && dist2D(raw.x, raw.y, it.x, it.y) < Math.max(it.width, it.depth) / 2
      );
      if (hitItem) {
        store.deleteEntity("item", hitItem.id);
        return;
      }
      const hitWall = findHitWall(raw.x, raw.y);
      if (hitWall) {
        store.deleteEntity("wall", hitWall.wall.id);
      }
      return;
    }

    // Select & Drag (Node > Item > Opening > Wall > Room)
    const hitNode = floorNodes.find((n) => dist2D(raw.x, raw.y, n.x, n.y) < 0.24);
    if (hitNode) {
      store.pushUndo();
      store.setSelection("node", hitNode.id);
      dragRef.current = { kind: "node", nodeId: hitNode.id };
      return;
    }

    const hitItem = [...store.items]
      .reverse()
      .find((it) => it.floorId === store.activeFloorId && dist2D(raw.x, raw.y, it.x, it.y) < Math.max(it.width, it.depth) * 0.55);
    if (hitItem) {
      store.pushUndo();
      store.setSelection("item", hitItem.id);
      dragRef.current = {
        kind: "item",
        itemId: hitItem.id,
        offsetX: hitItem.x - raw.x,
        offsetY: hitItem.y - raw.y,
      };
      return;
    }

    const hitWall = findHitWall(raw.x, raw.y);
    if (hitWall) {
      // Check if user clicked on an opening on that wall
      const a = floorNodes.find((n) => n.id === hitWall.wall.startNodeId);
      const b = floorNodes.find((n) => n.id === hitWall.wall.endNodeId);
      if (a && b) {
        const hitOp = store.openings.find(
          (o) => o.wallId === hitWall.wall.id && Math.abs(o.t - hitWall.t) * dist2D(a.x, a.y, b.x, b.y) < o.width / 2 + 0.15
        );
        if (hitOp) {
          store.setSelection("opening", hitOp.id);
          return;
        }
        store.pushUndo();
        store.setSelection("wall", hitWall.wall.id);
        dragRef.current = {
          kind: "wall",
          wallId: hitWall.wall.id,
          startWorldX: raw.x,
          startWorldY: raw.y,
          origStart: { x: a.x, y: a.y },
          origEnd: { x: b.x, y: b.y },
        };
      }
      return;
    }

    // Room click
    const hitRoom = store.rooms.find(
      (r) => r.floorId === store.activeFloorId && pointInPoly(raw.x, raw.y, r.polygon)
    );
    if (hitRoom) {
      store.setSelection("room", hitRoom.id);
      return;
    }

    store.setSelection(null, null);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (dragRef.current?.kind === "pan") {
      const dx = (e.clientX - dragRef.current.startX) / cam.zoom;
      const dy = (e.clientY - dragRef.current.startY) / cam.zoom;
      setCam((c) => ({ ...c, x: dragRef.current!.kind === "pan" ? dragRef.current!.origCamX - dx : c.x, y: dragRef.current!.kind === "pan" ? dragRef.current!.origCamY - dy : c.y }));
      return;
    }

    const raw = screenToWorld(e.clientX, e.clientY);
    const floorNodes = store.nodes.filter((n) => n.floorId === store.activeFloorId);

    if (dragRef.current?.kind === "node") {
      const snapped = snapPlanPoint({
        rawX: raw.x,
        rawY: raw.y,
        anchor: null,
        nodes: floorNodes.filter((n) => n.id !== dragRef.current!.kind && n.id !== (dragRef.current as { nodeId: string }).nodeId),
      });
      setSnapGuides({ gx: snapped.guideX, gy: snapped.guideY });
      store.moveNode(dragRef.current.nodeId, snapped.x, snapped.y, false);
      return;
    }

    if (dragRef.current?.kind === "wall") {
      const dx = Math.round((raw.x - dragRef.current.startWorldX) * 10) / 10;
      const dy = Math.round((raw.y - dragRef.current.startWorldY) * 10) / 10;
      store.moveWall(dragRef.current.wallId, dx, dy, dragRef.current.origStart, dragRef.current.origEnd);
      return;
    }

    if (dragRef.current?.kind === "item") {
      const nx = Math.round((raw.x + dragRef.current.offsetX) * 20) / 20;
      const ny = Math.round((raw.y + dragRef.current.offsetY) * 20) / 20;
      store.moveItem(dragRef.current.itemId, nx, ny);
      return;
    }

    const snapped = snapPlanPoint({ rawX: raw.x, rawY: raw.y, anchor: wallAnchor, nodes: floorNodes });
    setHoverWorld({ x: snapped.x, y: snapped.y });
    setSnapGuides({ gx: snapped.guideX, gy: snapped.guideY });
  }

  function handlePointerUp() {
    dragRef.current = null;
    setSnapGuides({});
  }

  function handleDoubleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (store.activeTool === "wall" && wallAnchor) {
      setWallAnchor(null);
      return;
    }
    const raw = screenToWorld(e.clientX, e.clientY);
    const hitWall = findHitWall(raw.x, raw.y);
    if (hitWall) {
      const a = store.nodes.find((n) => n.id === hitWall.wall.startNodeId);
      const b = store.nodes.find((n) => n.id === hitWall.wall.endNodeId);
      if (a && b) {
        const rect = canvasRef.current?.getBoundingClientRect();
        setEditingWallDim({
          wallId: hitWall.wall.id,
          sx: e.clientX - (rect?.left || 0),
          sy: e.clientY - (rect?.top || 0),
          value: dist2D(a.x, a.y, b.x, b.y).toFixed(2),
        });
      }
    }
  }

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-slate-100 select-none">
      {/* Top & Left Architectural Rulers */}
      {store.showRulers && (
        <>
          <div className="pointer-events-none absolute top-0 left-6 right-0 h-5 bg-slate-900/90 border-b border-slate-700 z-10 flex items-center justify-between px-4 font-mono text-[9px] text-slate-300">
            {[-6, -4, -2, 0, 2, 4, 6].map((m) => (
              <span key={m}>{m}m</span>
            ))}
          </div>
          <div className="pointer-events-none absolute top-5 left-0 bottom-0 w-6 bg-slate-900/90 border-r border-slate-700 z-10 flex flex-col items-center justify-between py-6 font-mono text-[9px] text-slate-300">
            {[-4, -2, 0, 2, 4].map((m) => (
              <span key={m}>{m}m</span>
            ))}
          </div>
        </>
      )}

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => {
          e.preventDefault();
          setWallAnchor(null);
        }}
        onWheel={(e) => {
          const factor = e.deltaY < 0 ? 1.1 : 0.9;
          setCam((c) => ({ ...c, zoom: Math.max(18, Math.min(180, c.zoom * factor)) }));
        }}
        className={`w-full h-full ${
          store.activeTool === "pan"
            ? "cursor-grab"
            : store.activeTool === "select"
              ? "cursor-default"
              : "cursor-crosshair"
        }`}
      />

      {/* Double-Click Wall Length Editor */}
      {editingWallDim && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = parseFloat(editingWallDim.value);
            if (Number.isFinite(val)) store.setWallExactLength(editingWallDim.wallId, val);
            setEditingWallDim(null);
          }}
          style={{ left: editingWallDim.sx, top: editingWallDim.sy }}
          className="absolute z-30 -translate-x-1/2 -translate-y-1/2 bg-slate-900 border border-sky-500 rounded-lg p-1.5 shadow-xl flex items-center gap-1"
        >
          <input
            autoFocus
            value={editingWallDim.value}
            onChange={(e) => setEditingWallDim((p) => (p ? { ...p, value: e.target.value } : null))}
            className="w-16 px-1.5 py-0.5 rounded bg-slate-800 text-white font-mono text-xs border border-slate-700"
          />
          <span className="text-[10px] text-slate-300">m</span>
          <button type="submit" className="px-2 py-0.5 rounded bg-sky-500 text-white text-[10px] font-bold">
            Set
          </button>
        </form>
      )}
    </div>
  );
}

function pointInPoly(x: number, y: number, poly: [number, number][]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function drawOpeningSymbol2D(
  ctx: CanvasRenderingContext2D,
  a: { x: number; y: number },
  b: { x: number; y: number },
  wallThickness: number,
  op: WallOpening,
  w: number,
  h: number,
  cam: { x: number; y: number; zoom: number },
  isSelected: boolean
) {
  const cx = a.x + (b.x - a.x) * op.t;
  const cy = a.y + (b.y - a.y) * op.t;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const sx = (cx - cam.x) * cam.zoom + w / 2;
  const sy = (cy - cam.y) * cam.zoom + h / 2;
  const ow = op.width * cam.zoom;
  const ot = Math.max(6, wallThickness * cam.zoom + 2);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(angle);

  // Clear wall fill
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(-ow / 2, -ot / 2, ow, ot);

  ctx.strokeStyle = isSelected ? "#0284c7" : "#0f172a";
  ctx.lineWidth = 1.6;

  if (op.kind === "window") {
    ctx.strokeRect(-ow / 2, -ot / 2 + 1, ow, ot - 2);
    ctx.strokeStyle = "#0ea5e9";
    ctx.beginPath();
    ctx.moveTo(-ow / 2, 0);
    ctx.lineTo(ow / 2, 0);
    ctx.stroke();
  } else if (op.kind === "door-sliding") {
    ctx.beginPath();
    ctx.moveTo(-ow / 2, -2);
    ctx.lineTo(0, -2);
    ctx.moveTo(0, 2);
    ctx.lineTo(ow / 2, 2);
    ctx.stroke();
  } else {
    // Single or Double door swing arc
    const dir = op.flipSwing ? -1 : 1;
    const leafLen = op.kind === "door-double" ? ow / 2 : ow;
    ctx.beginPath();
    ctx.moveTo(-ow / 2, 0);
    ctx.lineTo(-ow / 2, dir * leafLen);
    ctx.stroke();

    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = "#64748b";
    ctx.beginPath();
    ctx.arc(-ow / 2, 0, leafLen, dir > 0 ? 0 : -Math.PI / 2, dir > 0 ? Math.PI / 2 : 0);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.restore();
}

function drawCatalogSymbol2D(
  ctx: CanvasRenderingContext2D,
  item: FlowItem,
  w: number,
  h: number,
  cam: { x: number; y: number; zoom: number },
  isSelected: boolean
) {
  const sx = (item.x - cam.x) * cam.zoom + w / 2;
  const sy = (item.y - cam.y) * cam.zoom + h / 2;
  const iw = item.width * cam.zoom;
  const id = item.depth * cam.zoom;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate((item.rotationDeg * Math.PI) / 180);

  ctx.fillStyle = item.color;
  ctx.strokeStyle = isSelected ? "#0284c7" : "#334155";
  ctx.lineWidth = isSelected ? 2 : 1.2;

  ctx.beginPath();
  ctx.roundRect(-iw / 2, -id / 2, iw, id, 3);
  ctx.fill();
  ctx.stroke();

  // Architectural detail lines per item type
  const def = FLOW_CATALOG.find((c) => c.id === item.catalogId);
  if (def?.symbol === "bed-queen" || def?.symbol === "bed-single") {
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(-iw / 2 + 4, -id / 2 + 4, iw - 8, Math.min(18, id * 0.22));
    ctx.beginPath();
    ctx.moveTo(-iw / 2, -id / 2 + id * 0.35);
    ctx.lineTo(iw / 2, -id / 2 + id * 0.35);
    ctx.stroke();
  } else if (def?.symbol === "sofa" || def?.symbol === "l-sofa") {
    ctx.strokeRect(-iw / 2 + 3, -id / 2 + 3, iw - 6, id * 0.25);
    // Seat cushion dividers
    ctx.beginPath();
    ctx.moveTo(0, -id / 2 + id * 0.25);
    ctx.lineTo(0, id / 2);
    ctx.stroke();
  } else if (def?.symbol === "dining-4" || def?.symbol === "dining-6") {
    // Draw chairs around dining table
    const cols = def.symbol === "dining-6" ? 3 : 2;
    const cw = Math.min(14, iw * 0.22);
    const ch = Math.min(10, id * 0.16);
    ctx.fillStyle = "#475569";
    for (let c = 0; c < cols; c++) {
      const cx = -iw * 0.28 + (c / (cols - 1)) * iw * 0.56;
      ctx.fillRect(cx - cw / 2, -id / 2 - ch * 0.3, cw, ch);
      ctx.fillRect(cx - cw / 2, id / 2 - ch * 0.7, cw, ch);
    }
  } else if (def?.symbol === "stairs") {
    for (let t = 1; t < 8; t++) {
      const ty = -id / 2 + (t / 8) * id;
      ctx.beginPath();
      ctx.moveTo(-iw / 2, ty);
      ctx.lineTo(iw / 2, ty);
      ctx.stroke();
    }
  } else if (def?.symbol === "toilet") {
    ctx.beginPath();
    ctx.ellipse(0, id * 0.14, iw * 0.34, id * 0.28, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (isSelected) {
    ctx.fillStyle = "#0284c7";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(item.name, 0, id / 2 + 12);
  }

  ctx.restore();
}
