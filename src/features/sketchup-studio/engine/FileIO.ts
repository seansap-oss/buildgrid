import * as THREE from "three";
import { STLExporter } from "three/examples/jsm/exporters/STLExporter.js";
import { OBJExporter } from "three/examples/jsm/exporters/OBJExporter.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import type { CadEntity, SavedSceneView, TagLayer, UnitSystem } from "../store/useCadStore";

export interface DrawUpProjectFile {
  format: "drawup-skp-json-v1";
  projectName: string;
  units: UnitSystem;
  entities: CadEntity[];
  tags: TagLayer[];
  scenes: SavedSceneView[];
  savedAt: string;
}

const LS_KEY_PREFIX = "drawup_project_v1:";
const LS_INDEX_KEY = "drawup_project_index_v1";
const IDB_NAME = "DrawUpCadDB";
const IDB_STORE = "projects";

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE, { keyPath: "projectName" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveProjectToBrowser(payload: Omit<DrawUpProjectFile, "format" | "savedAt">): Promise<void> {
  const doc: DrawUpProjectFile = {
    format: "drawup-skp-json-v1",
    savedAt: new Date().toISOString(),
    ...payload,
  };

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(LS_KEY_PREFIX + payload.projectName, JSON.stringify(doc));
      const idxRaw = localStorage.getItem(LS_INDEX_KEY);
      const list: { projectName: string; savedAt: string }[] = idxRaw ? JSON.parse(idxRaw) : [];
      const next = [
        { projectName: payload.projectName, savedAt: doc.savedAt },
        ...list.filter((i) => i.projectName !== payload.projectName),
      ].slice(0, 25);
      localStorage.setItem(LS_INDEX_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors if localStorage is full; IndexedDB handles larger scenes
    }
  }

  const db = await openIdb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(doc);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

export async function listSavedProjects(): Promise<{ projectName: string; savedAt: string }[]> {
  const results = new Map<string, string>();
  const db = await openIdb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => {
          const rows = (req.result || []) as DrawUpProjectFile[];
          for (const r of rows) {
            if (r?.projectName) results.set(r.projectName, r.savedAt || "");
          }
          resolve();
        };
        req.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  if (typeof window !== "undefined") {
    try {
      const idxRaw = localStorage.getItem(LS_INDEX_KEY);
      const list: { projectName: string; savedAt: string }[] = idxRaw ? JSON.parse(idxRaw) : [];
      for (const item of list) {
        if (!results.has(item.projectName)) results.set(item.projectName, item.savedAt);
      }
    } catch {
      // ignore
    }
  }
  return Array.from(results.entries()).map(([projectName, savedAt]) => ({ projectName, savedAt }));
}

export async function loadProjectFromBrowser(projectName: string): Promise<DrawUpProjectFile | null> {
  const db = await openIdb();
  if (db) {
    const found = await new Promise<DrawUpProjectFile | null>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(projectName);
        req.onsuccess = () => resolve((req.result as DrawUpProjectFile) || null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (found) return found;
  }
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(LS_KEY_PREFIX + projectName);
      return raw ? (JSON.parse(raw) as DrawUpProjectFile) : null;
    } catch {
      return null;
    }
  }
  return null;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProjectJson(payload: Omit<DrawUpProjectFile, "format" | "savedAt">): void {
  const doc: DrawUpProjectFile = {
    format: "drawup-skp-json-v1",
    savedAt: new Date().toISOString(),
    ...payload,
  };
  const blob = new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" });
  triggerDownload(blob, `${payload.projectName || "drawup-model"}.skp-json`);
}

export function exportSceneToSTL(exportGroup: THREE.Object3D, projectName: string): void {
  const exporter = new STLExporter();
  const data = exporter.parse(exportGroup, { binary: true });
  const blob = new Blob([data as DataView<ArrayBuffer>], { type: "application/octet-stream" });
  triggerDownload(blob, `${projectName || "drawup-model"}.stl`);
}

export function exportSceneToOBJ(exportGroup: THREE.Object3D, projectName: string): void {
  const exporter = new OBJExporter();
  const text = exporter.parse(exportGroup);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  triggerDownload(blob, `${projectName || "drawup-model"}.obj`);
}

export function exportSceneToGLTF(exportGroup: THREE.Object3D, projectName: string): Promise<void> {
  return new Promise((resolve) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      exportGroup,
      (result) => {
        const json = JSON.stringify(result, null, 2);
        const blob = new Blob([json], { type: "model/gltf+json" });
        triggerDownload(blob, `${projectName || "drawup-model"}.gltf`);
        resolve();
      },
      () => resolve(),
      { binary: false }
    );
  });
}

export function exportDataUrlToPNG(dataUrl: string, filename: string): void {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
