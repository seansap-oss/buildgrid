"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { FLOOR_MATERIALS } from "../data/flowCatalog";
import { dist2D } from "../engine/planGraph";
import { useFlowStore } from "../store/useFlowStore";

export function Dollhouse3DView() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  const nodes = useFlowStore((s) => s.nodes);
  const walls = useFlowStore((s) => s.walls);
  const openings = useFlowStore((s) => s.openings);
  const rooms = useFlowStore((s) => s.rooms);
  const items = useFlowStore((s) => s.items);
  const floors = useFlowStore((s) => s.floors);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0b1120");

    const cam = new THREE.PerspectiveCamera(45, w / h, 0.1, 300);
    cam.position.set(11, 10, 12);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(cam, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 1.0, 0);

    const grid = new THREE.GridHelper(40, 40, 0x0284c7, 0x1e293b);
    scene.add(grid);

    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.45));

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sun.position.set(12, 18, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    scene.add(sun);

    const grp = new THREE.Group();
    scene.add(grp);
    groupRef.current = grp;

    const onResize = () => {
      if (!container) return;
      const cw = Math.max(320, container.clientWidth);
      const ch = Math.max(240, container.clientHeight);
      cam.aspect = cw / ch;
      cam.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    };
    const obs = new ResizeObserver(onResize);
    obs.observe(container);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, cam);
    };
    loop();

    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Rebuild 3D Dollhouse geometry whenever plan changes
  useEffect(() => {
    const grp = groupRef.current;
    if (!grp) return;
    grp.clear();

    const floorMap = new Map(floors.map((f) => [f.id, f]));
    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    // 1. Rooms -> extruded floor slabs
    for (const room of rooms) {
      if (room.polygon.length < 3) continue;
      const elev = floorMap.get(room.floorId)?.elevation ?? 0;
      const matDef = FLOOR_MATERIALS.find((m) => m.id === room.floorMaterial);
      const shape = new THREE.Shape();
      room.polygon.forEach(([x, y], idx) => {
        if (idx === 0) shape.moveTo(x, -y);
        else shape.lineTo(x, -y);
      });
      shape.closePath();
      const geom = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
      geom.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(
        geom,
        new THREE.MeshStandardMaterial({ color: matDef?.color3d || "#c29263", roughness: 0.72 })
      );
      mesh.position.y = elev + 0.005;
      mesh.receiveShadow = true;
      grp.add(mesh);
    }

    // 2. Walls + Clean Door/Window Cutouts
    const wallMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.78 });
    const edgeMat = new THREE.LineBasicMaterial({ color: "#334155" });
    const glassMat = new THREE.MeshStandardMaterial({
      color: "#7dd3fc",
      transparent: true,
      opacity: 0.38,
      roughness: 0.1,
    });
    const frameMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45 });
    const leafMat = new THREE.MeshStandardMaterial({ color: "#c29263", roughness: 0.62 });

    for (const wall of walls) {
      const a = nodeMap.get(wall.startNodeId);
      const b = nodeMap.get(wall.endNodeId);
      if (!a || !b) continue;
      const elev = floorMap.get(wall.floorId)?.elevation ?? 0;
      const len = dist2D(a.x, a.y, b.x, b.y);
      if (len < 0.05) continue;

      const angle = -Math.atan2(b.y - a.y, b.x - a.x);
      const wallGroup = new THREE.Group();
      wallGroup.position.set(a.x, elev, a.y);
      wallGroup.rotation.y = angle;

      const wallOps = openings
        .filter((o) => o.wallId === wall.id)
        .sort((x, y) => x.t - y.t);

      let cursor = 0;
      for (const op of wallOps) {
        const centerDist = op.t * len;
        const startDist = Math.max(cursor, centerDist - op.width / 2);
        const endDist = Math.min(len, centerDist + op.width / 2);
        const actualW = endDist - startDist;

        // Solid wall segment before opening
        if (startDist - cursor > 0.02) {
          const segLen = startDist - cursor;
          const segGeom = new THREE.BoxGeometry(segLen, wall.height, wall.thickness);
          const seg = new THREE.Mesh(segGeom, wallMat);
          seg.position.set(cursor + segLen / 2, wall.height / 2, 0);
          seg.castShadow = true;
          seg.receiveShadow = true;
          seg.add(new THREE.LineSegments(new THREE.EdgesGeometry(segGeom), edgeMat));
          wallGroup.add(seg);
        }

        if (actualW > 0.1) {
          // Sill under window
          if (op.sillHeight > 0.04) {
            const sillGeom = new THREE.BoxGeometry(actualW, op.sillHeight, wall.thickness);
            const sill = new THREE.Mesh(sillGeom, wallMat);
            sill.position.set(startDist + actualW / 2, op.sillHeight / 2, 0);
            sill.castShadow = true;
            sill.receiveShadow = true;
            wallGroup.add(sill);
          }

          // Header above opening
          const topBottom = op.sillHeight + op.height;
          if (wall.height - topBottom > 0.04) {
            const hdrH = wall.height - topBottom;
            const hdrGeom = new THREE.BoxGeometry(actualW, hdrH, wall.thickness);
            const hdr = new THREE.Mesh(hdrGeom, wallMat);
            hdr.position.set(startDist + actualW / 2, topBottom + hdrH / 2, 0);
            hdr.castShadow = true;
            hdr.receiveShadow = true;
            wallGroup.add(hdr);
          }

          // Door Leaf or Window Glazing
          if (op.kind === "window") {
            const glass = new THREE.Mesh(
              new THREE.BoxGeometry(actualW - 0.08, op.height - 0.08, 0.03),
              glassMat
            );
            glass.position.set(startDist + actualW / 2, op.sillHeight + op.height / 2, 0);
            wallGroup.add(glass);
          } else {
            const leaf = new THREE.Mesh(
              new THREE.BoxGeometry(actualW - 0.08, op.height - 0.04, 0.05),
              leafMat
            );
            leaf.position.set(startDist + actualW / 2, op.height / 2, 0);
            leaf.castShadow = true;
            wallGroup.add(leaf);
          }

          // Side Jambs
          const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.05, op.height, wall.thickness + 0.02), frameMat);
          jambL.position.set(startDist + 0.025, op.sillHeight + op.height / 2, 0);
          const jambR = new THREE.Mesh(new THREE.BoxGeometry(0.05, op.height, wall.thickness + 0.02), frameMat);
          jambR.position.set(endDist - 0.025, op.sillHeight + op.height / 2, 0);
          wallGroup.add(jambL, jambR);
        }

        cursor = Math.max(cursor, endDist);
      }

      // Remaining wall segment after last opening
      if (len - cursor > 0.02) {
        const segLen = len - cursor;
        const segGeom = new THREE.BoxGeometry(segLen, wall.height, wall.thickness);
        const seg = new THREE.Mesh(segGeom, wallMat);
        seg.position.set(cursor + segLen / 2, wall.height / 2, 0);
        seg.castShadow = true;
        seg.receiveShadow = true;
        seg.add(new THREE.LineSegments(new THREE.EdgesGeometry(segGeom), edgeMat));
        wallGroup.add(seg);
      }

      grp.add(wallGroup);
    }

    // 3. Furniture & AV Items
    for (const item of items) {
      const elev = floorMap.get(item.floorId)?.elevation ?? 0;
      const geom = new THREE.BoxGeometry(item.width, item.height, item.depth);
      const mesh = new THREE.Mesh(
        geom,
        new THREE.MeshStandardMaterial({ color: item.color, roughness: 0.6 })
      );
      mesh.position.set(item.x, elev + item.elevation + item.height / 2 + 0.08, item.y);
      mesh.rotation.y = (-item.rotationDeg * Math.PI) / 180;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom), edgeMat));
      grp.add(mesh);
    }
  }, [nodes, walls, openings, rooms, items, floors]);

  return (
    <div className="relative w-full h-full">
      <div ref={mountRef} className="w-full h-full" />
      <div className="pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-slate-900/85 border border-slate-700 text-[11px] text-slate-200">
        3D Dollhouse View: <strong>Left Drag</strong> Orbit • <strong>Right Drag</strong> Pan • <strong>Scroll</strong> Zoom
      </div>
    </div>
  );
}
