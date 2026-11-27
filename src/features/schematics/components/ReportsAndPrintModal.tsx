"use client";

import React, { useMemo, useState } from "react";
import { Download, FileText, Network, Printer, Server, Table2, X, Zap } from "lucide-react";
import type {
  PrintSheetConfig,
  RackUnitPreset,
  SchematicEdge,
  SchematicNode,
  SchematicRoom,
  SchematicSheet,
  VirtualPatchPanel,
} from "../types";

export function estimateCableLengthMeters(edge: SchematicEdge, nodes: SchematicNode[]): number {
  const fromN = nodes.find((n) => n.id === edge.from);
  const toN = nodes.find((n) => n.id === edge.to);
  if (!fromN || !toN) return 3;
  const distPx = Math.hypot(toN.x - fromN.x, toN.y - fromN.y);
  const crossRoomBonus = fromN.locationTag !== toN.locationTag ? 6 : 1;
  return Math.max(1, Math.round(distPx * 0.025 + crossRoomBonus));
}

export function exportBomCsv(nodes: SchematicNode[], racks: RackUnitPreset[], projectName: string) {
  const map = new Map<string, { label: string; brand: string; category: string; qty: number; unitCost: number; watts: number; venue: string }>();
  for (const n of nodes) {
    const key = n.label;
    const prev = map.get(key);
    if (prev) {
      prev.qty += 1;
    } else {
      map.set(key, {
        label: n.label,
        brand: n.manufacturer || n.label.split(" ")[0] || "AV",
        category: n.isInlineAdapter ? "Inline Adapter" : n.subtitle || "Equipment",
        qty: 1,
        unitCost: n.unitCostUSD || Math.round((n.clientPriceINR || 0) / 84),
        watts: n.powerWatts || 0,
        venue: n.venueProvided ? "Venue Provided" : "Integrator Supplied",
      });
    }
  }
  for (const r of racks) {
    for (const acc of r.accessories) {
      const k = acc.name;
      const prev = map.get(k);
      if (prev) prev.qty += 1;
      else map.set(k, { label: acc.name, brand: r.name, category: "Rack Accessory", qty: 1, unitCost: 45, watts: 0, venue: "Integrator Supplied" });
    }
  }
  const rows = [
    ["Item", "Manufacturer/Rack", "Category", "Qty", "Unit Cost (USD)", "Watts Each", "Supplied By"],
    ...Array.from(map.values()).map((v) => [
      `"${v.label.replace(/"/g, '""')}"`,
      `"${v.brand}"`,
      `"${v.category}"`,
      String(v.qty),
      String(v.unitCost),
      String(v.watts),
      v.venue,
    ]),
  ];
  const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `${projectName}-bom.csv`);
}

export function exportDetailedCableCsv(edges: SchematicEdge[], nodes: SchematicNode[], projectName: string) {
  const rows = [
    ["Cable ID", "Signal", "Cable Model", "From Device", "From Port", "To Device", "To Port", "Patch Hops", "Est. Length (m)"],
    ...edges.map((e, i) => {
      const fn = nodes.find((n) => n.id === e.from);
      const tn = nodes.find((n) => n.id === e.to);
      const fp = fn?.ports?.find((p) => p.id === e.fromPortId)?.name || "OUT";
      const tp = tn?.ports?.find((p) => p.id === e.toPortId)?.name || "IN";
      const hops = (e.patchHops || []).map((h) => `${h.panelName}:J${h.portIndex}`).join(" -> ");
      return [
        `"${e.cableId || `CBL-${100 + i}`}"`,
        `"${e.label}"`,
        `"${e.cableModel || "Standard Shielded"}"`,
        `"${fn?.label || e.from}"`,
        `"${fp}"`,
        `"${tn?.label || e.to}"`,
        `"${tp}"`,
        `"${hops || "-"}"`,
        String(estimateCableLengthMeters(e, nodes)),
      ];
    }),
  ];
  const csv = "\uFEFF" + rows.map((r) => r.join(",")).join("\n");
  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8;" }), `${projectName}-cable-schedule.csv`);
}

export function exportSchematicSvg(sheet: SchematicSheet) {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const roomRects = sheet.rooms
    .map(
      (r) =>
        `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" fill="#475569" fill-opacity="0.35" stroke="#94a3b8" rx="4" /><text x="${r.x + 8}" y="${r.y + 16}" fill="#e2e8f0" font-size="11" font-family="sans-serif" font-weight="bold">${esc(r.name)}</text>`
    )
    .join("\n");
  const nodeBoxes = sheet.nodes
    .map(
      (n) =>
        `<rect x="${n.x}" y="${n.y}" width="${n.width}" height="${n.height}" fill="#141923" stroke="${n.borderColor || "#475569"}" rx="4" /><text x="${n.x + 8}" y="${n.y + 16}" fill="#f8fafc" font-size="10" font-family="sans-serif" font-weight="bold">${esc(n.label)}</text>`
    )
    .join("\n");
  const wireLines = sheet.edges
    .map((e) => {
      const a = sheet.nodes.find((n) => n.id === e.from);
      const b = sheet.nodes.find((n) => n.id === e.to);
      if (!a || !b) return "";
      const x1 = a.x + a.width;
      const y1 = a.y + a.height / 2;
      const x2 = b.x;
      const y2 = b.y + b.height / 2;
      const mx = (x1 + x2) / 2;
      return `<path d="M ${x1} ${y1} L ${mx} ${y1} L ${mx} ${y2} L ${x2} ${y2}" fill="none" stroke="${e.color}" stroke-width="${e.strokeWidth || 2}" />`;
    })
    .join("\n");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000" style="background:#0b101d">\n${roomRects}\n${wireLines}\n${nodeBoxes}\n</svg>`;
  downloadBlob(new Blob([svg], { type: "image/svg+xml" }), `${sheet.name.replace(/\s+/g, "-").toLowerCase()}.svg`);
}

export function exportSchematicDxf(sheet: SchematicSheet) {
  const lines: string[] = ["0", "SECTION", "2", "ENTITIES"];
  const addLine = (x1: number, y1: number, x2: number, y2: number, layer: string) => {
    lines.push("0", "LINE", "8", layer, "10", String(x1), "20", String(-y1), "11", String(x2), "21", String(-y2));
  };
  for (const r of sheet.rooms) {
    addLine(r.x, r.y, r.x + r.width, r.y, "ROOMS");
    addLine(r.x + r.width, r.y, r.x + r.width, r.y + r.height, "ROOMS");
    addLine(r.x + r.width, r.y + r.height, r.x, r.y + r.height, "ROOMS");
    addLine(r.x, r.y + r.height, r.x, r.y, "ROOMS");
  }
  for (const n of sheet.nodes) {
    addLine(n.x, n.y, n.x + n.width, n.y, "DEVICES");
    addLine(n.x + n.width, n.y, n.x + n.width, n.y + n.height, "DEVICES");
    addLine(n.x + n.width, n.y + n.height, n.x, n.y + n.height, "DEVICES");
    addLine(n.x, n.y + n.height, n.x, n.y, "DEVICES");
    lines.push("0", "TEXT", "8", "LABELS", "10", String(n.x + 6), "20", String(-(n.y + 14)), "40", "10", "1", n.label);
  }
  for (const e of sheet.edges) {
    const a = sheet.nodes.find((n) => n.id === e.from);
    const b = sheet.nodes.find((n) => n.id === e.to);
    if (a && b) addLine(a.x + a.width, a.y + a.height / 2, b.x, b.y + b.height / 2, "CABLES");
  }
  lines.push("0", "ENDSEC", "0", "EOF");
  downloadBlob(new Blob([lines.join("\n")], { type: "application/dxf" }), `${sheet.name.replace(/\s+/g, "-").toLowerCase()}.dxf`);
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface ReportsModalProps {
  open: boolean;
  onClose: () => void;
  nodes: SchematicNode[];
  edges: SchematicEdge[];
  rooms: SchematicRoom[];
  racks: RackUnitPreset[];
  panels: VirtualPatchPanel[];
  projectName: string;
}

export function ReportsModal({
  open,
  onClose,
  nodes,
  edges,
  rooms,
  racks,
  panels,
  projectName,
}: ReportsModalProps) {
  const [tab, setTab] = useState<"cables" | "bom" | "patch" | "network" | "power">("cables");

  const powerByZone = useMemo(() => {
    const map = new Map<string, { watts: number; count: number }>();
    for (const n of nodes) {
      const zone = n.locationTag || "UNASSIGNED";
      const prev = map.get(zone) || { watts: 0, count: 0 };
      prev.watts += n.powerWatts || 0;
      prev.count += 1;
      map.set(zone, prev);
    }
    return Array.from(map.entries());
  }, [nodes]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[88vh] bg-[#0d1322] border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-xs text-slate-200"
      >
        <div className="px-4 py-3 bg-[#111827] border-b border-slate-800 flex items-center justify-between">
          <div className="font-bold text-sm flex items-center gap-2">
            <Table2 className="w-4 h-4 text-blue-400" /> Live Engineering Reports — {projectName}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => exportDetailedCableCsv(edges, nodes, projectName)} className="px-2.5 py-1 rounded bg-blue-600 text-white font-semibold inline-flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> Cable CSV
            </button>
            <button onClick={() => exportBomCsv(nodes, racks, projectName)} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold inline-flex items-center gap-1">
              <Download className="w-3.5 h-3.5" /> BOM CSV
            </button>
            <button onClick={onClose} className="p-1 rounded hover:bg-slate-800"><X className="w-4 h-4" /></button>
          </div>
        </div>

        <div className="px-4 pt-2 border-b border-slate-800 flex gap-2 bg-[#0d1322] overflow-x-auto">
          {(
            [
              { id: "cables", label: `Cable Schedule (${edges.length})`, icon: <Table2 className="w-3.5 h-3.5" /> },
              { id: "bom", label: `BOM / Pack List (${nodes.length})`, icon: <FileText className="w-3.5 h-3.5" /> },
              { id: "patch", label: `Patch Panels (${panels.length})`, icon: <Server className="w-3.5 h-3.5" /> },
              { id: "network", label: "Network / VLAN / PoE", icon: <Network className="w-3.5 h-3.5" /> },
              { id: "power", label: "Power Load (Watts/Amps)", icon: <Zap className="w-3.5 h-3.5" /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 border-b-2 font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                tab === t.id ? "border-blue-500 text-white" : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-auto p-4">
          {tab === "cables" && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-[10px] uppercase">
                  <th className="py-2 pr-3">Cable ID</th>
                  <th className="py-2 pr-3">Signal</th>
                  <th className="py-2 pr-3">Source Device : Port</th>
                  <th className="py-2 pr-3">Dest Device : Port</th>
                  <th className="py-2 pr-3">Patch Hops</th>
                  <th className="py-2">Est. Len</th>
                </tr>
              </thead>
              <tbody>
                {edges.map((e, i) => {
                  const fn = nodes.find((n) => n.id === e.from);
                  const tn = nodes.find((n) => n.id === e.to);
                  const fp = fn?.ports?.find((p) => p.id === e.fromPortId)?.name || "OUT";
                  const tp = tn?.ports?.find((p) => p.id === e.toPortId)?.name || "IN";
                  return (
                    <tr key={e.id} className="border-b border-slate-800/70">
                      <td className="py-2 pr-3 font-mono font-bold" style={{ color: e.color }}>{e.cableId || `CBL-${100 + i}`}</td>
                      <td className="py-2 pr-3">{e.label}</td>
                      <td className="py-2 pr-3">{fn?.label} : <span className="text-slate-400">{fp}</span></td>
                      <td className="py-2 pr-3">{tn?.label} : <span className="text-slate-400">{tp}</span></td>
                      <td className="py-2 pr-3 text-amber-300">{e.patchHops?.map((h) => `${h.panelName} #${h.portIndex}`).join(" → ") || "Direct"}</td>
                      <td className="py-2 font-mono">{estimateCableLengthMeters(e, nodes)} m</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {tab === "bom" && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-[10px] uppercase">
                  <th className="py-2 pr-3">Device / Adapter Model</th>
                  <th className="py-2 pr-3">Zone / Type</th>
                  <th className="py-2 pr-3">RU</th>
                  <th className="py-2 pr-3">Supply</th>
                  <th className="py-2">Unit Cost</th>
                </tr>
              </thead>
              <tbody>
                {nodes.map((n) => (
                  <tr key={n.id} className="border-b border-slate-800/70">
                    <td className="py-2 pr-3 font-semibold">{n.label}</td>
                    <td className="py-2 pr-3 text-slate-400">{n.isInlineAdapter ? "Inline Adapter" : n.locationTag || "AV"}</td>
                    <td className="py-2 pr-3 font-mono">{n.rackUnits || 0}U</td>
                    <td className="py-2 pr-3">{n.venueProvided ? "Venue Provided" : "New Supply"}</td>
                    <td className="py-2 font-mono">${n.unitCostUSD || Math.round((n.clientPriceINR || 0) / 84)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === "patch" && (
            <div className="space-y-3">
              {panels.map((p) => {
                const used = edges.filter((e) => e.patchHops?.some((h) => h.panelId === p.id));
                return (
                  <div key={p.id} className="p-3 rounded-xl bg-[#161e2e] border border-slate-800">
                    <div className="font-bold text-white mb-1">{p.name} ({p.roomName} • {used.length}/{p.portCount} patched)</div>
                    {used.length === 0 ? (
                      <div className="text-slate-500">No cables routed through this virtual patch panel yet.</div>
                    ) : (
                      used.map((e) => (
                        <div key={e.id} className="text-[11px] py-0.5 text-slate-300">
                          • {e.cableId}: {e.patchHops?.filter((h) => h.panelId === p.id).map((h) => `Jack ${h.portIndex}`).join(", ")} — {e.label}
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {tab === "network" && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 text-[10px] uppercase">
                  <th className="py-2 pr-3">Device</th>
                  <th className="py-2 pr-3">Hostname</th>
                  <th className="py-2 pr-3">IP / DHCP</th>
                  <th className="py-2 pr-3">VLAN</th>
                  <th className="py-2">PoE Draw</th>
                </tr>
              </thead>
              <tbody>
                {nodes.map((n, i) => (
                  <tr key={n.id} className="border-b border-slate-800/70">
                    <td className="py-2 pr-3 font-semibold">{n.label}</td>
                    <td className="py-2 pr-3 font-mono text-slate-300">{n.hostname || `av-node-${i + 1}`}</td>
                    <td className="py-2 pr-3 font-mono">{n.dhcp ? "DHCP" : n.ipAddress || `10.20.10.${20 + i}`}</td>
                    <td className="py-2 pr-3 font-mono">{n.vlan || "VLAN 10 (AV)"}</td>
                    <td className="py-2 font-mono text-sky-300">{n.poeWatts ? `${n.poeWatts}W PoE` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {tab === "power" && (
            <div className="space-y-2">
              {powerByZone.map(([zone, stat]) => (
                <div key={zone} className="p-3 rounded-xl bg-[#161e2e] border border-slate-800 flex items-center justify-between">
                  <div>
                    <div className="font-bold text-white">{zone}</div>
                    <div className="text-[11px] text-slate-400">{stat.count} devices • {rooms.find((r) => r.name.includes(zone))?.name || "Room Zone"}</div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold text-amber-300">{stat.watts} W</div>
                    <div className="text-[11px] text-slate-400">{(stat.watts / 120).toFixed(1)}A @ 120V • {(stat.watts / 230).toFixed(1)}A @ 230V</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface PrintSheetComposerProps {
  sheet: SchematicSheet;
  allSheets: SchematicSheet[];
  racks: RackUnitPreset[];
  onUpdateSheetConfig: (cfg: PrintSheetConfig) => void;
}

export function PrintSheetComposer({
  sheet,
  allSheets,
  racks,
  onUpdateSheetConfig,
}: PrintSheetComposerProps) {
  const cfg: PrintSheetConfig = sheet.printConfig || {
    paperSize: "A3",
    projectNumber: "BG-AV-2026-01",
    drawnBy: "AviT Systems Engineer",
    revision: "REV A",
    viewports: [
      { id: "vp-1", title: "Schematic View", sourceSheetId: allSheets[0]?.id || "sheet-1", kind: "schematic", x: 24, y: 24, width: 640, height: 420 },
      { id: "vp-2", title: "Rack Elevation", sourceSheetId: racks[0]?.id || "rack-1", kind: "rack", x: 690, y: 24, width: 320, height: 420 },
    ],
  };

  return (
    <div className="flex-1 bg-[#1e293b] p-5 overflow-auto flex flex-col gap-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0d1322] border border-slate-700 rounded-xl p-3 text-slate-200">
        <div className="flex items-center gap-3">
          <span className="font-bold text-sm">Print Sheet Composer</span>
          <select
            value={cfg.paperSize}
            onChange={(e) => onUpdateSheetConfig({ ...cfg, paperSize: e.target.value as PrintSheetConfig["paperSize"] })}
            className="px-2.5 py-1 rounded bg-[#161e2e] border border-slate-700 font-semibold"
          >
            {["Letter", "Tabloid", "A4", "A3", "A2", "A1", "A0"].map((p) => (
              <option key={p} value={p}>Paper Size: {p}</option>
            ))}
          </select>
          <input
            value={cfg.projectNumber}
            onChange={(e) => onUpdateSheetConfig({ ...cfg, projectNumber: e.target.value })}
            placeholder="Project #"
            className="px-2 py-1 rounded bg-[#161e2e] border border-slate-700 w-32 font-mono"
          />
          <input
            value={cfg.revision}
            onChange={(e) => onUpdateSheetConfig({ ...cfg, revision: e.target.value })}
            placeholder="Rev"
            className="px-2 py-1 rounded bg-[#161e2e] border border-slate-700 w-20 font-mono"
          />
        </div>
        <button
          onClick={() => window.print()}
          className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold inline-flex items-center gap-1.5"
        >
          <Printer className="w-3.5 h-3.5" /> Export / Print PDF ({cfg.paperSize})
        </button>
      </div>

      {/* Physical Paper Canvas */}
      <div className="bg-white text-slate-900 border-2 border-slate-800 shadow-2xl mx-auto p-6 w-[1080px] min-h-[680px] flex flex-col justify-between">
        <div className="grid grid-cols-12 gap-4 flex-1">
          {cfg.viewports.map((vp) => {
            const srcSheet = allSheets.find((s) => s.id === vp.sourceSheetId) || allSheets[0];
            return (
              <div
                key={vp.id}
                className={`${vp.kind === "schematic" ? "col-span-8" : "col-span-4"} border border-slate-400 rounded p-3 bg-slate-50 flex flex-col`}
              >
                <div className="flex items-center justify-between border-b border-slate-300 pb-1.5 mb-2 font-bold text-slate-700">
                  <span>{vp.title}</span>
                  <span className="text-[10px] font-mono">{vp.kind === "schematic" ? `${srcSheet?.nodes.length || 0} devices / ${srcSheet?.edges.length || 0} cables` : `${racks[0]?.uHeight || 42}U Rack`}</span>
                </div>
                {vp.kind === "schematic" && srcSheet ? (
                  <div className="flex-1 bg-[#0b101d] rounded p-3 overflow-hidden relative min-h-[360px]">
                    {srcSheet.nodes.map((n) => (
                      <div
                        key={n.id}
                        style={{ left: n.x * 0.62, top: n.y * 0.56, width: n.width * 0.62, height: n.height * 0.54 }}
                        className="absolute rounded bg-[#141923] border border-blue-400/60 px-1.5 py-0.5 text-[7px] text-white truncate"
                      >
                        {n.label}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex-1 bg-slate-900 rounded p-2 text-white space-y-1">
                    {(allSheets[0]?.nodes.filter((n) => (n.rackUnits || 0) > 0 || n.rackId) || []).slice(0, 12).map((d, idx) => (
                      <div key={d.id} className="px-2 py-1 rounded bg-slate-800 border-l-2 border-blue-400 text-[9px] flex justify-between">
                        <span className="truncate">{d.label}</span>
                        <span className="font-mono text-amber-300">U{d.rackU || idx + 1}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Title Block */}
        <div className="mt-4 border-t-2 border-slate-900 pt-2.5 grid grid-cols-5 gap-4 text-[11px]">
          <div className="col-span-2">
            <div className="text-[9px] uppercase text-slate-500 font-bold">System Title</div>
            <div className="font-extrabold text-sm">BuildGrid × Schematics Engineering Sheet</div>
          </div>
          <div>
            <div className="text-[9px] uppercase text-slate-500 font-bold">Project No</div>
            <div className="font-mono font-bold">{cfg.projectNumber}</div>
          </div>
          <div>
            <div className="text-[9px] uppercase text-slate-500 font-bold">Drawn By</div>
            <div className="font-semibold">{cfg.drawnBy}</div>
          </div>
          <div className="text-right">
            <div className="text-[9px] uppercase text-slate-500 font-bold">Paper / Rev</div>
            <div className="font-mono font-bold">{cfg.paperSize} • {cfg.revision}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
