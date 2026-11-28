import * as THREE from "three";
import type { CadEntity } from "../store/useCadStore";

/**
 * Snap a 2D/3D wall endpoint to 45-degree increments (0, 45, 90, 135, 180...)
 * like Floorplanner / Planner 5D smart wall drafting.
 */
export function snapWallEndpoint(
  anchor: THREE.Vector3,
  raw: THREE.Vector3,
  snapStepDeg = 45
): THREE.Vector3 {
  const dx = raw.x - anchor.x;
  const dz = raw.z - anchor.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.05) return raw.clone();

  const angle = Math.atan2(dz, dx);
  const stepRad = (snapStepDeg * Math.PI) / 180;
  const nearest = Math.round(angle / stepRad) * stepRad;
  // Snap within ~9 degrees of cardinal/45deg angles
  if (Math.abs(angle - nearest) < 0.16) {
    return new THREE.Vector3(
      anchor.x + Math.cos(nearest) * len,
      anchor.y,
      anchor.z + Math.sin(nearest) * len
    );
  }
  return new THREE.Vector3(raw.x, anchor.y, raw.z);
}

/**
 * Build an oriented 3D/2D architectural Wall segment between two points.
 */
export function buildWallEntity(params: {
  a: THREE.Vector3;
  b: THREE.Vector3;
  thickness: number;
  height: number;
  elevationY: number;
  floorLevel: number;
  materialId: string;
  color: string;
}): CadEntity {
  const { a, b, thickness, height, elevationY, floorLevel, materialId, color } = params;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const length = Math.max(0.2, Math.hypot(dx, dz));
  const angleY = -Math.atan2(dz, dx);
  const cx = (a.x + b.x) / 2;
  const cz = (a.z + b.z) / 2;

  return {
    id: `ent-wall-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    name: `Wall (${length.toFixed(2)}m)`,
    kind: "solid",
    primitive: "box",
    position: [cx, elevationY + height / 2, cz],
    rotation: [0, angleY, 0],
    scale: [1, 1, 1],
    width: length,
    height,
    depth: thickness,
    materialId,
    color,
    opacity: 1,
    castShadow: true,
    receiveShadow: true,
    tagId: "tag-arch",
    floorLevel,
    wallSubtype: "wall",
    visible: true,
  };
}

/**
 * True SketchUp-style Hollow Offset (F):
 * Given a rectangular slab/face, generate 4 clean hollow perimeter wall segments
 * so one Push/Pull raises an entire room's walls!
 */
export function buildHollowOffsetWalls(
  target: CadEntity,
  inset: number,
  wallHeight: number
): CadEntity[] {
  const w = Math.max(0.4, target.width * target.scale[0]);
  const d = Math.max(0.4, target.depth * target.scale[2]);
  const t = Math.max(0.08, Math.min(inset, Math.min(w, d) * 0.42));
  const h = Math.max(0.06, wallHeight);
  const baseBottom = target.position[1] + (target.height * target.scale[1]) / 2;
  const cy = baseBottom + h / 2;
  const cx = target.position[0];
  const cz = target.position[2];
  const stamp = Date.now().toString(36);
  const grpId = `grp-offwall-${stamp}`;

  const makeSeg = (
    suffix: string,
    pos: [number, number, number],
    sw: number,
    sd: number
  ): CadEntity => ({
    id: `ent-ow-${stamp}-${suffix}`,
    name: `${target.name} Wall ${suffix}`,
    kind: "solid",
    primitive: "box",
    position: pos,
    rotation: [...target.rotation],
    scale: [1, 1, 1],
    width: sw,
    height: h,
    depth: sd,
    materialId: "mat-white",
    color: "#f8fafc",
    opacity: 1,
    castShadow: true,
    receiveShadow: true,
    tagId: target.tagId,
    floorLevel: target.floorLevel ?? 0,
    wallSubtype: "wall",
    groupId: grpId,
    visible: true,
  });

  return [
    makeSeg("N", [cx, cy, cz - d / 2 + t / 2], w, t),
    makeSeg("S", [cx, cy, cz + d / 2 - t / 2], w, t),
    makeSeg("W", [cx - w / 2 + t / 2, cy, cz], t, Math.max(0.1, d - t * 2)),
    makeSeg("E", [cx + w / 2 - t / 2, cy, cz], t, Math.max(0.1, d - t * 2)),
  ];
}

/**
 * Line Face-Splitting (L):
 * If a drawn line segment crosses across a box/face entity along X or Z,
 * split it cleanly into 2 independent entities ready for Push/Pull.
 */
export function computeSplitEntities(
  target: CadEntity,
  p1: [number, number, number],
  p2: [number, number, number]
): [CadEntity, CadEntity] | null {
  if (target.primitive !== "box" || target.csgGeometry) return null;
  const w = target.width * target.scale[0];
  const d = target.depth * target.scale[2];
  const cx = target.position[0];
  const cz = target.position[2];
  const minX = cx - w / 2;
  const maxX = cx + w / 2;
  const minZ = cz - d / 2;
  const maxZ = cz + d / 2;

  const dx = Math.abs(p2[0] - p1[0]);
  const dz = Math.abs(p2[2] - p1[2]);
  const stamp = Date.now().toString(36);

  // Split horizontally along Z-axis (cut line runs roughly along X)
  if (dx > dz && dx > w * 0.45) {
    const splitZ = (p1[2] + p2[2]) / 2;
    if (splitZ > minZ + 0.15 && splitZ < maxZ - 0.15) {
      const d1 = splitZ - minZ;
      const d2 = maxZ - splitZ;
      const e1: CadEntity = {
        ...JSON.parse(JSON.stringify(target)),
        id: `ent-sp1-${stamp}`,
        name: `${target.name} (Part A)`,
        depth: d1,
        position: [cx, target.position[1], minZ + d1 / 2],
      };
      const e2: CadEntity = {
        ...JSON.parse(JSON.stringify(target)),
        id: `ent-sp2-${stamp}`,
        name: `${target.name} (Part B)`,
        depth: d2,
        position: [cx, target.position[1], splitZ + d2 / 2],
      };
      return [e1, e2];
    }
  }

  // Split vertically along X-axis (cut line runs roughly along Z)
  if (dz >= dx && dz > d * 0.45) {
    const splitX = (p1[0] + p2[0]) / 2;
    if (splitX > minX + 0.15 && splitX < maxX - 0.15) {
      const w1 = splitX - minX;
      const w2 = maxX - splitX;
      const e1: CadEntity = {
        ...JSON.parse(JSON.stringify(target)),
        id: `ent-sp1-${stamp}`,
        name: `${target.name} (Part A)`,
        width: w1,
        position: [minX + w1 / 2, target.position[1], cz],
      };
      const e2: CadEntity = {
        ...JSON.parse(JSON.stringify(target)),
        id: `ent-sp2-${stamp}`,
        name: `${target.name} (Part B)`,
        width: w2,
        position: [splitX + w2 / 2, target.position[1], cz],
      };
      return [e1, e2];
    }
  }

  return null;
}

/**
 * Create a Door or Window 3D insert + 2D symbol metadata aligned to a wall.
 */
export function buildOpeningInsertEntity(params: {
  kind: "door" | "window";
  wall: CadEntity;
  hitPoint: THREE.Vector3;
  floorElevation: number;
}): {
  cutter: CadEntity;
  insert: CadEntity;
} {
  const { kind, wall, hitPoint, floorElevation } = params;
  const openW = kind === "door" ? 0.95 : 1.5;
  const openH = kind === "door" ? 2.15 : 1.25;
  const wallDepth = Math.max(0.14, wall.depth * wall.scale[2]);
  const centerY = kind === "door" ? floorElevation + openH / 2 : floorElevation + 1.55;

  // Project hitPoint onto wall's local X axis so opening stays centered on wall thickness
  const wallQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(...wall.rotation, "XYZ"));
  const invQuat = wallQuat.clone().invert();
  const rel = hitPoint.clone().sub(new THREE.Vector3(...wall.position)).applyQuaternion(invQuat);
  const clampedLocalX = THREE.MathUtils.clamp(
    rel.x,
    -(wall.width * wall.scale[0]) / 2 + openW / 2 + 0.08,
    (wall.width * wall.scale[0]) / 2 - openW / 2 - 0.08
  );
  const localPos = new THREE.Vector3(clampedLocalX, centerY - wall.position[1], 0);
  const worldPos = localPos.applyQuaternion(wallQuat).add(new THREE.Vector3(...wall.position));

  const stamp = Date.now().toString(36);

  // Cutter box (slightly deeper than wall thickness for clean CSG boolean subtraction)
  const cutter: CadEntity = {
    id: `cutter-${stamp}`,
    name: "Opening Cutter",
    kind: "solid",
    primitive: "box",
    position: [worldPos.x, worldPos.y, worldPos.z],
    rotation: [...wall.rotation],
    scale: [1, 1, 1],
    width: openW,
    height: openH,
    depth: wallDepth + 0.16,
    materialId: "mat-white",
    color: "#ffffff",
    opacity: 1,
    castShadow: false,
    receiveShadow: false,
    tagId: "tag-arch",
    visible: true,
  };

  const insert: CadEntity =
    kind === "door"
      ? {
          id: `ent-door-${stamp}`,
          name: "Architectural Timber Door",
          kind: "warehouse",
          primitive: "warehouse",
          position: [worldPos.x, floorElevation, worldPos.z],
          rotation: [...wall.rotation],
          scale: [1, 1, 1],
          width: openW,
          height: openH,
          depth: wallDepth,
          parts: [
            { name: "Left Jamb", shape: "box", size: [0.06, openH, wallDepth + 0.02], pos: [-openW / 2 + 0.03, openH / 2, 0], color: "#334155", materialId: "mat-anodized" },
            { name: "Right Jamb", shape: "box", size: [0.06, openH, wallDepth + 0.02], pos: [openW / 2 - 0.03, openH / 2, 0], color: "#334155", materialId: "mat-anodized" },
            { name: "Header", shape: "box", size: [openW, 0.06, wallDepth + 0.02], pos: [0, openH - 0.03, 0], color: "#334155", materialId: "mat-anodized" },
            { name: "Door Leaf", shape: "box", size: [openW - 0.12, openH - 0.06, 0.05], pos: [0, (openH - 0.06) / 2, 0], color: "#c29263", materialId: "mat-oak" },
            { name: "Handle", shape: "box", size: [0.12, 0.04, 0.09], pos: [openW / 2 - 0.16, 1.0, 0.03], color: "#d4af37", materialId: "mat-brass" },
          ],
          materialId: "mat-oak",
          color: "#c29263",
          opacity: 1,
          castShadow: true,
          receiveShadow: true,
          tagId: "tag-arch",
          floorLevel: wall.floorLevel ?? 0,
          wallSubtype: "door",
          visible: true,
        }
      : {
          id: `ent-win-${stamp}`,
          name: "Picture Window Module",
          kind: "warehouse",
          primitive: "warehouse",
          position: [worldPos.x, worldPos.y - openH / 2, worldPos.z],
          rotation: [...wall.rotation],
          scale: [1, 1, 1],
          width: openW,
          height: openH,
          depth: wallDepth,
          parts: [
            { name: "Sill", shape: "box", size: [openW + 0.06, 0.06, wallDepth + 0.06], pos: [0, 0.03, 0], color: "#334155", materialId: "mat-anodized" },
            { name: "Header", shape: "box", size: [openW, 0.06, wallDepth + 0.02], pos: [0, openH - 0.03, 0], color: "#334155", materialId: "mat-anodized" },
            { name: "Left Mullion", shape: "box", size: [0.06, openH, wallDepth + 0.02], pos: [-openW / 2 + 0.03, openH / 2, 0], color: "#334155", materialId: "mat-anodized" },
            { name: "Right Mullion", shape: "box", size: [0.06, openH, wallDepth + 0.02], pos: [openW / 2 - 0.03, openH / 2, 0], color: "#334155", materialId: "mat-anodized" },
            { name: "Glazing", shape: "box", size: [openW - 0.12, openH - 0.12, 0.03], pos: [0, openH / 2, 0], color: "#7dd3fc", materialId: "mat-glass-clear", opacity: 0.38 },
          ],
          materialId: "mat-glass-clear",
          color: "#7dd3fc",
          opacity: 1,
          castShadow: false,
          receiveShadow: true,
          tagId: "tag-arch",
          floorLevel: wall.floorLevel ?? 0,
          wallSubtype: "window",
          visible: true,
        };

  return { cutter, insert };
}
