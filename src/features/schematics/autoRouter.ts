import type { SchematicNode, SchematicWaypoint } from "./types";

export interface Point2D {
  x: number;
  y: number;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const CELL = 16; // Grid resolution for A* routing

function isBlocked(gx: number, gy: number, obstacles: Rect[]): boolean {
  const x = gx * CELL;
  const y = gy * CELL;
  for (const r of obstacles) {
    if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
  }
  return false;
}

/**
 * Deterministic A* orthogonal pathfinder that treats device nodes as padded obstacles
 * (never Rooms or Notes) while enforcing horizontal port entry and exit stubs.
 */
export function computeOrthogonalRoute(params: {
  p1: Point2D;
  p2: Point2D;
  fromSide: "left" | "right";
  toSide: "left" | "right";
  fromNodeId: string;
  toNodeId: string;
  obstacles: SchematicNode[];
  waypoints?: SchematicWaypoint[];
  laneOffset?: number;
  autoRoute: boolean;
}): Point2D[] {
  const { p1, p2, fromSide, toSide, fromNodeId, toNodeId, obstacles, waypoints, laneOffset = 0, autoRoute } = params;

  const stub = 18;
  const exitPt: Point2D = { x: p1.x + (fromSide === "right" ? stub : -stub), y: p1.y };
  const entryPt: Point2D = { x: p2.x + (toSide === "right" ? stub : -stub), y: p2.y };

  // Manual waypoint route overrides A* while preserving horizontal port entry/exit
  if (waypoints && waypoints.length > 0) {
    const pts: Point2D[] = [p1, exitPt];
    let cur = exitPt;
    for (const wp of waypoints) {
      if (Math.abs(wp.x - cur.x) > 1 && Math.abs(wp.y - cur.y) > 1) {
        pts.push({ x: wp.x, y: cur.y });
      }
      pts.push({ x: wp.x, y: wp.y });
      cur = wp;
    }
    if (Math.abs(entryPt.x - cur.x) > 1 && Math.abs(entryPt.y - cur.y) > 1) {
      pts.push({ x: cur.x, y: entryPt.y });
    }
    pts.push(entryPt, p2);
    return simplifyOrthogonal(pts);
  }

  if (!autoRoute) {
    return [p1, p2];
  }

  // Fast clean corridor check first when path doesn't hit intermediate boxes
  const rects: Rect[] = obstacles
    .filter((n) => n.id !== fromNodeId && n.id !== toNodeId && !n.hiddenInline)
    .map((n) => ({
      left: n.x - 14,
      top: n.y - 14,
      right: n.x + n.width + 14,
      bottom: n.y + n.height + 14,
    }));

  const simpleMidX = (exitPt.x + entryPt.x) / 2 + laneOffset;
  const directValid =
    ((fromSide === "right" && exitPt.x <= entryPt.x) || (fromSide === "left" && exitPt.x >= entryPt.x)) &&
    !segmentIntersectsAnyRect(exitPt.x, exitPt.y, simpleMidX, exitPt.y, rects) &&
    !segmentIntersectsAnyRect(simpleMidX, exitPt.y, simpleMidX, entryPt.y, rects) &&
    !segmentIntersectsAnyRect(simpleMidX, entryPt.y, entryPt.x, entryPt.y, rects);

  if (directValid) {
    return simplifyOrthogonal([
      p1,
      exitPt,
      { x: simpleMidX, y: exitPt.y },
      { x: simpleMidX, y: entryPt.y },
      entryPt,
      p2,
    ]);
  }

  // Full A* Grid Search with turn penalty
  const sgx = Math.round(exitPt.x / CELL);
  const sgy = Math.round(exitPt.y / CELL);
  const egx = Math.round(entryPt.x / CELL);
  const egy = Math.round(entryPt.y / CELL);

  const minGx = Math.min(sgx, egx) - 12;
  const maxGx = Math.max(sgx, egx) + 12;
  const minGy = Math.min(sgy, egy) - 12;
  const maxGy = Math.max(sgy, egy) + 12;

  type QNode = { key: string; gx: number; gy: number; dir: number; g: number; f: number; parent: string | null };
  const open = new Map<string, QNode>();
  const closed = new Set<string>();
  const cameFrom = new Map<string, { gx: number; gy: number; parent: string | null }>();

  const startKey = `${sgx},${sgy}`;
  open.set(startKey, {
    key: startKey,
    gx: sgx,
    gy: sgy,
    dir: fromSide === "right" ? 0 : 2,
    g: 0,
    f: Math.abs(egx - sgx) + Math.abs(egy - sgy),
    parent: null,
  });

  const dirs = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ];

  let foundKey: string | null = null;
  let iter = 0;
  while (open.size > 0 && iter < 1400) {
    iter++;
    let best: QNode | null = null;
    open.forEach((node) => {
      if (!best || node.f < best.f) best = node;
    });
    if (!best) break;
    const cur: QNode = best;
    open.delete(cur.key);
    closed.add(cur.key);
    cameFrom.set(cur.key, { gx: cur.gx, gy: cur.gy, parent: cur.parent });

    if (cur.gx === egx && cur.gy === egy) {
      foundKey = cur.key;
      break;
    }

    for (let d = 0; d < 4; d++) {
      const ngx = cur.gx + dirs[d][0];
      const ngy = cur.gy + dirs[d][1];
      if (ngx < minGx || ngx > maxGx || ngy < minGy || ngy > maxGy) continue;
      const nkey = `${ngx},${ngy}`;
      if (closed.has(nkey)) continue;
      const isGoal = ngx === egx && ngy === egy;
      if (!isGoal && isBlocked(ngx, ngy, rects)) continue;

      const turnCost = cur.dir !== d ? 1.8 : 0;
      const ng = cur.g + 1 + turnCost;
      const nf = ng + Math.abs(egx - ngx) + Math.abs(egy - ngy);
      const prev = open.get(nkey);
      if (!prev || ng < prev.g) {
        open.set(nkey, { key: nkey, gx: ngx, gy: ngy, dir: d, g: ng, f: nf, parent: cur.key });
      }
    }
  }

  if (foundKey) {
    const rawGrid: Point2D[] = [];
    let k: string | null = foundKey;
    while (k) {
      const rec = cameFrom.get(k);
      if (!rec) break;
      rawGrid.push({ x: rec.gx * CELL, y: rec.gy * CELL });
      k = rec.parent;
    }
    rawGrid.reverse();
    // Apply exact endpoints + subtle parallel offset on middle points
    const mid = rawGrid.map((pt, i) =>
      i === 0
        ? exitPt
        : i === rawGrid.length - 1
          ? entryPt
          : { x: pt.x + laneOffset * 0.6, y: pt.y + laneOffset * 0.6 }
    );
    return simplifyOrthogonal([p1, exitPt, ...mid, entryPt, p2]);
  }

  // Fallback wrap around top/bottom if completely walled
  const fallbackY = Math.min(...rects.map((r) => r.top), Math.min(p1.y, p2.y) - 40);
  return simplifyOrthogonal([
    p1,
    exitPt,
    { x: exitPt.x, y: fallbackY + laneOffset },
    { x: entryPt.x, y: fallbackY + laneOffset },
    entryPt,
    p2,
  ]);
}

function segmentIntersectsAnyRect(x1: number, y1: number, x2: number, y2: number, rects: Rect[]): boolean {
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);
  for (const r of rects) {
    if (maxX >= r.left && minX <= r.right && maxY >= r.top && minY <= r.bottom) return true;
  }
  return false;
}

function simplifyOrthogonal(pts: Point2D[]): Point2D[] {
  if (pts.length <= 2) return pts;
  const out: Point2D[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const prev = out[out.length - 1];
    const cur = pts[i];
    const next = pts[i + 1];
    const sameX = Math.abs(prev.x - cur.x) < 1 && Math.abs(cur.x - next.x) < 1;
    const sameY = Math.abs(prev.y - cur.y) < 1 && Math.abs(cur.y - next.y) < 1;
    if (!sameX && !sameY && Math.hypot(cur.x - prev.x, cur.y - prev.y) > 0.5) {
      out.push(cur);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export interface OrthSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  horizontal: boolean;
}

export function extractSegments(pts: Point2D[]): OrthSegment[] {
  const segs: OrthSegment[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    segs.push({
      x1: a.x,
      y1: a.y,
      x2: b.x,
      y2: b.y,
      horizontal: Math.abs(a.y - b.y) <= Math.abs(a.x - b.x),
    });
  }
  return segs;
}

/**
 * Converts orthogonal polyline points into a clean SVG path with rounded corners (r=6)
 * and semicircular bridge hop arcs where horizontal segments cross vertical segments of other wires.
 */
export function buildRoundedSvgPathWithJumps(
  pts: Point2D[],
  otherVerticalSegs: OrthSegment[],
  cornerRadius = 6
): string {
  if (pts.length < 2) return "";
  if (pts.length === 2) return `M ${pts[0].x} ${pts[0].y} L ${pts[1].x} ${pts[1].y}`;

  const dParts: string[] = [`M ${pts[0].x} ${pts[0].y}`];

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.5) continue;

    // Trim end for rounded corner if not last segment
    const isFirst = i === 0;
    const isLast = i === pts.length - 2;
    const startTrim = isFirst ? 0 : Math.min(cornerRadius, len * 0.35);
    const endTrim = isLast ? 0 : Math.min(cornerRadius, len * 0.35);

    const sx = a.x + (dx / len) * startTrim;
    const sy = a.y + (dy / len) * startTrim;
    const ex = b.x - (dx / len) * endTrim;
    const ey = b.y - (dy / len) * endTrim;

    if (!isFirst) {
      dParts.push(`Q ${a.x} ${a.y} ${sx} ${sy}`);
    }

    // Check horizontal crossings over vertical segments for semicircular bridge hops
    const isHorizontal = Math.abs(dy) < 1 && Math.abs(dx) > 16;
    if (isHorizontal && otherVerticalSegs.length > 0) {
      const minX = Math.min(sx, ex) + 8;
      const maxX = Math.max(sx, ex) - 8;
      const jumps: number[] = [];
      for (const vs of otherVerticalSegs) {
        const vx = vs.x1;
        const vMinY = Math.min(vs.y1, vs.y2) + 4;
        const vMaxY = Math.max(vs.y1, vs.y2) - 4;
        if (vx > minX && vx < maxX && sy > vMinY && sy < vMaxY) {
          jumps.push(vx);
        }
      }
      if (jumps.length > 0) {
        jumps.sort((u, v) => (dx > 0 ? u - v : v - u));
        const r = 5;
        for (const jx of jumps) {
          const pre = dx > 0 ? jx - r : jx + r;
          const post = dx > 0 ? jx + r : jx - r;
          dParts.push(`L ${pre} ${sy}`);
          dParts.push(`A ${r} ${r} 0 0 ${dx > 0 ? 1 : 0} ${post} ${sy}`);
        }
      }
    }

    dParts.push(`L ${ex} ${ey}`);
  }

  return dParts.join(" ");
}
