import type { FlowUnit, RoomZone, WallNode, WallSegment } from "../types";

export function dist2D(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function pointToSegmentProjection(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): { t: number; x: number; y: number; dist: number } {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return { t: 0, x: ax, y: ay, dist: dist2D(px, py, ax, ay) };
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const x = ax + t * dx;
  const y = ay + t * dy;
  return { t, x, y, dist: dist2D(px, py, x, y) };
}

/**
 * Snap a point to existing nodes, orthogonal alignments (X or Y match),
 * 45-degree wall angles, or grid increments.
 */
export function snapPlanPoint(params: {
  rawX: number;
  rawY: number;
  anchor: { x: number; y: number } | null;
  nodes: WallNode[];
  gridStep?: number;
  snapThreshold?: number;
}): {
  x: number;
  y: number;
  snappedNodeId?: string;
  guideX?: number;
  guideY?: number;
} {
  const { rawX, rawY, anchor, nodes, gridStep = 0.1, snapThreshold = 0.28 } = params;

  // 1. Snap to existing corner node
  let bestNode: WallNode | null = null;
  let bestDist = snapThreshold;
  for (const n of nodes) {
    const d = dist2D(rawX, rawY, n.x, n.y);
    if (d < bestDist) {
      bestDist = d;
      bestNode = n;
    }
  }
  if (bestNode) {
    return { x: bestNode.x, y: bestNode.y, snappedNodeId: bestNode.id };
  }

  let x = rawX;
  let y = rawY;
  let guideX: number | undefined;
  let guideY: number | undefined;

  // 2. Orthogonal alignment to any existing node
  for (const n of nodes) {
    if (Math.abs(rawX - n.x) < 0.18) {
      x = n.x;
      guideX = n.x;
    }
    if (Math.abs(rawY - n.y) < 0.18) {
      y = n.y;
      guideY = n.y;
    }
  }

  // 3. 45-degree angle snap relative to anchor
  if (anchor && guideX === undefined && guideY === undefined) {
    const dx = x - anchor.x;
    const dy = y - anchor.y;
    const len = Math.hypot(dx, dy);
    if (len > 0.15) {
      const ang = Math.atan2(dy, dx);
      const step = Math.PI / 4; // 45 deg
      const nearest = Math.round(ang / step) * step;
      if (Math.abs(ang - nearest) < 0.14) {
        x = anchor.x + Math.cos(nearest) * len;
        y = anchor.y + Math.sin(nearest) * len;
      }
    }
  }

  // 4. Clean grid rounding
  if (guideX === undefined) x = Math.round(x / gridStep) * gridStep;
  if (guideY === undefined) y = Math.round(y / gridStep) * gridStep;

  return { x, y, guideX, guideY };
}

export function polygonAreaAndCentroid(poly: [number, number][]): {
  area: number;
  centroid: [number, number];
} {
  if (poly.length < 3) return { area: 0, centroid: [0, 0] };
  let signedArea = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x0, y0] = poly[i];
    const [x1, y1] = poly[(i + 1) % poly.length];
    const cross = x0 * y1 - x1 * y0;
    signedArea += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  signedArea *= 0.5;
  if (Math.abs(signedArea) < 1e-5) return { area: 0, centroid: poly[0] };
  return {
    area: Math.abs(signedArea),
    centroid: [cx / (6 * signedArea), cy / (6 * signedArea)],
  };
}

/**
 * Minimal planar face cycle detection on the Wall-Node graph!
 * Finds all closed room polygons automatically (like Floorplanner).
 */
export function detectRoomsFromGraph(
  nodes: WallNode[],
  walls: WallSegment[],
  floorId: string,
  prevRooms: RoomZone[]
): RoomZone[] {
  const floorNodes = nodes.filter((n) => n.floorId === floorId);
  const floorWalls = walls.filter((w) => w.floorId === floorId);
  if (floorNodes.length < 3 || floorWalls.length < 3) return [];

  const nodeMap = new Map(floorNodes.map((n) => [n.id, n]));

  // Build directed half-edges sorted by outgoing angle
  interface HalfEdge {
    from: string;
    to: string;
    angle: number;
    used: boolean;
    twin?: HalfEdge;
  }

  const adj = new Map<string, HalfEdge[]>();
  const allHalfEdges: HalfEdge[] = [];

  for (const w of floorWalls) {
    const a = nodeMap.get(w.startNodeId);
    const b = nodeMap.get(w.endNodeId);
    if (!a || !b) continue;
    const e1: HalfEdge = {
      from: a.id,
      to: b.id,
      angle: Math.atan2(b.y - a.y, b.x - a.x),
      used: false,
    };
    const e2: HalfEdge = {
      from: b.id,
      to: a.id,
      angle: Math.atan2(a.y - b.y, a.x - b.x),
      used: false,
    };
    e1.twin = e2;
    e2.twin = e1;
    allHalfEdges.push(e1, e2);
    if (!adj.has(a.id)) adj.set(a.id, []);
    if (!adj.has(b.id)) adj.set(b.id, []);
    adj.get(a.id)!.push(e1);
    adj.get(b.id)!.push(e2);
  }

  for (const list of Array.from(adj.values())) {
    list.sort((a, b) => a.angle - b.angle);
  }

  const detected: RoomZone[] = [];
  const usedMatchedIds = new Set<string>();

  for (const startEdge of allHalfEdges) {
    if (startEdge.used) continue;
    const cycleNodes: string[] = [];
    let curr: HalfEdge | undefined = startEdge;
    let guard = 0;

    while (curr && !curr.used && guard < 40) {
      guard++;
      curr.used = true;
      cycleNodes.push(curr.from);
      const outList = adj.get(curr.to);
      if (!outList || outList.length === 0 || !curr.twin) {
        curr = undefined;
        break;
      }
      // Next clockwise/CCW minimal interior turn after twin
      const idx = outList.indexOf(curr.twin);
      const nextIdx = (idx - 1 + outList.length) % outList.length;
      curr = outList[nextIdx];
      if (curr === startEdge) break;
    }

    if (curr === startEdge && cycleNodes.length >= 3) {
      const poly: [number, number][] = [];
      let signed = 0;
      for (let i = 0; i < cycleNodes.length; i++) {
        const n = nodeMap.get(cycleNodes[i]);
        if (!n) continue;
        poly.push([n.x, n.y]);
      }
      if (poly.length < 3) continue;
      for (let i = 0; i < poly.length; i++) {
        const [x0, y0] = poly[i];
        const [x1, y1] = poly[(i + 1) % poly.length];
        signed += x0 * y1 - x1 * y0;
      }
      signed *= 0.5;
      // Only keep positive-orientation bounded interior rooms (exclude outer unbounded face)
      if (signed > 0.25) {
        const { area, centroid } = polygonAreaAndCentroid(poly);
        // Match previous room by closest centroid (each prevRoom matched at most once!)
        let matched = prevRooms.find(
          (r) =>
            r.floorId === floorId &&
            !usedMatchedIds.has(r.id) &&
            dist2D(r.centroid[0], r.centroid[1], centroid[0], centroid[1]) < 1.2
        );
        if (!matched) {
          matched = prevRooms.find(
            (r) => r.floorId === floorId && !usedMatchedIds.has(r.id) && Math.abs(r.areaM2 - area) < 0.5
          );
        }
        if (matched) usedMatchedIds.add(matched.id);
        const uniqueId =
          matched?.id ||
          `room-${floorId}-${detected.length + 1}-${Math.round(centroid[0] * 10)}_${Math.round(centroid[1] * 10)}`;
        detected.push({
          id: uniqueId,
          name: matched?.name || `Room ${detected.length + 1}`,
          polygon: poly,
          areaM2: area,
          centroid,
          floorMaterial: matched?.floorMaterial || "oak-parquet",
          floorId,
        });
      }
    }
  }

  return detected;
}

export function formatPlanLength(meters: number, unit: FlowUnit): string {
  if (unit === "ft") {
    const totalIn = Math.abs(meters) / 0.0254;
    const ft = Math.floor(totalIn / 12);
    const inc = Math.round(totalIn % 12);
    return `${meters < 0 ? "-" : ""}${ft}' ${inc}"`;
  }
  return `${meters.toFixed(2)} m`;
}

export function formatPlanArea(areaM2: number, unit: FlowUnit): string {
  if (unit === "ft") return `${(areaM2 * 10.7639).toFixed(0)} ft²`;
  return `${areaM2.toFixed(1)} m²`;
}
