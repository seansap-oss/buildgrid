"use client";

import React, { useMemo, useState } from "react";
import {
  Box,
  Camera,
  ChevronRight,
  Eye,
  EyeOff,
  FolderTree,
  Info,
  Layers,
  Palette,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Warehouse,
} from "lucide-react";
import { useCadStore, type ViewStyle } from "../../store/useCadStore";
import { computeEntityAreaAndVolume } from "../../engine/GeometryBuilder";
import { WAREHOUSE_ASSETS, instantiateWarehouseAsset } from "../../data/warehouseAssets";
import type { ViewportApi } from "../../engine/CadViewport";

type DockSection = "entity" | "materials" | "tags" | "shadows" | "styles" | "warehouse" | "outliner" | "scenes";

interface RightInspectorDockProps {
  viewportApiRef: React.MutableRefObject<ViewportApi | null>;
}

export function RightInspectorDock({ viewportApiRef }: RightInspectorDockProps) {
  const store = useCadStore();
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<DockSection>("warehouse");
  const [newTagName, setNewTagName] = useState("");
  const [whSearch, setWhSearch] = useState("");
  const [whCat, setWhCat] = useState<string>("All");
  const [newSceneName, setNewSceneName] = useState("");
  const [matCategory, setMatCategory] = useState<string>("All");

  const primarySelected = useMemo(
    () => store.entities.find((e) => e.id === store.selectedIds[0]) || null,
    [store.entities, store.selectedIds]
  );

  const selectedMetrics = useMemo(
    () => (primarySelected ? computeEntityAreaAndVolume(primarySelected) : null),
    [primarySelected]
  );

  const filteredWarehouse = useMemo(() => {
    const q = whSearch.trim().toLowerCase();
    return WAREHOUSE_ASSETS.filter((a) => {
      if (whCat !== "All" && a.category !== whCat) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [whSearch, whCat]);

  if (collapsed) {
    return (
      <div className="w-10 bg-white border-l border-slate-200 flex flex-col items-center py-2 gap-2 shrink-0 z-20">
        <button
          onClick={() => setCollapsed(false)}
          className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
          title="Expand DrawUp Inspector Tray"
        >
          <ChevronRight className="w-4 h-4 rotate-180" />
        </button>
        {(
          [
            { id: "entity", icon: <Info className="w-4 h-4" />, label: "Entity Info" },
            { id: "materials", icon: <Palette className="w-4 h-4" />, label: "Materials" },
            { id: "tags", icon: <Layers className="w-4 h-4" />, label: "Tags" },
            { id: "shadows", icon: <Sun className="w-4 h-4" />, label: "Shadows" },
            { id: "styles", icon: <Sparkles className="w-4 h-4" />, label: "Styles" },
            { id: "warehouse", icon: <Warehouse className="w-4 h-4" />, label: "3D Warehouse" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setActiveTab(item.id);
              setCollapsed(false);
            }}
            title={item.label}
            className="p-2 rounded-lg text-slate-600 hover:bg-sky-50 hover:text-[#0063A3]"
          >
            {item.icon}
          </button>
        ))}
      </div>
    );
  }

  return (
    <aside className="w-80 bg-white border-l border-slate-200 flex flex-col shrink-0 z-20 text-xs text-slate-800">
      {/* Tray Navigation Strip */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-200 bg-slate-50">
        <div className="flex flex-wrap gap-1">
          {(
            [
              { id: "warehouse", label: "Catalog", icon: <Warehouse className="w-3 h-3" /> },
              { id: "materials", label: "Materials", icon: <Palette className="w-3 h-3" /> },
              { id: "entity", label: "Entity", icon: <Info className="w-3 h-3" /> },
              { id: "tags", label: "Tags", icon: <Layers className="w-3 h-3" /> },
              { id: "shadows", label: "Shadows", icon: <Sun className="w-3 h-3" /> },
              { id: "styles", label: "Styles", icon: <Sparkles className="w-3 h-3" /> },
              { id: "outliner", label: "Outliner", icon: <FolderTree className="w-3 h-3" /> },
              { id: "scenes", label: "Scenes", icon: <Camera className="w-3 h-3" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition ${
                activeTab === t.id
                  ? "bg-[#0063A3] text-white"
                  : "text-slate-600 hover:bg-slate-200/70"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1 rounded hover:bg-slate-200 text-slate-500 shrink-0"
          title="Collapse Inspector"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Active Inspector Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === "entity" && (
          <div className="space-y-3">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">Entity Info</div>
            {!primarySelected ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-slate-500 text-center space-y-1">
                <Box className="w-5 h-5 mx-auto opacity-50" />
                <div>Select an object in the 3D viewport to inspect area, volume, Tag, and shadow properties.</div>
              </div>
            ) : (
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Name</label>
                  <input
                    value={primarySelected.name}
                    onChange={(e) => store.updateEntity(primarySelected.id, { name: e.target.value })}
                    className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold"
                  />
                </div>

                {selectedMetrics && (
                  <div className="grid grid-cols-3 gap-1.5 p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-center">
                    <div>
                      <div className="text-[10px] text-slate-500">Area</div>
                      <div className="font-bold text-[#0063A3]">
                        {store.units === "arch"
                          ? `${(selectedMetrics.footprintAreaM2 * 10.7639).toFixed(1)} ft²`
                          : `${selectedMetrics.footprintAreaM2.toFixed(2)} m²`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Volume</div>
                      <div className="font-bold text-[#0063A3]">{selectedMetrics.volumeM3.toFixed(2)} m³</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-500">Edges</div>
                      <div className="font-bold text-[#0063A3]">{selectedMetrics.totalEdgeM.toFixed(2)} m</div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-500">Width (m)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={Number(primarySelected.width.toFixed(2))}
                      onChange={(e) => store.updateEntity(primarySelected.id, { width: Math.max(0.1, Number(e.target.value)) })}
                      className="w-full px-2 py-1 rounded border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Height (m)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={Number(primarySelected.height.toFixed(2))}
                      onChange={(e) => store.updateEntity(primarySelected.id, { height: Math.max(0.05, Number(e.target.value)) })}
                      className="w-full px-2 py-1 rounded border border-slate-300 font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-500">Depth (m)</label>
                    <input
                      type="number"
                      step={0.1}
                      value={Number(primarySelected.depth.toFixed(2))}
                      onChange={(e) => store.updateEntity(primarySelected.id, { depth: Math.max(0.1, Number(e.target.value)) })}
                      className="w-full px-2 py-1 rounded border border-slate-300 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase text-slate-400">Assigned Tag</label>
                  <select
                    value={primarySelected.tagId}
                    onChange={(e) => store.updateEntity(primarySelected.id, { tagId: e.target.value })}
                    className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                  >
                    {store.tags.map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                {primarySelected.primitive === "box" && (
                  <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                    <div className="text-[10px] font-bold uppercase text-sky-800">Divide Room / Space Into Equal Bays</div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          onClick={() => store.divideEntityIntoBays(primarySelected.id, n, "x")}
                          className="py-1 rounded-lg bg-white border border-sky-300 hover:bg-sky-600 hover:text-white font-bold text-sky-800 transition"
                          title={`Divide "${primarySelected.name}" into ${n} equal rooms`}
                        >
                          ÷ {n}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={primarySelected.castShadow}
                      onChange={(e) => store.updateEntity(primarySelected.id, { castShadow: e.target.checked })}
                    />
                    <span>Cast Shadows</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={primarySelected.receiveShadow}
                      onChange={(e) => store.updateEntity(primarySelected.id, { receiveShadow: e.target.checked })}
                    />
                    <span>Receive Shadows</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200">
                  <button
                    onClick={() => store.makeGroup()}
                    className="py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 font-semibold"
                  >
                    Make Group
                  </button>
                  <button
                    onClick={() => store.makeComponent()}
                    className="py-1.5 rounded-lg border border-[#0063A3]/40 bg-sky-50 text-[#0063A3] hover:bg-sky-100 font-semibold"
                  >
                    Make Component
                  </button>
                </div>

                <button
                  onClick={() => store.deleteEntities(store.selectedIds)}
                  className="w-full py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Selected ({store.selectedIds.length})
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "materials" && (
          <div className="space-y-3">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">PBR Materials &amp; Swatches</div>
            <select
              value={matCategory}
              onChange={(e) => setMatCategory(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
            >
              <option value="All">All Categories ({store.materials.length})</option>
              {["Wood", "Brick & Cladding", "Concrete & Stone", "Glass & Glazing", "Metal", "Landscape & Tile", "Colors"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <div className="grid grid-cols-3 gap-2">
              {store.materials
                .filter((m) => matCategory === "All" || m.category === matCategory)
                .map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      store.setActiveMaterialId(m.id);
                      store.setTool("paint");
                    }}
                    className={`p-1.5 rounded-lg border text-left transition ${
                      store.activeMaterialId === m.id
                        ? "border-[#0063A3] ring-2 ring-[#0063A3]/25 bg-sky-50"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                  >
                    <div
                      className="w-full h-8 rounded border border-black/10 mb-1"
                      style={{ backgroundColor: m.color, opacity: m.opacity }}
                    />
                    <div className="text-[10px] font-semibold truncate">{m.name}</div>
                  </button>
                ))}
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Custom Color</span>
                <input
                  type="color"
                  value={store.customColor}
                  onChange={(e) => store.setCustomColor(e.target.value)}
                  className="w-8 h-6 rounded cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Opacity (Glazing / Glass)</span>
                  <span>{Math.round(store.customOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={store.customOpacity}
                  onChange={(e) => store.setCustomOpacity(Number(e.target.value))}
                  className="w-full accent-[#0063A3]"
                />
              </div>
              {primarySelected && (
                <button
                  onClick={() =>
                    store.updateEntity(
                      primarySelected.id,
                      {
                        materialId: store.activeMaterialId,
                        color: store.customColor,
                        opacity: store.customOpacity,
                      },
                      true
                    )
                  }
                  className="w-full py-1.5 rounded-lg bg-[#0063A3] text-white font-bold hover:bg-[#004f82]"
                >
                  Apply to Selected Object
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === "tags" && (
          <div className="space-y-3">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">Tags (Visibility Layers)</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newTagName.trim()) return;
                store.addTag(newTagName);
                setNewTagName("");
              }}
              className="flex gap-1.5"
            >
              <input
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="New Tag name..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300"
              />
              <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-[#0063A3] text-white font-bold">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="space-y-1.5">
              {store.tags.map((tag) => (
                <div key={tag.id} className="flex items-center justify-between p-2 rounded-lg border border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: tag.color }} />
                    <span className="font-semibold truncate">{tag.name}</span>
                  </div>
                  <button
                    onClick={() => store.toggleTagVisibility(tag.id)}
                    className={`p-1 rounded ${tag.visible ? "text-[#0063A3]" : "text-slate-400"}`}
                  >
                    {tag.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "shadows" && (
          <div className="space-y-3">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">Geolocation Shadows &amp; Sun Study</div>
            <label className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 bg-slate-50 cursor-pointer font-semibold">
              <span>Cast Real-Time Sun Shadows</span>
              <input
                type="checkbox"
                checked={store.shadowsEnabled}
                onChange={(e) => store.setShadowsEnabled(e.target.checked)}
                className="accent-[#0063A3]"
              />
            </label>

            <div className="space-y-2 p-2.5 rounded-xl border border-slate-200">
              <div className="flex justify-between font-semibold">
                <span>Time of Day</span>
                <span className="font-mono text-[#0063A3]">
                  {`${Math.floor(store.sunHour).toString().padStart(2, "0")}:${Math.round((store.sunHour % 1) * 60)
                    .toString()
                    .padStart(2, "0")}`}
                </span>
              </div>
              <input
                type="range"
                min={6}
                max={20}
                step={0.1}
                value={store.sunHour}
                onChange={(e) => store.setSunHour(Number(e.target.value))}
                className="w-full accent-[#0063A3]"
              />

              <div className="flex justify-between font-semibold pt-1">
                <span>Month / Solstice</span>
                <span className="font-mono text-[#0063A3]">Month {store.sunMonth}</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={1}
                value={store.sunMonth}
                onChange={(e) => store.setSunMonth(Number(e.target.value))}
                className="w-full accent-[#0063A3]"
              />

              <div className="flex justify-between font-semibold pt-1">
                <span>Shadow Contrast</span>
                <span>{Math.round(store.shadowDarkness * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.95}
                step={0.05}
                value={store.shadowDarkness}
                onChange={(e) => store.setShadowDarkness(Number(e.target.value))}
                className="w-full accent-[#0063A3]"
              />
            </div>
          </div>
        )}

        {activeTab === "styles" && (
          <div className="space-y-3">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">Display &amp; Architectural Styles</div>
            <div className="space-y-1.5">
              {(
                [
                  { id: "shaded-textures", label: "Shaded with Textures", desc: "Full procedural PBR textures & materials" },
                  { id: "monochrome", label: "Monochrome Clay", desc: "Clean white/gray studio massing study" },
                  { id: "hidden-line", label: "Hidden Line (CAD Sheet)", desc: "Pure white faces & crisp black edges" },
                  { id: "xray", label: "X-Ray Translucent", desc: "Inspect interior structures & framing" },
                  { id: "wireframe", label: "Wireframe", desc: "Edge & triangle mesh structure only" },
                ] as { id: ViewStyle; label: string; desc: string }[]
              ).map((st) => (
                <button
                  key={st.id}
                  onClick={() => store.setViewStyle(st.id)}
                  className={`w-full text-left p-2.5 rounded-xl border transition ${
                    store.viewStyle === st.id
                      ? "border-[#0063A3] bg-sky-50 text-[#0063A3]"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="font-bold">{st.label}</div>
                  <div className="text-[10px] text-slate-500">{st.desc}</div>
                </button>
              ))}
            </div>

            <div className="p-2.5 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between font-semibold">
                <span>Section Cut Elevation</span>
                <span className="font-mono text-[#0063A3]">{store.sectionHeight.toFixed(2)} m</span>
              </div>
              <input
                type="range"
                min={0.2}
                max={6.0}
                step={0.1}
                value={store.sectionHeight}
                onChange={(e) => store.setSectionHeight(Number(e.target.value))}
                className="w-full accent-[#0063A3]"
              />
              <button
                onClick={() => store.toggleSectionPlane()}
                className={`w-full py-1.5 rounded-lg font-bold ${
                  store.showSectionPlane ? "bg-[#0063A3] text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                {store.showSectionPlane ? "Disable Section Cut Plane" : "Enable Section Cut Plane"}
              </button>
            </div>
          </div>
        )}

        {activeTab === "warehouse" && (
          <div className="space-y-3">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">3D Warehouse ({WAREHOUSE_ASSETS.length} Models)</div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                value={whSearch}
                onChange={(e) => setWhSearch(e.target.value)}
                placeholder="Search doors, stairs, AV racks, trees..."
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-300"
              />
            </div>

            <select
              value={whCat}
              onChange={(e) => setWhCat(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
            >
              <option value="All">All Categories</option>
              {["Architecture", "Furniture", "AV & Technology", "Landscape", "People & Vehicles", "Kitchen & Bath"].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            <div className="space-y-1.5">
              {filteredWarehouse.map((asset) => (
                <div
                  key={asset.id}
                  className="p-2.5 rounded-xl border border-slate-200 hover:border-[#0063A3] bg-slate-50/70 transition flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-slate-800 truncate">{asset.name}</div>
                    <div className="text-[10px] text-slate-500">
                      {asset.category} • {asset.dimensionsLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        store.setPendingPlaceAssetId(asset.id);
                        store.setStatusMessage(`Click anywhere on floor/wall to place "${asset.name}"`);
                      }}
                      className={`px-2.5 py-1 rounded-lg font-bold transition ${
                        store.pendingPlaceAssetId === asset.id
                          ? "bg-emerald-600 text-white"
                          : "bg-[#0063A3] hover:bg-[#004f82] text-white"
                      }`}
                      title="Click then click anywhere in your room to place"
                    >
                      {store.pendingPlaceAssetId === asset.id ? "Click Floor..." : "Place"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === "outliner" && (
          <div className="space-y-2">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">Outliner ({store.entities.length})</div>
            <div className="space-y-1">
              {store.entities.map((ent) => {
                const selected = store.selectedIds.includes(ent.id);
                return (
                  <div
                    key={ent.id}
                    onClick={() => store.selectOnly(ent.id)}
                    className={`p-2 rounded-lg border cursor-pointer flex items-center justify-between gap-2 ${
                      selected ? "border-[#0063A3] bg-sky-50 font-semibold" : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="truncate">
                      <span>{ent.name}</span>
                      {ent.componentDefId && <span className="ml-1.5 text-[9px] px-1 rounded bg-purple-100 text-purple-700">CMP</span>}
                      {ent.groupId && <span className="ml-1.5 text-[9px] px-1 rounded bg-amber-100 text-amber-700">GRP</span>}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        store.updateEntity(ent.id, { visible: !ent.visible });
                      }}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      {ent.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "scenes" && (
          <div className="space-y-3">
            <div className="font-bold text-slate-700 text-xs uppercase tracking-wider">Saved Scenes &amp; 2D LayOut</div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cam = viewportApiRef.current?.getCameraState();
                store.addScene({
                  id: `scene-${Date.now().toString(36)}`,
                  name: newSceneName.trim() || `Scene ${store.scenes.length + 1}`,
                  cameraPos: cam?.pos || [10, 7.5, 11],
                  target: cam?.target || [0, 1, 0],
                  parallelProjection: store.parallelProjection,
                  style: store.viewStyle,
                });
                setNewSceneName("");
              }}
              className="flex gap-1.5"
            >
              <input
                value={newSceneName}
                onChange={(e) => setNewSceneName(e.target.value)}
                placeholder="Scene name..."
                className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300"
              />
              <button type="submit" className="px-2.5 py-1.5 rounded-lg bg-[#0063A3] text-white font-bold">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>

            <div className="space-y-1.5">
              {store.scenes.map((sc) => (
                <div
                  key={sc.id}
                  className="p-2 rounded-lg border border-slate-200 hover:border-[#0063A3] flex items-center justify-between gap-2 bg-slate-50"
                >
                  <button
                    onClick={() => {
                      store.setParallelProjection(sc.parallelProjection);
                      store.setViewStyle(sc.style);
                      viewportApiRef.current?.setCameraState(sc.cameraPos, sc.target);
                    }}
                    className="text-left font-semibold truncate flex-1 hover:text-[#0063A3]"
                  >
                    {sc.name}
                  </button>
                  <button onClick={() => store.deleteScene(sc.id)} className="text-slate-400 hover:text-rose-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => store.setShowLayoutModal(true)}
              className="w-full py-2 rounded-xl bg-[#0063A3] hover:bg-[#004f82] text-white font-bold"
            >
              Generate 2D LayOut Construction Sheet
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
