"use client";

import React, { useMemo, useState } from "react";
import { Download, Plus, Trash2, X } from "lucide-react";
import { BuildGridLogo } from "@/components/BuildGridLogo";
import { DEVICE_CATEGORIES, SIGNAL_MAP, SIGNAL_TYPES } from "../catalog";
import { downloadCsvFile } from "../exports";
import { useSchematicStore } from "../store/useSchematicStore";
import type { PortDef, PortDirection } from "../types";
import type { ReportKind } from "./TopMenuBar";

export function CustomDeviceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const addCustomDevice = useSchematicStore((s) => s.addCustomDevice);

  const [brand, setBrand] = useState("BuildGrid Custom");
  const [model, setModel] = useState("12G-SDI / Dante Interface");
  const [category, setCategory] = useState(DEVICE_CATEGORIES[0]);
  const [rackUnits, setRackUnits] = useState(1);
  const [powerWatts, setPowerWatts] = useState(35);
  const [locationTag, setLocationTag] = useState("MAIN RACK");
  const [ports, setPorts] = useState<PortDef[]>([
    { id: "p-1", name: "SDI IN 1", direction: "in", signalId: "12g-sdi", connector: "BNC" },
    { id: "p-2", name: "DANTE PRI", direction: "bi", signalId: "dante", connector: "RJ45" },
    { id: "p-3", name: "SDI OUT 1", direction: "out", signalId: "12g-sdi", connector: "BNC" },
  ]);

  if (!open) return null;

  const addPortRow = () => {
    setPorts((prev) => [
      ...prev,
      {
        id: `p-${Date.now().toString(36)}-${prev.length}`,
        name: `PORT ${prev.length + 1}`,
        direction: "out",
        signalId: "eth-1g",
        connector: "RJ45",
      },
    ]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    addCustomDevice({
      id: `custom-dev-${Date.now().toString(36)}`,
      brand: brand.trim() || "Custom",
      model: model.trim() || "AV Unit",
      category,
      rackUnits,
      powerWatts,
      locationTag,
      ports,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-slate-100"
      >
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-sky-300">Create New Device Template</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto easy-scrollbar">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-slate-400">Brand</label>
              <input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400">Model / Label</label>
              <input
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-400">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full mt-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              >
                {DEVICE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-400">Rack U</label>
                <input
                  type="number"
                  min={0}
                  max={12}
                  value={rackUnits}
                  onChange={(e) => setRackUnits(Number(e.target.value))}
                  className="w-full mt-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400">Watts</label>
                <input
                  type="number"
                  min={0}
                  value={powerWatts}
                  onChange={(e) => setPowerWatts(Number(e.target.value))}
                  className="w-full mt-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400">Location</label>
                <input
                  value={locationTag}
                  onChange={(e) => setLocationTag(e.target.value)}
                  className="w-full mt-1 px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-300">Ports ({ports.length})</span>
              <button
                type="button"
                onClick={addPortRow}
                className="px-2.5 py-1 rounded-lg bg-sky-600/20 text-sky-300 border border-sky-500/40 text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Plus className="w-3 h-3" /> Add Port
              </button>
            </div>

            {ports.map((p, idx) => (
              <div key={p.id} className="grid grid-cols-12 gap-2 items-center bg-slate-950 p-2 rounded-xl border border-slate-800">
                <input
                  value={p.name}
                  onChange={(e) =>
                    setPorts((prev) => prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x)))
                  }
                  className="col-span-4 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs"
                  placeholder="Port Name"
                />
                <select
                  value={p.direction}
                  onChange={(e) =>
                    setPorts((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, direction: e.target.value as PortDirection } : x))
                    )
                  }
                  className="col-span-2 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs"
                >
                  <option value="in">IN</option>
                  <option value="out">OUT</option>
                  <option value="bi">BI</option>
                </select>
                <select
                  value={p.signalId}
                  onChange={(e) =>
                    setPorts((prev) => prev.map((x, i) => (i === idx ? { ...x, signalId: e.target.value } : x)))
                  }
                  className="col-span-3 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs"
                >
                  {SIGNAL_TYPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <input
                  value={p.connector}
                  onChange={(e) =>
                    setPorts((prev) => prev.map((x, i) => (i === idx ? { ...x, connector: e.target.value } : x)))
                  }
                  className="col-span-2 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs"
                  placeholder="BNC/RJ45"
                />
                <button
                  type="button"
                  onClick={() => setPorts((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 text-rose-400 hover:bg-rose-500/15 p-1 rounded flex justify-center"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold">
            Cancel
          </button>
          <button type="submit" className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold">
            Create &amp; Place on Canvas
          </button>
        </div>
      </form>
    </div>
  );
}

export function ReportsModal({ report, onClose }: { report: ReportKind | null; onClose: () => void }) {
  const nodesByPage = useSchematicStore((s) => s.nodesByPage);
  const edgesByPage = useSchematicStore((s) => s.edgesByPage);
  const patchBays = useSchematicStore((s) => s.patchBays);

  const allNodes = useMemo(() => Object.values(nodesByPage).flat(), [nodesByPage]);
  const allDevices = useMemo(() => allNodes.filter((n) => n.data.kind === "device"), [allNodes]);
  const allEdges = useMemo(() => Object.values(edgesByPage).flat(), [edgesByPage]);

  if (!report) return null;

  let title = "Engineering Report";
  let headers: string[] = [];
  let rows: Array<Array<string | number>> = [];

  if (report === "device-list") {
    title = "Device List Report";
    headers = ["Device", "Brand", "Category", "Location", "Rack U", "Watts", "Owned"];
    rows = allDevices.map((d) => [
      d.data.label,
      d.data.brand || "-",
      d.data.category || "-",
      d.data.locationTag || "-",
      d.data.rackUnits || 0,
      d.data.powerWatts || 0,
      d.data.owned ? "Yes" : "No",
    ]);
  } else if (report === "cable-schedule") {
    title = "Cable Schedule Report";
    headers = ["Cable ID", "Signal", "From Device", "From Port", "To Device", "To Port", "Length (ft)"];
    rows = allEdges.map((e) => {
      const s = allNodes.find((n) => n.id === e.source);
      const t = allNodes.find((n) => n.id === e.target);
      const sig = SIGNAL_MAP[e.data?.signalId || "eth-1g"]?.label || e.data?.signalId || "";
      return [
        e.data?.cableId || e.id,
        sig,
        s?.data.label || e.source,
        e.data?.sourcePortName || e.sourceHandle || "-",
        t?.data.label || e.target,
        e.data?.targetPortName || e.targetHandle || "-",
        e.data?.lengthFt || 25,
      ];
    });
  } else if (report === "patch-panels") {
    title = "Patch Panels Report";
    headers = ["Patch Bay", "Jack", "Label", "Device", "Cable ID", "Normaling"];
    rows = patchBays.flatMap((pb) =>
      pb.jacks
        .filter((j) => j.cableId || j.deviceLabel !== "Unassigned")
        .map((j) => [pb.name, `J${j.index}`, j.label, j.deviceLabel, j.cableId || "-", j.normalMode])
    );
  } else if (report === "pack-list") {
    title = "Pack List (Grouped Equipment)";
    headers = ["Model", "Brand", "Qty", "Location(s)", "Unit RU", "Total Watts"];
    const map = new Map<string, { brand: string; qty: number; locs: Set<string>; ru: number; watts: number }>();
    allDevices.forEach((d) => {
      const key = `${d.data.brand}::${d.data.model || d.data.label}`;
      const cur = map.get(key) || { brand: d.data.brand || "-", qty: 0, locs: new Set(), ru: d.data.rackUnits || 0, watts: 0 };
      cur.qty++;
      if (d.data.locationTag) cur.locs.add(d.data.locationTag);
      cur.watts += d.data.powerWatts || 0;
      map.set(key, cur);
    });
    rows = Array.from(map.entries()).map(([k, v]) => [k.split("::")[1], v.brand, v.qty, Array.from(v.locs).join(", "), v.ru, v.watts]);
  } else if (report === "network") {
    title = "Network & IP Assignment Report";
    headers = ["Device", "Brand", "IP Address", "Location", "Network Ports"];
    rows = allDevices
      .filter((d) => d.data.ipAddress || d.data.ports?.some((p) => SIGNAL_MAP[p.signalId]?.category === "Network"))
      .map((d) => [
        d.data.label,
        d.data.brand || "-",
        d.data.ipAddress || "DHCP / Unassigned",
        d.data.locationTag || "-",
        d.data.ports?.filter((p) => SIGNAL_MAP[p.signalId]?.category === "Network").map((p) => p.name).join(", ") || "-",
      ]);
  } else if (report === "power") {
    title = "Power & Thermal Budget Report";
    headers = ["Device", "Location", "Watts (W)", "Est. Amps @120V", "Heat (BTU/hr)"];
    rows = allDevices.map((d) => {
      const w = d.data.powerWatts || 0;
      return [d.data.label, d.data.locationTag || "-", w, (w / 120).toFixed(2), Math.round(w * 3.412)];
    });
  } else {
    title = "Room Distances & Cable Run Estimate";
    headers = ["Cable ID", "From Location", "To Location", "Signal", "Est. Run (ft)"];
    rows = allEdges.map((e) => {
      const s = allNodes.find((n) => n.id === e.source);
      const t = allNodes.find((n) => n.id === e.target);
      return [
        e.data?.cableId || e.id,
        s?.data.locationTag || "Zone A",
        t?.data.locationTag || "Zone B",
        SIGNAL_MAP[e.data?.signalId || "eth-1g"]?.label || "-",
        e.data?.lengthFt || 25,
      ];
    });
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-slate-100">
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-extrabold text-sky-300">{title}</h3>
            <p className="text-[11px] text-slate-400">{rows.length} row(s)</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => downloadCsvFile(`${report}.csv`, headers, rows)}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
            <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[68vh] overflow-auto easy-scrollbar">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 text-[10px] uppercase sticky top-0">
              <tr>
                {headers.map((h) => (
                  <th key={h} className="p-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={headers.length} className="p-6 text-center text-slate-500">
                    No matching records in current schematic.
                  </td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-800/40">
                    {r.map((cell, ci) => (
                      <td key={ci} className="p-2.5 font-medium">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function InfoAndPrefsModal({
  mode,
  onClose,
}: {
  mode: "about" | "preferences" | "titleblock" | null;
  onClose: () => void;
}) {
  const viewOptions = useSchematicStore((s) => s.viewOptions);
  const updateViewOptions = useSchematicStore((s) => s.updateViewOptions);
  const showInfo = useSchematicStore((s) => s.showInfo);
  const updateShowInfo = useSchematicStore((s) => s.updateShowInfo);

  if (!mode) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden text-slate-100">
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BuildGridLogo size={22} />
            <h3 className="text-sm font-extrabold text-white">
              {mode === "about"
                ? "About BuildGrid Schematics"
                : mode === "preferences"
                  ? "Workspace Preferences"
                  : "Customize Title Block"}
            </h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs">
          {mode === "about" && (
            <>
              <p className="text-slate-300 leading-relaxed">
                <strong>BuildGrid Schematics Studio</strong> — built natively for BuildGrid AviT Solutions using{" "}
                <span className="text-sky-400 font-semibold">React, React Flow (@xyflow/react), Zustand</span>, and an
                off-thread <span className="text-purple-400 font-semibold">Web Worker A* Auto-Router</span>.
              </p>
              <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 space-y-1 text-[11px] text-slate-400">
                <div>• Multi-Page Tabs: Schematic, Rack Elevation, Patch Bay, Print Sheet</div>
                <div>• 75 Color-Coded Signal Standards &amp; Line Jumps</div>
                <div>• Exports: PNG, Vector SVG, AutoCAD DXF, PDF &amp; CSV Reports</div>
              </div>
            </>
          )}

          {mode === "preferences" && (
            <div className="space-y-2">
              <label className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Dark Blueprint Canvas</span>
                <input
                  type="checkbox"
                  checked={viewOptions.darkCanvas}
                  onChange={(e) => updateViewOptions({ darkCanvas: e.target.checked })}
                  className="accent-sky-500"
                />
              </label>
              <label className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Web Worker A* Auto-Routing</span>
                <input
                  type="checkbox"
                  checked={viewOptions.autoRouteEdges}
                  onChange={(e) => updateViewOptions({ autoRouteEdges: e.target.checked })}
                  className="accent-sky-500"
                />
              </label>
              <label className="flex items-center justify-between p-2 rounded-lg bg-slate-950 border border-slate-800">
                <span>Orthogonal Line Jumps</span>
                <input
                  type="checkbox"
                  checked={viewOptions.showLineJumps}
                  onChange={(e) => updateViewOptions({ showLineJumps: e.target.checked })}
                  className="accent-sky-500"
                />
              </label>
            </div>
          )}

          {mode === "titleblock" && (
            <div className="space-y-2.5">
              {(
                [
                  ["showProject", "Show / Project"],
                  ["drawingTitle", "Drawing Title"],
                  ["venueLocation", "Venue / Location"],
                  ["designer", "Designer"],
                  ["engineer", "Engineer"],
                  ["revision", "Revision"],
                  ["scale", "Scale"],
                ] as const
              ).map(([k, lbl]) => (
                <div key={k}>
                  <label className="text-[10.5px] text-slate-400 font-semibold">{lbl}</label>
                  <input
                    value={showInfo[k]}
                    onChange={(e) => updateShowInfo({ [k]: e.target.value })}
                    className="w-full mt-1 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex justify-end">
          <button onClick={onClose} className="px-4 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
