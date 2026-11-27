import * as THREE from "three";
import { ADDITION, Brush, Evaluator, SUBTRACTION } from "three-bvh-csg";
import type { CadEntity, MaterialDef, ViewStyle } from "../store/useCadStore";

const textureCache = new Map<string, THREE.CanvasTexture>();

export function getProceduralTexture(pattern: MaterialDef["pattern"], baseColor: string): THREE.CanvasTexture | null {
  if (pattern === "solid" || pattern === "glass") return null;
  const key = `${pattern}:${baseColor}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === "wood") {
    for (let y = 0; y < 256; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? "rgba(40,20,5,0.14)" : "rgba(255,235,200,0.08)";
      ctx.fillRect(0, y, 256, 3);
    }
    ctx.strokeStyle = "rgba(45,25,10,0.22)";
    ctx.lineWidth = 1.5;
    for (let x = 20; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
  } else if (pattern === "brick") {
    const rowH = 32;
    const brickW = 64;
    ctx.strokeStyle = "rgba(235,230,220,0.45)";
    ctx.lineWidth = 3;
    for (let r = 0; r < 8; r++) {
      const y = r * rowH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
      const offset = (r % 2) * (brickW / 2);
      for (let c = 0; c <= 4; c++) {
        const x = (c * brickW + offset) % 256;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + rowH);
        ctx.stroke();
      }
    }
  } else if (pattern === "concrete") {
    for (let i = 0; i < 650; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.08)" : "rgba(255,255,255,0.09)";
      ctx.fillRect(x, y, 3, 3);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.09)";
    ctx.strokeRect(0, 0, 128, 128);
    ctx.strokeRect(128, 128, 128, 128);
  } else if (pattern === "metal") {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "rgba(255,255,255,0.18)");
    grad.addColorStop(0.5, "rgba(0,0,0,0.10)");
    grad.addColorStop(1, "rgba(255,255,255,0.18)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else if (pattern === "grass") {
    for (let i = 0; i < 900; i++) {
      const x = (i * 37) % 256;
      const y = (i * 71) % 256;
      ctx.fillStyle = i % 3 === 0 ? "rgba(20,55,5,0.22)" : "rgba(180,230,90,0.14)";
      ctx.fillRect(x, y, 2, 5);
    }
  } else if (pattern === "water") {
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 2;
    for (let y = 16; y < 256; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(64, y - 8, 192, y + 8, 256, y);
      ctx.stroke();
    }
  } else if (pattern === "tile") {
    ctx.strokeStyle = "rgba(100,116,139,0.35)";
    ctx.lineWidth = 2;
    for (let g = 0; g <= 256; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(256, g);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function createEntityMaterial(params: {
  color: string;
  opacity: number;
  matDef?: MaterialDef;
  viewStyle: ViewStyle;
  isSelected?: boolean;
  isHovered?: boolean;
}): THREE.Material {
  const { color, opacity, matDef, viewStyle, isSelected, isHovered } = params;

  if (viewStyle === "wireframe") {
    return new THREE.MeshBasicMaterial({
      color: isSelected ? "#0063A3" : "#1e293b",
      wireframe: true,
    });
  }

  if (viewStyle === "hidden-line") {
    return new THREE.MeshBasicMaterial({
      color: isSelected ? "#e0f2fe" : "#ffffff",
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
  }

  if (viewStyle === "xray") {
    return new THREE.MeshStandardMaterial({
      color: isSelected ? "#38bdf8" : color,
      transparent: true,
      opacity: Math.min(0.42, opacity),
      roughness: 0.4,
      depthWrite: false,
    });
  }

  if (viewStyle === "monochrome") {
    return new THREE.MeshStandardMaterial({
      color: isSelected ? "#bae6fd" : "#e2e8f0",
      roughness: 0.72,
      metalness: 0.05,
    });
  }

  // Shaded with Textures
  const tex = matDef ? getProceduralTexture(matDef.pattern, color) : null;
  const effectiveOpacity = Math.max(0.12, Math.min(1, opacity));
  return new THREE.MeshStandardMaterial({
    color: tex ? "#ffffff" : color,
    map: tex || undefined,
    transparent: effectiveOpacity < 0.99,
    opacity: effectiveOpacity,
    roughness: matDef?.roughness ?? 0.65,
    metalness: matDef?.metalness ?? 0.08,
    emissive: isSelected ? new THREE.Color("#0063A3") : isHovered ? new THREE.Color("#0284c7") : new THREE.Color("#000000"),
    emissiveIntensity: isSelected ? 0.24 : isHovered ? 0.14 : 0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

export function buildSingleMeshGeometry(entity: CadEntity): THREE.BufferGeometry {
  if (entity.csgGeometry && entity.csgGeometry.positions.length >= 9) {
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.Float32BufferAttribute(entity.csgGeometry.positions, 3));
    if (entity.csgGeometry.normals.length === entity.csgGeometry.positions.length) {
      geom.setAttribute("normal", new THREE.Float32BufferAttribute(entity.csgGeometry.normals, 3));
    } else {
      geom.computeVertexNormals();
    }
    return geom;
  }

  if (entity.primitive === "cylinder" || entity.primitive === "polygon") {
    const rad = entity.radius ?? Math.max(entity.width, entity.depth) / 2;
    const sides = entity.sides ?? (entity.primitive === "cylinder" ? 28 : 6);
    const h = Math.max(0.02, entity.height);
    return new THREE.CylinderGeometry(rad, rad, h, sides);
  }

  if (entity.primitive === "extrusion" && entity.profile2d && entity.profile2d.length >= 3) {
    const shape = new THREE.Shape();
    entity.profile2d.forEach(([x, z], idx) => {
      if (idx === 0) shape.moveTo(x, -z);
      else shape.lineTo(x, -z);
    });
    shape.closePath();
    const h = Math.max(0.02, entity.height);
    const extrude = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    extrude.rotateX(-Math.PI / 2);
    extrude.translate(0, -h / 2, 0);
    return extrude;
  }

  if (entity.kind === "text3d") {
    const w = Math.max(0.6, (entity.textString?.length || 4) * 0.36);
    return new THREE.BoxGeometry(w, Math.max(0.18, entity.height), Math.max(0.12, entity.depth));
  }

  return new THREE.BoxGeometry(Math.max(0.04, entity.width), Math.max(0.02, entity.height), Math.max(0.04, entity.depth));
}

export function performCsgOperation(
  entityA: CadEntity,
  entityB: CadEntity,
  op: "union" | "subtract",
  materials: MaterialDef[]
): CadEntity | null {
  try {
    const geomA = buildSingleMeshGeometry(entityA).clone();
    const geomB = buildSingleMeshGeometry(entityB).clone();

    const matA = new THREE.MeshStandardMaterial({ color: entityA.color });
    const matB = new THREE.MeshStandardMaterial({ color: entityB.color });

    const brushA = new Brush(geomA, matA);
    brushA.position.set(...entityA.position);
    brushA.rotation.set(...entityA.rotation);
    brushA.scale.set(...entityA.scale);
    brushA.updateMatrixWorld(true);

    const brushB = new Brush(geomB, matB);
    brushB.position.set(...entityB.position);
    brushB.rotation.set(...entityB.rotation);
    brushB.scale.set(...entityB.scale);
    brushB.updateMatrixWorld(true);

    const evaluator = new Evaluator();
    evaluator.useGroups = false;
    const resultBrush = evaluator.evaluate(brushA, brushB, op === "union" ? ADDITION : SUBTRACTION);

    const outGeom = resultBrush.geometry.index ? resultBrush.geometry.toNonIndexed() : resultBrush.geometry.clone();
    outGeom.computeVertexNormals();
    outGeom.computeBoundingBox();

    const bbox = outGeom.boundingBox || new THREE.Box3();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    bbox.getCenter(center);
    bbox.getSize(size);

    // Recenter geometry around its center
    outGeom.translate(-center.x, -center.y, -center.z);

    const posAttr = outGeom.getAttribute("position");
    const normAttr = outGeom.getAttribute("normal");
    const positions = Array.from(posAttr.array as Float32Array);
    const normals = normAttr ? Array.from(normAttr.array as Float32Array) : [];

    const matDef = materials.find((m) => m.id === entityA.materialId);

    return {
      id: `ent-csg-${Date.now().toString(36)}`,
      name: `${entityA.name} (${op === "union" ? "Solid Union" : "Solid Subtract"})`,
      kind: "csg",
      primitive: "csg",
      position: [center.x, center.y, center.z],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: Math.max(0.1, size.x),
      height: Math.max(0.1, size.y),
      depth: Math.max(0.1, size.z),
      csgGeometry: { positions, normals },
      materialId: matDef?.id || entityA.materialId,
      color: entityA.color,
      opacity: entityA.opacity,
      castShadow: true,
      receiveShadow: true,
      tagId: entityA.tagId,
      visible: true,
    };
  } catch (err) {
    console.warn("CSG operation fallback:", err);
    return null;
  }
}

export function createText3DSpriteTexture(text: string, color: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = "#0f172a";
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 152);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 64px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text.slice(0, 18), 256, 82);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function computeEntityAreaAndVolume(entity: CadEntity): { footprintAreaM2: number; volumeM3: number; totalEdgeM: number } {
  const w = entity.width * entity.scale[0];
  const h = entity.height * entity.scale[1];
  const d = entity.depth * entity.scale[2];

  if (entity.points && entity.points.length >= 2) {
    let len = 0;
    for (let i = 1; i < entity.points.length; i++) {
      const a = entity.points[i - 1];
      const b = entity.points[i];
      len += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    }
    return { footprintAreaM2: 0, volumeM3: 0, totalEdgeM: len };
  }

  if (entity.primitive === "cylinder") {
    const r = ((entity.radius ?? w / 2) * (entity.scale[0] + entity.scale[2])) / 2;
    const area = Math.PI * r * r;
    return { footprintAreaM2: area, volumeM3: area * h, totalEdgeM: 2 * Math.PI * r * 2 };
  }

  const area = w * d;
  return {
    footprintAreaM2: area,
    volumeM3: entity.kind === "face" ? 0 : area * h,
    totalEdgeM: 4 * (w + d + h),
  };
}

export function generateAiBlockoutEntities(prompt: string): CadEntity[] {
  const p = prompt.toLowerCase();
  const baseId = Date.now().toString(36);
  const items: CadEntity[] = [];

  if (p.includes("house") || p.includes("villa") || p.includes("cabin") || p.includes("gable")) {
    const isTwoStory = p.includes("2") || p.includes("two") || p.includes("modern");
    const storiesH = isTwoStory ? 5.6 : 3.2;
    items.push(
      {
        id: `ai-${baseId}-deck`,
        name: "Timber Deck Platform",
        kind: "solid",
        primitive: "box",
        position: [0, 0.15, 2.6],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        width: 8.6,
        depth: 3.0,
        height: 0.3,
        materialId: "mat-cedar",
        color: "#9c5634",
        opacity: 1,
        castShadow: true,
        receiveShadow: true,
        tagId: "tag-arch",
        visible: true,
      },
      {
        id: `ai-${baseId}-mass`,
        name: isTwoStory ? "2-Story Residence Mass" : "Residence Volume",
        kind: "solid",
        primitive: "box",
        position: [0, storiesH / 2, -0.4],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        width: 8.0,
        depth: 5.4,
        height: storiesH,
        materialId: "mat-white",
        color: "#f8fafc",
        opacity: 1,
        castShadow: true,
        receiveShadow: true,
        tagId: "tag-arch",
        visible: true,
      },
      {
        id: `ai-${baseId}-glass`,
        name: "Panorama Corner Glazing",
        kind: "solid",
        primitive: "box",
        position: [0.4, storiesH * 0.45, 2.35],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        width: 5.2,
        depth: 0.14,
        height: storiesH * 0.62,
        materialId: "mat-glass-clear",
        color: "#7dd3fc",
        opacity: 0.38,
        castShadow: false,
        receiveShadow: true,
        tagId: "tag-arch",
        visible: true,
      },
      {
        id: `ai-${baseId}-roof`,
        name: "Overhanging Roof Slab",
        kind: "solid",
        primitive: "box",
        position: [0, storiesH + 0.25, -0.2],
        rotation: [0.06, 0, 0],
        scale: [1, 1, 1],
        width: 9.2,
        depth: 6.8,
        height: 0.35,
        materialId: "mat-anodized",
        color: "#1e293b",
        opacity: 1,
        castShadow: true,
        receiveShadow: true,
        tagId: "tag-arch",
        visible: true,
      }
    );
    return items;
  }

  if (p.includes("conference") || p.includes("meeting") || p.includes("office") || p.includes("boardroom")) {
    items.push(
      {
        id: `ai-${baseId}-floor`,
        name: "Acoustic Carpet Floor",
        kind: "solid",
        primitive: "box",
        position: [0, 0.08, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        width: 8.4,
        depth: 6.0,
        height: 0.16,
        materialId: "mat-slate",
        color: "#475569",
        opacity: 1,
        castShadow: true,
        receiveShadow: true,
        tagId: "tag-arch",
        visible: true,
      },
      {
        id: `ai-${baseId}-backwall`,
        name: "Media Display Wall",
        kind: "solid",
        primitive: "box",
        position: [0, 1.7, -2.85],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        width: 8.4,
        depth: 0.25,
        height: 3.2,
        materialId: "mat-oak",
        color: "#c29263",
        opacity: 1,
        castShadow: true,
        receiveShadow: true,
        tagId: "tag-arch",
        visible: true,
      },
      {
        id: `ai-${baseId}-led`,
        name: "130in Direct-View LED",
        kind: "solid",
        primitive: "box",
        position: [0, 1.8, -2.68],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        width: 3.4,
        depth: 0.08,
        height: 1.9,
        materialId: "mat-navy",
        color: "#0063A3",
        opacity: 1,
        castShadow: true,
        receiveShadow: true,
        tagId: "tag-arch",
        visible: true,
      },
      {
        id: `ai-${baseId}-tbl`,
        name: "Boardroom Table Mass",
        kind: "solid",
        primitive: "box",
        position: [0, 0.52, 0.3],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
        width: 4.2,
        depth: 1.5,
        height: 0.76,
        materialId: "mat-walnut",
        color: "#5c3a21",
        opacity: 1,
        castShadow: true,
        receiveShadow: true,
        tagId: "tag-furniture",
        visible: true,
      }
    );
    return items;
  }

  // Generic architectural pavilion / museum / stage blockout
  items.push(
    {
      id: `ai-${baseId}-base`,
      name: `AI Plinth (${prompt.slice(0, 18)})`,
      kind: "solid",
      primitive: "box",
      position: [0, 0.15, 0],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 7.2,
      depth: 5.2,
      height: 0.3,
      materialId: "mat-concrete",
      color: "#9ca3af",
      opacity: 1,
      castShadow: true,
      receiveShadow: true,
      tagId: "tag-terrain",
      visible: true,
    },
    {
      id: `ai-${baseId}-core`,
      name: "AI Feature Structure",
      kind: "solid",
      primitive: "box",
      position: [-0.8, 1.75, -0.4],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 4.4,
      depth: 3.2,
      height: 3.0,
      materialId: "mat-white",
      color: "#f8fafc",
      opacity: 1,
      castShadow: true,
      receiveShadow: true,
      tagId: "tag-arch",
      visible: true,
    },
    {
      id: `ai-${baseId}-fin`,
      name: "Acoustic Timber Louver Roof",
      kind: "solid",
      primitive: "box",
      position: [0.3, 3.45, 0.2],
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      width: 6.4,
      depth: 4.2,
      height: 0.28,
      materialId: "mat-oak",
      color: "#c29263",
      opacity: 1,
      castShadow: true,
      receiveShadow: true,
      tagId: "tag-arch",
      visible: true,
    }
  );
  return items;
}
