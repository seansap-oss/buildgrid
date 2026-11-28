"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import {
  formatLength,
  useCadStore,
  type CadEntity,
  type StandardView,
} from "../store/useCadStore";
import { resolveInferenceSnap, type InferenceSnapResult } from "./InferenceEngine";
import {
  buildSingleMeshGeometry,
  createEntityMaterial,
  createText3DSpriteTexture,
} from "./GeometryBuilder";
import {
  buildFollowMePerimeterParts,
  computeDirectionalPushPull,
  computePlaneAlignedCircle,
  computePlaneAlignedRect,
  detectHitFace,
  type FaceAxis,
} from "./FaceOperations";
import {
  buildHollowOffsetWalls,
  buildOpeningInsertEntity,
  buildWallEntity,
  snapWallEndpoint,
} from "./FloorPlanTools";
import { WAREHOUSE_ASSETS, instantiateWarehouseAsset } from "../data/warehouseAssets";

export interface ViewportApi {
  getExportGroup: () => THREE.Group | null;
  captureScreenshot: () => string | null;
  getCameraState: () => { pos: [number, number, number]; target: [number, number, number] };
  setCameraState: (pos: [number, number, number], target: [number, number, number]) => void;
  renderPresetViewPng: (view: StandardView) => string | null;
}

interface CadViewportProps {
  onApiReady?: (api: ViewportApi) => void;
}

export function CadViewport({ onApiReady }: CadViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const perspCamRef = useRef<THREE.PerspectiveCamera | null>(null);
  const orthoCamRef = useRef<THREE.OrthographicCamera | null>(null);
  const activeCamRef = useRef<THREE.Camera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const entitiesGroupRef = useRef<THREE.Group | null>(null);
  const previewGroupRef = useRef<THREE.Group | null>(null);
  const gizmosGroupRef = useRef<THREE.Group | null>(null);
  const scaleFigureRef = useRef<THREE.Group | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const axesGroupRef = useRef<THREE.Group | null>(null);
  const sectionPlaneHelperRef = useRef<THREE.Mesh | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const clippingPlaneRef = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(0, -1, 0), 1.6));

  // Interactive tool state refs
  const raycasterRef = useRef<THREE.Raycaster>(new THREE.Raycaster());
  const groundPlaneRef = useRef<THREE.Plane>(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const clickAnchorRef = useRef<THREE.Vector3 | null>(null);
  const anchorNormalRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1, 0));
  const faceHighlightRef = useRef<THREE.Mesh | null>(null);
  const blueprintMeshRef = useRef<THREE.Mesh | null>(null);
  const lineChainRef = useRef<[number, number, number][]>([]);
  const freehandPtsRef = useRef<[number, number, number][]>([]);
  const isDrawingFreehandRef = useRef(false);
  const pushPullDragRef = useRef<{
    entityId: string;
    startX: number;
    startY: number;
    axis: FaceAxis;
    worldNormal: THREE.Vector3;
    origWidth: number;
    origHeight: number;
    origDepth: number;
    origPos: [number, number, number];
    origRot: [number, number, number];
    origScale: [number, number, number];
  } | null>(null);
  const moveDragRef = useRef<{
    entityId: string;
    startPoint: THREE.Vector3;
    origPos: [number, number, number];
    copiedEntityId: string | null;
  } | null>(null);
  const rotateDragRef = useRef<{
    entityId: string;
    startX: number;
    origRotY: number;
  } | null>(null);
  const scaleDragRef = useRef<{
    entityId: string;
    startX: number;
    startY: number;
    grip: [number, number, number]; // [sx, sy, sz]
    origScale: [number, number, number];
  } | null>(null);
  const marqueeRef = useRef<{ startX: number; startY: number; curX: number; curY: number } | null>(null);
  const rightClickStartRef = useRef<{ x: number; y: number } | null>(null);
  const vcbTypingRef = useRef<string>("");
  const walkKeysRef = useRef<Set<string>>(new Set());
  const clickCountRef = useRef<{ entityId: string; count: number; ts: number }>({
    entityId: "",
    count: 0,
    ts: 0,
  });

  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; entityId: string | null } | null>(null);
  const [dismissedWelcome, setDismissedWelcome] = useState(false);
  const [planLabels, setPlanLabels] = useState<
    { id: string; x: number; y: number; text: string; kind: "wall" | "area" | "door" }[]
  >([]);

  const [snapCue, setSnapCue] = useState<{ x: number; y: number; color: string; label: string } | null>(null);
  const [marqueeBox, setMarqueeBox] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    crossing: boolean;
  } | null>(null);
  const [text3dModal, setText3dModal] = useState<{ open: boolean; point: [number, number, number]; value: string }>({
    open: false,
    point: [0, 0.2, 0],
    value: "DRAWUP",
  });

  const store = useCadStore();

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = Math.max(320, container.clientWidth);
    const h = Math.max(240, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#e8eef5");
    sceneRef.current = scene;

    const persp = new THREE.PerspectiveCamera(45, w / h, 0.1, 400);
    persp.position.set(10, 7.5, 11);
    perspCamRef.current = persp;

    const frustum = 14;
    const aspect = w / h;
    const ortho = new THREE.OrthographicCamera(
      (-frustum * aspect) / 2,
      (frustum * aspect) / 2,
      frustum / 2,
      -frustum / 2,
      0.1,
      400
    );
    ortho.position.copy(persp.position);
    orthoCamRef.current = ortho;
    activeCamRef.current = persp;

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = false;
    rendererRef.current = renderer;

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(persp, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 1.0, 0);
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.ROTATE,
      RIGHT: THREE.MOUSE.PAN,
    };
    controlsRef.current = controls;

    // Ground plane shadow catcher
    const shadowCatcher = new THREE.Mesh(
      new THREE.PlaneGeometry(160, 160),
      new THREE.ShadowMaterial({ opacity: 0.24 })
    );
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = -0.002;
    shadowCatcher.receiveShadow = true;
    scene.add(shadowCatcher);

    // Architectural Grid
    const grid = new THREE.GridHelper(60, 60, 0x94a3b8, 0xcbd5e1);
    grid.position.y = 0;
    scene.add(grid);
    gridHelperRef.current = grid;

    // SketchUp World Axes Triad (Red X, Green Depth Y [Three Z], Blue Vertical Z [Three Y])
    const axesGroup = new THREE.Group();
    const makeAxis = (dir: THREE.Vector3, color: number, dashed = false) => {
      const pts = [new THREE.Vector3(0, 0.004, 0), dir.clone().multiplyScalar(50)];
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      if (dashed) {
        const mat = new THREE.LineDashedMaterial({ color, dashSize: 0.35, gapSize: 0.25 });
        const line = new THREE.Line(geom, mat);
        line.computeLineDistances();
        return line;
      }
      return new THREE.Line(geom, new THREE.LineBasicMaterial({ color }));
    };
    axesGroup.add(makeAxis(new THREE.Vector3(1, 0, 0), 0xdc2626, false));
    axesGroup.add(makeAxis(new THREE.Vector3(-1, 0, 0), 0xdc2626, true));
    axesGroup.add(makeAxis(new THREE.Vector3(0, 0, 1), 0x16a34a, false));
    axesGroup.add(makeAxis(new THREE.Vector3(0, 0, -1), 0x16a34a, true));
    axesGroup.add(makeAxis(new THREE.Vector3(0, 1, 0), 0x2563eb, false));
    axesGroup.add(makeAxis(new THREE.Vector3(0, -1, 0), 0x2563eb, true));
    scene.add(axesGroup);
    axesGroupRef.current = axesGroup;

    // Classic SketchUp Architect Scale Figure (1.74m tall) standing cleanly at (-2.4, 0, 2.8)
    const fig = new THREE.Group();
    fig.position.set(-2.4, 0, 2.8);
    const figMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.7 });
    const figShirtMat = new THREE.MeshStandardMaterial({ color: "#0063A3", roughness: 0.65 });
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.88, 0.16), figMat);
    legs.position.y = 0.44;
    legs.castShadow = true;
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.2), figShirtMat);
    torso.position.y = 1.16;
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.22, 14), figMat);
    head.position.y = 1.6;
    head.castShadow = true;
    fig.add(legs, torso, head);
    scene.add(fig);
    scaleFigureRef.current = fig;

    // Section Plane visualizer
    const secMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshBasicMaterial({
        color: "#0ea5e9",
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    secMesh.rotation.x = -Math.PI / 2;
    secMesh.visible = false;
    scene.add(secMesh);
    sectionPlaneHelperRef.current = secMesh;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);
    ambientLightRef.current = ambient;

    const hemi = new THREE.HemisphereLight(0xf0f9ff, 0xcbd5e1, 0.48);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
    sun.position.set(14, 20, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -20;
    sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 20;
    sun.shadow.camera.bottom = -20;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    sunLightRef.current = sun;

    // Layer Groups
    const entGrp = new THREE.Group();
    scene.add(entGrp);
    entitiesGroupRef.current = entGrp;

    const prevGrp = new THREE.Group();
    scene.add(prevGrp);
    previewGroupRef.current = prevGrp;

    const gizGrp = new THREE.Group();
    scene.add(gizGrp);
    gizmosGroupRef.current = gizGrp;

    // Face Hover Highlight Overlay (SketchUp blue stipple face indicator)
    const faceHighlight = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        color: "#0ea5e9",
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    faceHighlight.visible = false;
    faceHighlight.renderOrder = 10;
    scene.add(faceHighlight);
    faceHighlightRef.current = faceHighlight;

    const handleResize = () => {
      if (!container || !rendererRef.current || !perspCamRef.current || !orthoCamRef.current) return;
      const cw = Math.max(320, container.clientWidth);
      const ch = Math.max(240, container.clientHeight);
      const asp = cw / ch;
      perspCamRef.current.aspect = asp;
      perspCamRef.current.updateProjectionMatrix();
      orthoCamRef.current.left = (-frustum * asp) / 2;
      orthoCamRef.current.right = (frustum * asp) / 2;
      orthoCamRef.current.top = frustum / 2;
      orthoCamRef.current.bottom = -frustum / 2;
      orthoCamRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(cw, ch);
    };

    const obs = new ResizeObserver(handleResize);
    obs.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const st = useCadStore.getState();

      // First-person WASD walk mode clamped at eye height
      if (st.activeTool === "walk" && controlsRef.current && activeCamRef.current) {
        const cam = activeCamRef.current;
        const forward = new THREE.Vector3();
        cam.getWorldDirection(forward);
        forward.y = 0;
        forward.normalize();
        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
        const speed = 0.08;
        const delta = new THREE.Vector3();
        if (walkKeysRef.current.has("w") || walkKeysRef.current.has("arrowup")) delta.addScaledVector(forward, speed);
        if (walkKeysRef.current.has("s") || walkKeysRef.current.has("arrowdown")) delta.addScaledVector(forward, -speed);
        if (walkKeysRef.current.has("d") || walkKeysRef.current.has("arrowright")) delta.addScaledVector(right, speed);
        if (walkKeysRef.current.has("a") || walkKeysRef.current.has("arrowleft")) delta.addScaledVector(right, -speed);
        if (delta.lengthSq() > 0) {
          cam.position.add(delta);
          controlsRef.current.target.add(delta);
        }
        cam.position.y = Math.max(1.65, cam.position.y);
      }

      controls.update();
      renderer.render(scene, activeCamRef.current || persp);
    };
    animate();

    // Expose Viewport API
    if (onApiReady) {
      const api: ViewportApi = {
        getExportGroup: () => entitiesGroupRef.current,
        captureScreenshot: () => {
          if (!rendererRef.current || !sceneRef.current || !activeCamRef.current) return null;
          rendererRef.current.render(sceneRef.current, activeCamRef.current);
          return rendererRef.current.domElement.toDataURL("image/png");
        },
        getCameraState: () => {
          const cam = activeCamRef.current || persp;
          const tgt = controlsRef.current?.target || new THREE.Vector3();
          return {
            pos: [cam.position.x, cam.position.y, cam.position.z],
            target: [tgt.x, tgt.y, tgt.z],
          };
        },
        setCameraState: (pos, target) => {
          const cam = activeCamRef.current || persp;
          cam.position.set(...pos);
          if (controlsRef.current) {
            controlsRef.current.target.set(...target);
            controlsRef.current.update();
          }
        },
        renderPresetViewPng: (view) => {
          if (!rendererRef.current || !sceneRef.current || !perspCamRef.current) return null;
          const prevCam = activeCamRef.current || perspCamRef.current;
          const prevPos = prevCam.position.clone();
          const prevTgt = controlsRef.current?.target.clone() || new THREE.Vector3();

          const cam = perspCamRef.current;
          if (view === "top") cam.position.set(0, 18, 0.01);
          else if (view === "front") cam.position.set(0, 2.2, 16);
          else if (view === "right") cam.position.set(16, 2.2, 0);
          else if (view === "left") cam.position.set(-16, 2.2, 0);
          else if (view === "back") cam.position.set(0, 2.2, -16);
          else cam.position.set(10, 7.5, 11);

          controlsRef.current?.target.set(0, 1.2, 0);
          controlsRef.current?.update();
          rendererRef.current.render(sceneRef.current, cam);
          const url = rendererRef.current.domElement.toDataURL("image/png");

          prevCam.position.copy(prevPos);
          controlsRef.current?.target.copy(prevTgt);
          controlsRef.current?.update();
          rendererRef.current.render(sceneRef.current, prevCam);
          return url;
        },
      };
      onApiReady(api);
    }

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  // Switch between Perspective and Parallel Projection + 2D Floor Plan Mode lock
  useEffect(() => {
    const renderer = rendererRef.current;
    const persp = perspCamRef.current;
    const ortho = orthoCamRef.current;
    const controls = controlsRef.current;
    if (!renderer || !persp || !ortho || !controls) return;

    const prev = activeCamRef.current || persp;
    const next = store.parallelProjection ? ortho : persp;
    next.position.copy(prev.position);
    next.quaternion.copy(prev.quaternion);
    activeCamRef.current = next;
    controls.object = next;
    controls.enableRotate = store.viewMode !== "2d";
    controls.update();
  }, [store.parallelProjection, store.viewMode]);

  // Blueprint Underlay Plane (Trace over uploaded PNG/JPG floor plan)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (blueprintMeshRef.current) {
      scene.remove(blueprintMeshRef.current);
      blueprintMeshRef.current.geometry.dispose();
      blueprintMeshRef.current = null;
    }
    const bp = store.blueprintUnderlay;
    if (!bp || !bp.visible) return;
    const loader = new THREE.TextureLoader();
    loader.load(bp.url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(bp.width, bp.depth),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: bp.opacity, depthWrite: false })
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.002;
      scene.add(mesh);
      blueprintMeshRef.current = mesh;
    });
  }, [store.blueprintUnderlay]);

  // Compute 2D Floor Plan auto-dimension & room area labels when in 2D mode
  useEffect(() => {
    if (store.viewMode !== "2d") {
      setPlanLabels([]);
      return;
    }
    const updateLabels = () => {
      const container = mountRef.current;
      const cam = activeCamRef.current;
      if (!container || !cam) return;
      const rect = container.getBoundingClientRect();
      const labels: { id: string; x: number; y: number; text: string; kind: "wall" | "area" | "door" }[] = [];
      for (const e of store.entities) {
        if (!e.visible) continue;
        const p = new THREE.Vector3(...e.position).project(cam);
        if (p.z > 1) continue;
        const x = ((p.x + 1) / 2) * rect.width;
        const y = ((-p.y + 1) / 2) * rect.height;
        if (e.wallSubtype === "wall") {
          labels.push({ id: e.id, x, y, text: formatLength(e.width * e.scale[0], store.units), kind: "wall" });
        } else if (e.wallSubtype === "door") {
          labels.push({ id: e.id, x, y, text: "Door", kind: "door" });
        } else if (e.kind === "face" || (e.width >= 1.5 && e.depth >= 1.5 && e.height <= 0.4)) {
          const areaM2 = e.width * e.scale[0] * (e.depth * e.scale[2]);
          const areaText =
            store.units === "arch" ? `${(areaM2 * 10.7639).toFixed(0)} ft²` : `${areaM2.toFixed(1)} m²`;
          labels.push({ id: e.id, x, y, text: areaText, kind: "area" });
        }
      }
      setPlanLabels(labels);
    };
    updateLabels();
    const id = window.setInterval(updateLabels, 250);
    return () => window.clearInterval(id);
  }, [store.viewMode, store.entities, store.units]);

  // Configure OrbitControls mouse buttons & cursor per active tool
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (store.activeTool === "orbit") {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.ROTATE,
        RIGHT: THREE.MOUSE.PAN,
      };
    } else if (store.activeTool === "pan") {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.ROTATE,
        RIGHT: THREE.MOUSE.PAN,
      };
    } else if (store.activeTool === "zoom") {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.DOLLY,
        MIDDLE: THREE.MOUSE.ROTATE,
        RIGHT: THREE.MOUSE.PAN,
      };
    } else {
      controls.mouseButtons = {
        LEFT: null as unknown as THREE.MOUSE,
        MIDDLE: THREE.MOUSE.ROTATE,
        RIGHT: THREE.MOUSE.PAN,
      };
    }
  }, [store.activeTool]);

  // Update Helpers visibility, Sun Shadows, Section Clipping & Sky Color
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const sun = sunLightRef.current;
    const ambient = ambientLightRef.current;
    if (!scene || !renderer || !sun || !ambient) return;

    if (gridHelperRef.current) gridHelperRef.current.visible = store.showGrid;
    if (axesGroupRef.current) axesGroupRef.current.visible = store.showAxes;
    if (scaleFigureRef.current) scaleFigureRef.current.visible = store.showScaleFigure;

    // Geolocation Sun angle calculation
    const dayFraction = Math.max(0, Math.min(1, (store.sunHour - 6) / 14));
    const azimuth = -Math.PI * 0.8 + dayFraction * Math.PI * 1.6;
    const seasonTilt = Math.cos(((store.sunMonth - 6) / 12) * Math.PI * 2) * 0.35 + 0.65;
    const elevation = Math.sin(dayFraction * Math.PI) * 1.15 * seasonTilt + 0.14;
    const dist = 26;
    sun.position.set(
      Math.cos(azimuth) * Math.cos(elevation) * dist,
      Math.sin(elevation) * dist,
      Math.sin(azimuth) * Math.cos(elevation) * dist
    );
    sun.castShadow = store.shadowsEnabled;
    sun.intensity = 1.45 - store.shadowDarkness * 0.35;
    ambient.intensity = 0.85 - store.shadowDarkness * 0.45;

    // Sky / Blueprint / Studio background based on theme, style & hour
    if (store.viewStyle === "hidden-line") {
      scene.background = new THREE.Color("#ffffff");
    } else if (store.viewportTheme === "blueprint") {
      scene.background = new THREE.Color("#0b1120");
      sun.color.set("#f8fafc");
    } else if (store.viewportTheme === "studio") {
      scene.background = new THREE.Color("#f8fafc");
      sun.color.set("#ffffff");
    } else if (store.sunHour < 7.5 || store.sunHour > 18.2) {
      scene.background = new THREE.Color("#dbeafe");
      sun.color.set("#fed7aa");
    } else {
      scene.background = new THREE.Color("#e8eef5");
      sun.color.set("#fffbeb");
    }

    // Section Plane Clipping
    renderer.localClippingEnabled = store.showSectionPlane;
    clippingPlaneRef.current.constant = store.sectionHeight;
    if (sectionPlaneHelperRef.current) {
      sectionPlaneHelperRef.current.visible = store.showSectionPlane;
      sectionPlaneHelperRef.current.position.y = store.sectionHeight;
    }
  }, [
    store.showGrid,
    store.showAxes,
    store.showScaleFigure,
    store.shadowsEnabled,
    store.sunHour,
    store.sunMonth,
    store.shadowDarkness,
    store.viewStyle,
    store.viewportTheme,
    store.showSectionPlane,
    store.sectionHeight,
  ]);

  // Standard Views & Zoom Extents triggers
  useEffect(() => {
    if (!store.pendingStandardView) return;
    const cam = activeCamRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const v = store.pendingStandardView.view;
    if (v === "top") cam.position.set(0, 18, 0.01);
    else if (v === "front") cam.position.set(0, 2.2, 16);
    else if (v === "back") cam.position.set(0, 2.2, -16);
    else if (v === "right") cam.position.set(16, 2.2, 0);
    else if (v === "left") cam.position.set(-16, 2.2, 0);
    else cam.position.set(10, 7.5, 11);
    controls.target.set(0, 1.0, 0);
    controls.update();
  }, [store.pendingStandardView]);

  useEffect(() => {
    if (store.zoomExtentsSeq === 0) return;
    const entGrp = entitiesGroupRef.current;
    const cam = activeCamRef.current;
    const controls = controlsRef.current;
    if (!entGrp || !cam || !controls) return;
    const box = new THREE.Box3().setFromObject(entGrp);
    if (box.isEmpty()) {
      cam.position.set(10, 7.5, 11);
      controls.target.set(0, 1, 0);
      controls.update();
      return;
    }
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const radius = Math.max(size.length() * 0.85, 6);
    cam.position.set(center.x + radius, center.y + radius * 0.65, center.z + radius);
    controls.target.copy(center);
    controls.update();
  }, [store.zoomExtentsSeq]);

  // Screenshot request handler
  useEffect(() => {
    if (store.pendingSnapshotSeq === 0 || !rendererRef.current || !sceneRef.current || !activeCamRef.current) return;
    rendererRef.current.render(sceneRef.current, activeCamRef.current);
    store.setLatestScreenshotUrl(rendererRef.current.domElement.toDataURL("image/png"));
  }, [store.pendingSnapshotSeq]);

  // Sync Scene Entities -> Three.js Meshes + Edges + Scale Grips
  useEffect(() => {
    const grp = entitiesGroupRef.current;
    const gizGrp = gizmosGroupRef.current;
    if (!grp || !gizGrp) return;

    grp.clear();
    gizGrp.clear();

    const visibleTags = new Set(store.tags.filter((t) => t.visible).map((t) => t.id));
    const selectedSet = new Set(store.selectedIds);

    for (const entity of store.entities) {
      if (!entity.visible || !visibleTags.has(entity.tagId)) continue;
      const isSelected = selectedSet.has(entity.id);
      const isHovered = store.hoveredEntityId === entity.id;

      // Dashed Guides & Dimensions
      if (entity.kind === "guide" || entity.kind === "edge" || entity.kind === "dimension") {
        const pts = (entity.points || []).map((p) => new THREE.Vector3(...p));
        if (pts.length >= 2) {
          const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
          const lineMat =
            entity.kind === "guide"
              ? new THREE.LineDashedMaterial({ color: isSelected ? "#0063A3" : "#475569", dashSize: 0.22, gapSize: 0.14 })
              : new THREE.LineBasicMaterial({ color: isSelected ? "#0063A3" : entity.kind === "dimension" ? "#7c3aed" : "#0f172a" });
          const lineObj = new THREE.Line(lineGeom, lineMat);
          if (entity.kind === "guide") lineObj.computeLineDistances();
          lineObj.userData = { entityId: entity.id };
          grp.add(lineObj);

          if (entity.kind === "dimension" && entity.dimensionLabel) {
            const mid = pts[0].clone().add(pts[pts.length - 1]).multiplyScalar(0.5);
            const canvas = document.createElement("canvas");
            canvas.width = 256;
            canvas.height = 64;
            const ctx = canvas.getContext("2d")!;
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 8, 256, 48);
            ctx.strokeStyle = "#7c3aed";
            ctx.lineWidth = 4;
            ctx.strokeRect(2, 10, 252, 44);
            ctx.fillStyle = "#4c1d95";
            ctx.font = "bold 28px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(entity.dimensionLabel, 128, 33);
            const tex = new THREE.CanvasTexture(canvas);
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
            sprite.position.set(mid.x, mid.y + 0.32, mid.z);
            sprite.scale.set(1.5, 0.38, 1);
            sprite.userData = { entityId: entity.id };
            grp.add(sprite);
          }
        }
        continue;
      }

      // Compound Warehouse Component
      if (entity.primitive === "warehouse" && entity.parts && entity.parts.length > 0) {
        const compGroup = new THREE.Group();
        compGroup.position.set(...entity.position);
        compGroup.rotation.set(...entity.rotation);
        compGroup.scale.set(...entity.scale);
        compGroup.userData = { entityId: entity.id };

        for (const part of entity.parts) {
          const geom =
            part.shape === "cylinder"
              ? new THREE.CylinderGeometry(part.size[0], part.size[0], part.size[1], part.size[2] || 16)
              : part.shape === "cone"
                ? new THREE.ConeGeometry(part.size[0], part.size[1], part.size[2] || 12)
                : new THREE.BoxGeometry(part.size[0], part.size[1], part.size[2]);

          const matDef = store.materials.find((m) => m.id === (part.materialId || entity.materialId));
          const mat = createEntityMaterial({
            color: part.color || entity.color,
            opacity: part.opacity ?? entity.opacity,
            matDef,
            viewStyle: store.viewStyle,
            isSelected,
            isHovered,
          });
          if (store.showSectionPlane) {
            mat.clippingPlanes = [clippingPlaneRef.current];
            mat.side = THREE.DoubleSide;
          }

          const mesh = new THREE.Mesh(geom, mat);
          mesh.position.set(...part.pos);
          if (part.rot) mesh.rotation.set(...part.rot);
          mesh.castShadow = entity.castShadow && (part.opacity ?? 1) > 0.85;
          mesh.receiveShadow = entity.receiveShadow;
          mesh.userData = { entityId: entity.id };
          compGroup.add(mesh);

          if (!entity.hideEdges && store.viewStyle !== "wireframe") {
            const edgesGeom = new THREE.EdgesGeometry(geom);
            const edgesLine = new THREE.LineSegments(
              edgesGeom,
              new THREE.LineBasicMaterial({ color: isSelected ? "#0063A3" : "#1e293b", linewidth: store.edgeThickness })
            );
            mesh.add(edgesLine);
          }
        }
        grp.add(compGroup);
        continue;
      }

      // Standard Single Mesh Entity
      const geom = buildSingleMeshGeometry(entity);
      const matDef = store.materials.find((m) => m.id === entity.materialId);
      const mat =
        entity.kind === "text3d"
          ? new THREE.MeshStandardMaterial({
              map: createText3DSpriteTexture(entity.textString || entity.name, entity.color),
              roughness: 0.45,
            })
          : createEntityMaterial({
              color: entity.color,
              opacity: entity.opacity,
              matDef,
              viewStyle: store.viewStyle,
              isSelected,
              isHovered,
            });

      if (store.showSectionPlane) {
        mat.clippingPlanes = [clippingPlaneRef.current];
        mat.side = THREE.DoubleSide;
      }

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.set(...entity.position);
      mesh.rotation.set(...entity.rotation);
      mesh.scale.set(...entity.scale);
      mesh.castShadow = entity.castShadow && entity.opacity > 0.8;
      mesh.receiveShadow = entity.receiveShadow;
      mesh.userData = { entityId: entity.id };
      grp.add(mesh);

      if (!entity.hideEdges && store.viewStyle !== "wireframe") {
        const edgesGeom = new THREE.EdgesGeometry(geom);
        const edgeMat = new THREE.LineBasicMaterial({
          color: isSelected ? "#0063A3" : isHovered ? "#0284c7" : "#0f172a",
        });
        const edges = new THREE.LineSegments(edgesGeom, edgeMat);
        mesh.add(edges);
      }

      // Draw 27 SketchUp Green Bounding-Box Control Grips when Scale tool is active
      if (isSelected && store.activeTool === "scale") {
        const hw = (entity.width * entity.scale[0]) / 2;
        const hh = (entity.height * entity.scale[1]) / 2;
        const hd = (entity.depth * entity.scale[2]) / 2;
        const cx = entity.position[0];
        const cy = entity.position[1];
        const cz = entity.position[2];

        const boxOutline = new THREE.Box3(
          new THREE.Vector3(cx - hw, cy - hh, cz - hd),
          new THREE.Vector3(cx + hw, cy + hh, cz + hd)
        );
        gizGrp.add(new THREE.Box3Helper(boxOutline, 0x16a34a));

        const gripGeom = new THREE.BoxGeometry(0.16, 0.16, 0.16);
        const gripMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        for (const sx of [-1, 0, 1]) {
          for (const sy of [-1, 0, 1]) {
            for (const sz of [-1, 0, 1]) {
              if (sx === 0 && sy === 0 && sz === 0) continue; // outer 26 grips + center cage
              const grip = new THREE.Mesh(gripGeom, gripMat);
              grip.position.set(cx + sx * hw, cy + sy * hh, cz + sz * hd);
              grip.userData = { scaleGrip: [sx, sy, sz], entityId: entity.id };
              gizGrp.add(grip);
            }
          }
        }
      }

      // Draw 3D Protractor Ring when Rotate tool is active
      if (isSelected && store.activeTool === "rotate") {
        const rad = Math.max(1.2, Math.max(entity.width, entity.depth) * 0.75);
        const ringGeom = new THREE.RingGeometry(rad * 0.9, rad, 48);
        ringGeom.rotateX(-Math.PI / 2);
        const ringMat = new THREE.MeshBasicMaterial({
          color: "#2563eb",
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(ringGeom, ringMat);
        ring.position.set(entity.position[0], entity.position[1] + 0.02, entity.position[2]);
        gizGrp.add(ring);

        const tickPts: THREE.Vector3[] = [];
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const inner = i % 2 === 0 ? rad * 0.84 : rad * 0.92;
          tickPts.push(
            new THREE.Vector3(entity.position[0] + Math.cos(a) * inner, entity.position[1] + 0.03, entity.position[2] + Math.sin(a) * inner),
            new THREE.Vector3(entity.position[0] + Math.cos(a) * rad, entity.position[1] + 0.03, entity.position[2] + Math.sin(a) * rad)
          );
        }
        gizGrp.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tickPts), new THREE.LineBasicMaterial({ color: "#1d4ed8" })));
      }
    }
  }, [
    store.entities,
    store.selectedIds,
    store.hoveredEntityId,
    store.tags,
    store.materials,
    store.viewStyle,
    store.edgeThickness,
    store.activeTool,
    store.showSectionPlane,
  ]);

  // Keyboard shortcuts: Space, E, B, L, R, C, P, F, M, Q, S, T, O, H, Z, Ctrl+Z, Ctrl+Y, Arrows (Axis Lock), Enter/Esc
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const st = useCadStore.getState();
      if (st.mode !== "modeler") return;

      const k = e.key.toLowerCase();
      walkKeysRef.current.add(k);

      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && k === "z") {
        e.preventDefault();
        st.undo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && (k === "y" || (e.shiftKey && k === "z"))) {
        e.preventDefault();
        st.redo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === "d") {
        e.preventDefault();
        st.duplicateSelected();
        return;
      }

      // Direct SketchUp-style VCB keyboard entry (numbers, '.', ',', '-', '*', '/', 'x', Enter, Backspace)
      if (/^[0-9.,\-*/]$/.test(e.key) && st.activeTool !== "walk") {
        vcbTypingRef.current += e.key;
        st.setInferenceInfo(st.activeInferenceLabel, vcbTypingRef.current);
        return;
      }
      if (e.key === "Backspace" && vcbTypingRef.current.length > 0) {
        e.preventDefault();
        vcbTypingRef.current = vcbTypingRef.current.slice(0, -1);
        st.setInferenceInfo(st.activeInferenceLabel, vcbTypingRef.current);
        return;
      }
      if (e.key === "Enter" && vcbTypingRef.current.length > 0) {
        e.preventDefault();
        st.applyVcbInput(vcbTypingRef.current);
        vcbTypingRef.current = "";
        return;
      }

      if (e.key === "ArrowRight") {
        st.setAxisLock(st.axisLock === "x" ? "none" : "x");
      } else if (e.key === "ArrowLeft") {
        st.setAxisLock(st.axisLock === "y" ? "none" : "y");
      } else if (e.key === "ArrowUp") {
        st.setAxisLock(st.axisLock === "z" ? "none" : "z");
      } else if (e.key === "Escape") {
        clickAnchorRef.current = null;
        lineChainRef.current = [];
        freehandPtsRef.current = [];
        vcbTypingRef.current = "";
        setContextMenu(null);
        previewGroupRef.current?.clear();
        st.setAxisLock("none");
        st.setTool("select");
      } else if (e.key === "Delete" || e.key === "Backspace") {
        if (st.selectedIds.length > 0) st.deleteEntities(st.selectedIds);
      } else if (e.shiftKey && k === "z") {
        e.preventDefault();
        st.triggerZoomExtents();
      } else if (k === "g") {
        e.preventDefault();
        st.makeGroup();
      } else if (e.code === "Space") {
        e.preventDefault();
        st.setTool("select");
      } else if (k === "e") st.setTool("eraser");
      else if (k === "b") st.setTool("paint");
      else if (k === "l") st.setTool("line");
      else if (k === "r") st.setTool("rect");
      else if (k === "c") st.setTool("circle");
      else if (k === "p") st.setTool("pushpull");
      else if (k === "f") st.setTool("offset");
      else if (k === "m") st.setTool("move");
      else if (k === "q") st.setTool("rotate");
      else if (k === "s") st.setTool("scale");
      else if (k === "t") st.setTool("tape");
      else if (k === "w") st.setTool("wall");
      else if (k === "o") st.setTool("orbit");
      else if (k === "h") st.setTool("pan");
      else if (k === "z") st.setTool("zoom");
    };

    const onKeyUp = (e: KeyboardEvent) => {
      walkKeysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  // Raycast helper returning snapped 3D point + entityId
  function computeRaySnap(clientX: number, clientY: number): InferenceSnapResult | null {
    const container = mountRef.current;
    const cam = activeCamRef.current;
    const entGrp = entitiesGroupRef.current;
    if (!container || !cam || !entGrp) return null;

    const rect = container.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    const raycaster = raycasterRef.current;
    raycaster.setFromCamera(ndc, cam);

    const hits = raycaster.intersectObjects(entGrp.children, true);
    let rawPoint = new THREE.Vector3();
    let normal = new THREE.Vector3(0, 1, 0);
    let hitEntityId: string | undefined;

    if (hits.length > 0) {
      rawPoint.copy(hits[0].point);
      if (hits[0].face) {
        normal.copy(hits[0].face.normal).transformDirection(hits[0].object.matrixWorld).normalize();
      }
      let obj: THREE.Object3D | null = hits[0].object;
      while (obj && !obj.userData?.entityId) obj = obj.parent;
      hitEntityId = obj?.userData?.entityId;
    } else {
      const groundHit = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(groundPlaneRef.current, groundHit)) return null;
      rawPoint.copy(groundHit);
    }

    const st = useCadStore.getState();
    return resolveInferenceSnap({
      rawPoint,
      normal,
      hitEntityId,
      entities: st.entities,
      anchor: clickAnchorRef.current,
      axisLock: st.axisLock,
    });
  }

  function renderPreviewShape(snap: InferenceSnapResult) {
    const prev = previewGroupRef.current;
    const cam = activeCamRef.current;
    const container = mountRef.current;
    if (!prev || !cam || !container) return;
    prev.clear();

    // Screen-space inference snap indicator
    const proj = snap.point.clone().project(cam);
    const rect = container.getBoundingClientRect();
    setSnapCue({
      x: ((proj.x + 1) / 2) * rect.width,
      y: ((-proj.y + 1) / 2) * rect.height,
      color: snap.color,
      label: snap.label,
    });

    const st = useCadStore.getState();
    const anchor = clickAnchorRef.current;

    // Live Face Highlight Overlay for Push/Pull, Offset, Paint, FollowMe, and Surface Drawing
    const fh = faceHighlightRef.current;
    if (fh) {
      const faceTools = new Set(["pushpull", "offset", "paint", "followme", "rect", "rotated-rect", "circle", "polygon"]);
      const hitEnt = snap.hitEntityId ? st.entities.find((item) => item.id === snap.hitEntityId) : null;
      if (hitEnt && faceTools.has(st.activeTool) && hitEnt.primitive !== "edge") {
        const info = detectHitFace(snap.normal, hitEnt);
        fh.visible = true;
        fh.position.copy(info.faceCenter);
        fh.rotation.copy(info.faceEuler);
        fh.scale.set(info.faceSize[0], info.faceSize[1], 1);
      } else {
        fh.visible = false;
      }
    }

    if (st.activeTool === "line" && lineChainRef.current.length > 0) {
      const pts = [...lineChainRef.current.map((p) => new THREE.Vector3(...p)), snap.point];
      const lineGeom = new THREE.BufferGeometry().setFromPoints(pts);
      const axisColor =
        snap.axisConstrained === "x"
          ? "#dc2626"
          : snap.axisConstrained === "y"
            ? "#16a34a"
            : snap.axisConstrained === "z"
              ? "#2563eb"
              : "#0f172a";
      prev.add(new THREE.Line(lineGeom, new THREE.LineBasicMaterial({ color: axisColor })));
      const last = new THREE.Vector3(...lineChainRef.current[lineChainRef.current.length - 1]);
      st.setInferenceInfo(snap.label, formatLength(last.distanceTo(snap.point), st.units), "Length");
      return;
    }

    if ((st.activeTool === "rect" || st.activeTool === "rotated-rect") && anchor) {
      const rectInfo = computePlaneAlignedRect(anchor, snap.point, anchorNormalRef.current);
      const boxPreview = new THREE.Mesh(
        new THREE.BoxGeometry(rectInfo.width, rectInfo.height, rectInfo.depth),
        new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.35 })
      );
      boxPreview.position.set(...rectInfo.position);
      prev.add(boxPreview);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(boxPreview.geometry),
        new THREE.LineBasicMaterial({ color: "#0284c7" })
      );
      edges.position.copy(boxPreview.position);
      prev.add(edges);
      st.setInferenceInfo(
        `${snap.label} (${rectInfo.plane.toUpperCase()} Plane)`,
        `${formatLength(rectInfo.dimA, st.units)}, ${formatLength(rectInfo.dimB, st.units)}`,
        "Dimensions"
      );
      return;
    }

    if ((st.activeTool === "circle" || st.activeTool === "polygon") && anchor) {
      const rad = Math.max(0.1, anchor.distanceTo(snap.point));
      const sides = st.activeTool === "circle" ? 32 : st.polygonSides;
      const aligned = computePlaneAlignedCircle(anchor, rad, anchorNormalRef.current);
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(rad, rad, 0.03, sides),
        new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.35 })
      );
      disc.position.set(...aligned.position);
      disc.rotation.set(...aligned.rotation);
      prev.add(disc);
      st.setInferenceInfo(snap.label, formatLength(rad, st.units), "Radius");
      return;
    }

    if (st.activeTool === "wall" && anchor) {
      const snapped = snapWallEndpoint(anchor, snap.point);
      const len = Math.max(0.1, anchor.distanceTo(snapped));
      const previewWall = buildWallEntity({
        a: anchor,
        b: snapped,
        thickness: st.wallThickness,
        height: st.viewMode === "2d" ? 0.25 : st.wallHeight,
        elevationY: st.activeFloor * 3.0,
        floorLevel: st.activeFloor,
        materialId: "mat-navy",
        color: "#0ea5e9",
      });
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(previewWall.width, previewWall.height, previewWall.depth),
        new THREE.MeshBasicMaterial({ color: "#38bdf8", transparent: true, opacity: 0.45 })
      );
      mesh.position.set(...previewWall.position);
      mesh.rotation.set(...previewWall.rotation);
      prev.add(mesh);
      st.setInferenceInfo("Wall (45°/90° Snap)", formatLength(len, st.units), "Wall Length");
      return;
    }

    if ((st.activeTool === "tape" || st.activeTool === "dimension" || st.activeTool === "arc") && anchor) {
      const pts = [anchor, snap.point];
      prev.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#7c3aed" })));
      st.setInferenceInfo(snap.label, formatLength(anchor.distanceTo(snap.point), st.units), "Distance");
      return;
    }

    st.setInferenceInfo(snap.label);
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const st = useCadStore.getState();
    setContextMenu(null);
    if (e.button === 2) {
      rightClickStartRef.current = { x: e.clientX, y: e.clientY };
      return;
    }
    if (e.button !== 0) return; // Middle reserved for OrbitControls
    if (st.activeTool === "orbit" || st.activeTool === "pan" || st.activeTool === "zoom" || st.activeTool === "walk") return;

    const snap = computeRaySnap(e.clientX, e.clientY);
    const rect = mountRef.current?.getBoundingClientRect();

    // Click-to-place item selected from Catalog
    if (st.pendingPlaceAssetId && snap) {
      const asset = WAREHOUSE_ASSETS.find((a) => a.id === st.pendingPlaceAssetId);
      if (asset) {
        const placed = instantiateWarehouseAsset(asset, [snap.point.x, snap.point.y, snap.point.z]);
        placed.floorLevel = st.activeFloor;
        st.addEntity(placed, true);
        st.setPendingPlaceAssetId(null);
        st.setStatusMessage(`Placed "${asset.name}" — Use Move (M) or Rotate (Q) to adjust`);
        return;
      }
    }

    if (st.activeTool === "select") {
      if (snap?.hitEntityId) {
        const now = Date.now();
        const prev = clickCountRef.current;
        const count = prev.entityId === snap.hitEntityId && now - prev.ts < 420 ? prev.count + 1 : 1;
        clickCountRef.current = { entityId: snap.hitEntityId, count, ts: now };

        if (count >= 3) {
          st.selectAllConnected(snap.hitEntityId);
        } else if (count === 2) {
          st.selectAllConnected(snap.hitEntityId);
        } else if (e.shiftKey) {
          st.toggleSelect(snap.hitEntityId);
        } else {
          st.selectOnly(snap.hitEntityId);
        }
      } else if (rect) {
        if (!e.shiftKey) st.selectOnly(null);
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        marqueeRef.current = { startX: sx, startY: sy, curX: sx, curY: sy };
      }
      return;
    }

    if (st.activeTool === "eraser") {
      if (snap?.hitEntityId) {
        if (e.shiftKey) {
          const target = st.entities.find((item) => item.id === snap.hitEntityId);
          if (target) st.updateEntity(target.id, { hideEdges: !target.hideEdges }, true);
        } else {
          st.deleteEntities([snap.hitEntityId]);
        }
      }
      return;
    }

    if (st.activeTool === "paint") {
      if (snap?.hitEntityId) {
        const mat = st.materials.find((m) => m.id === st.activeMaterialId);
        st.updateEntity(
          snap.hitEntityId,
          {
            materialId: st.activeMaterialId,
            color: st.customColor || mat?.color || "#0063A3",
            opacity: st.customOpacity,
          },
          true
        );
        st.setStatusMessage(`Painted with ${mat?.name || "Custom Material"}`);
      }
      return;
    }

    if (st.activeTool === "pushpull") {
      if (snap?.hitEntityId) {
        const target = st.entities.find((item) => item.id === snap.hitEntityId);
        if (target && !target.locked) {
          const faceInfo = detectHitFace(snap.normal, target);
          const now = Date.now();
          const prev = clickCountRef.current;
          const isDoubleClick = prev.entityId === target.id && now - prev.ts < 350;
          clickCountRef.current = { entityId: target.id, count: isDoubleClick ? 2 : 1, ts: now };

          st.pushUndo();
          st.selectOnly(target.id);

          // Double-click repeats exact last Push/Pull distance (classic SketchUp workflow!)
          if (isDoubleClick && Math.abs(st.lastPushPullDelta) > 0.01) {
            const res = computeDirectionalPushPull(
              {
                width: target.width,
                height: target.height,
                depth: target.depth,
                position: target.position,
                rotation: target.rotation,
                scale: target.scale,
              },
              faceInfo.axis,
              st.lastPushPullDelta
            );
            st.updateEntity(target.id, {
              kind: "solid",
              width: res.width,
              height: res.height,
              depth: res.depth,
              position: res.position,
            });
            st.setLastCommandMeta({ type: "pushpull", entityId: target.id, faceAxis: faceInfo.axis });
            st.setInferenceInfo(
              `Repeated Push/Pull (${faceInfo.axis.toUpperCase()})`,
              formatLength(res.appliedDelta, st.units),
              "Distance"
            );
            return;
          }

          const origDim =
            faceInfo.axis === "+x" || faceInfo.axis === "-x"
              ? target.width
              : faceInfo.axis === "+z" || faceInfo.axis === "-z"
                ? target.depth
                : target.height;

          pushPullDragRef.current = {
            entityId: target.id,
            startX: e.clientX,
            startY: e.clientY,
            axis: faceInfo.axis,
            worldNormal: faceInfo.worldNormal.clone(),
            origWidth: target.width,
            origHeight: target.height,
            origDepth: target.depth,
            origPos: [...target.position],
            origRot: [...target.rotation],
            origScale: [...target.scale],
          };
          st.setLastCommandMeta({
            type: "pushpull",
            entityId: target.id,
            faceAxis: faceInfo.axis,
            origDim,
          });
        }
      }
      return;
    }

    if (st.activeTool === "offset") {
      const targetId = snap?.hitEntityId || st.selectedIds[0];
      const target = st.entities.find((item) => item.id === targetId);
      if (target) {
        const inset = Math.min(st.wallThickness, Math.min(target.width, target.depth) * 0.25);
        const walls = buildHollowOffsetWalls(target, inset, 0.14);
        st.addEntities(walls, true);
        st.setLastCommandMeta({ type: "offset", entityId: target.id });
        st.setInferenceInfo(
          "Hollow Offset Walls created — Push/Pull (P) any wall up!",
          formatLength(inset, st.units),
          "Wall Thickness"
        );
      }
      return;
    }

    if (st.activeTool === "followme") {
      const targetId = snap?.hitEntityId || st.selectedIds[0];
      const target = st.entities.find((item) => item.id === targetId);
      if (target) {
        const parts = buildFollowMePerimeterParts(
          target,
          0.16,
          0.16,
          st.activeMaterialId,
          st.customColor || "#f8fafc"
        );
        st.addEntities(parts, true);
        st.setStatusMessage(`Follow-Me swept hollow perimeter cornice around ${target.name}`);
      }
      return;
    }

    if (st.activeTool === "move" && snap) {
      const targetId = snap.hitEntityId || st.selectedIds[0];
      const target = st.entities.find((item) => item.id === targetId);
      if (target) {
        st.pushUndo();
        let activeId = target.id;
        let origPos: [number, number, number] = [...target.position];
        // Ctrl / Alt Move creates live Duplicate Copy + enables *N / /N VCB Array!
        if (e.ctrlKey || e.metaKey || e.altKey) {
          const clone: CadEntity = {
            ...JSON.parse(JSON.stringify(target)),
            id: `ent-copy-${Date.now().toString(36)}`,
            name: `${target.name} Copy`,
          };
          st.addEntity(clone, false);
          activeId = clone.id;
          origPos = [...clone.position];
        } else {
          st.selectOnly(activeId);
        }
        moveDragRef.current = {
          entityId: activeId,
          startPoint: snap.point.clone(),
          origPos,
          copiedEntityId: e.ctrlKey || e.metaKey || e.altKey ? activeId : null,
        };
      }
      return;
    }

    if (st.activeTool === "rotate") {
      const targetId = snap?.hitEntityId || st.selectedIds[0];
      const target = st.entities.find((item) => item.id === targetId);
      if (target) {
        st.pushUndo();
        st.selectOnly(target.id);
        rotateDragRef.current = { entityId: target.id, startX: e.clientX, origRotY: target.rotation[1] };
      }
      return;
    }

    if (st.activeTool === "scale") {
      // Check if user clicked one of the 26 green scale grips first!
      const container = mountRef.current;
      const cam = activeCamRef.current;
      const gizGrp = gizmosGroupRef.current;
      if (container && cam && gizGrp && gizGrp.children.length > 0) {
        const r = container.getBoundingClientRect();
        const ndc = new THREE.Vector2(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1
        );
        raycasterRef.current.setFromCamera(ndc, cam);
        const gripHits = raycasterRef.current.intersectObjects(gizGrp.children, false);
        const gripHit = gripHits.find((h) => Array.isArray(h.object.userData?.scaleGrip));
        if (gripHit) {
          const targetId = gripHit.object.userData.entityId as string;
          const target = st.entities.find((item) => item.id === targetId);
          if (target && !target.locked) {
            st.pushUndo();
            scaleDragRef.current = {
              entityId: target.id,
              startX: e.clientX,
              startY: e.clientY,
              grip: gripHit.object.userData.scaleGrip as [number, number, number],
              origScale: [...target.scale],
            };
            return;
          }
        }
      }

      const targetId = snap?.hitEntityId || st.selectedIds[0];
      const target = st.entities.find((item) => item.id === targetId);
      if (target && !target.locked) {
        st.pushUndo();
        st.selectOnly(target.id);
        scaleDragRef.current = {
          entityId: target.id,
          startX: e.clientX,
          startY: e.clientY,
          grip: [1, 1, 1],
          origScale: [...target.scale],
        };
      }
      return;
    }

    if (st.activeTool === "text3d" && snap) {
      setText3dModal({
        open: true,
        point: [snap.point.x, snap.point.y + 0.5, snap.point.z],
        value: "STUDIO PAVILION",
      });
      return;
    }

    if ((st.activeTool === "door" || st.activeTool === "window") && snap?.hitEntityId) {
      const wall = st.entities.find((item) => item.id === snap.hitEntityId);
      if (wall && wall.primitive === "box") {
        const { cutter, insert } = buildOpeningInsertEntity({
          kind: st.activeTool,
          wall,
          hitPoint: snap.point,
          floorElevation: (wall.floorLevel ?? st.activeFloor) * 3.0,
        });
        st.cutWallOpening(wall.id, cutter, insert);
      } else {
        st.setStatusMessage("Click directly on a wall to punch and insert a Door/Window");
      }
      return;
    }

    if (!snap) return;

    if (st.activeTool === "wall") {
      if (!clickAnchorRef.current) {
        clickAnchorRef.current = snap.point.clone();
      } else {
        const a = clickAnchorRef.current;
        const b = snapWallEndpoint(a, snap.point);
        if (a.distanceTo(b) > 0.15) {
          const wallEnt = buildWallEntity({
            a,
            b,
            thickness: st.wallThickness,
            height: st.viewMode === "2d" ? 0.25 : st.wallHeight,
            elevationY: st.activeFloor * 3.0,
            floorLevel: st.activeFloor,
            materialId: "mat-white",
            color: "#f8fafc",
          });
          st.addEntity(wallEnt, true);
          clickAnchorRef.current = b.clone(); // Continuous wall chaining!
        }
      }
      return;
    }

    if (st.activeTool === "freehand") {
      isDrawingFreehandRef.current = true;
      freehandPtsRef.current = [[snap.point.x, snap.point.y + 0.02, snap.point.z]];
      return;
    }

    if (st.activeTool === "line") {
      const pt: [number, number, number] = [snap.point.x, snap.point.y + 0.01, snap.point.z];
      const chain = lineChainRef.current;
      // Auto-close polygon loop into solid planar face when clicking near start point
      if (chain.length >= 3) {
        const start = new THREE.Vector3(...chain[0]);
        if (start.distanceTo(snap.point) < 0.45) {
          const xs = chain.map((c) => c[0]);
          const zs = chain.map((c) => c[2]);
          const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
          const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
          const profile2d: [number, number][] = chain.map((c) => [c[0] - cx, c[2] - cz]);
          const poly: CadEntity = {
            id: `ent-poly-${Date.now().toString(36)}`,
            name: "Closed Loop Face",
            kind: "face",
            primitive: "extrusion",
            position: [cx, chain[0][1] + 0.03, cz],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            width: Math.max(0.2, Math.max(...xs) - Math.min(...xs)),
            depth: Math.max(0.2, Math.max(...zs) - Math.min(...zs)),
            height: 0.06,
            profile2d,
            materialId: "mat-white",
            color: "#f8fafc",
            opacity: 1,
            castShadow: true,
            receiveShadow: true,
            tagId: "tag-arch",
            visible: true,
          };
          st.addEntity(poly, true);
          lineChainRef.current = [];
          previewGroupRef.current?.clear();
          st.setStatusMessage("Closed coplanar loop into editable Face (ready for Push/Pull)");
          return;
        }
      }
      if (chain.length >= 1) {
        const prevPt = chain[chain.length - 1];
        // Check if this line crosses an existing box/slab face to split it cleanly!
        if (snap.hitEntityId) {
          const hitTarget = st.entities.find((item) => item.id === snap.hitEntityId);
          if (hitTarget && st.splitEntityByLine(hitTarget.id, prevPt, pt)) {
            lineChainRef.current = [];
            clickAnchorRef.current = null;
            previewGroupRef.current?.clear();
            return;
          }
        }
        const edgeEnt: CadEntity = {
          id: `ent-edge-${Date.now().toString(36)}`,
          name: "Edge Segment",
          kind: "edge",
          primitive: "edge",
          position: [0, 0, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          width: 0.1,
          depth: 0.1,
          height: 0.1,
          points: [chain[chain.length - 1], pt],
          materialId: "mat-slate",
          color: "#0f172a",
          opacity: 1,
          castShadow: false,
          receiveShadow: false,
          tagId: "tag-arch",
          visible: true,
        };
        st.addEntity(edgeEnt, true);
        st.setLastCommandMeta({ type: "line", entityId: edgeEnt.id });
      }
      lineChainRef.current = [...chain, pt];
      clickAnchorRef.current = snap.point.clone();
      return;
    }

    if (st.activeTool === "rect" || st.activeTool === "rotated-rect") {
      if (!clickAnchorRef.current) {
        clickAnchorRef.current = snap.point.clone();
        anchorNormalRef.current = snap.normal.clone();
      } else {
        const a = clickAnchorRef.current;
        const b = snap.point;
        const rectInfo = computePlaneAlignedRect(a, b, anchorNormalRef.current);
        const rectEnt: CadEntity = {
          id: `ent-rect-${Date.now().toString(36)}`,
          name: rectInfo.plane === "xz" ? "Planar Rectangle" : "Wall Face Rectangle",
          kind: "face",
          primitive: "box",
          position: rectInfo.position,
          rotation: [0, st.activeTool === "rotated-rect" ? 0.35 : 0, 0],
          scale: [1, 1, 1],
          width: rectInfo.width,
          depth: rectInfo.depth,
          height: rectInfo.height,
          materialId: "mat-white",
          color: "#f8fafc",
          opacity: 1,
          castShadow: true,
          receiveShadow: true,
          tagId: "tag-arch",
          visible: true,
        };
        st.addEntity(rectEnt, true);
        st.setLastCommandMeta({ type: "rect", entityId: rectEnt.id, plane: rectInfo.plane });
        st.setInferenceInfo(
          "Face created — Type exact size (e.g. 4,3) or press P for Push/Pull",
          `${formatLength(rectInfo.dimA, st.units)}, ${formatLength(rectInfo.dimB, st.units)}`,
          "Dimensions"
        );
        clickAnchorRef.current = null;
        previewGroupRef.current?.clear();
      }
      return;
    }

    if (st.activeTool === "circle" || st.activeTool === "polygon") {
      if (!clickAnchorRef.current) {
        clickAnchorRef.current = snap.point.clone();
        anchorNormalRef.current = snap.normal.clone();
      } else {
        const a = clickAnchorRef.current;
        const rad = Math.max(0.15, a.distanceTo(snap.point));
        const isCircle = st.activeTool === "circle";
        const aligned = computePlaneAlignedCircle(a, rad, anchorNormalRef.current);
        const ent: CadEntity = {
          id: `ent-cir-${Date.now().toString(36)}`,
          name: isCircle ? "Circle Face" : `${st.polygonSides}-Sided Polygon`,
          kind: "face",
          primitive: isCircle ? "cylinder" : "polygon",
          position: aligned.position,
          rotation: aligned.rotation,
          scale: [1, 1, 1],
          width: rad * 2,
          depth: rad * 2,
          height: 0.05,
          radius: rad,
          sides: isCircle ? 28 : st.polygonSides,
          materialId: "mat-white",
          color: "#f8fafc",
          opacity: 1,
          castShadow: true,
          receiveShadow: true,
          tagId: "tag-arch",
          visible: true,
        };
        st.addEntity(ent, true);
        st.setLastCommandMeta({ type: isCircle ? "circle" : "polygon", entityId: ent.id });
        clickAnchorRef.current = null;
        previewGroupRef.current?.clear();
      }
      return;
    }

    if (st.activeTool === "arc") {
      if (!clickAnchorRef.current) {
        clickAnchorRef.current = snap.point.clone();
      } else {
        const a = clickAnchorRef.current;
        const b = snap.point;
        const pts: [number, number, number][] = [];
        const steps = 16;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const arcLift = Math.sin(t * Math.PI) * Math.max(0.5, a.distanceTo(b) * 0.4);
          pts.push([THREE.MathUtils.lerp(a.x, b.x, t), THREE.MathUtils.lerp(a.y, b.y, t) + arcLift, THREE.MathUtils.lerp(a.z, b.z, t)]);
        }
        st.addEntity(
          {
            id: `ent-arc-${Date.now().toString(36)}`,
            name: "2-Point Arc",
            kind: "edge",
            primitive: "edge",
            position: [0, 0, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            width: 1,
            depth: 1,
            height: 1,
            points: pts,
            materialId: "mat-navy",
            color: "#0063A3",
            opacity: 1,
            castShadow: false,
            receiveShadow: false,
            tagId: "tag-arch",
            visible: true,
          },
          true
        );
        clickAnchorRef.current = null;
        previewGroupRef.current?.clear();
      }
      return;
    }

    if (st.activeTool === "tape" || st.activeTool === "dimension" || st.activeTool === "protractor") {
      if (!clickAnchorRef.current) {
        clickAnchorRef.current = snap.point.clone();
      } else {
        const a = clickAnchorRef.current;
        const b = snap.point;
        const dist = a.distanceTo(b);
        const isDim = st.activeTool === "dimension";
        const isProt = st.activeTool === "protractor";
        const label = isProt
          ? `${Math.round((Math.atan2(b.z - a.z, b.x - a.x) * 180) / Math.PI)}°`
          : formatLength(dist, st.units);
        st.addEntity(
          {
            id: `ent-meas-${Date.now().toString(36)}`,
            name: isDim ? `Dim ${label}` : isProt ? `Angle ${label}` : `Guide ${label}`,
            kind: isDim ? "dimension" : "guide",
            primitive: "edge",
            position: [0, 0, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            width: 0.1,
            depth: 0.1,
            height: 0.1,
            points: [
              [a.x, a.y + 0.03, a.z],
              [b.x, b.y + 0.03, b.z],
            ],
            dimensionLabel: isDim ? label : undefined,
            materialId: "mat-slate",
            color: isDim ? "#7c3aed" : "#475569",
            opacity: 1,
            castShadow: false,
            receiveShadow: false,
            tagId: "tag-dimensions",
            visible: true,
          },
          true
        );
        st.setInferenceInfo(`Measured ${label}`, label, isProt ? "Angle" : "Length");
        clickAnchorRef.current = null;
        previewGroupRef.current?.clear();
      }
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const st = useCadStore.getState();

    // Push/Pull live directional drag (camera-projected along face normal)
    if (pushPullDragRef.current) {
      const d = pushPullDragRef.current;
      const cam = activeCamRef.current;
      let deltaMeters = (d.startY - e.clientY) * 0.035;
      if (cam) {
        const originP = new THREE.Vector3(...d.origPos).project(cam);
        const tipP = new THREE.Vector3(...d.origPos).add(d.worldNormal).project(cam);
        const screenDir = new THREE.Vector2(tipP.x - originP.x, -(tipP.y - originP.y));
        if (screenDir.lengthSq() > 0.0001) {
          screenDir.normalize();
          const mouseDelta = new THREE.Vector2(e.clientX - d.startX, e.clientY - d.startY);
          deltaMeters = mouseDelta.dot(screenDir) * 0.035;
        }
      }

      const res = computeDirectionalPushPull(
        {
          width: d.origWidth,
          height: d.origHeight,
          depth: d.origDepth,
          position: d.origPos,
          rotation: d.origRot,
          scale: d.origScale,
        },
        d.axis,
        deltaMeters
      );

      st.updateEntity(d.entityId, {
        kind: "solid",
        width: res.width,
        height: res.height,
        depth: res.depth,
        position: res.position,
      });
      st.setLastPushPullDelta(res.appliedDelta);
      st.setLastCommandMeta({
        type: "pushpull",
        entityId: d.entityId,
        faceAxis: d.axis,
        origDim:
          d.axis === "+x" || d.axis === "-x"
            ? d.origWidth
            : d.axis === "+z" || d.axis === "-z"
              ? d.origDepth
              : d.origHeight,
      });
      st.setInferenceInfo(
        `Push/Pull (${d.axis.toUpperCase()}) — Release or type exact distance`,
        formatLength(res.appliedDelta, st.units),
        "Distance"
      );
      return;
    }

    // Move live drag
    if (moveDragRef.current) {
      const m = moveDragRef.current;
      const snap = computeRaySnap(e.clientX, e.clientY);
      if (snap) {
        const dx = st.axisLock === "y" || st.axisLock === "z" ? 0 : snap.point.x - m.startPoint.x;
        const dy = st.axisLock === "z" ? snap.point.y - m.startPoint.y : 0;
        const dz = st.axisLock === "x" || st.axisLock === "z" ? 0 : snap.point.z - m.startPoint.z;
        st.updateEntity(m.entityId, {
          position: [m.origPos[0] + dx, m.origPos[1] + dy, m.origPos[2] + dz],
        });
        const dist = Math.hypot(dx, dy, dz);
        st.setLastCommandMeta({
          type: "move",
          entityId: m.entityId,
          copyVector: m.copiedEntityId ? [dx, dy, dz] : undefined,
        });
        st.setInferenceInfo(
          m.copiedEntityId ? "Copy Move — Type *N or /N for Array" : "Moving object",
          formatLength(dist, st.units),
          "Distance"
        );
      }
      return;
    }

    // Rotate live drag (Shift snaps to 15° increments)
    if (rotateDragRef.current) {
      const r = rotateDragRef.current;
      const rawDeg = Math.round((e.clientX - r.startX) * 0.6);
      const deg = e.shiftKey ? Math.round(rawDeg / 15) * 15 : rawDeg;
      const rad = r.origRotY + (deg * Math.PI) / 180;
      const target = st.entities.find((item) => item.id === r.entityId);
      if (target) {
        st.updateEntity(r.entityId, { rotation: [target.rotation[0], rad, target.rotation[2]] });
        st.setLastCommandMeta({ type: "rotate", entityId: r.entityId });
        st.setInferenceInfo(e.shiftKey ? "Rotating (15° Snap)" : "Rotating around Z Axis (Hold Shift for 15° snap)", `${deg}°`, "Angle");
      }
      return;
    }

    // Scale live drag (axis-specific when dragging a face/edge grip, uniform on corner grip)
    if (scaleDragRef.current) {
      const sc = scaleDragRef.current;
      const [gx, gy, gz] = sc.grip;
      const deltaPx = (e.clientX - sc.startX) * 0.008 - (e.clientY - sc.startY) * 0.004;
      const factor = Math.max(0.15, Math.min(5, 1 + deltaPx));
      const sx = gx !== 0 ? sc.origScale[0] * factor : sc.origScale[0];
      const sy = gy !== 0 ? sc.origScale[1] * factor : sc.origScale[1];
      const sz = gz !== 0 ? sc.origScale[2] * factor : sc.origScale[2];
      st.updateEntity(sc.entityId, { scale: [sx, sy, sz] });
      st.setLastCommandMeta({ type: "scale", entityId: sc.entityId });
      const activeAxes = [gx !== 0 ? "X" : "", gy !== 0 ? "Y" : "", gz !== 0 ? "Z" : ""].filter(Boolean).join("+");
      st.setInferenceInfo(`Scaling (${activeAxes || "Uniform"})`, factor.toFixed(2), "Scale");
      return;
    }

    // Select Marquee Drag
    if (marqueeRef.current && mountRef.current) {
      const rect = mountRef.current.getBoundingClientRect();
      marqueeRef.current.curX = e.clientX - rect.left;
      marqueeRef.current.curY = e.clientY - rect.top;
      const left = Math.min(marqueeRef.current.startX, marqueeRef.current.curX);
      const top = Math.min(marqueeRef.current.startY, marqueeRef.current.curY);
      const width = Math.abs(marqueeRef.current.curX - marqueeRef.current.startX);
      const height = Math.abs(marqueeRef.current.curY - marqueeRef.current.startY);
      const crossing = marqueeRef.current.curX < marqueeRef.current.startX;
      setMarqueeBox({ left, top, width, height, crossing });
      return;
    }

    // Eraser drag sweep
    if (st.activeTool === "eraser" && e.buttons === 1) {
      const snap = computeRaySnap(e.clientX, e.clientY);
      if (snap?.hitEntityId) st.deleteEntities([snap.hitEntityId]);
      return;
    }

    // Freehand drag curve
    if (isDrawingFreehandRef.current) {
      const snap = computeRaySnap(e.clientX, e.clientY);
      if (snap) {
        freehandPtsRef.current.push([snap.point.x, snap.point.y + 0.02, snap.point.z]);
        const prev = previewGroupRef.current;
        if (prev) {
          prev.clear();
          const pts = freehandPtsRef.current.map((p) => new THREE.Vector3(...p));
          prev.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: "#0063A3" })));
        }
      }
      return;
    }

    // Default hover raycast + inference preview
    const snap = computeRaySnap(e.clientX, e.clientY);
    if (snap) {
      if (st.hoveredEntityId !== (snap.hitEntityId || null)) {
        st.setHoveredEntityId(snap.hitEntityId || null);
      }
      renderPreviewShape(snap);
    } else {
      setSnapCue(null);
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    const st = useCadStore.getState();

    // Show SketchUp-style right-click context menu on clean right-click (not orbit pan drag)
    if (e.button === 2 && rightClickStartRef.current && mountRef.current) {
      const dx = Math.abs(e.clientX - rightClickStartRef.current.x);
      const dy = Math.abs(e.clientY - rightClickStartRef.current.y);
      rightClickStartRef.current = null;
      if (dx < 5 && dy < 5) {
        const snap = computeRaySnap(e.clientX, e.clientY);
        const rect = mountRef.current.getBoundingClientRect();
        if (snap?.hitEntityId) st.selectOnly(snap.hitEntityId);
        setContextMenu({
          x: Math.min(rect.width - 190, Math.max(8, e.clientX - rect.left)),
          y: Math.min(rect.height - 260, Math.max(8, e.clientY - rect.top)),
          entityId: snap?.hitEntityId || null,
        });
      }
      return;
    }

    if (pushPullDragRef.current) {
      const d = pushPullDragRef.current;
      const pushed = st.entities.find((item) => item.id === d.entityId);
      // Auto-Cutout Push/Pull: if a Wall Face Rectangle was pushed inward, punch a real CSG hole!
      if (pushed && pushed.name === "Wall Face Rectangle" && st.lastPushPullDelta < -0.08) {
        const parentWall = st.entities.find(
          (w) =>
            w.id !== pushed.id &&
            w.primitive === "box" &&
            w.kind === "solid" &&
            Math.abs(w.position[0] - pushed.position[0]) < w.width / 2 + 0.5 &&
            Math.abs(w.position[2] - pushed.position[2]) < w.depth / 2 + 0.5
        );
        if (parentWall) {
          const cutter: CadEntity = {
            ...JSON.parse(JSON.stringify(pushed)),
            width: pushed.width + (d.axis === "+x" || d.axis === "-x" ? 0.5 : 0),
            depth: pushed.depth + (d.axis === "+z" || d.axis === "-z" ? 0.5 : 0),
          };
          if (st.cutWallOpening(parentWall.id, cutter)) {
            st.deleteEntities([pushed.id]);
          }
        }
      }
      pushPullDragRef.current = null;
      return;
    }
    if (moveDragRef.current) {
      moveDragRef.current = null;
      return;
    }
    if (rotateDragRef.current) {
      rotateDragRef.current = null;
      return;
    }
    if (scaleDragRef.current) {
      scaleDragRef.current = null;
      return;
    }
    if (isDrawingFreehandRef.current) {
      isDrawingFreehandRef.current = false;
      if (freehandPtsRef.current.length >= 2) {
        st.addEntity(
          {
            id: `ent-fh-${Date.now().toString(36)}`,
            name: "Freehand Curve",
            kind: "edge",
            primitive: "freehand",
            position: [0, 0, 0],
            rotation: [0, 0, 0],
            scale: [1, 1, 1],
            width: 1,
            depth: 1,
            height: 1,
            points: [...freehandPtsRef.current],
            materialId: "mat-slate",
            color: "#0f172a",
            opacity: 1,
            castShadow: false,
            receiveShadow: false,
            tagId: "tag-arch",
            visible: true,
          },
          true
        );
      }
      freehandPtsRef.current = [];
      previewGroupRef.current?.clear();
      return;
    }

    if (marqueeRef.current && mountRef.current && activeCamRef.current) {
      const m = marqueeRef.current;
      marqueeRef.current = null;
      setMarqueeBox(null);
      if (Math.abs(m.curX - m.startX) > 6 || Math.abs(m.curY - m.startY) > 6) {
        const rect = mountRef.current.getBoundingClientRect();
        const minX = Math.min(m.startX, m.curX);
        const maxX = Math.max(m.startX, m.curX);
        const minY = Math.min(m.startY, m.curY);
        const maxY = Math.max(m.startY, m.curY);
        const hits: string[] = [];
        for (const ent of st.entities) {
          const p = new THREE.Vector3(...ent.position).project(activeCamRef.current);
          const sx = ((p.x + 1) / 2) * rect.width;
          const sy = ((-p.y + 1) / 2) * rect.height;
          if (sx >= minX && sx <= maxX && sy >= minY && sy <= maxY) hits.push(ent.id);
        }
        st.setSelection(hits);
      }
    }
  }

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#e8eef5]">
      <div
        ref={mountRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full ${
          store.activeTool === "orbit"
            ? "cursor-grab"
            : store.activeTool === "pan"
              ? "cursor-move"
              : store.activeTool === "select"
                ? "cursor-default"
                : "cursor-crosshair"
        }`}
      />

      {/* Screen-space Inference Snap Dot / Tooltip */}
      {snapCue && (
        <div
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5"
          style={{ left: snapCue.x, top: snapCue.y }}
        >
          <span
            className="w-2.5 h-2.5 rounded-full border border-white shadow"
            style={{ backgroundColor: snapCue.color }}
          />
          {snapCue.label !== "Ground Grid (0.25m)" && (
            <span className="px-1.5 py-0.5 rounded bg-slate-900/85 text-white text-[10px] font-medium whitespace-nowrap shadow">
              {snapCue.label}
            </span>
          )}
        </div>
      )}

      {/* Window / Crossing Marquee Selection Overlay */}
      {marqueeBox && (
        <div
          className={`pointer-events-none absolute z-20 ${
            marqueeBox.crossing
              ? "border-2 border-dashed border-emerald-600 bg-emerald-500/10"
              : "border-2 border-solid border-[#0063A3] bg-[#0063A3]/10"
          }`}
          style={{
            left: marqueeBox.left,
            top: marqueeBox.top,
            width: marqueeBox.width,
            height: marqueeBox.height,
          }}
        />
      )}

      {/* 2D Floor Plan Architectural Rulers (Top & Left Edge) */}
      {store.viewMode === "2d" && (
        <>
          <div className="pointer-events-none absolute top-0 left-6 right-0 h-5 bg-slate-900/90 border-b border-slate-700 z-10 flex items-center justify-between px-4 font-mono text-[9px] text-slate-400">
            {[-6, -4, -2, 0, 2, 4, 6].map((m) => (
              <span key={m} className="flex flex-col items-center">
                <span>{m}m</span>
              </span>
            ))}
          </div>
          <div className="pointer-events-none absolute top-5 left-0 bottom-0 w-6 bg-slate-900/90 border-r border-slate-700 z-10 flex flex-col items-center justify-between py-4 font-mono text-[9px] text-slate-400">
            {[-4, -2, 0, 2, 4].map((m) => (
              <span key={m}>{m}m</span>
            ))}
          </div>
        </>
      )}

      {/* Blank Canvas Quick-Start Card */}
      {store.entities.length === 0 && !dismissedWelcome && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 w-[440px] max-w-[92%] rounded-2xl bg-[#0f172a]/95 backdrop-blur border border-slate-700 shadow-2xl p-4 text-slate-100">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-sky-400 uppercase tracking-wider">Clean Blank Canvas</div>
              <h3 className="text-sm font-bold text-white mt-0.5">How would you like to start drawing?</h3>
            </div>
            <button
              onClick={() => setDismissedWelcome(true)}
              className="text-slate-400 hover:text-white text-xs px-1.5 py-0.5 rounded hover:bg-slate-800"
            >
              ✕
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 text-[11px]">
            <button
              onClick={() => {
                store.setViewMode("2d");
                store.setTool("wall");
                setDismissedWelcome(true);
              }}
              className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 hover:bg-emerald-500/25 text-left"
            >
              <div className="font-bold text-emerald-300">2D Floor Plan</div>
              <div className="text-[10px] text-slate-300 mt-0.5">Draw walls with live ruler</div>
            </button>
            <button
              onClick={() => {
                store.setShowHelpModal(true);
                setDismissedWelcome(true);
              }}
              className="p-2.5 rounded-xl bg-sky-500/15 border border-sky-500/40 hover:bg-sky-500/25 text-left"
            >
              <div className="font-bold text-sky-300">House Guide</div>
              <div className="text-[10px] text-slate-300 mt-0.5">Step-by-step tutorial</div>
            </button>
            <button
              onClick={() => {
                store.setViewMode("3d");
                store.setTool("rect");
                setDismissedWelcome(true);
              }}
              className="p-2.5 rounded-xl bg-purple-500/15 border border-purple-500/40 hover:bg-purple-500/25 text-left"
            >
              <div className="font-bold text-purple-300">3D Sketch</div>
              <div className="text-[10px] text-slate-300 mt-0.5">Rectangle + Push/Pull</div>
            </button>
          </div>
        </div>
      )}

      {/* 2D Floor Plan Auto-Dimension & Room Area Overlay */}
      {store.viewMode === "2d" && planLabels.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {planLabels.map((lbl) => (
            <div
              key={lbl.id}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded font-mono text-[10px] font-bold shadow-sm ${
                lbl.kind === "wall"
                  ? "bg-slate-900/90 text-sky-300 border border-sky-500/40"
                  : lbl.kind === "door"
                    ? "bg-amber-500/90 text-slate-950"
                    : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 backdrop-blur-sm"
              }`}
              style={{ left: lbl.x, top: lbl.y }}
            >
              {lbl.text}
            </div>
          ))}
        </div>
      )}

      {/* Axis Lock Indicator Pill */}
      {store.axisLock !== "none" && (
        <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-white/95 border border-slate-300 shadow text-xs font-bold flex items-center gap-2 text-slate-800">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{
              backgroundColor:
                store.axisLock === "x" ? "#dc2626" : store.axisLock === "y" ? "#16a34a" : "#2563eb",
            }}
          />
          Axis Locked: {store.axisLock === "x" ? "Red (X)" : store.axisLock === "y" ? "Green (Y)" : "Blue (Z)"} (Esc to clear)
        </div>
      )}

      {/* Walk Mode HUD Hint */}
      {store.activeTool === "walk" && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-lg bg-slate-900/85 text-white text-xs">
          First-Person Walk: <strong>WASD / Arrow Keys</strong> to walk • <strong>Middle Drag</strong> to look around
        </div>
      )}

      {/* Right-Click SketchUp Context Menu */}
      {contextMenu && (
        <div
          className="absolute z-40 w-48 rounded-xl bg-slate-900/95 backdrop-blur border border-slate-700 shadow-2xl py-1.5 text-xs text-slate-100"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {contextMenu.entityId ? (
            <>
              <button
                onClick={() => { store.makeGroup(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20 flex items-center justify-between"
              >
                <span>Make Group</span><kbd className="text-[10px] text-slate-400">G</kbd>
              </button>
              <button
                onClick={() => { store.makeComponent(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Make Component
              </button>
              <button
                onClick={() => { store.explodeSelection(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Explode
              </button>
              <div className="my-1 border-t border-slate-800" />
              <div className="px-3 py-1 text-[10px] font-bold uppercase text-slate-400">Divide Room / Space</div>
              <div className="px-2 pb-1 grid grid-cols-4 gap-1">
                {[2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => {
                      if (contextMenu.entityId) store.divideEntityIntoBays(contextMenu.entityId, n, "x");
                      setContextMenu(null);
                    }}
                    className="py-1 rounded bg-slate-800 hover:bg-sky-500 text-sky-300 hover:text-white font-bold text-[10px]"
                  >
                    ÷{n}
                  </button>
                ))}
              </div>
              <div className="my-1 border-t border-slate-800" />
              <button
                onClick={() => { store.duplicateSelected(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20 flex items-center justify-between"
              >
                <span>Duplicate</span><kbd className="text-[10px] text-slate-400">Ctrl+D</kbd>
              </button>
              <button
                onClick={() => { store.snapSelectedToGround(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Drop to Ground (Z=0)
              </button>
              <button
                onClick={() => { store.flipSelected("y"); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Flip 180° Along Y
              </button>
              <button
                onClick={() => { store.toggleLockSelected(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Lock / Unlock
              </button>
              <button
                onClick={() => { store.hideSelected(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Hide Entity
              </button>
              <div className="my-1 border-t border-slate-800" />
              <button
                onClick={() => { store.deleteEntities(store.selectedIds); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left text-rose-400 hover:bg-rose-500/20 flex items-center justify-between"
              >
                <span>Erase</span><kbd className="text-[10px]">Del</kbd>
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => { store.unhideAll(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Unhide All Entities
              </button>
              <button
                onClick={() => { store.triggerZoomExtents(); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20 flex items-center justify-between"
              >
                <span>Zoom Extents</span><kbd className="text-[10px] text-slate-400">Shift+Z</kbd>
              </button>
              <button
                onClick={() => { store.triggerStandardView("iso"); setContextMenu(null); }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-500/20"
              >
                Reset Iso View
              </button>
            </>
          )}
        </div>
      )}

      {/* 3D Text Tool Dialog */}
      {text3dModal.open && (
        <div className="absolute inset-0 z-30 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (text3dModal.value.trim()) {
                store.addEntity(
                  {
                    id: `ent-txt-${Date.now().toString(36)}`,
                    name: `3D Text "${text3dModal.value.trim()}"`,
                    kind: "text3d",
                    primitive: "box",
                    position: text3dModal.point,
                    rotation: [0, 0, 0],
                    scale: [1, 1, 1],
                    width: Math.max(0.8, text3dModal.value.trim().length * 0.34),
                    height: 0.65,
                    depth: 0.14,
                    textString: text3dModal.value.trim(),
                    materialId: store.activeMaterialId,
                    color: store.customColor || "#0063A3",
                    opacity: 1,
                    castShadow: true,
                    receiveShadow: true,
                    tagId: "tag-arch",
                    visible: true,
                  },
                  true
                );
              }
              setText3dModal((p) => ({ ...p, open: false }));
            }}
            className="w-full max-w-sm rounded-xl bg-white border border-slate-200 shadow-2xl p-4 space-y-3 text-slate-900"
          >
            <div className="font-bold text-sm text-[#0063A3]">Place 3D Extruded Text</div>
            <input
              autoFocus
              value={text3dModal.value}
              onChange={(e) => setText3dModal((p) => ({ ...p, value: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              placeholder="Enter 3D text..."
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setText3dModal((p) => ({ ...p, open: false }))}
                className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#0063A3] text-white text-xs font-semibold"
              >
                Place 3D Text
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
