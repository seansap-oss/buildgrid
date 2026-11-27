import * as THREE from "three";
import type { AxisLock, CadEntity } from "../store/useCadStore";

export type SnapType = "endpoint" | "midpoint" | "on-edge" | "on-face" | "origin" | "grid";

export interface InferenceSnapResult {
  point: THREE.Vector3;
  snapType: SnapType;
  color: string;
  label: string;
  normal: THREE.Vector3;
  axisConstrained?: AxisLock;
  hitEntityId?: string;
}

const SNAP_COLORS: Record<SnapType, string> = {
  endpoint: "#22c55e", // Green dot
  midpoint: "#06b6d4", // Cyan dot
  "on-edge": "#ef4444", // Red square
  "on-face": "#3b82f6", // Blue diamond
  origin: "#eab308", // Gold origin
  grid: "#64748b", // Subtle slate grid
};

export function collectEntitySnapPoints(entities: CadEntity[]): { endpoints: THREE.Vector3[]; midpoints: THREE.Vector3[]; edges: [THREE.Vector3, THREE.Vector3][] } {
  const endpoints: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)];
  const midpoints: THREE.Vector3[] = [];
  const edges: [THREE.Vector3, THREE.Vector3][] = [];

  for (const e of entities) {
    if (!e.visible) continue;
    if (e.points && e.points.length >= 2) {
      for (let i = 0; i < e.points.length; i++) {
        endpoints.push(new THREE.Vector3(...e.points[i]));
        if (i > 0) {
          const a = new THREE.Vector3(...e.points[i - 1]);
          const b = new THREE.Vector3(...e.points[i]);
          midpoints.push(a.clone().add(b).multiplyScalar(0.5));
          edges.push([a, b]);
        }
      }
      continue;
    }

    const hw = (e.width * e.scale[0]) / 2;
    const hh = (e.height * e.scale[1]) / 2;
    const hd = (e.depth * e.scale[2]) / 2;
    const cx = e.position[0];
    const cy = e.position[1];
    const cz = e.position[2];

    const corners = [
      new THREE.Vector3(cx - hw, cy - hh, cz - hd),
      new THREE.Vector3(cx + hw, cy - hh, cz - hd),
      new THREE.Vector3(cx + hw, cy - hh, cz + hd),
      new THREE.Vector3(cx - hw, cy - hh, cz + hd),
      new THREE.Vector3(cx - hw, cy + hh, cz - hd),
      new THREE.Vector3(cx + hw, cy + hh, cz - hd),
      new THREE.Vector3(cx + hw, cy + hh, cz + hd),
      new THREE.Vector3(cx - hw, cy + hh, cz + hd),
    ];

    endpoints.push(...corners);
    // Top & bottom perimeter midpoints + edges
    const edgePairs: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 0],
      [4, 5], [5, 6], [6, 7], [7, 4],
      [0, 4], [1, 5], [2, 6], [3, 7],
    ];
    for (const [i, j] of edgePairs) {
      edges.push([corners[i], corners[j]]);
      midpoints.push(corners[i].clone().add(corners[j]).multiplyScalar(0.5));
    }
  }

  return { endpoints, midpoints, edges };
}

export function applyAxisConstraint(
  point: THREE.Vector3,
  anchor: THREE.Vector3 | null,
  axisLock: AxisLock
): { point: THREE.Vector3; autoAxis: AxisLock } {
  if (!anchor) return { point, autoAxis: axisLock };

  const out = point.clone();
  if (axisLock === "x") {
    out.y = anchor.y;
    out.z = anchor.z;
    return { point: out, autoAxis: "x" };
  }
  if (axisLock === "y") {
    // In SketchUp CAD viewports: Green Y is horizontal depth axis (Three.js Z), Blue Z is vertical elevation (Three.js Y)
    out.x = anchor.x;
    out.y = anchor.y;
    return { point: out, autoAxis: "y" };
  }
  if (axisLock === "z") {
    out.x = anchor.x;
    out.z = anchor.z;
    return { point: out, autoAxis: "z" };
  }

  // Soft auto-inference if cursor aligns near one cardinal axis within threshold
  const dx = Math.abs(out.x - anchor.x);
  const dy = Math.abs(out.y - anchor.y);
  const dz = Math.abs(out.z - anchor.z);
  const eps = 0.14;

  if (dx > 0.3 && dy < eps && dz < eps) {
    out.y = anchor.y;
    out.z = anchor.z;
    return { point: out, autoAxis: "x" };
  }
  if (dz > 0.3 && dx < eps && dy < eps) {
    out.x = anchor.x;
    out.y = anchor.y;
    return { point: out, autoAxis: "y" };
  }
  if (dy > 0.3 && dx < eps && dz < eps) {
    out.x = anchor.x;
    out.z = anchor.z;
    return { point: out, autoAxis: "z" };
  }

  return { point: out, autoAxis: "none" };
}

export function resolveInferenceSnap(params: {
  rawPoint: THREE.Vector3;
  normal: THREE.Vector3;
  hitEntityId?: string;
  entities: CadEntity[];
  anchor: THREE.Vector3 | null;
  axisLock: AxisLock;
  snapThreshold?: number;
}): InferenceSnapResult {
  const threshold = params.snapThreshold ?? 0.34;
  const { endpoints, midpoints, edges } = collectEntitySnapPoints(params.entities);

  // 1. Origin check
  if (params.rawPoint.distanceTo(new THREE.Vector3(0, 0, 0)) < threshold) {
    return {
      point: new THREE.Vector3(0, 0, 0),
      snapType: "origin",
      color: SNAP_COLORS.origin,
      label: "Origin (0, 0, 0)",
      normal: params.normal,
      hitEntityId: params.hitEntityId,
    };
  }

  // 2. Endpoints (Green dot)
  let bestEndpoint: THREE.Vector3 | null = null;
  let bestEndDist = threshold;
  for (const ep of endpoints) {
    const d = ep.distanceTo(params.rawPoint);
    if (d < bestEndDist) {
      bestEndDist = d;
      bestEndpoint = ep;
    }
  }
  if (bestEndpoint) {
    const constrained = applyAxisConstraint(bestEndpoint, params.anchor, params.axisLock);
    return {
      point: constrained.point,
      snapType: "endpoint",
      color: SNAP_COLORS.endpoint,
      label: "Endpoint",
      normal: params.normal,
      axisConstrained: constrained.autoAxis,
      hitEntityId: params.hitEntityId,
    };
  }

  // 3. Midpoints (Cyan dot)
  let bestMid: THREE.Vector3 | null = null;
  let bestMidDist = threshold;
  for (const mp of midpoints) {
    const d = mp.distanceTo(params.rawPoint);
    if (d < bestMidDist) {
      bestMidDist = d;
      bestMid = mp;
    }
  }
  if (bestMid) {
    const constrained = applyAxisConstraint(bestMid, params.anchor, params.axisLock);
    return {
      point: constrained.point,
      snapType: "midpoint",
      color: SNAP_COLORS.midpoint,
      label: "Midpoint",
      normal: params.normal,
      axisConstrained: constrained.autoAxis,
      hitEntityId: params.hitEntityId,
    };
  }

  // 4. On Edge (Red square)
  const closestOnLine = new THREE.Vector3();
  const line = new THREE.Line3();
  for (const [a, b] of edges) {
    line.set(a, b);
    line.closestPointToPoint(params.rawPoint, true, closestOnLine);
    if (closestOnLine.distanceTo(params.rawPoint) < threshold * 0.72) {
      const constrained = applyAxisConstraint(closestOnLine, params.anchor, params.axisLock);
      return {
        point: constrained.point,
        snapType: "on-edge",
        color: SNAP_COLORS["on-edge"],
        label: "On Edge",
        normal: params.normal,
        axisConstrained: constrained.autoAxis,
        hitEntityId: params.hitEntityId,
      };
    }
  }

  // 5. On Face (Blue diamond) vs ground grid
  const constrained = applyAxisConstraint(params.rawPoint, params.anchor, params.axisLock);
  const axisTag =
    constrained.autoAxis === "x"
      ? " • Red Axis Lock"
      : constrained.autoAxis === "y"
        ? " • Green Axis Lock"
        : constrained.autoAxis === "z"
          ? " • Blue Axis Lock"
          : "";

  if (params.hitEntityId) {
    return {
      point: constrained.point,
      snapType: "on-face",
      color: SNAP_COLORS["on-face"],
      label: `On Face${axisTag}`,
      normal: params.normal,
      axisConstrained: constrained.autoAxis,
      hitEntityId: params.hitEntityId,
    };
  }

  // Soft 0.25m architectural grid snap on ground when no geometry hit
  const gx = Math.round(constrained.point.x * 4) / 4;
  const gz = Math.round(constrained.point.z * 4) / 4;
  return {
    point: new THREE.Vector3(gx, constrained.point.y, gz),
    snapType: "grid",
    color: SNAP_COLORS.grid,
    label: axisTag ? `Ground Plane${axisTag}` : "Ground Grid (0.25m)",
    normal: params.normal,
    axisConstrained: constrained.autoAxis,
  };
}
