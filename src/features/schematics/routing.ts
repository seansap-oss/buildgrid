import type { CrossingArc, Point2D } from "./types";

export interface ObstacleBox {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface EdgeRouteRequest {
  id: string;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
}

export interface BatchRouteResult {
  routes: Record<string, Point2D[]>;
  crossings: Record<string, CrossingArc[]>;
}

/**
 * Synchronous orthogonal route fallback while Web Worker computes or during SSR.
 */
export function computeQuickOrthogonalPoints(
  sx: number,
  sy: number,
  tx: number,
  ty: number,
  laneOffset = 0
): Point2D[] {
  if (Math.abs(sy - ty) < 1 && tx >= sx) {
    return [
      { x: sx, y: sy },
      { x: tx, y: ty },
    ];
  }
  if (tx >= sx + 36) {
    const midX = (sx + tx) / 2 + laneOffset;
    return [
      { x: sx, y: sy },
      { x: midX, y: sy },
      { x: midX, y: ty },
      { x: tx, y: ty },
    ];
  }
  const detourY = Math.min(sy, ty) - 56 - Math.abs(laneOffset);
  return [
    { x: sx, y: sy },
    { x: sx + 26, y: sy },
    { x: sx + 26, y: detourY },
    { x: tx - 26, y: detourY },
    { x: tx - 26, y: ty },
    { x: tx, y: ty },
  ];
}

/**
 * Converts orthogonal polyline points into an SVG path string with rounded corners
 * and semicircular bridge arcs at horizontal/vertical crossings.
 */
export function buildSvgPathWithJumps(
  pts: Point2D[],
  crossings: CrossingArc[] = [],
  showJumps = true,
  cornerRadius = 7
): string {
  if (pts.length < 2) return "";

  const jumpRadius = 6;
  let d = `M ${pts[0].x} ${pts[0].y}`;

  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    const p2 = pts[i + 2];

    const isHoriz = Math.abs(p0.y - p1.y) < 0.5;
    const dx = p1.x - p0.x;
    const dy = p1.y - p0.y;
    const segLen = Math.hypot(dx, dy);

    // Insert line-jump bridge arcs along horizontal segments
    if (showJumps && isHoriz && crossings.length > 0 && segLen > jumpRadius * 3) {
      const minX = Math.min(p0.x, p1.x);
      const maxX = Math.max(p0.x, p1.x);
      const dir = p1.x >= p0.x ? 1 : -1;

      const segCrossings = crossings
        .filter((c) => c.orientation === "h" && Math.abs(c.y - p0.y) < 1.5 && c.x > minX + jumpRadius + 4 && c.x < maxX - jumpRadius - 4)
        .sort((a, b) => (dir > 0 ? a.x - b.x : b.x - a.x));

      for (const c of segCrossings) {
        const enterX = c.x - dir * jumpRadius;
        const exitX = c.x + dir * jumpRadius;
        d += ` L ${enterX} ${p0.y} A ${jumpRadius} ${jumpRadius} 0 0 ${dir > 0 ? 1 : 0} ${exitX} ${p0.y}`;
      }
    }

    if (p2) {
      const ndx = p2.x - p1.x;
      const ndy = p2.y - p1.y;
      const nextLen = Math.hypot(ndx, ndy);
      const r = Math.min(cornerRadius, segLen / 2, nextLen / 2);

      if (r >= 2 && segLen > 0.5 && nextLen > 0.5) {
        const bx = p1.x - (dx / segLen) * r;
        const by = p1.y - (dy / segLen) * r;
        const ax = p1.x + (ndx / nextLen) * r;
        const ay = p1.y + (ndy / nextLen) * r;
        d += ` L ${bx} ${by} Q ${p1.x} ${p1.y} ${ax} ${ay}`;
        continue;
      }
    }

    d += ` L ${p1.x} ${p1.y}`;
  }

  return d;
}

/**
 * Finds the midpoint along a polyline for placing Cable ID / length badges.
 */
export function getPolylineMidpoint(pts: Point2D[]): Point2D {
  if (pts.length === 0) return { x: 0, y: 0 };
  if (pts.length === 1) return pts[0];

  let total = 0;
  const lengths: number[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    lengths.push(l);
    total += l;
  }

  let half = total / 2;
  for (let i = 0; i < lengths.length; i++) {
    if (half <= lengths[i] || i === lengths.length - 1) {
      const ratio = lengths[i] > 0 ? half / lengths[i] : 0.5;
      return {
        x: pts[i].x + (pts[i + 1].x - pts[i].x) * ratio,
        y: pts[i].y + (pts[i + 1].y - pts[i].y) * ratio,
      };
    }
    half -= lengths[i];
  }
  return pts[0];
}
