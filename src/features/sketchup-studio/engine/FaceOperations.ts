import * as THREE from "three";
import type { CadEntity } from "../store/useCadStore";

export type FaceAxis = "+x" | "-x" | "+y" | "-y" | "+z" | "-z";

export interface DetectedFaceInfo {
  axis: FaceAxis;
  worldNormal: THREE.Vector3;
  faceCenter: THREE.Vector3;
  faceSize: [number, number]; // width, height on the face plane
  faceEuler: THREE.Euler; // orientation to align a PlaneGeometry(w, h) flush with the face
}

/**
 * Given a world-space hit normal on an entity, determine which local box face
 * was hit and compute the world-space transform for highlighting that face.
 */
export function detectHitFace(worldNormal: THREE.Vector3, entity: CadEntity): DetectedFaceInfo {
  const euler = new THREE.Euler(...entity.rotation, "XYZ");
  const invQuat = new THREE.Quaternion().setFromEuler(euler).invert();
  const localN = worldNormal.clone().normalize().applyQuaternion(invQuat);

  const ax = Math.abs(localN.x);
  const ay = Math.abs(localN.y);
  const az = Math.abs(localN.z);

  let axis: FaceAxis = "+y";
  const localDir = new THREE.Vector3(0, 1, 0);
  const localPlaneEuler = new THREE.Euler(-Math.PI / 2, 0, 0);

  const w = Math.max(0.04, entity.width * entity.scale[0]);
  const h = Math.max(0.02, entity.height * entity.scale[1]);
  const d = Math.max(0.04, entity.depth * entity.scale[2]);

  let offsetLocal = new THREE.Vector3(0, h / 2, 0);
  let faceSize: [number, number] = [w, d];

  if (ax >= ay && ax >= az) {
    if (localN.x >= 0) {
      axis = "+x";
      localDir.set(1, 0, 0);
      offsetLocal.set(w / 2 + 0.004, 0, 0);
      localPlaneEuler.set(0, Math.PI / 2, 0);
    } else {
      axis = "-x";
      localDir.set(-1, 0, 0);
      offsetLocal.set(-w / 2 - 0.004, 0, 0);
      localPlaneEuler.set(0, -Math.PI / 2, 0);
    }
    faceSize = [d, h];
  } else if (az >= ax && az >= ay) {
    if (localN.z >= 0) {
      axis = "+z";
      localDir.set(0, 0, 1);
      offsetLocal.set(0, 0, d / 2 + 0.004);
      localPlaneEuler.set(0, 0, 0);
    } else {
      axis = "-z";
      localDir.set(0, 0, -1);
      offsetLocal.set(0, 0, -d / 2 - 0.004);
      localPlaneEuler.set(0, Math.PI, 0);
    }
    faceSize = [w, h];
  } else {
    if (localN.y >= 0) {
      axis = "+y";
      localDir.set(0, 1, 0);
      offsetLocal.set(0, h / 2 + 0.004, 0);
      localPlaneEuler.set(-Math.PI / 2, 0, 0);
    } else {
      axis = "-y";
      localDir.set(0, -1, 0);
      offsetLocal.set(0, -h / 2 - 0.004, 0);
      localPlaneEuler.set(Math.PI / 2, 0, 0);
    }
    faceSize = [w, d];
  }

  const entityQuat = new THREE.Quaternion().setFromEuler(euler);
  const worldCenter = offsetLocal.clone().applyQuaternion(entityQuat).add(new THREE.Vector3(...entity.position));
  const worldPlaneQuat = entityQuat.clone().multiply(new THREE.Quaternion().setFromEuler(localPlaneEuler));
  const faceEuler = new THREE.Euler().setFromQuaternion(worldPlaneQuat, "XYZ");
  const snappedWorldNormal = localDir.clone().applyQuaternion(entityQuat).normalize();

  return {
    axis,
    worldNormal: snappedWorldNormal,
    faceCenter: worldCenter,
    faceSize,
    faceEuler,
  };
}

/**
 * Extrude an entity along any of its 6 faces while keeping the opposite face anchored.
 */
export function computeDirectionalPushPull(
  orig: {
    width: number;
    height: number;
    depth: number;
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
  },
  axis: FaceAxis,
  deltaMeters: number
): {
  width: number;
  height: number;
  depth: number;
  position: [number, number, number];
  appliedDelta: number;
} {
  const minDim = 0.04;
  let width = orig.width;
  let height = orig.height;
  let depth = orig.depth;

  let localShift = new THREE.Vector3();
  let appliedDelta = deltaMeters;

  if (axis === "+x" || axis === "-x") {
    const newW = Math.max(minDim, orig.width + deltaMeters);
    appliedDelta = newW - orig.width;
    width = newW;
    const sign = axis === "+x" ? 1 : -1;
    localShift.set((sign * appliedDelta) / 2, 0, 0);
  } else if (axis === "+y" || axis === "-y") {
    const newH = Math.max(minDim, orig.height + deltaMeters);
    appliedDelta = newH - orig.height;
    height = newH;
    const sign = axis === "+y" ? 1 : -1;
    localShift.set(0, (sign * appliedDelta) / 2, 0);
  } else {
    const newD = Math.max(minDim, orig.depth + deltaMeters);
    appliedDelta = newD - orig.depth;
    depth = newD;
    const sign = axis === "+z" ? 1 : -1;
    localShift.set(0, 0, (sign * appliedDelta) / 2);
  }

  const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(...orig.rotation, "XYZ"));
  const worldShift = localShift.applyQuaternion(quat);

  return {
    width,
    height,
    depth,
    position: [
      orig.position[0] + worldShift.x,
      orig.position[1] + worldShift.y,
      orig.position[2] + worldShift.z,
    ],
    appliedDelta,
  };
}

export type PlaneOrientation = "xz" | "xy" | "yz";

export function getPlaneOrientationFromNormal(normal: THREE.Vector3): PlaneOrientation {
  const ax = Math.abs(normal.x);
  const ay = Math.abs(normal.y);
  const az = Math.abs(normal.z);
  if (ax >= ay && ax >= az) return "yz"; // vertical wall facing X
  if (az >= ax && az >= ay) return "xy"; // vertical wall facing Z
  return "xz"; // horizontal floor / roof facing Y
}

/**
 * Compute dimensions & center for a Rectangle drawn on any cardinal plane (floor or vertical walls).
 */
export function computePlaneAlignedRect(
  a: THREE.Vector3,
  b: THREE.Vector3,
  normal: THREE.Vector3
): {
  position: [number, number, number];
  width: number;
  height: number;
  depth: number;
  dimA: number;
  dimB: number;
  plane: PlaneOrientation;
} {
  const plane = getPlaneOrientationFromNormal(normal);
  const thickness = 0.04;

  if (plane === "xy") {
    const w = Math.max(0.08, Math.abs(b.x - a.x));
    const h = Math.max(0.08, Math.abs(b.y - a.y));
    const signZ = normal.z >= 0 ? 1 : -1;
    return {
      position: [(a.x + b.x) / 2, (a.y + b.y) / 2, a.z + signZ * (thickness / 2)],
      width: w,
      height: h,
      depth: thickness,
      dimA: w,
      dimB: h,
      plane,
    };
  }

  if (plane === "yz") {
    const d = Math.max(0.08, Math.abs(b.z - a.z));
    const h = Math.max(0.08, Math.abs(b.y - a.y));
    const signX = normal.x >= 0 ? 1 : -1;
    return {
      position: [a.x + signX * (thickness / 2), (a.y + b.y) / 2, (a.z + b.z) / 2],
      width: thickness,
      height: h,
      depth: d,
      dimA: d,
      dimB: h,
      plane,
    };
  }

  // Horizontal XZ plane
  const w = Math.max(0.08, Math.abs(b.x - a.x));
  const d = Math.max(0.08, Math.abs(b.z - a.z));
  const signY = normal.y >= 0 ? 1 : -1;
  return {
    position: [(a.x + b.x) / 2, a.y + signY * (thickness / 2), (a.z + b.z) / 2],
    width: w,
    height: thickness,
    depth: d,
    dimA: w,
    dimB: d,
    plane,
  };
}

/**
 * Compute rotation & offset for a Circle/Polygon drawn on any cardinal plane.
 */
export function computePlaneAlignedCircle(
  center: THREE.Vector3,
  radius: number,
  normal: THREE.Vector3
): {
  position: [number, number, number];
  rotation: [number, number, number];
} {
  const plane = getPlaneOrientationFromNormal(normal);
  const offset = 0.025;
  if (plane === "xy") {
    const signZ = normal.z >= 0 ? 1 : -1;
    return {
      position: [center.x, center.y, center.z + signZ * offset],
      rotation: [Math.PI / 2, 0, 0],
    };
  }
  if (plane === "yz") {
    const signX = normal.x >= 0 ? 1 : -1;
    return {
      position: [center.x + signX * offset, center.y, center.z],
      rotation: [0, 0, Math.PI / 2],
    };
  }
  const signY = normal.y >= 0 ? 1 : -1;
  return {
    position: [center.x, center.y + signY * offset, center.z],
    rotation: [0, 0, 0],
  };
}

/**
 * Build a true 4-bar hollow perimeter cornice/molding around a target entity (Follow Me).
 */
export function buildFollowMePerimeterParts(
  target: CadEntity,
  overhang: number,
  bandHeight: number,
  materialId: string,
  color: string
): CadEntity[] {
  const w = target.width * target.scale[0];
  const h = target.height * target.scale[1];
  const d = target.depth * target.scale[2];
  const topY = target.position[1] + h / 2 + bandHeight / 2;
  const cx = target.position[0];
  const cz = target.position[2];
  const t = Math.max(0.06, overhang);
  const stamp = Date.now().toString(36);
  const grpId = `grp-fm-${stamp}`;

  const makeBar = (suffix: string, pos: [number, number, number], bw: number, bd: number): CadEntity => ({
    id: `ent-fm-${stamp}-${suffix}`,
    name: `${target.name} Trim ${suffix}`,
    kind: "solid",
    primitive: "box",
    position: pos,
    rotation: [...target.rotation],
    scale: [1, 1, 1],
    width: bw,
    depth: bd,
    height: bandHeight,
    materialId,
    color,
    opacity: 1,
    castShadow: true,
    receiveShadow: true,
    tagId: target.tagId,
    groupId: grpId,
    visible: true,
  });

  return [
    makeBar("N", [cx, topY, cz - d / 2 - t / 2], w + t * 2, t),
    makeBar("S", [cx, topY, cz + d / 2 + t / 2], w + t * 2, t),
    makeBar("W", [cx - w / 2 - t / 2, topY, cz], t, d),
    makeBar("E", [cx + w / 2 + t / 2, topY, cz], t, d),
  ];
}
