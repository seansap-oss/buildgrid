"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  ArrowRight,
  Box,
  Check,
  Compass,
  Layers,
  Sparkles,
  Sun,
  Warehouse,
  X,
} from "lucide-react";
import { useCadStore } from "../../store/useCadStore";
import { WAREHOUSE_ASSETS, instantiateWarehouseAsset } from "../../data/warehouseAssets";

interface DrawUpPortalProps {
  onCloseEmbed?: () => void;
}

export function DrawUpPortal({ onCloseEmbed }: DrawUpPortalProps) {
  const store = useCadStore();
  const [activeCatalogTab, setActiveCatalogTab] = useState<"web" | "pro" | "ai" | "predesign">("web");
  const [billingCycle, setBillingCycle] = useState<"annual" | "monthly">("annual");
  const [whFilter, setWhFilter] = useState<string>("All");
  const [latitude, setLatitude] = useState(28);
  const [sunTime, setSunTime] = useState(14);
  const [vrayMode, setVrayMode] = useState(false);

  const previewMountRef = useRef<HTMLDivElement | null>(null);

  // Interactive rotating architectural Hero 3D Preview Card
  useEffect(() => {
    const el = previewMountRef.current;
    if (!el) return;
    const w = Math.max(280, el.clientWidth);
    const h = Math.max(220, el.clientHeight);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0f172a");
    const cam = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    cam.position.set(6.5, 4.4, 7.2);
    cam.lookAt(0, 1.1, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    el.innerHTML = "";
    el.appendChild(renderer.domElement);

    scene.add(new THREE.GridHelper(14, 14, 0x0063a3, 0x1e293b));
    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dl = new THREE.DirectionalLight(0xfffbeb, 1.4);
    dl.position.set(6, 10, 6);
    scene.add(dl);

    const grp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.22, 3.4),
      new THREE.MeshStandardMaterial({ color: "#94a3b8" })
    );
    base.position.y = 0.11;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.8, 2.4),
      new THREE.MeshStandardMaterial({ color: "#f8fafc" })
    );
    body.position.set(-0.3, 1.12, -0.2);
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.5, 0.1),
      new THREE.MeshStandardMaterial({ color: "#38bdf8", transparent: true, opacity: 0.45 })
    );
    glass.position.set(0.3, 1.1, 1.05);
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.22, 3.0),
      new THREE.MeshStandardMaterial({ color: "#c29263" })
    );
    roof.position.set(0, 2.15, 0);
    grp.add(base, body, glass, roof);
    scene.add(grp);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      grp.rotation.y += 0.006;
      renderer.render(scene, cam);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
    };
  }, []);

  const solarAltitudeDeg = Math.round(
    Math.max(8, 90 - Math.abs(latitude - 15) - Math.abs(sunTime - 12.5) * 7)
  );

  return (
    <div className="w-full h-full overflow-y-auto bg-slate-50 text-slate-900">
      {/* Top Portal Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#0063A3] text-white flex items-center justify-center shadow">
            <Box className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-base tracking-tight text-[#0063A3]">DrawUp 3D Ecosystem</div>
            <div className="text-[11px] text-slate-500">Powered by BuildGrid Studio Engine • WebGL + CSG + AI</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => store.setMode("modeler")}
            className="px-4 py-2 rounded-lg bg-[#0063A3] hover:bg-[#004f82] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow"
          >
            Launch Web Modeler <ArrowRight className="w-3.5 h-3.5" />
          </button>
          {onCloseEmbed && (
            <button onClick={onCloseEmbed} className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-br from-[#003b66] via-[#0063A3] to-sky-700 text-white px-6 py-12">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" /> Interactive 3D CAD Inside BuildGrid
            </span>
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-tight">
              Design anything. Make everything.
            </h1>
            <p className="text-sky-100 text-base max-w-xl">
              From rapid Push/Pull architectural massing and sunlit site studies to 3D Warehouse components, CSG solid booleans, and instant 2D LayOut sheets—right inside your browser.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => store.setMode("modeler")}
                className="px-6 py-3 rounded-xl bg-white text-[#0063A3] font-extrabold text-sm hover:bg-sky-50 inline-flex items-center gap-2 shadow-lg"
              >
                Start Modeling Now <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  store.setMode("modeler");
                  store.setShowAiModal(true);
                }}
                className="px-5 py-3 rounded-xl bg-white/15 border border-white/30 text-white font-bold text-sm hover:bg-white/25 inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Try DrawUp AI Render
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-white/20 shadow-2xl bg-slate-900">
              <div className="px-3.5 py-2 bg-slate-950/90 flex items-center justify-between text-[11px] text-slate-300">
                <span className="font-bold text-white">Live Interactive 3D Preview</span>
                <span>Pavilion_Concept_DrawUp</span>
              </div>
              <div ref={previewMountRef} className="w-full h-64" />
            </div>
          </div>
        </div>
      </section>

      {/* Ecosystem Interactive Tabs */}
      <section className="max-w-6xl mx-auto px-6 py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-2xl font-extrabold text-slate-900">DrawUp Product Ecosystem</h2>
          <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            {(
              [
                { id: "web", label: "DrawUp for Web" },
                { id: "pro", label: "DrawUp Pro / Studio" },
                { id: "ai", label: "DrawUp AI" },
                { id: "predesign", label: "PreDesign & Sefaira" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setActiveCatalogTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                  activeCatalogTab === t.id ? "bg-[#0063A3] text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          {activeCatalogTab === "web" && (
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div className="space-y-3">
                <h3 className="text-xl font-bold text-[#0063A3]">Full WebGL Modeler + Push/Pull + CSG</h3>
                <p className="text-sm text-slate-600">
                  Draw edges, circles, and polygons with real-time axis locking and endpoint snapping. Extrude geometry directly with Push/Pull, paint PBR surfaces, and export watertight `.STL`, `.OBJ`, `.GLTF`, and `.skp-json`.
                </p>
                <button
                  onClick={() => store.setMode("modeler")}
                  className="px-4 py-2 rounded-lg bg-[#0063A3] text-white font-bold text-xs inline-flex items-center gap-1.5"
                >
                  Open Web Modeler <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  "Smart Red/Green/Blue Inferencing",
                  "Real-Time VCB Exact Measurements",
                  "CSG Solid Union & Subtraction",
                  "Live Geolocation Sun Shadows",
                ].map((f) => (
                  <div key={f} className="p-3 rounded-xl bg-sky-50 border border-sky-200 font-semibold text-[#0063A3] flex items-center gap-2">
                    <Check className="w-4 h-4 shrink-0" /> {f}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeCatalogTab === "pro" && (
            <div className="grid md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="font-bold text-sm flex items-center gap-1.5 text-[#0063A3]"><Layers className="w-4 h-4" /> LayOut 2D Sheets</div>
                <p className="text-slate-600">Turn saved 3D camera scenes into multi-viewport architectural sheets with scale title blocks.</p>
                <button
                  onClick={() => {
                    store.setMode("modeler");
                    store.setShowLayoutModal(true);
                  }}
                  className="text-[#0063A3] font-bold hover:underline"
                >
                  Launch 2D LayOut Sheet →
                </button>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="font-bold text-sm flex items-center gap-1.5 text-[#0063A3]"><Compass className="w-4 h-4" /> Scan Essentials Point Cloud</div>
                <p className="text-slate-600">Inspect wireframe &amp; X-Ray interior geometry overlays against reference drafting grids.</p>
                <button
                  onClick={() => {
                    store.setViewStyle("xray");
                    store.setMode("modeler");
                  }}
                  className="text-[#0063A3] font-bold hover:underline"
                >
                  Open in X-Ray Scan Mode →
                </button>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="font-bold text-sm flex items-center gap-1.5 text-[#0063A3]"><Sun className="w-4 h-4" /> Photoreal Style Preview</div>
                <label className="flex items-center justify-between pt-1 cursor-pointer">
                  <span>High-Contrast Global Shadows</span>
                  <input
                    type="checkbox"
                    checked={vrayMode}
                    onChange={(e) => {
                      setVrayMode(e.target.checked);
                      store.setShadowDarkness(e.target.checked ? 0.72 : 0.45);
                    }}
                  />
                </label>
                <div className="text-[11px] text-emerald-700 font-semibold">
                  {vrayMode ? "Studio Global Contrast Active" : "Standard Architectural Lighting"}
                </div>
              </div>
            </div>
          )}

          {activeCatalogTab === "ai" && (
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="text-lg font-bold text-[#0063A3]">DrawUp Diffusion Render + Text-to-3D</h3>
                <p className="text-sm text-slate-600">
                  Convert active 3D viewport perspectives into Photorealistic, Japandi, or Watercolor studies—or generate editable 3D rooms from natural language.
                </p>
              </div>
              <button
                onClick={() => {
                  store.setMode("modeler");
                  store.setShowAiModal(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0063A3] to-indigo-600 text-white font-bold text-xs shrink-0"
              >
                Open DrawUp AI Studio
              </button>
            </div>
          )}

          {activeCatalogTab === "predesign" && (
            <div className="grid md:grid-cols-3 gap-5 items-center text-xs">
              <div className="space-y-2">
                <div className="font-bold text-sm text-[#0063A3]">PreDesign Solar &amp; Daylighting Simulator</div>
                <div>
                  <div className="flex justify-between"><span>Site Latitude</span><strong>{latitude}° N</strong></div>
                  <input type="range" min={0} max={60} value={latitude} onChange={(e) => setLatitude(Number(e.target.value))} className="w-full accent-[#0063A3]" />
                </div>
                <div>
                  <div className="flex justify-between"><span>Solar Hour</span><strong>{sunTime}:00</strong></div>
                  <input
                    type="range"
                    min={6}
                    max={20}
                    value={sunTime}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setSunTime(v);
                      store.setSunHour(v);
                    }}
                    className="w-full accent-[#0063A3]"
                  />
                </div>
              </div>
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-center">
                <div className="text-[11px] text-amber-700 font-bold uppercase">Computed Solar Altitude</div>
                <div className="text-3xl font-extrabold text-amber-600 mt-1">{solarAltitudeDeg}°</div>
                <div className="text-[11px] text-amber-800 mt-1">
                  {solarAltitudeDeg > 50 ? "High Zenith — Use 1.2m Timber Overhangs" : "Low Glazing Glare — Recommend Louvers"}
                </div>
              </div>
              <button
                onClick={() => store.setMode("modeler")}
                className="py-3 px-4 rounded-xl bg-[#0063A3] text-white font-bold hover:bg-[#004f82]"
              >
                Apply Solar Study to 3D Model
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Filterable 3D Warehouse Catalog */}
      <section className="max-w-6xl mx-auto px-6 pb-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Warehouse className="w-5 h-5 text-[#0063A3]" />
            <h2 className="text-xl font-extrabold">3D Warehouse Quick Components</h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["All", "Architecture", "Furniture", "AV & Technology", "Landscape", "Kitchen & Bath"].map((c) => (
              <button
                key={c}
                onClick={() => setWhFilter(c)}
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  whFilter === c ? "bg-[#0063A3] text-white border-[#0063A3]" : "bg-white border-slate-200 text-slate-600"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {WAREHOUSE_ASSETS.filter((a) => whFilter === "All" || a.category === whFilter)
            .slice(0, 8)
            .map((asset) => (
              <div key={asset.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3 hover:shadow-md transition">
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#0063A3]">{asset.category}</span>
                  <h3 className="font-bold text-sm text-slate-900 mt-0.5">{asset.name}</h3>
                  <div className="text-xs text-slate-500 mt-1">{asset.dimensionsLabel} • {asset.polygons} polys</div>
                </div>
                <button
                  onClick={() => {
                    store.addEntity(instantiateWarehouseAsset(asset, [0, 0.2, 2.2]), true);
                    store.setMode("modeler");
                  }}
                  className="w-full py-1.5 rounded-lg bg-sky-50 hover:bg-[#0063A3] text-[#0063A3] hover:text-white font-bold text-xs transition"
                >
                  Open in 3D Scene
                </button>
              </div>
            ))}
        </div>
      </section>

      {/* Plans & Pricing Matrix */}
      <section className="bg-white border-t border-slate-200 px-6 py-12">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">DrawUp SaaS Plans &amp; Matrix</h2>
              <p className="text-sm text-slate-500">Flexible subscriptions included inside BuildGrid Studio suites</p>
            </div>
            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`px-3 py-1.5 rounded-lg ${billingCycle === "monthly" ? "bg-white shadow text-slate-900" : "text-slate-500"}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle("annual")}
                className={`px-3 py-1.5 rounded-lg ${billingCycle === "annual" ? "bg-[#0063A3] text-white shadow" : "text-slate-500"}`}
              >
                Annual (Save 25%)
              </button>
            </div>
          </div>

          <div className="grid md:grid-cols-4 gap-4 text-xs">
            {[
              { name: "Free", price: 0, features: ["Browser Web CAD Modeler", "3D Warehouse Access", ".PNG & .skp-json Export", "Local IndexedDB Save"] },
              { name: "Go", price: billingCycle === "annual" ? 9 : 12, features: ["Everything in Free", "STL / OBJ / GLTF Exports", "Unlimited Tags & Scenes", "Mobile Viewer Sync"] },
              { name: "Pro", price: billingCycle === "annual" ? 29 : 39, highlight: true, features: ["CSG Solid Tools Union/Subtract", "2D LayOut Sheet Generator", "PreDesign Solar Study", "DrawUp AI Style Render"] },
              { name: "Studio", price: billingCycle === "annual" ? 59 : 79, features: ["Scan Essentials Point Cloud", "Team Component Libraries", "Photoreal V-Ray Pipeline", "Priority Cloud Render"] },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`rounded-2xl p-5 border flex flex-col justify-between space-y-4 ${
                  tier.highlight ? "border-[#0063A3] ring-2 ring-[#0063A3]/20 bg-sky-50/40" : "border-slate-200 bg-white"
                }`}
              >
                <div className="space-y-3">
                  <div className="font-extrabold text-base text-slate-900">{tier.name}</div>
                  <div className="text-3xl font-extrabold text-[#0063A3]">
                    ${tier.price}
                    <span className="text-xs font-normal text-slate-500">/mo</span>
                  </div>
                  <ul className="space-y-2 text-slate-600">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  onClick={() => store.setMode("modeler")}
                  className={`w-full py-2 rounded-xl font-bold ${
                    tier.highlight ? "bg-[#0063A3] text-white" : "bg-slate-900 text-white hover:bg-slate-800"
                  }`}
                >
                  Launch {tier.name} Workspace
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
